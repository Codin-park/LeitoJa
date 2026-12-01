import { getHospitals, getPatients, getRequests, sortQueue } from "@/lib/queries";
import { ageFrom, pad2 } from "@/lib/format";
import { sepsisRisk } from "@/lib/ml/sepsis";
import { QueueList, type QueueItem } from "@/components/queue-list";
import { LiveRefresh } from "@/components/live-refresh";
import { PageHead, SegmentLink, Segmented } from "@/components/page-head";
import { requireUser } from "@/lib/auth";
import type { News2Param } from "@/lib/news2";

export const dynamic = "force-dynamic";

const TABS = [
  { key: "fila", label: "NA FILA", statuses: ["enviado"] },
  { key: "complemento", label: "COMPLEMENTO", statuses: ["complemento_solicitado"] },
  { key: "decididos", label: "DECIDIDOS", statuses: ["aprovado", "negado"] },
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

  let rows = requests.filter((r) => (current.statuses as readonly string[]).includes(r.status) && pById.has(r.patient_id));
  rows = current.key === "decididos" ? rows.sort((a, b) => (b.decided_at ?? "").localeCompare(a.decided_at ?? "")) : sortQueue(rows);

  const items: QueueItem[] = rows.map((r) => {
    const p = pById.get(r.patient_id)!;
    return {
      id: r.id,
      status: r.status,
      priority: r.priority,
      news2_score: r.news2_score,
      news2_band: r.news2_band,
      params: (r.news2_breakdown as { params?: News2Param[] } | null)?.params ?? [],
      sent_at: r.sent_at,
      decided_at: r.status === "aprovado" || r.status === "negado" ? r.decided_at : null,
      specialty: r.specialty,
      bed_type: r.bed_type,
      line: r.short_summary[0]?.text ?? r.reason ?? "",
      open_pending: r.pending_items.filter((i) => !i.resolved).length,
      patient_name: p.patient.name[0].text,
      patient_age: ageFrom(p.patient.birthDate),
      patient_sex: p.patient.gender === "female" ? "F" : "M",
      origin: hById.get(r.origin_hospital_id) ?? "",
      sepsis_band: sepsisRisk(p)?.band ?? null,
    };
  });

  return (
    <div className="flex flex-col gap-5">
      <LiveRefresh tables={["transfer_requests"]} />
      <PageHead
        title="Fila de regulação"
        sub="ordenação: prioridade › NEWS2 › espera · atualiza sozinha"
        aside={
          <Segmented>
            {TABS.map((t) => (
              <SegmentLink key={t.key} href={`/central?tab=${t.key}`} active={current.key === t.key}>
                {t.label} {pad2(counts[t.key])}
              </SegmentLink>
            ))}
          </Segmented>
        }
      />
      <QueueList
        items={items}
        empty={
          current.key === "fila"
            ? { title: "NENHUM PEDIDO AGUARDANDO", sub: "Novos pedidos aparecem aqui sozinhos, sem recarregar a página." }
            : { title: "NADA POR AQUI", sub: "Nenhum pedido nesta aba." }
        }
      />
    </div>
  );
}
