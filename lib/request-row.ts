import type { GeneratedDraft } from "./ai/generate";
import type { PatientRecord, RequestStatus } from "./types";

/** Converte o rascunho gerado pela IA na linha de `transfer_requests` (usado pela rota e pelo seed de demonstração). */
export function requestRow(record: PatientRecord, draft: GeneratedDraft, status: RequestStatus = "rascunho", sent_at: string | null = null) {
  const n = draft.news2;
  return {
    patient_id: record.id,
    origin_hospital_id: record.hospital_id,
    status,
    sent_at,
    reason: draft.reason?.text ?? null,
    reason_source: draft.reason ? { source_id: draft.reason.source_id, quote: draft.reason.quote } : null,
    specialty: draft.specialty,
    bed_type: draft.bed_type,
    summary_claims: draft.summary_claims,
    short_summary: draft.short_summary,
    relevant_exams: draft.relevant_exams,
    vitals_snapshot: n ? { ...n.input, diastolic: n.diastolic, measuredAt: n.measuredAt } : {},
    news2_score: n?.score ?? null,
    news2_breakdown: n ? { params: n.params, anyRed: n.anyRed } : null,
    news2_band: n?.band ?? null,
    priority: draft.priority,
    priority_rationale: draft.priority_rationale,
    pending_items: draft.pending_items,
    ai_model: draft.ai_model,
    ai_raw: { ...draft.ai_raw, rejected_count: draft.rejected_count },
  };
}
