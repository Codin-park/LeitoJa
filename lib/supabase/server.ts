import "server-only";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

const URL = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;

/** Cliente com permissão total (service role). Só para ESCRITAS já autorizadas no servidor. */
export function db() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !key) throw new Error("Supabase não configurado (.env.local)");
  return createClient(URL(), key, { auth: { persistSession: false } });
}

/** Cliente com a sessão do usuário logado — as LEITURAS passam pelas regras (RLS) de cada perfil. */
export async function userDb() {
  const store = await cookies();
  return createServerClient(URL(), process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Chamado de um Server Component: o middleware já renova a sessão.
        }
      },
    },
  });
}
