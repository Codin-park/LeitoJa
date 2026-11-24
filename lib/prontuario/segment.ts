import type { FhirObservation, PatientRecord } from "../types";
import { fmtDateTime, num } from "../format";

/**
 * Quebra o prontuário em TRECHOS ENDEREÇÁVEIS. A IA só enxerga estes trechos
 * e precisa citar o `id` + uma citação literal de cada afirmação que fizer.
 */
export type SegmentKind = "evolucao" | "sinal-vital" | "exame" | "diagnostico" | "medicacao";

export type Segment = {
  id: string;
  kind: SegmentKind;
  label: string; // ex.: "Evolução 2 · Dra. C. Albuquerque · 19/11 14:02"
  datetime?: string;
  text: string;
};

export function observationText(o: FhirObservation): string {
  if (o.component?.length) {
    const sys = o.component[0]?.valueQuantity.value;
    const dia = o.component[1]?.valueQuantity.value;
    return `${o.code.text}: ${sys}x${dia} mmHg`;
  }
  if (o.valueBoolean !== undefined) return `${o.code.text}: ${o.valueBoolean ? "sim" : "não (ar ambiente)"}`;
  if (o.valueQuantity) return `${o.code.text}: ${num(o.valueQuantity.value)}${o.valueQuantity.unit ? " " + o.valueQuantity.unit : ""}`;
  return `${o.code.text}: ${o.valueString ?? ""}`;
}

/** Divide texto livre em frases, preservando o texto original exato. */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9])/u)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function segmentRecord(r: PatientRecord): Segment[] {
  const out: Segment[] = [];

  r.notes.forEach((n, i) => {
    splitSentences(n.text).forEach((s, j) => {
      out.push({
        id: `${n.id}#${j + 1}`,
        kind: "evolucao",
        label: `Evolução ${i + 1} · ${n.author} · ${fmtDateTime(n.datetime)}`,
        datetime: n.datetime,
        text: s,
      });
    });
  });

  for (const o of r.observations) {
    out.push({
      id: o.id,
      kind: o.category === "vital-signs" ? "sinal-vital" : "exame",
      label: `${o.category === "vital-signs" ? "Sinal vital" : "Exame"} · ${fmtDateTime(o.effectiveDateTime)}`,
      datetime: o.effectiveDateTime,
      text: observationText(o),
    });
  }

  for (const c of r.conditions) {
    out.push({
      id: c.id,
      kind: "diagnostico",
      label: c.category === "diagnostico-principal" ? "Diagnóstico principal" : "Comorbidade",
      text: c.code.text,
    });
  }

  for (const m of r.medications) {
    out.push({ id: m.id, kind: "medicacao", label: "Medicação em uso", text: `${m.medication.text} — ${m.dosage}` });
  }

  return out;
}

/** Texto enviado à IA: um trecho por linha, com o ID entre colchetes. */
export function segmentsToPrompt(segs: Segment[]): string {
  const groups: [SegmentKind, string][] = [
    ["diagnostico", "DIAGNÓSTICOS"],
    ["evolucao", "EVOLUÇÕES (texto livre)"],
    ["sinal-vital", "SINAIS VITAIS"],
    ["exame", "EXAMES"],
    ["medicacao", "MEDICAÇÕES EM USO"],
  ];
  return groups
    .map(([k, title]) => {
      const lines = segs
        .filter((s) => s.kind === k)
        .map((s) => `[${s.id}]${s.datetime ? ` (${fmtDateTime(s.datetime)})` : ""} ${s.text}`);
      return `## ${title}\n${lines.join("\n") || "(nenhum registro)"}`;
    })
    .join("\n\n");
}
