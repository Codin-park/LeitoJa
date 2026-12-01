"""Treina o modelo de risco de sepse do LeitoJá com a base 100% FICTÍCIA de ml/gerar_ficticio.py.

Como os dados foram gerados por uma regra escrita por nós, o modelo só "decora" essa regra
(overfitting na regra do gerador). O número de acerto NÃO mede desempenho clínico.
Uso: ml/.venv/bin/python -I ml/train.py ml/data/ficticio.csv lib/ml/sepsis-model.json
"""
import sys, os, json
import numpy as np, pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score, average_precision_score

SRC, OUT = sys.argv[1], sys.argv[2]
FEATURES = ["HR", "O2Sat", "Temp", "SBP", "MAP", "DBP", "Resp", "Lactate", "WBC", "Creatinine", "pH", "PaCO2", "Glucose", "Age", "Gender"]

data = pd.read_csv(SRC)
data[FEATURES] = data.groupby("pid")[FEATURES].ffill()  # último valor medido até aquela hora
pids = data.pid.unique()
rng = np.random.default_rng(42)
test_p = set(rng.choice(pids, size=len(pids) // 5, replace=False))
is_test = data.pid.isin(test_p)

m = HistGradientBoostingClassifier(max_iter=120, max_leaf_nodes=16, learning_rate=0.08, random_state=42)
m.fit(data.loc[~is_test, FEATURES], data.loc[~is_test, "SepsisLabel"])
p_test = m.predict_proba(data.loc[is_test, FEATURES])[:, 1]
y = data.loc[is_test, "SepsisLabel"]
auroc, auprc = roc_auc_score(y, p_test), average_precision_score(y, p_test)
print(f"{len(pids)} pacientes fictícios · AUROC {auroc:.3f} (alto porque o modelo decora a regra do gerador)")

p80, p95 = np.quantile(p_test, [0.80, 0.95])
t = data[is_test].assign(p=p_test)
rate = {n: float(t[(t.p >= lo) & (t.p < hi)].SepsisLabel.mean()) for n, lo, hi in [("baixo", 0, p80), ("moderado", p80, p95), ("alto", p95, 1.01)]}

def tree(pred):
    n = pred.nodes
    fin = lambda x: 0.0 if np.isnan(x) else (1e308 if x == np.inf else (-1e308 if x == -np.inf else round(float(x), 6)))
    return {"f": n["feature_idx"].tolist(), "t": [fin(x) for x in n["num_threshold"]], "m": n["missing_go_to_left"].astype(int).tolist(),
            "l": n["left"].tolist(), "r": n["right"].tolist(), "leaf": n["is_leaf"].astype(int).tolist(), "v": [round(float(x), 6) for x in n["value"]]}

export = {
    "source": "Base 100% FICTÍCIA gerada por ml/gerar_ficticio.py (sem nenhum dado real de paciente)",
    "label": "Sepse na regra do gerador fictício (em curso ou nas próximas 6 horas)",
    "features": FEATURES,
    "baseline": float(np.ravel(m._baseline_prediction)[0]),
    "trees": [tree(it[0]) for it in m._predictors],
    "bands": {"moderado": float(p80), "alto": float(p95)},
    "bandSepsisRate": rate,
    "metrics": {"patients": int(len(pids)), "auroc": round(auroc, 3), "auprc": round(auprc, 3), "positiveRate": round(float(y.mean()), 4)},
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(export, open(OUT, "w"), separators=(",", ":"), allow_nan=False)
print("árvores:", len(export["trees"]), "· arquivo:", os.path.getsize(OUT) // 1024, "KB")
