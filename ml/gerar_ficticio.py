"""Gera uma base 100% FICTÍCIA de pacientes hora a hora, com rótulo de sepse.

ATENÇÃO: os dados são inventados por uma REGRA escrita aqui mesmo (ver `piora`).
Um modelo treinado nesta base só reaprende essa regra (overfitting na regra do gerador):
serve para demonstrar o pipeline de machine learning, NÃO tem valor clínico.

Uso: python3 -I ml/gerar_ficticio.py ml/data/ficticio.csv
"""
import sys, csv, random

random.seed(42)
OUT = sys.argv[1]
N_PACIENTES, HORAS = 15000, 24
COLS = ["pid", "HR", "O2Sat", "Temp", "SBP", "MAP", "DBP", "Resp", "Lactate", "WBC", "Creatinine", "pH", "PaCO2", "Glucose", "Age", "Gender", "SepsisLabel"]

def g(m, s):
    return random.gauss(m, s)

with open(OUT, "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(COLS)
    for pid in range(N_PACIENTES):
        idade = random.uniform(18, 95)
        sexo = random.randint(0, 1)
        septico = random.random() < 0.15 + 0.1 * (idade > 70)
        inicio = random.randint(8, HORAS + 6) if septico else None
        febril_sem_sepse = (not septico) and random.random() < 0.2  # confundidor: febre sem sepse
        base = dict(HR=g(82, 10), Resp=g(17, 2.5), Temp=g(36.8, 0.4), SBP=g(125, 15), O2Sat=g(97, 1.5),
                    Lactate=g(1.2, 0.4), WBC=g(8, 2), Creatinine=g(0.9, 0.25), pH=g(7.40, 0.03), PaCO2=g(40, 4), Glucose=g(110, 25))
        lab = {}
        for h in range(HORAS):
            # A REGRA INVENTADA: perto do início da sepse, os sinais pioram juntos.
            piora = 0.0 if not septico else min(max((h - (inicio - 8)) / 8, 0), 1)
            febre = 1.2 if febril_sem_sepse and h > 6 else 0
            v = {
                "HR": base["HR"] + 28 * piora + 8 * febre / 1.2 + g(0, 5),
                "Resp": base["Resp"] + 8 * piora + g(0, 1.5),
                "Temp": base["Temp"] + (1.6 if random.random() < 0.85 else -1.5) * piora + febre + g(0, 0.2),
                "SBP": base["SBP"] - 30 * piora + g(0, 7),
                "O2Sat": min(100, base["O2Sat"] - 5 * piora + g(0, 1)),
            }
            v["DBP"] = v["SBP"] * 0.62 + g(0, 4)
            v["MAP"] = (v["SBP"] + 2 * v["DBP"]) / 3
            # exames saem a cada ~8 h (no resto das horas ficam vazios, como na vida real)
            if h % 8 == pid % 8:
                lab = {
                    "Lactate": max(0.4, base["Lactate"] + 2.8 * piora + g(0, 0.3)),
                    "WBC": max(1, base["WBC"] + 9 * piora + 4 * (febre > 0) + g(0, 1.5)),
                    "Creatinine": max(0.3, base["Creatinine"] + 0.9 * piora + g(0, 0.1)),
                    "pH": base["pH"] - 0.09 * piora + g(0, 0.02),
                    "PaCO2": base["PaCO2"] - 6 * piora + g(0, 2),
                    "Glucose": base["Glucose"] + 40 * piora + g(0, 15),
                }
            rotulo = int(septico and h >= inicio - 6)
            linha = {**v, **{k: lab.get(k, "") for k in ["Lactate", "WBC", "Creatinine", "pH", "PaCO2", "Glucose"]}}
            w.writerow([f"F{pid:05d}"] + [round(linha[c], 2) if linha[c] != "" else "" for c in COLS[1:14]] + [round(idade, 1), sexo, rotulo])
print("ok", N_PACIENTES, "pacientes fictícios")
