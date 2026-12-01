import "server-only";
import model from "./sepsis-model.json";
import { latestVitals } from "../news2";
import { ageFrom } from "../format";
import type { PatientRecord } from "../types";

/**
 * Risco de sepse (DEMONSTRAÇÃO) — gradient boosting treinado numa base 100% FICTÍCIA
 * gerada por ml/gerar_ficticio.py. Como os dados seguem uma regra escrita por nós, o modelo
 * só decora essa regra (overfitting): não tem valor clínico. Roda em TypeScript, sem Python.
 * Mostrado como INFORMAÇÃO ao lado do NEWS2; não altera a ordem da fila.
 */

type Tree = { f: number[]; t: number[]; m: number[]; l: number[]; r: number[]; leaf: number[]; v: number[] };
const M = model as { features: string[]; baseline: number; trees: Tree[]; bands: { moderado: number; alto: number };
  bandSepsisRate: Record<string, number>; metrics: { patients: number; auroc: number; positiveRate: number } };

export type SepsisBand = "baixo" | "moderado" | "alto";
export type SepsisRisk = {
  probability: number;
  band: SepsisBand;
  relative: number; // quantas vezes a taxa média da base
  used: { label: string; value: string }[];
  missing: string[];
  model: { patients: number; auroc: number };
};

const LABELS: Record<string, string> = {
  HR: "FC", O2Sat: "SpO2", Temp: "Temperatura", SBP: "PA sistólica", MAP: "PA média", DBP: "PA diastólica", Resp: "FR",
  Lactate: "Lactato", WBC: "Leucócitos", Creatinine: "Creatinina", pH: "pH arterial", PaCO2: "PaCO2", Glucose: "Glicemia", Age: "Idade", Gender: "Sexo",
};

export function predict(x: number[]) {
  let s = M.baseline;
  for (const tr of M.trees) {
    let i = 0;
    while (!tr.leaf[i]) {
      const v = x[tr.f[i]];
      i = Number.isNaN(v) ? (tr.m[i] ? tr.l[i] : tr.r[i]) : v <= tr.t[i] ? tr.l[i] : tr.r[i];
    }
    s += tr.v[i];
  }
  return 1 / (1 + Math.exp(-s));
}

/** Último valor de um exame pelo nome (os nomes vêm do prontuário do LeitoJá). */
function latestExam(r: PatientRecord, names: string[]) {
  return r.observations
    .filter((o) => o.category !== "vital-signs" && names.includes(o.code.text))
    .sort((a, b) => b.effectiveDateTime.localeCompare(a.effectiveDateTime))[0];
}

const parseNum = (s: string, re: RegExp) => {
  const m = s.match(re);
  return m ? Number(m[1].replace(",", ".")) : NaN;
};

export function sepsisRisk(r: PatientRecord): SepsisRisk | null {
  const v = latestVitals(r.observations);
  if (!v) return null;

  const gaso = latestExam(r, ["Gasometria arterial"])?.valueString ?? "";
  const q = (names: string[]) => latestExam(r, names)?.valueQuantity?.value ?? NaN;
  const wbc = q(["Leucócitos"]);
  const dbp = v.diastolic ?? NaN;

  const values: Record<string, number> = {
    HR: v.input.heartRate,
    O2Sat: v.input.spo2,
    Temp: v.input.temperature,
    SBP: v.input.systolic,
    DBP: dbp,
    MAP: Number.isNaN(dbp) ? NaN : (v.input.systolic + 2 * dbp) / 3,
    Resp: v.input.respRate,
    Lactate: q(["Lactato"]),
    WBC: Number.isNaN(wbc) ? NaN : wbc / 1000, // /mm³ → 10³/µL, unidade da base
    Creatinine: q(["Creatinina"]),
    pH: parseNum(gaso, /pH\s*([\d.,]+)/i),
    PaCO2: parseNum(gaso, /pCO2\s*([\d.,]+)/i),
    Glucose: q(["Glicemia", "Glicemia capilar"]),
    Age: ageFrom(r.patient.birthDate),
    Gender: r.patient.gender === "male" ? 1 : 0,
  };

  const x = M.features.map((f) => values[f] ?? NaN);
  const p = predict(x);
  const band: SepsisBand = p >= M.bands.alto ? "alto" : p >= M.bands.moderado ? "moderado" : "baixo";
  const fmt = (f: string, n: number) =>
    f === "Gender" ? (n ? "M" : "F") : f === "WBC" ? `${(n * 1000).toLocaleString("pt-BR")}/mm³` : n.toLocaleString("pt-BR", { maximumFractionDigits: f === "pH" ? 2 : 1 });

  return {
    probability: p,
    band,
    relative: p / M.metrics.positiveRate,
    used: M.features.filter((f) => !Number.isNaN(values[f])).map((f) => ({ label: LABELS[f], value: fmt(f, values[f]) })),
    missing: M.features.filter((f) => Number.isNaN(values[f])).map((f) => LABELS[f]),
    model: { patients: M.metrics.patients, auroc: M.metrics.auroc },
  };
}
