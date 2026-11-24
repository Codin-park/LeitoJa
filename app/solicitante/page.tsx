import Link from "next/link";
import { Search, ChevronRight } from "lucide-react";
import { getHospitals, getPatients, getRequests } from "@/lib/queries";
import { news2FromObservations } from "@/lib/news2";
import { ageFrom, timeAgo } from "@/lib/format";
import { News2Badge, StatusBadge } from "@/components/severity";
import { LiveRefresh } from "@/components/live-refresh";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SolicitantePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser("solicitante");
  const { q = "" } = await searchParams;
  const [patients, hospitals, requests] = await Promise.all([getPatients(), getHospitals(), getRequests()]);
  const myHospital = hospitals.find((x) => x.id === user.hospital_id)?.name;
  const lastReq = new Map<string, (typeof requests)[number]>();
  for (const r of requests) if (!lastReq.has(r.patient_id)) lastReq.set(r.patient_id, r);

  const term = q.trim().toLowerCase();
  const rows = patients
    .filter((p) => {
      if (!term) return true;
      const main = p.conditions.find((c) => c.category === "diagnostico-principal")?.code.text ?? "";
      return `${p.patient.name[0].text} ${main} ${p.bed_label}`.toLowerCase().includes(term);
    })
    .map((p) => ({ p, news2: news2FromObservations(p.observations), req: lastReq.get(p.id) }))
    .sort((a, b) => (b.news2?.score ?? -1) - (a.news2?.score ?? -1));

  const pendingComplement = rows.filter((r) => r.req?.status === "complemento_solicitado");

  return (
    <div>
      <LiveRefresh tables={["transfer_requests"]} />
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Pacientes internados</h1>
        <p className="text-sm text-muted-foreground">{myHospital} · escolha um paciente para ver o prontuário e solicitar vaga.</p>
      </div>

      {pendingComplement.length > 0 && (
        <div className="mt-5 rounded-xl bg-foreground p-4 text-background">
          <p className="text-sm font-medium">A central pediu complemento em {pendingComplement.length} pedido(s).</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {pendingComplement.map(({ p, req }) => (
              <Link key={req!.id} href={`/solicitante/pedidos/${req!.id}`} className="rounded-md bg-background/15 px-2.5 py-1 text-sm hover:bg-background/25">
                {p.patient.name[0].text} →
              </Link>
            ))}
          </div>
        </div>
      )}

      <form className="mt-5 flex flex-col gap-2 sm:flex-row" action="/solicitante">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Buscar por nome, diagnóstico ou leito"
            className="h-10 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
          />
        </label>
        <button className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Filtrar</button>
      </form>

      <div className="mt-4 overflow-hidden rounded-xl border bg-card">
        <div className="hidden grid-cols-[1.6fr_1.6fr_auto_auto_auto] gap-4 border-b bg-surface px-4 py-2 text-xs font-medium text-muted-foreground md:grid">
          <span>Paciente</span>
          <span>Diagnóstico</span>
          <span className="w-24">Gravidade</span>
          <span className="w-40">Pedido de vaga</span>
          <span className="w-4" />
        </div>
        {rows.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">Nenhum paciente encontrado.</p>}
        <ul className="divide-y">
          {rows.map(({ p, news2, req }) => {
            const main = p.conditions.find((c) => c.category === "diagnostico-principal")?.code.text;
            return (
              <li key={p.id}>
                <Link
                  href={`/solicitante/pacientes/${p.id}`}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 px-4 py-3 transition-colors hover:bg-surface md:grid-cols-[1.6fr_1.6fr_auto_auto_auto]"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{p.patient.name[0].text}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {ageFrom(p.patient.birthDate)} anos · Leito {p.bed_label}
                    </div>
                  </div>
                  <div className="col-span-2 row-start-2 truncate text-sm text-muted-foreground md:col-span-1 md:row-start-auto md:text-foreground">
                    {main} <span className="text-xs text-muted-foreground">· internado {timeAgo(p.admitted_at)}</span>
                  </div>
                  <div className="col-start-2 row-start-1 md:col-start-auto md:row-start-auto md:w-24">
                    <News2Badge score={news2?.score ?? null} band={news2?.band ?? null} />
                  </div>
                  <div className="col-span-2 md:col-span-1 md:w-40">{req ? <StatusBadge status={req.status} /> : <span className="text-xs text-muted-foreground">—</span>}</div>
                  <ChevronRight className="hidden size-4 text-muted-foreground md:block" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
