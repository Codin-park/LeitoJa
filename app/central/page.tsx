import Link from "next/link";
import { getHospitals, getPatients, getRequests, sortQueue } from "@/lib/queries";
import { ageFrom } from "@/lib/format";
import { sepsisRisk } from "@/lib/ml/sepsis";
import { QueueList, type QueueItem } from "@/components/queue-list";
import { LiveRefresh } from "@/components/live-refresh";
import { cn } from "@/lib/utils";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const TABS = [
  { key: "fila", label: "Na fila", statuses: ["enviado"] },
  { key: "complemento", label: "Aguardando complemento", statuses: ["complemento_solicitado"] },
  { key: "decididos", label: "Decididos", statuses: ["aprovado", "negado"] },
] as const;

export default async function CentralPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireUser("central");
  const { tab = "fila" } = await searchParams;
  const [requests, patients, hospitals] = await Promise.all([
    getRequests({ statuses: ["enviado", "complemento_solicitado", "aprovado", "negado"] }),
    getPatients(),
    getHospitals(),
  ]);
  const pById = new Map(patients.map((p) => [p.id, p]));
  const hById = new Map(hospitals.map((h) => [h.id, h.name]));
  const counts = Object.fromEntries(TABS.map((t) => [t.key, requests.filter((r) => (t.statuses as readonly string[]).includes(r.status)).length]));
  const current = TABS.find((t) => t.key === tab) ?? TABS[0];

  let rows = requests.filter((r) => (current.statuses as readonly string[]).includes(r.status));
  rows = current.key === "decididos" ? rows.sort((a, b) => (b.decided_at ?? "").localeCompare(a.decided_at ?? "")) : sortQueue(rows);

  const items: QueueItem[] = rows.map((r) => {
    const p = pById.get(r.patient_id)!;
    return {
      id: r.id,
      status: r.status,
      priority: r.priority,
      news2_score: r.news2_score,
      news2_band: r.news2_band,
      sent_at: r.sent_at,
      decided_at: r.decided_at,
      specialty: r.specialty,
      bed_type: r.bed_type,
      short_summary: r.short_summary,
      open_pending: r.pending_items.filter((i) => !i.resolved).length,
      patient_name: p.patient.name[0].text,
      patient_age: ageFrom(p.patient.birthDate),
      origin: hById.get(r.origin_hospital_id) ?? "",
      sepsis_band: sepsisRisk(p)?.band ?? null,
    };
  });

  return (
    <div>
      <LiveRefresh tables={["transfer_requests"]} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Fila de regulação</h1>
          <p className="text-sm text-muted-foreground">Ordenada por prioridade, gravidade (NEWS2) e tempo de espera. Atualiza sozinha.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-foreground/40 opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-foreground/70" />
          </span>
          Ao vivo
        </span>
      </div>

      <nav className="mt-5 flex gap-1 overflow-x-auto border-b">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/central?tab=${t.key}`}
            className={cn(
              "-mb-px flex shrink-0 items-center gap-1.5 border-b-2 border-transparent px-3 py-2 text-sm text-muted-foreground hover:text-foreground",
              current.key === t.key && "border-foreground font-medium text-foreground",
            )}
          >
            {t.label}
            <span className="rounded-full bg-secondary px-1.5 text-xs tabular-nums">{counts[t.key]}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-4">
        <QueueList
          items={items}
          empty={current.key === "fila" ? "Nenhum pedido aguardando. Novos pedidos aparecem aqui automaticamente." : "Nada por aqui."}
        />
      </div>
    </div>
  );
}
