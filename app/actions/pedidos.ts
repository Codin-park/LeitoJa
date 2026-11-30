"use server";

import { revalidatePath } from "next/cache";
import { db, userDb } from "@/lib/supabase/server";
import { assertRole, type Role } from "@/lib/auth";
import { DENIAL_REASONS, type Claim, type PendingItem, type Priority, type RequestStatus } from "@/lib/types";

type DraftEdit = {
  reason: string;
  specialty: string;
  bed_type: string;
  priority: Priority;
  summary_claims: Claim[];
  pending_items: PendingItem[];
};

/**
 * Resultado das ações. Erros esperados voltam como dado (não como exceção),
 * porque em produção o Next.js esconde a mensagem de erros lançados em Server Actions.
 */
export type ActionResult = { ok: true } | { ok: false; error: string };

async function run(fn: () => Promise<void>): Promise<ActionResult> {
  try {
    await fn();
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Erro inesperado. Tente novamente." };
  }
}

/** Confere o perfil e se o pedido é visível para o usuário (as regras do banco filtram por hospital/perfil). */
async function authorize(id: string, role: Role) {
  await assertRole(role);
  const { data } = await (await userDb()).from("transfer_requests").select("id").eq("id", id).maybeSingle();
  if (!data) throw new Error("Pedido não encontrado para o seu perfil.");
}

/**
 * Muda o status SÓ se o pedido ainda estiver em `from`. O banco garante que, em duas ações simultâneas,
 * apenas uma altera a linha; a outra recebe zero linhas de volta e para aqui, sem gravar evento.
 */
async function transition(id: string, from: RequestStatus, patch: Record<string, unknown>, staleMessage: string) {
  const { data, error } = await db().from("transfer_requests").update(patch).eq("id", id).eq("status", from).select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error(staleMessage);
}

async function logEvent(request_id: string, type: string, actor: "solicitante" | "central", message: string | null = null) {
  const { error } = await db().from("request_events").insert({ request_id, type, actor, message });
  if (error) throw new Error(error.message);
}

const DECIDED_ALREADY = "Outro regulador já tratou este pedido. A tela vai mostrar a decisão que valeu.";

export async function sendRequest(id: string, edit: DraftEdit) {
  return run(async () => {
    await authorize(id, "solicitante");
    if (!edit.reason.trim()) throw new Error("Informe o motivo da transferência.");
    await transition(id, "rascunho", { ...edit, status: "enviado", sent_at: new Date().toISOString() }, "Este rascunho já foi enviado ou descartado.");
    await logEvent(id, "enviado", "solicitante");
  });
}

export async function discardDraft(id: string) {
  return run(async () => {
    await authorize(id, "solicitante");
    const { data, error } = await db().from("transfer_requests").delete().eq("id", id).eq("status", "rascunho").select("id");
    if (error) throw new Error(error.message);
    if (!data?.length) throw new Error("Este rascunho já foi enviado ou descartado.");
  });
}

export async function answerComplement(id: string, answer: string) {
  return run(async () => {
    await authorize(id, "solicitante");
    if (!answer.trim()) throw new Error("Escreva a resposta.");
    await transition(id, "complemento_solicitado", { status: "enviado" }, "Este pedido não está mais aguardando complemento.");
    await logEvent(id, "complemento_respondido", "solicitante", answer.trim());
  });
}

export async function approveRequest(id: string, destination_hospital_id: string) {
  return run(async () => {
    await authorize(id, "central");
    if (!destination_hospital_id) throw new Error("Escolha o hospital de destino.");
    await transition(id, "enviado", { status: "aprovado", destination_hospital_id, decided_at: new Date().toISOString() }, DECIDED_ALREADY);
    await logEvent(id, "aprovado", "central");
  });
}

export async function denyRequest(id: string, code: string, text: string) {
  return run(async () => {
    await authorize(id, "central");
    if (!DENIAL_REASONS.some((r) => r.code === code)) throw new Error("Escolha o motivo da negativa.");
    if (!text.trim()) throw new Error("Descreva o motivo da negativa.");
    await transition(
      id,
      "enviado",
      { status: "negado", denial_reason_code: code, denial_reason_text: text.trim(), decided_at: new Date().toISOString() },
      DECIDED_ALREADY,
    );
    await logEvent(id, "negado", "central", text.trim());
  });
}

export async function requestComplement(id: string, question: string) {
  return run(async () => {
    await authorize(id, "central");
    if (!question.trim()) throw new Error("Escreva a pergunta para o solicitante.");
    await transition(id, "enviado", { status: "complemento_solicitado" }, DECIDED_ALREADY);
    await logEvent(id, "complemento_pedido", "central", question.trim());
  });
}
