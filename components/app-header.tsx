import Link from "next/link";
import { LogOut } from "lucide-react";
import { getUser } from "@/lib/auth";
import { getHospitals } from "@/lib/queries";
import { signOut } from "@/app/actions/auth";
import { NavLink } from "./nav-link";

export async function AppHeader() {
  const user = await getUser();
  const hospital = user?.hospital_id ? (await getHospitals()).find((h) => h.id === user.hospital_id)?.name : null;
  const profile = user ? (user.role === "central" ? "Central de Regulação" : hospital ?? "Hospital solicitante") : null;

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
              <path d="M3 18v-7m0 3h18m0 4v-5a3 3 0 0 0-3-3h-7v6" />
              <circle cx="7" cy="10" r="1.6" />
            </svg>
          </span>
          <span className="hidden sm:inline">LeitoJá</span>
        </Link>
        {user && (
          <>
            <span className="hidden max-w-56 truncate rounded-md bg-secondary px-2 py-1 text-xs font-medium text-muted-foreground md:inline">
              {profile}
            </span>
            <nav className="ml-auto flex items-center gap-1 text-sm">
              <NavLink href={user.role === "central" ? "/central" : "/solicitante"}>{user.role === "central" ? "Fila" : "Pacientes"}</NavLink>
              <NavLink href="/painel">Painel</NavLink>
              <form action={signOut}>
                <button
                  className="ml-1 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  title={`${user.email} · Sair`}
                >
                  <LogOut className="size-4" />
                  <span className="hidden sm:inline">Sair</span>
                </button>
              </form>
            </nav>
          </>
        )}
      </div>
    </header>
  );
}
