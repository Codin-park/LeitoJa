"use server";

import { revalidatePath } from "next/cache";
import { db, userDb } from "@/lib/supabase/server";
import { assertRole, type Role } from "@/lib/auth";
import { DENIAL_REASONS, type Claim, type PendingItem, type Priority } from "@/lib/types";

type DraftEdit = {
  reason: string;
  specialty: string;
  bed_type: string;
  priority: Priority;
  summary_claims: Claim[];
  pending_items: PendingItem[];
};

/** Confere o perfil e se o pedido é visível para o usuário (as regras do banco filtram por hospital/perfil). */
async function authorize(id: string, role: Role) {
  await assertRole(role);
  const { data } = await (await userDb()).from("transfer_requests").select("id").eq("id", id).maybeSingle();
  if (!data) throw new Error("Pedido não encontrado para o seu perfil.");
}

async function logEvent(request_id: string, type: string, actor: "solicitante" | "central", message: string | null = null) {
  const { error } = await db().from("request_events").insert({ request_id, type, actor, message });
  if (error) throw new Error(error.message);
}

export async function sendRequest(id: string, edit: DraftEdit) {
  await authorize(id, "solicitante");
  if (!edit.reason.trim()) throw new Error("Informe o motivo da transferência.");
  const { error } = await db()
    .from("transfer_requests")
    .update({ ...edit, status: "enviado", sent_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "rascunho");
  if (error) throw new Error(error.message);
  await logEvent(id, "enviado", "solicitante");
  revalidatePath("/", "layout");
}

export async function discardDraft(id: string) {
  await authorize(id, "solicitante");
  const { error } = await db().from("transfer_requests").delete().eq("id", id).eq("status", "rascunho");
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

export async function answerComplement(id: string, answer: string) {
  await authorize(id, "solicitante");
  if (!answer.trim()) throw new Error("Escreva a resposta.");
  const { error } = await db().from("transfer_requests").update({ status: "enviado" }).eq("id", id).eq("status", "complemento_solicitado");
  if (error) throw new Error(error.message);
  await logEvent(id, "complemento_respondido", "solicitante", answer.trim());
  revalidatePath("/", "layout");
}

export async function approveRequest(id: string, destination_hospital_id: string) {
  await authorize(id, "central");
  if (!destination_hospital_id) throw new Error("Escolha o hospital de destino.");
  const { error } = await db()
    .from("transfer_requests")
    .update({ status: "aprovado", destination_hospital_id, decided_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "enviado");
  if (error) throw new Error(error.message);
  await logEvent(id, "aprovado", "central");
  revalidatePath("/", "layout");
}

export async function denyRequest(id: string, code: string, text: string) {
  await authorize(id, "central");
  if (!DENIAL_REASONS.some((r) => r.code === code)) throw new Error("Escolha o motivo da negativa.");
  if (!text.trim()) throw new Error("Descreva o motivo da negativa.");
  const { error } = await db()
    .from("transfer_requests")
    .update({ status: "negado", denial_reason_code: code, denial_reason_text: text.trim(), decided_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "enviado");
  if (error) throw new Error(error.message);
  await logEvent(id, "negado", "central", text.trim());
  revalidatePath("/", "layout");
}

export async function requestComplement(id: string, question: string) {
  await authorize(id, "central");
  if (!question.trim()) throw new Error("Escreva a pergunta para o solicitante.");
  const { error } = await db().from("transfer_requests").update({ status: "complemento_solicitado" }).eq("id", id).eq("status", "enviado");
  if (error) throw new Error(error.message);
  await logEvent(id, "complemento_pedido", "central", question.trim());
  revalidatePath("/", "layout");
}
