import { notFound } from "next/navigation";
import { getHospitals, getRequest } from "@/lib/queries";
import { segmentRecord } from "@/lib/prontuario/segment";
import { sepsisRisk } from "@/lib/ml/sepsis";
import { RequestBody, RequestHeader, StateInfo } from "@/components/request-parts";
import { DecisionPanel } from "@/components/decision-panel";
import { BackLink } from "@/components/page-head";
import { LiveRefresh } from "@/components/live-refresh";
import { DENIAL_REASONS } from "@/lib/types";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CentralRequestPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("central");
  const { id } = await params;
  const data = await getRequest(id);
  if (!data || data.request.status === "rascunho") notFound();
  const { request: r, patient, events } = data;
  const hospitals = await getHospitals();
  const segments = Object.fromEntries(segmentRecord(patient).map((s) => [s.id, s]));
  const dest = hospitals.find((h) => h.id === r.destination_hospital_id);
  const origin = hospitals.find((h) => h.id === r.origin_hospital_id)?.name;
  const openItems = r.pending_items.filter((p) => !p.resolved);
  const lastQuestion = [...events].reverse().find((e) => e.type === "complemento_pedido")?.message;
  const pendLine = openItems.length
    ? `${openItems.length} ${openItems.length > 1 ? "pendências em aberto" : "pendência em aberto"} · ${openItems.map((p) => p.item).join(", ")}`
    : "Sem pendências em aberto.";

  return (
    <div className="flex flex-col gap-5">
      <LiveRefresh tables={["transfer_requests", "request_events"]} />
      <BackLink href="/central">FILA</BackLink>
      <RequestHeader r={r} patient={patient} origin={origin} />

      {r.status === "enviado" && (
        <DecisionPanel id={r.id} specialty={r.specialty} destinations={hospitals.filter((h) => h.kind === "destino")} pendLine={pendLine} />
      )}
      {r.status === "complemento_solicitado" && (
        <StateInfo kicker="AGUARDANDO SOLICITANTE" title="Complemento pedido ao hospital" sub={lastQuestion} tone="waiting" />
      )}
      {r.status === "aprovado" && (
        <StateInfo kicker="VAGA APROVADA" title={dest?.name ?? "Hospital de destino"} sub={[dest?.city, r.bed_type].filter(Boolean).join(" · ")} tone="accent" />
      )}
      {r.status === "negado" && (
        <StateInfo
          kicker="PEDIDO NEGADO"
          title={DENIAL_REASONS.find((d) => d.code === r.denial_reason_code)?.label ?? "Negado"}
          sub={r.denial_reason_text}
          tone="muted"
        />
      )}

      <RequestBody r={r} segments={segments} events={events} origin={origin} sepsis={sepsisRisk(patient)} />
    </div>
  );
}
