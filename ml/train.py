"""Treina o modelo de risco de sepse do LeitoJá.

Base: PhysioNet/CinC Challenge 2019 (Reyna et al., 2019), CC BY 4.0.
Rótulo: SepsisLabel = 1 nas horas a partir de 6h ANTES do início da sepse (Sepsis-3).
Features: só o que o LeitoJá tem no prontuário (último valor medido de cada uma).
Uso: ml/.venv/bin/python -I ml/train.py ml/data/raw lib/ml/sepsis-model.json
"""
import sys, os, json, glob
import numpy as np, pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score, average_precision_score

RAW, OUT = sys.argv[1], sys.argv[2]
FEATURES = ["HR", "O2Sat", "Temp", "SBP", "MAP", "DBP", "Resp", "Lactate", "WBC", "Creatinine", "pH", "PaCO2", "Glucose", "Age", "Gender"]

frames = []
for path in sorted(glob.glob(os.path.join(RAW, "*.psv"))):
    df = pd.read_csv(path, sep="|", usecols=FEATURES + ["SepsisLabel"])
    df[FEATURES] = df[FEATURES].ffill()  # último valor medido até aquela hora
    name = os.path.basename(path)
    df["pid"] = name
    df["site"] = "A" if name.startswith("training_setA") else "B"
    frames.append(df)
data = pd.concat(frames, ignore_index=True)
pids = data["pid"].unique()
print(f"{len(pids)} pacientes, {len(data)} horas, {data.SepsisLabel.mean():.2%} horas positivas,",
      f"{data.groupby('pid').SepsisLabel.max().mean():.2%} pacientes com sepse")

rng = np.random.default_rng(42)
test_p = set(rng.choice(pids, size=len(pids) // 5, replace=False))
is_test = data.pid.isin(test_p)

def model():
    return HistGradientBoostingClassifier(max_iter=200, max_leaf_nodes=16, learning_rate=0.08, l2_regularization=1.0,
                                          early_stopping=True, validation_fraction=0.1, random_state=42)

def evaluate(m, df):
    p = m.predict_proba(df[FEATURES])[:, 1]
    return p, roc_auc_score(df.SepsisLabel, p), average_precision_score(df.SepsisLabel, p)

# 1) Desempenho em pacientes nunca vistos (80/20 por paciente)
m = model().fit(data.loc[~is_test, FEATURES], data.loc[~is_test, "SepsisLabel"])
p_test, auroc, auprc = evaluate(m, data[is_test])
print(f"Pacientes nunca vistos: AUROC {auroc:.3f} · AUPRC {auprc:.3f} (base {data[is_test].SepsisLabel.mean():.3f})")

# 2) Generalização para OUTRO sistema hospitalar (treina em A, testa em B)
mA = model().fit(data.loc[data.site == "A", FEATURES], data.loc[data.site == "A", "SepsisLabel"])
_, aurocB, auprcB = evaluate(mA, data[data.site == "B"])
print(f"Outro hospital (A→B): AUROC {aurocB:.3f} · AUPRC {auprcB:.3f}")

# Faixas pelo percentil do risco nas horas de teste
p80, p95 = np.quantile(p_test, [0.80, 0.95])
t = data[is_test].assign(p=p_test)
for name, lo, hi in [("baixo", 0, p80), ("moderado", p80, p95), ("alto", p95, 1.01)]:
    s = t[(t.p >= lo) & (t.p < hi)]
    print(f"  faixa {name}: {len(s)/len(t):.0%} das horas, {s.SepsisLabel.mean():.1%} viram sepse")
rate = {n: float(t[(t.p >= lo) & (t.p < hi)].SepsisLabel.mean()) for n, lo, hi in [("baixo", 0, p80), ("moderado", p80, p95), ("alto", p95, 1.01)]}

# Exporta as árvores para rodar em TypeScript (sem Python em produção)
def tree(pred):
    n = pred.nodes
    # JSON não aceita NaN/Infinity: folhas não usam limiar (0); ±inf vira ±1e308
    fin = lambda x: 0.0 if np.isnan(x) else (1e308 if x == np.inf else (-1e308 if x == -np.inf else round(float(x), 6)))
    return {"f": n["feature_idx"].tolist(), "t": [fin(x) for x in n["num_threshold"]],
            "m": n["missing_go_to_left"].astype(int).tolist(), "l": n["left"].tolist(), "r": n["right"].tolist(),
            "leaf": n["is_leaf"].astype(int).tolist(), "v": [round(float(x), 6) for x in n["value"]]}

final = m
export = {
    "source": "PhysioNet/CinC Challenge 2019 (Reyna et al., 2019), CC BY 4.0, doi:10.13026/v64v-d857",
    "label": "Sepse (Sepsis-3) em curso ou nas próximas 6 horas",
    "features": FEATURES,
    "baseline": float(np.ravel(final._baseline_prediction)[0]),
    "trees": [tree(it[0]) for it in final._predictors],
    "bands": {"moderado": float(p80), "alto": float(p95)},
    "bandSepsisRate": rate,
    "metrics": {"patients": int(len(pids)), "auroc": round(auroc, 3), "auprc": round(auprc, 3),
                "aurocOtherSite": round(aurocB, 3), "positiveRate": round(float(data[is_test].SepsisLabel.mean()), 4)},
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(export, open(OUT, "w"), separators=(",", ":"))
print("árvores:", len(export["trees"]), "· arquivo:", os.path.getsize(OUT) // 1024, "KB")

# Conferência: a mesma travessia que o TypeScript faz precisa bater com o sklearn
def manual(x):
    s = export["baseline"]
    for tr in export["trees"]:
        i = 0
        while not tr["leaf"][i]:
            v = x[tr["f"][i]]
            i = (tr["l"][i] if tr["m"][i] else tr["r"][i]) if np.isnan(v) else (tr["l"][i] if v <= tr["t"][i] else tr["r"][i])
        s += tr["v"][i]
    return 1 / (1 + np.exp(-s))
sample = data[is_test].sample(500, random_state=1)
diff = max(abs(manual(r) - p) for r, p in zip(sample[FEATURES].to_numpy(), final.predict_proba(sample[FEATURES])[:, 1]))
print(f"diferença máxima travessia manual × sklearn: {diff:.2e}")
