import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getHospitals, getPatient, getRequests } from "@/lib/queries";
import { news2FromObservations } from "@/lib/news2";
import { segmentRecord } from "@/lib/prontuario/segment";
import { News2Panel, Panel, PatientLine, SectionTitle } from "@/components/clinical";
import { RecordTabs } from "@/components/record-tabs";
import { GenerateButton } from "@/components/generate-button";
import { StatusBadge } from "@/components/severity";
import { timeAgo } from "@/lib/format";
import { sepsisRisk } from "@/lib/ml/sepsis";
import { SepsisPanel } from "@/components/sepsis-panel";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function PatientPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("solicitante");
  const { id } = await params;
  const record = await getPatient(id);
  if (!record) notFound();
  const [hospitals, requests] = await Promise.all([getHospitals(), getRequests({ patient_id: id })]);
  const news2 = news2FromObservations(record.observations);
  const segments = Object.fromEntries(segmentRecord(record).map((s) => [s.id, s]));
  const open = requests.find((r) => ["rascunho", "enviado", "complemento_solicitado"].includes(r.status));

  return (
    <div>
      <Link href="/solicitante" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Pacientes
      </Link>
      <PatientLine record={record} hospital={hospitals.find((h) => h.id === record.hospital_id)?.name} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="order-2 min-w-0 lg:order-1">
          <SectionTitle>Prontuário</SectionTitle>
          <RecordTabs record={record} />
        </div>

        <aside className="order-1 space-y-4 lg:order-2">
          <Panel>
            {open ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Pedido de vaga</span>
                  <StatusBadge status={open.status} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {open.status === "rascunho" ? "Rascunho gerado" : "Enviado"} {timeAgo(open.sent_at ?? open.created_at)}.
                </p>
                <Link
                  href={`/solicitante/pedidos/${open.id}`}
                  className="flex h-10 items-center justify-center rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/85"
                >
                  {open.status === "rascunho" ? "Revisar e enviar" : open.status === "complemento_solicitado" ? "Responder a central" : "Ver pedido"}
                </Link>
              </div>
            ) : (
              <GenerateButton patientId={record.id} />
            )}
          </Panel>

          <Panel>
            <SectionTitle>Gravidade agora</SectionTitle>
            <News2Panel score={news2?.score ?? null} band={news2?.band ?? null} params={news2?.params ?? []} measuredAt={news2?.measuredAt} segments={segments} />
          </Panel>

          <Panel>
            <SectionTitle>Risco de sepse</SectionTitle>
            <SepsisPanel risk={sepsisRisk(record)} />
          </Panel>

          {requests.filter((r) => r.status === "aprovado" || r.status === "negado").length > 0 && (
            <Panel>
              <SectionTitle>Pedidos anteriores</SectionTitle>
              <ul className="space-y-1.5 text-sm">
                {requests
                  .filter((r) => r.status === "aprovado" || r.status === "negado")
                  .map((r) => (
                    <li key={r.id}>
                      <Link href={`/solicitante/pedidos/${r.id}`} className="flex items-center justify-between gap-2 hover:underline">
                        <span>{r.specialty}</span>
                        <StatusBadge status={r.status} />
                      </Link>
                    </li>
                  ))}
              </ul>
            </Panel>
          )}
        </aside>
      </div>
    </div>
  );
}
