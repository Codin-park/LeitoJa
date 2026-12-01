"use server";

import { redirect } from "next/navigation";
import { userDb } from "@/lib/supabase/server";

export type LoginState = { error?: string; email?: string };

export async function signIn(_: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Informe e-mail e senha.", email };

  const supa = await userDb();
  const { data, error } = await supa.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "E-mail ou senha incorretos.", email };

  const role = data.user.app_metadata?.role;
  if (role !== "solicitante" && role !== "central" && role !== "admin") {
    await supa.auth.signOut();
    return { error: "Esta conta não tem perfil de acesso ao LeitoJá.", email };
  }
  redirect(role === "central" ? "/central" : role === "admin" ? "/admin" : "/solicitante");
}

export async function signOut() {
  const supa = await userDb();
  await supa.auth.signOut();
  redirect("/login");
}
