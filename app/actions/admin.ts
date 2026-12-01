"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase/server";
import { assertRole } from "@/lib/auth";
import type { ActionResult } from "./pedidos";

/** Só o administrador chega aqui; as operações usam a chave secreta do Supabase depois dessa checagem. */
async function guard(fn: () => Promise<void>): Promise<ActionResult> {
  try {
    await assertRole("admin");
    await fn();
    revalidatePath("/admin");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Erro inesperado. Tente novamente." };
  }
}

export type NewUser = { name: string; email: string; role: "solicitante" | "central"; hospital_id: string; password: string };

export async function createUser(u: NewUser) {
  return guard(async () => {
    const email = u.email.trim().toLowerCase();
    if (!u.name.trim()) throw new Error("Informe o nome.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("E-mail inválido.");
    if (u.role !== "solicitante" && u.role !== "central") throw new Error("Escolha o perfil.");
    if (u.role === "solicitante" && !u.hospital_id) throw new Error("Escolha o hospital do solicitante.");
    if (u.password.length < 8) throw new Error("A senha inicial precisa ter pelo menos 8 caracteres.");

    if (u.role === "solicitante") {
      const { data: h } = await db().from("hospitals").select("id").eq("id", u.hospital_id).eq("kind", "solicitante").maybeSingle();
      if (!h) throw new Error("Hospital inválido.");
    }

    const app_metadata = u.role === "central" ? { role: "central" } : { role: "solicitante", hospital_id: u.hospital_id };
    const { error } = await db().auth.admin.createUser({
      email,
      password: u.password,
      email_confirm: true,
      app_metadata,
      user_metadata: { name: u.name.trim() },
    });
    if (error) throw new Error(/already|registered|exists/i.test(error.message) ? "Já existe uma conta com esse e-mail." : error.message);
  });
}

export async function setUserActive(id: string, active: boolean) {
  return guard(async () => {
    const me = await assertRole("admin");
    if (me.id === id) throw new Error("Você não pode desativar a própria conta.");
    const { data } = await db().auth.admin.getUserById(id);
    if (data.user?.app_metadata?.role === "admin") throw new Error("Contas de administrador não podem ser desativadas por aqui.");
    // "Desativar" = bloquear o login (ban). Reativar remove o bloqueio.
    const { error } = await db().auth.admin.updateUserById(id, { ban_duration: active ? "none" : "876000h" });
    if (error) throw new Error(error.message);
  });
}
