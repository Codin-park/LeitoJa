import { getRequests } from "@/lib/queries";
import { DENIAL_REASONS } from "@/lib/types";
import { LiveRefresh } from "@/components/live-refresh";
import { Panel, SectionTitle } from "@/components/clinical";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

function fmtDuration(min: number) {
  if (min < 60) return { value: Math.round(min).toString(), unit: "min" };
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return { value: `${h}h${m ? ` ${m}` : ""}`, unit: m ? "min" : "" };
}

export default async function PainelPage() {
  await requireUser();
  const all = await getRequests();
  const decided = all.filter((r) => (r.status === "aprovado" || r.status === "negado") && r.sent_at && r.decided_at);
  const approved = decided.filter((r) => r.status === "aprovado").length;
  const denied = decided.filter((r) => r.status === "negado").length;
  const avgMin = decided.length
    ? decided.reduce((s, r) => s + (new Date(r.decided_at!).getTime() - new Date(r.sent_at!).getTime()) / 60000, 0) / decided.length
    : null;
  const waiting = all.filter((r) => r.status === "enviado" || r.status === "complemento_solicitado").length;

  const reasons = DENIAL_REASONS.map((d) => ({ ...d, n: all.filter((r) => r.status === "negado" && r.denial_reason_code === d.code).length }))
    .filter((d) => d.n > 0)
    .sort((a, b) => b.n - a.n);
  const maxN = Math.max(1, ...reasons.map((r) => r.n));
  const pct = (n: number) => (decided.length ? Math.round((n / decided.length) * 100) : 0);
  const avg = avgMin !== null ? fmtDuration(avgMin) : null;

  return (
    <div>
      <LiveRefresh tables={["transfer_requests"]} />
      <h1 className="text-2xl font-semibold tracking-tight">Painel</h1>
      <p className="text-sm text-muted-foreground">
        {decided.length} pedido(s) decidido(s) · {waiting} aguardando
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Panel>
          <div className="text-sm text-muted-foreground">Tempo médio até a decisão</div>
          <div className="mt-1 text-3xl font-semibold tabular-nums">
            {avg ? (
              <>
                {avg.value} <span className="text-base font-normal text-muted-foreground">{avg.unit}</span>
              </>
            ) : (
              "—"
            )}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">do envio à aprovação ou negativa</div>
        </Panel>
        <Panel>
          <div className="text-sm text-muted-foreground">Aprovados</div>
          <div className="mt-1 text-3xl font-semibold tabular-nums">
            {pct(approved)}
            <span className="text-base font-normal text-muted-foreground">%</span>
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {approved} de {decided.length}
          </div>
        </Panel>
        <Panel>
          <div className="text-sm text-muted-foreground">Negados</div>
          <div className="mt-1 text-3xl font-semibold tabular-nums">
            {pct(denied)}
            <span className="text-base font-normal text-muted-foreground">%</span>
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {denied} de {decided.length}
          </div>
        </Panel>
      </div>

      {decided.length > 0 && (
        <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-secondary" aria-hidden>
          <div className="bg-foreground" style={{ width: `${pct(approved)}%` }} />
          <div className="bg-muted-foreground/40" style={{ width: `${pct(denied)}%` }} />
        </div>
      )}

      <Panel className="mt-5">
        <SectionTitle>Motivos de negativa mais comuns</SectionTitle>
        {reasons.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma negativa registrada ainda.</p>
        ) : (
          <ul className="space-y-3">
            {reasons.map((r) => (
              <li key={r.code}>
                <div className="mb-1 flex items-baseline justify-between text-sm">
                  <span>{r.label}</span>
                  <span className="font-medium tabular-nums">{r.n}</span>
                </div>
                <div className="h-2 rounded-full bg-secondary">
                  <div className="h-2 rounded-full bg-foreground/80" style={{ width: `${(r.n / maxN) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
