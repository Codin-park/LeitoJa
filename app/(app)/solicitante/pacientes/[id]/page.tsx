import Link from "next/link";
import { notFound } from "next/navigation";
import { getHospitals, getPatient, getRequests } from "@/lib/queries";
import { news2FromObservations } from "@/lib/news2";
import { PatientHeader } from "@/components/clinical";
import { RecordTabs } from "@/components/record-tabs";
import { RequestCard } from "@/components/generate-button";
import { News2Card } from "@/components/monitor";
import { SepsisCard } from "@/components/sepsis-panel";
import { sepsisRisk } from "@/lib/ml/sepsis";
import { BackLink } from "@/components/page-head";
import { StatusBadge } from "@/components/severity";
import { LiveRefresh } from "@/components/live-refresh";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function PatientPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("solicitante");
  const { id } = await params;
  const record = await getPatient(id);
  if (!record) notFound();
  const [hospitals, requests] = await Promise.all([getHospitals(), getRequests({ patient_id: id })]);
  const news2 = news2FromObservations(record.observations);
  const open = requests.find((r) => ["rascunho", "enviado", "complemento_solicitado"].includes(r.status));
  const previous = requests.filter((r) => r.status === "aprovado" || r.status === "negado");

  return (
    <div className="flex flex-col gap-6">
      <LiveRefresh tables={["transfer_requests"]} />
      <BackLink href="/solicitante">PACIENTES</BackLink>
      <PatientHeader record={record} hospital={hospitals.find((h) => h.id === record.hospital_id)?.name} />

      <div className="grid items-start gap-5 min-[1080px]:grid-cols-[minmax(0,1fr)_360px]">
        <div className="order-2 min-w-0 min-[1080px]:order-1">
          <RecordTabs record={record} latest={news2 ? { params: news2.params, measuredAt: news2.measuredAt } : null} />
        </div>

        <aside className="order-1 flex flex-col gap-3 min-[1080px]:order-2">
          <RequestCard
            patientId={record.id}
            open={open ? { id: open.id, status: open.status, since: open.sent_at ?? open.created_at } : null}
          />
          <News2Card
            title="GRAVIDADE AGORA"
            score={news2?.score ?? null}
            band={news2?.band ?? null}
            params={news2?.params ?? []}
            measuredAt={news2?.measuredAt}
            showNews2Label
          />
          <SepsisCard risk={sepsisRisk(record)} />
          {previous.length > 0 && (
            <div className="flex flex-col gap-2 rounded-[10px] border bg-card p-[18px]">
              <span className="label-mono">Pedidos anteriores</span>
              {previous.map((r) => (
                <Link
                  key={r.id}
                  href={`/solicitante/pedidos/${r.id}`}
                  className="flex items-center justify-between gap-2 py-1.5 text-sm text-foreground transition-colors hover:text-primary"
                >
                  <span>{r.specialty}</span>
                  <StatusBadge status={r.status} />
                </Link>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
