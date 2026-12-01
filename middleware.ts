import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

type Role = "solicitante" | "central" | "admin";

/** Quem pode abrir cada área. */
const AREA: Record<string, Role[]> = {
  "/solicitante": ["solicitante"],
  "/central": ["central"],
  "/painel": ["solicitante", "central"],
  "/admin": ["admin"],
};

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const supa = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supa.auth.getUser();
  const raw = data.user?.app_metadata?.role as string | undefined;
  const role = raw === "solicitante" || raw === "central" || raw === "admin" ? raw : undefined;
  const path = req.nextUrl.pathname;
  const home = role === "central" ? "/central" : role === "admin" ? "/admin" : "/solicitante";
  const go = (to: string) => {
    const r = NextResponse.redirect(new URL(to, req.url));
    res.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };

  if (path === "/") return res; // página pública do projeto
  if (path === "/login") return role ? go(home) : res;
  if (!role) return path.startsWith("/api/") ? NextResponse.json({ error: "Não autenticado" }, { status: 401 }) : go("/login");

  const area = Object.keys(AREA).find((p) => path === p || path.startsWith(p + "/"));
  if (area && !AREA[area].includes(role)) return go(home);
  if (path.startsWith("/api/gerar-pedido") && role !== "solicitante") return NextResponse.json({ error: "Sem permissão" }, { status: 403 });

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|ico)$).*)"],
};
