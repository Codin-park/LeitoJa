import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getHospitals, getRequest } from "@/lib/queries";
import { segmentRecord } from "@/lib/prontuario/segment";
import { sepsisRisk } from "@/lib/ml/sepsis";
import { PatientLine } from "@/components/clinical";
import { RequestEditor } from "@/components/request-editor";
import { RequestBody, RequestHeadline } from "@/components/request-parts";
import { ComplementReply } from "@/components/complement-reply";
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

  return (
    <div>
      <LiveRefresh tables={["transfer_requests", "request_events"]} />
      <Link href={`/solicitante/pacientes/${patient.id}`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Prontuário
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PatientLine record={patient} hospital={hospitals.find((h) => h.id === r.origin_hospital_id)?.name} />
        <StatusBadge status={r.status} />
      </div>

      <div className="mt-5 space-y-4">
        {r.status === "rascunho" ? (
          <RequestEditor r={r} segments={segments} sepsis={sepsisRisk(patient)} />
        ) : (
          <>
            {r.status === "complemento_solicitado" && lastQuestion && <ComplementReply id={r.id} question={lastQuestion} />}
            {r.status === "aprovado" && (
              <div className="rounded-xl border bg-card p-4">
                <p className="text-sm text-muted-foreground">Vaga aprovada</p>
                <p className="text-lg font-semibold">{dest?.name ?? "Hospital de destino"}</p>
                <p className="text-sm text-muted-foreground">{dest?.city} · {r.bed_type}</p>
              </div>
            )}
            {r.status === "negado" && (
              <div className="rounded-xl border bg-card p-4">
                <p className="text-sm text-muted-foreground">Pedido negado</p>
                <p className="text-lg font-semibold">{DENIAL_REASONS.find((d) => d.code === r.denial_reason_code)?.label}</p>
                <p className="mt-1 text-sm">{r.denial_reason_text}</p>
              </div>
            )}
            <RequestHeadline r={r} />
            <RequestBody r={r} segments={segments} events={events} sepsis={sepsisRisk(patient)} />
          </>
        )}
      </div>
    </div>
  );
}
