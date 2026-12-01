import { notFound } from "next/navigation";
import { getHospitals, getRequest } from "@/lib/queries";
import { segmentRecord } from "@/lib/prontuario/segment";
import { sepsisRisk } from "@/lib/ml/sepsis";
import { PatientHeader } from "@/components/clinical";
import { RequestEditor } from "@/components/request-editor";
import { RequestBody, RequestHeader, StateInfo } from "@/components/request-parts";
import { ComplementReply } from "@/components/complement-reply";
import { BackLink } from "@/components/page-head";
import { StatusBadge } from "@/components/severity";
import { LiveRefresh } from "@/components/live-refresh";
import { DENIAL_REASONS } from "@/lib/types";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SolicitanteRequestPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("solicitante");
  const { id } = await params;
  const data = await getRequest(id);
  if (!data) notFound();
  const { request: r, patient, events } = data;
  const hospitals = await getHospitals();
  const segments = Object.fromEntries(segmentRecord(patient).map((s) => [s.id, s]));
  const lastQuestion = [...events].reverse().find((e) => e.type === "complemento_pedido")?.message;
  const dest = hospitals.find((h) => h.id === r.destination_hospital_id);
  const origin = hospitals.find((h) => h.id === r.origin_hospital_id)?.name;

  return (
    <div className="flex flex-col gap-5">
      <LiveRefresh tables={["transfer_requests", "request_events"]} />
      <BackLink href={`/solicitante/pacientes/${patient.id}`}>PRONTUÁRIO</BackLink>

      {r.status === "rascunho" ? (
        <>
          <PatientHeader record={patient} hospital={origin} aside={<StatusBadge status="rascunho" size="lg" />} />
          <RequestEditor r={r} segments={segments} sepsis={sepsisRisk(patient)} />
        </>
      ) : (
        <>
          <RequestHeader r={r} patient={patient} origin={origin} />
          {r.status === "complemento_solicitado" && lastQuestion && <ComplementReply id={r.id} question={lastQuestion} />}
          {r.status === "aprovado" && (
            <StateInfo
              kicker="VAGA APROVADA"
              title={dest?.name ?? "Hospital de destino"}
              sub={[dest?.city, r.bed_type].filter(Boolean).join(" · ")}
              tone="accent"
            />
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
        </>
      )}
    </div>
  );
}
