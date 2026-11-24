import { getHospitals, getPatients, getRequests } from "@/lib/queries";
import { news2FromObservations } from "@/lib/news2";
import { ageFrom, timeAgo } from "@/lib/format";
import { LiveRefresh } from "@/components/live-refresh";
import { PatientsView, type PatientRow } from "@/components/patients-view";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SolicitantePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser("solicitante");
  const { q = "" } = await searchParams;
  const [patients, hospitals, requests] = await Promise.all([getPatients(), getHospitals(), getRequests()]);
  const myHospital = hospitals.find((x) => x.id === user.hospital_id)?.name ?? "";
  // getRequests vem ordenado por created_at desc: o primeiro de cada paciente é o mais recente.
  const lastReq = new Map<string, (typeof requests)[number]>();
  for (const r of requests) if (!lastReq.has(r.patient_id)) lastReq.set(r.patient_id, r);

  const rows: PatientRow[] = patients
    .map((p) => {
      const news2 = news2FromObservations(p.observations);
      const req = lastReq.get(p.id);
      return {
        id: p.id,
        bed: p.bed_label,
        name: p.patient.name[0].text,
        meta: `${ageFrom(p.patient.birthDate)} anos · ${p.patient.gender === "female" ? "Fem." : "Masc."}`,
        dx: p.conditions.find((c) => c.category === "diagnostico-principal")?.code.text ?? "",
        admitted: timeAgo(p.admitted_at),
        score: news2?.score ?? null,
        band: news2?.band ?? null,
        params: news2?.params ?? [],
        req: req ? { id: req.id, status: req.status } : null,
      };
    })
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));

  return (
    <>
      <LiveRefresh tables={["transfer_requests"]} />
      <PatientsView rows={rows} hospital={myHospital} initialQuery={q} />
    </>
  );
}
