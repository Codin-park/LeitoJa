/**
 * Contas de TESTE do LeitoJá (dados fictícios).
 * Uso isolado: npm run seed:users  (não apaga nada; só cria/atualiza as contas)
 */
import { config } from "dotenv";
config({ path: ".env.local" });
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { pathToFileURL } from "node:url";

export const DEMO_USERS = [
  { email: "solicitante@leitoja.test", password: "LeitoJa-demo-2026", name: "Dr. Solicitante (teste)", role: "solicitante" as const },
  { email: "central@leitoja.test", password: "LeitoJa-demo-2026", name: "Regulação (teste)", role: "central" as const },
  { email: "admin@leitoja.test", password: "LeitoJa-demo-2026", name: "Secretaria de Saúde (teste)", role: "admin" as const },
];

// O solicitante de teste fica ligado a este hospital fictício.
const SOLICITANTE_HOSPITAL = "Santa Casa de Rio Claro do Sul";

export async function upsertDemoUsers(db: SupabaseClient) {
  const { data: h, error: hErr } = await db.from("hospitals").select("id,name").eq("name", SOLICITANTE_HOSPITAL).single();
  if (hErr || !h) throw new Error(`Hospital "${SOLICITANTE_HOSPITAL}" não encontrado — rode npm run seed primeiro.`);

  const { data: list, error: lErr } = await db.auth.admin.listUsers({ perPage: 1000 });
  if (lErr) throw lErr;
  for (const u of DEMO_USERS) {
    const app_metadata = u.role === "solicitante" ? { role: "solicitante", hospital_id: h.id } : { role: u.role };
    const existing = list.users.find((x) => x.email === u.email);
    const { error } = existing
      ? await db.auth.admin.updateUserById(existing.id, { password: u.password, app_metadata, user_metadata: { name: u.name } })
      : await db.auth.admin.createUser({ email: u.email, password: u.password, email_confirm: true, app_metadata, user_metadata: { name: u.name } });
    if (error) throw error;
  }
  console.log(`✔ Contas de teste prontas (solicitante → ${h.name}). Credenciais em scripts/demo-users.ts`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  upsertDemoUsers(db).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
