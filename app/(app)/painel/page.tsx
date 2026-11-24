import { getRequests } from "@/lib/queries";
import { DENIAL_REASONS } from "@/lib/types";
import { LiveRefresh } from "@/components/live-refresh";
import { PageHead } from "@/components/page-head";
import { requireUser } from "@/lib/auth";
import { hhmm, pad2 } from "@/lib/format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PainelPage() {
  await requireUser();
  const all = await getRequests();
  const decided = all.filter((r) => (r.status === "aprovado" || r.status === "negado") && r.sent_at && r.decided_at);
  const approved = decided.filter((r) => r.status === "aprovado").length;
  const denied = decided.length - approved;
  const avgMin = decided.length
    ? Math.round(decided.reduce((s, r) => s + (new Date(r.decided_at!).getTime() - new Date(r.sent_at!).getTime()) / 60000, 0) / decided.length)
    : null;
  const waiting = all.filter((r) => r.status === "enviado" || r.status === "complemento_solicitado").length;

  const reasons = DENIAL_REASONS.map((d) => ({ ...d, n: all.filter((r) => r.status === "negado" && r.denial_reason_code === d.code).length }))
    .filter((d) => d.n > 0)
    .sort((a, b) => b.n - a.n);
  const apPct = decided.length ? Math.round((approved / decided.length) * 100) : 0;
  const dnPct = decided.length ? 100 - apPct : 0;
  const apCells = decided.length ? Math.round((approved / decided.length) * 30) : 0;

  return (
    <div className="flex flex-col gap-5">
      <LiveRefresh tables={["transfer_requests"]} />
      <PageHead
        title="Painel"
        sub={`${decided.length} ${decided.length === 1 ? "pedido decidido" : "pedidos decididos"} · ${waiting} aguardando`}
      />

      <div className="grid grid-cols-2 gap-3 min-[1080px]:grid-cols-4">
        <Kpi label="TEMPO MÉDIO ATÉ A DECISÃO" value={avgMin !== null ? hhmm(avgMin) : "--:--"} note="do envio à aprovação ou negativa" />
        <Kpi
          label="APROVADOS"
          value={
            <>
              {apPct}
              <span className="text-[22px]">%</span>
            </>
          }
          note={`${approved} de ${decided.length} decididos`}
          className="text-primary"
        />
        <Kpi
          label="NEGADOS"
          value={
            <>
              {dnPct}
              <span className="text-[22px]">%</span>
            </>
          }
          note={`${denied} de ${decided.length} decididos`}
        />
        <Kpi label="AGUARDANDO AGORA" value={pad2(waiting)} note="na fila ou aguardando complemento" />
      </div>

      {decided.length > 0 && (
        <div className="flex flex-col gap-2.5 rounded-[10px] border bg-card p-5">
          <div className="flex justify-between font-mono text-[11px] tracking-[0.1em] text-muted-foreground">
            <span>
              <span className="text-primary">■</span> APROVADOS {approved}
            </span>
            <span>
              NEGADOS {denied} <span className="text-line2">■</span>
            </span>
          </div>
          <div className="flex h-3.5 gap-[3px]" aria-hidden>
            {Array.from({ length: 30 }, (_, i) => (
              <span key={i} className={cn("flex-1 rounded-[2px]", i < apCells ? "bg-primary" : "bg-line2")} />
            ))}
          </div>
        </div>
      )}

      <section className="flex flex-col gap-4 rounded-[10px] border bg-card p-[22px]">
        <span className="label-mono">Motivos de negativa mais comuns</span>
        {reasons.length === 0 ? (
          <p className="text-muted-foreground">Nenhuma negativa registrada ainda.</p>
        ) : (
          reasons.map((r) => (
            <div key={r.code} className="grid grid-cols-[minmax(0,1fr)_40px] items-center gap-5 min-[720px]:grid-cols-[280px_minmax(0,1fr)_40px]">
              <span>{r.label}</span>
              <div className="hidden h-3 gap-[3px] min-[720px]:flex" aria-hidden>
                {Array.from({ length: 8 }, (_, i) => (
                  <span key={i} className={cn("w-[22px] rounded-[2px]", i < r.n ? "bg-foreground" : "bg-line")} />
                ))}
              </div>
              <span className="text-right font-mono text-base">{pad2(r.n)}</span>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

function Kpi({ label, value, note, className }: { label: string; value: React.ReactNode; note: string; className?: string }) {
  return (
    <div className="flex flex-col gap-2.5 rounded-[10px] border bg-card p-5">
      <span className="label-mono">{label}</span>
      <span className={cn("font-mono text-[40px] leading-[0.95] font-medium min-[720px]:text-[56px]", className)}>{value}</span>
      <span className="text-[12.5px] text-muted-foreground">{note}</span>
    </div>
  );
}
