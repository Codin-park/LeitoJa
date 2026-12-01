import "server-only";
import { redirect } from "next/navigation";
import { userDb } from "./supabase/server";

export type Role = "solicitante" | "central" | "admin";

/** Página inicial de cada perfil. */
export const homeFor = (role: Role) => (role === "central" ? "/central" : role === "admin" ? "/admin" : "/solicitante");
export type SessionUser = { id: string; email: string; name: string; role: Role; hospital_id: string | null };

export async function getUser(): Promise<SessionUser | null> {
  const supa = await userDb();
  const { data } = await supa.auth.getUser();
  const u = data.user;
  if (!u) return null;
  const role = u.app_metadata?.role as Role | undefined;
  if (role !== "solicitante" && role !== "central" && role !== "admin") return null;
  return {
    id: u.id,
    email: u.email ?? "",
    name: (u.user_metadata?.name as string) ?? u.email ?? "",
    role,
    hospital_id: (u.app_metadata?.hospital_id as string) ?? null,
  };
}

/** Garante um usuário logado (e, se informado, com o perfil certo). */
export async function requireUser(role?: Role): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/login");
  if (role && user.role !== role) redirect(homeFor(user.role));
  return user;
}

/** Versão para Server Actions / rotas: lança erro em vez de redirecionar. */
export async function assertRole(role: Role): Promise<SessionUser> {
  const user = await getUser();
  if (!user) throw new Error("Sessão expirada. Entre novamente.");
  if (user.role !== role) throw new Error("Seu perfil não tem permissão para esta ação.");
  return user;
}
