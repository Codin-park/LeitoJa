import { NextResponse } from "next/server";
import { db, userDb } from "@/lib/supabase/server";
import { getUser } from "@/lib/auth";
import { generateTransferRequest } from "@/lib/ai/generate";
import type { PatientRecord } from "@/lib/types";

export const maxDuration = 120;

export async function POST(req: Request) {
  const { patient_id } = (await req.json()) as { patient_id?: string };
  if (!patient_id) return NextResponse.json({ error: "patient_id obrigatório" }, { status: 400 });

  const user = await getUser();
  if (user?.role !== "solicitante") return NextResponse.json({ error: "Sem permissão" }, { status: 403 });

  // Leitura com a sessão do usuário: só encontra pacientes do próprio hospital.
  const { data: record, error } = await (await userDb()).from("patients").select("*").eq("id", patient_id).single<PatientRecord>();
  if (error || !record) return NextResponse.json({ error: "Paciente não encontrado" }, { status: 404 });

  let draft;
  try {
    draft = await generateTransferRequest(record);
  } catch (e) {
    console.error("[gerar-pedido] falha na IA", e);
    return NextResponse.json({ error: "A IA não conseguiu gerar o pedido. Tente novamente." }, { status: 502 });
  }

  const supa = db();
  const n = draft.news2;
  const { data: created, error: insErr } = await supa
    .from("transfer_requests")
    .insert({
      patient_id: record.id,
      origin_hospital_id: record.hospital_id,
      status: "rascunho",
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
    })
    .select("id")
    .single();
  if (insErr) return NextResponse.json({ error: insErr.message }, { status: 500 });

  await supa.from("request_events").insert({ request_id: created.id, type: "criado", actor: "solicitante", message: null });
  return NextResponse.json({ id: created.id, rejected_count: draft.rejected_count });
}
