import { requireUser } from "@/lib/auth";
import { db } from "@/lib/supabase/server";
import { PageHead } from "@/components/page-head";
import { AdminUsers, type AdminUserRow } from "@/components/admin-users";
import type { Hospital } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const me = await requireUser("admin");
  // Leitura com a chave secreta: só depois de confirmar que quem pede é administrador.
  const [{ data: list }, { data: hospitals }] = await Promise.all([
    db().auth.admin.listUsers({ perPage: 1000 }),
    db().from("hospitals").select("*").order("name"),
  ]);
  const hs = (hospitals ?? []) as Hospital[];
  const hName = new Map(hs.map((h) => [h.id, h.name]));

  const ORDER = { admin: 0, central: 1, solicitante: 2 } as Record<string, number>;
  const users: AdminUserRow[] = (list?.users ?? [])
    .map((u) => {
      const role = (u.app_metadata?.role as string) ?? "";
      const hid = (u.app_metadata?.hospital_id as string) ?? null;
      const banned = !!u.banned_until && new Date(u.banned_until).getTime() > Date.now();
      return {
        id: u.id,
        name: (u.user_metadata?.name as string) ?? "",
        email: u.email ?? "",
        role,
        hospital: hid ? (hName.get(hid) ?? "—") : null,
        active: !banned,
        lastSignIn: u.last_sign_in_at ?? null,
        isMe: u.id === me.id,
      };
    })
    .sort((a, b) => (ORDER[a.role] ?? 9) - (ORDER[b.role] ?? 9) || a.email.localeCompare(b.email));

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Usuários"
        sub={`${users.filter((u) => u.active).length} ativos · acesso concedido pela secretaria de saúde, sem cadastro aberto`}
      />
      <AdminUsers users={users} hospitals={hs.filter((h) => h.kind === "solicitante").map((h) => ({ id: h.id, name: h.name }))} />
    </div>
  );
}
