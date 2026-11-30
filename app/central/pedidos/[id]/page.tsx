import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getHospitals, getRequest } from "@/lib/queries";
import { segmentRecord } from "@/lib/prontuario/segment";
import { sepsisRisk } from "@/lib/ml/sepsis";
import { PatientLine } from "@/components/clinical";
import { RequestBody, RequestHeadline } from "@/components/request-parts";
import { DecisionPanel } from "@/components/decision-panel";
import { StatusBadge } from "@/components/severity";
import { LiveRefresh } from "@/components/live-refresh";
import { TimeAgo } from "@/components/time-ago";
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

  return (
    <div>
      <LiveRefresh tables={["transfer_requests", "request_events"]} />
      <Link href="/central" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Fila
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PatientLine record={patient} hospital={hospitals.find((h) => h.id === r.origin_hospital_id)?.name} />
        <div className="flex flex-col items-end gap-1">
          <StatusBadge status={r.status} />
          {r.sent_at && r.status === "enviado" && (
            <span className="text-xs text-muted-foreground">
              Enviado <TimeAgo iso={r.sent_at} />
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-4">
        <RequestHeadline r={r} />
        {r.status === "enviado" && (
          <div className="rounded-xl border bg-card p-3 sm:max-w-xl">
            <DecisionPanel id={r.id} specialty={r.specialty} destinations={hospitals.filter((h) => h.kind === "destino")} />
          </div>
        )}
        {r.status === "complemento_solicitado" && (
          <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">Aguardando resposta do hospital solicitante.</p>
        )}
        {r.status === "aprovado" && (
          <p className="rounded-xl border bg-card p-4 text-sm">
            Aprovado para <span className="font-semibold">{dest?.name}</span>.
          </p>
        )}
        {r.status === "negado" && (
          <p className="rounded-xl border bg-card p-4 text-sm">
            Negado: <span className="font-semibold">{DENIAL_REASONS.find((d) => d.code === r.denial_reason_code)?.label}</span> — {r.denial_reason_text}
          </p>
        )}
        <RequestBody r={r} segments={segments} events={events} sepsis={sepsisRisk(patient)} />
      </div>
    </div>
  );
}
