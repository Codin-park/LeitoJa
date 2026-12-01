import Link from "next/link";
import { LogOut } from "lucide-react";
import { getUser, homeFor } from "@/lib/auth";
import { getHospitals, getPatients, getRequests } from "@/lib/queries";
import { signOut } from "@/app/actions/auth";
import { hhmm, minutesBetween, pad2 } from "@/lib/format";
import { NavLink } from "./nav-link";
import { Clock, LiveDot, ThemeToggle } from "./live-indicator";
import { cn } from "@/lib/utils";

/** Sigla curta do hospital: "Hospital Municipal São José" → "HMSJ". */
function acronym(name: string) {
  return name
    .split(/\s+/)
    .filter((w) => w.length > 2 || /^[A-Z]/.test(w))
    .filter((w) => !["de", "do", "da", "dos", "das"].includes(w.toLowerCase()))
    .map((w) => w[0].toUpperCase())
    .join("")
    .slice(0, 5);
}

function initials(name: string) {
  const parts = name.replace(/\(.*?\)/g, "").replace(/^(dr|dra)\.?\s+/i, "").trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "··";
}

type Counter = { k: string; v: string; cls?: string };

async function countersFor(role: "central" | "solicitante" | "admin"): Promise<Counter[]> {
  if (role === "admin") return [];
  try {
    if (role === "central") {
      const reqs = await getRequests({ statuses: ["enviado", "complemento_solicitado"] });
      const fila = reqs.filter((r) => r.status === "enviado");
      const waits = fila.filter((r) => r.sent_at).map((r) => minutesBetween(r.sent_at!));
      const avg = waits.length ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length) : 0;
      return [
        { k: "FILA", v: pad2(fila.length) },
        { k: "P1", v: pad2(fila.filter((r) => r.priority === "P1").length), cls: "text-sev-alto" },
        { k: "COMPL.", v: pad2(reqs.length - fila.length) },
        { k: "ESPERA MÉD.", v: hhmm(avg) },
      ];
    }
    const [patients, reqs] = await Promise.all([getPatients(), getRequests({ statuses: ["rascunho", "enviado", "complemento_solicitado"] })]);
    const compl = reqs.filter((r) => r.status === "complemento_solicitado").length;
    return [
      { k: "INTERNADOS", v: pad2(patients.length) },
      { k: "PEDIDOS ABERTOS", v: pad2(reqs.length) },
      { k: "COMPL.", v: pad2(compl), cls: compl ? "text-primary" : undefined },
    ];
  } catch {
    return [];
  }
}

export async function AppHeader() {
  const user = await getUser();
  if (!user) return null;
  const isCentral = user.role === "central";
  const isAdmin = user.role === "admin";
  const [hospitals, counters] = await Promise.all([getHospitals().catch(() => []), countersFor(user.role)]);
  const hospital = user.hospital_id ? hospitals.find((h) => h.id === user.hospital_id)?.name : null;
  const profile = isAdmin ? "ADMIN" : isCentral ? "CENTRAL" : hospital ? acronym(hospital) : "HOSPITAL";

  return (
    <header className="sticky top-0 z-40 flex h-14 min-w-0 items-center gap-2.5 border-b bg-background px-3 font-mono text-xs tracking-[0.08em] whitespace-nowrap min-[720px]:gap-5 min-[720px]:px-5">
      <Link href={homeFor(user.role)} className="shrink-0 hover:no-underline" title={isCentral ? "Central de Regulação" : (hospital ?? undefined)}>
        <span className="font-semibold">LEITOJÁ</span>
        <span className="hidden text-muted-foreground min-[720px]:inline"> / {profile}</span>
      </Link>
      <nav className="flex h-full shrink-0 gap-1">
        {isAdmin ? (
          <NavLink href="/admin">USUÁRIOS</NavLink>
        ) : (
          <>
            <NavLink href={isCentral ? "/central" : "/solicitante"}>{isCentral ? "FILA" : "PACIENTES"}</NavLink>
            <NavLink href="/painel">PAINEL</NavLink>
          </>
        )}
      </nav>
      <span className="ml-auto" />
      <div className="hidden min-w-0 shrink overflow-hidden text-muted-foreground min-[1080px]:flex min-[1080px]:gap-[22px]">
        {counters.map((c) => (
          <span key={c.k}>
            {c.k} <span className={cn("text-foreground", c.cls)}>{c.v}</span>
          </span>
        ))}
      </div>
      <span className="hidden shrink-0 items-center gap-2 border-l pl-[18px] min-[720px]:flex">
        <LiveDot />
        <Clock />
      </span>
      <div className="flex shrink-0 items-center gap-1">
        <ThemeToggle />
        <span
          title={user.email}
          className="hidden size-[30px] place-items-center rounded-full border bg-panel2 text-[11px] tracking-normal min-[720px]:grid"
        >
          {initials(user.name)}
        </span>
        <form action={signOut}>
          <button
            title="Sair"
            aria-label="Sair"
            className="grid size-[30px] place-items-center rounded-md text-muted-foreground transition-colors hover:bg-panel2 hover:text-foreground"
          >
            <LogOut className="size-[15px]" strokeWidth={1.8} />
          </button>
        </form>
      </div>
    </header>
  );
}
