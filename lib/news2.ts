import { LOINC, type FhirObservation, type News2Band } from "./types";

/**
 * NEWS2 (Royal College of Physicians, 2017) — Escala 1 de SpO2.
 * Calculado de forma determinística a partir dos sinais vitais mais recentes.
 */

export type News2Input = {
  respRate: number;
  spo2: number;
  onOxygen: boolean;
  systolic: number;
  heartRate: number;
  consciousness: string; // A | C | V | P | U
  temperature: number;
};

export type News2Param = { key: keyof News2Input; label: string; value: string; points: number; source_id?: string };
export type News2Result = { score: number; band: News2Band; anyRed: boolean; params: News2Param[] };

export function scoreRespRate(v: number) {
  if (v <= 8) return 3;
  if (v <= 11) return 1;
  if (v <= 20) return 0;
  if (v <= 24) return 2;
  return 3;
}
export function scoreSpo2(v: number) {
  if (v <= 91) return 3;
  if (v <= 93) return 2;
  if (v <= 95) return 1;
  return 0;
}
export const scoreOxygen = (on: boolean) => (on ? 2 : 0);
export function scoreSystolic(v: number) {
  if (v <= 90) return 3;
  if (v <= 100) return 2;
  if (v <= 110) return 1;
  if (v <= 219) return 0;
  return 3;
}
export function scoreHeartRate(v: number) {
  if (v <= 40) return 3;
  if (v <= 50) return 1;
  if (v <= 90) return 0;
  if (v <= 110) return 1;
  if (v <= 130) return 2;
  return 3;
}
export const scoreConsciousness = (v: string) => (v.trim().toUpperCase() === "A" ? 0 : 3);
export function scoreTemperature(v: number) {
  if (v <= 35.0) return 3;
  if (v <= 36.0) return 1;
  if (v <= 38.0) return 0;
  if (v <= 39.0) return 1;
  return 2;
}

/** 0–4 baixo · qualquer parâmetro isolado = 3 ou total 5–6 → médio · ≥7 alto */
export function bandFor(score: number, anyRed: boolean): News2Band {
  if (score >= 7) return "alto";
  if (score >= 5 || anyRed) return "medio";
  return "baixo";
}

export function computeNews2(input: News2Input, sources: Partial<Record<keyof News2Input, string>> = {}): News2Result {
  const params: News2Param[] = [
    { key: "respRate", label: "Freq. respiratória", value: `${input.respRate} irpm`, points: scoreRespRate(input.respRate) },
    { key: "spo2", label: "SpO2", value: `${input.spo2}%`, points: scoreSpo2(input.spo2) },
    { key: "onOxygen", label: "O2 suplementar", value: input.onOxygen ? "Sim" : "Ar ambiente", points: scoreOxygen(input.onOxygen) },
    { key: "systolic", label: "PA sistólica", value: `${input.systolic} mmHg`, points: scoreSystolic(input.systolic) },
    { key: "heartRate", label: "Freq. cardíaca", value: `${input.heartRate} bpm`, points: scoreHeartRate(input.heartRate) },
    { key: "consciousness", label: "Consciência", value: input.consciousness, points: scoreConsciousness(input.consciousness) },
    { key: "temperature", label: "Temperatura", value: `${input.temperature.toFixed(1).replace(".", ",")} °C`, points: scoreTemperature(input.temperature) },
  ].map((p) => ({ ...p, source_id: sources[p.key as keyof News2Input] })) as News2Param[];
  const score = params.reduce((s, p) => s + p.points, 0);
  const anyRed = params.some((p) => p.points === 3);
  return { score, band: bandFor(score, anyRed), anyRed, params };
}

const codeOf = (o: FhirObservation) => o.code.coding?.[0]?.code;

/** Extrai os sinais vitais mais recentes do prontuário (FHIR Observation[]). */
export function latestVitals(observations: FhirObservation[]) {
  const vitals = observations
    .filter((o) => o.category === "vital-signs")
    .sort((a, b) => b.effectiveDateTime.localeCompare(a.effectiveDateTime));
  const find = (code: string) => vitals.find((o) => codeOf(o) === code);

  const rr = find(LOINC.respRate);
  const spo2 = find(LOINC.spo2);
  const o2 = find(LOINC.o2Supplement);
  const temp = find(LOINC.temperature);
  const bp = find(LOINC.bloodPressure);
  const hr = find(LOINC.heartRate);
  const acvpu = find(LOINC.consciousness);
  const sys = bp?.component?.find((c) => c.code.coding?.[0]?.code === LOINC.systolic)?.valueQuantity.value;
  const dia = bp?.component?.find((c) => c.code.coding?.[0]?.code === LOINC.diastolic)?.valueQuantity.value;

  if (!rr || !spo2 || !o2 || !temp || sys === undefined || !hr || !acvpu) return null;

  const input: News2Input = {
    respRate: rr.valueQuantity!.value,
    spo2: spo2.valueQuantity!.value,
    onOxygen: !!o2.valueBoolean,
    systolic: sys,
    heartRate: hr.valueQuantity!.value,
    consciousness: acvpu.valueString ?? "A",
    temperature: temp.valueQuantity!.value,
  };
  const sources = {
    respRate: rr.id,
    spo2: spo2.id,
    onOxygen: o2.id,
    systolic: bp!.id,
    heartRate: hr.id,
    consciousness: acvpu.id,
    temperature: temp.id,
  };
  return { input, sources, diastolic: dia, measuredAt: rr.effectiveDateTime };
}

export function news2FromObservations(observations: FhirObservation[]) {
  const v = latestVitals(observations);
  if (!v) return null;
  return { ...computeNews2(v.input, v.sources), measuredAt: v.measuredAt, diastolic: v.diastolic, input: v.input };
}
