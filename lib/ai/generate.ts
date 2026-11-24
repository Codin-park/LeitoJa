import { generateObject } from "ai";
import { model, MODEL_ID, THINKING } from "./model";
import { requestSchema } from "./schema";
import { SYSTEM_PROMPT } from "./prompt";
import { segmentRecord, segmentsToPrompt, observationText } from "../prontuario/segment";
import { verifyAll } from "../verify-citations";
import { news2FromObservations } from "../news2";
import { ageFrom, fmtDateTime } from "../format";
import type { Claim, PatientRecord, RelevantExam } from "../types";

export async function generateTransferRequest(record: PatientRecord) {
  const segments = segmentRecord(record);
  const news2 = news2FromObservations(record.observations);
  const p = record.patient;

  const prompt = `PACIENTE: ${p.name[0].text}, ${ageFrom(p.birthDate)} anos, ${p.gender === "male" ? "masculino" : "feminino"}
Internado desde ${fmtDateTime(record.admitted_at)} · Leito ${record.bed_label}
Agora: ${fmtDateTime(new Date().toISOString())}
NEWS2 (calculado pelo sistema): ${news2 ? `${news2.score} pontos, risco ${news2.band}, sinais de ${fmtDateTime(news2.measuredAt)}` : "não calculável (sinais vitais incompletos)"}

PRONTUÁRIO (cite os IDs entre colchetes):
${segmentsToPrompt(segments)}`;

  const { object } = await generateObject({
    model,
    schema: requestSchema,
    system: SYSTEM_PROMPT,
    prompt,
    temperature: 0.2,
    providerOptions: { google: { thinkingConfig: { thinkingLevel: THINKING } } },
  });

  // Anti-alucinação: só passa o que tem fonte válida.
  const claims = verifyAll<Claim>(object.summary_claims, segments);
  const short = verifyAll<Claim>(object.short_summary, segments);
  const reason = verifyAll<Claim>([object.reason], segments);

  const obsById = new Map(record.observations.map((o) => [o.id, o]));
  const relevant_exams: RelevantExam[] = object.relevant_exam_ids
    .map((id) => obsById.get(id))
    .filter((o) => o && o.category !== "vital-signs")
    .map((o) => ({ name: o!.code.text, value: observationText(o!).split(": ").slice(1).join(": "), datetime: o!.effectiveDateTime, source_id: o!.id }));

  const rejected = [...claims.rejected, ...short.rejected, ...reason.rejected];
  if (rejected.length) console.warn(`[gerar-pedido] ${rejected.length} afirmação(ões) descartada(s) por fonte inválida`, rejected);

  return {
    reason: reason.valid[0] ?? null,
    specialty: object.specialty,
    bed_type: object.bed_type,
    summary_claims: claims.valid,
    short_summary: short.valid,
    relevant_exams,
    priority: object.priority,
    priority_rationale: object.priority_rationale,
    pending_items: object.pending_items.map((i) => ({ ...i, resolved: false })),
    news2,
    rejected_count: rejected.length,
    ai_model: MODEL_ID,
    ai_raw: object,
  };
}

export type GeneratedDraft = Awaited<ReturnType<typeof generateTransferRequest>>;
