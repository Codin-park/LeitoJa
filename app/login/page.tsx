import { db } from "@/lib/supabase/server";
import { hhmm, minutesBetween, pad2 } from "@/lib/format";
import { Clock } from "@/components/live-indicator";
import { LoginForm, type DemoAccount } from "./login-form";

export const metadata = { title: "Entrar · LeitoJá" };
export const dynamic = "force-dynamic";

/** Números agregados da fila (sem dados de paciente) para a faixa da esquerda. */
async function queueStats() {
  try {
    const { data } = await db().from("transfer_requests").select("priority,sent_at").eq("status", "enviado");
    const rows = (data ?? []) as { priority: string | null; sent_at: string | null }[];
    const waits = rows.filter((r) => r.sent_at).map((r) => minutesBetween(r.sent_at!));
    return {
      fila: pad2(rows.length),
      p1: pad2(rows.filter((r) => r.priority === "P1").length),
      espera: hhmm(waits.length ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length) : 0),
    };
  } catch {
    return { fila: "--", p1: "--", espera: "--:--" };
  }
}

// Contas de teste (scripts/demo-users.ts). Só aparecem com SHOW_DEMO_ACCOUNTS=1 (staging).
const DEMO: DemoAccount[] = [
  { label: "Hospital", sub: "Solicitante", email: "solicitante@leitoja.test", password: "LeitoJa-demo-2026" },
  { label: "Central", sub: "Regulação", email: "central@leitoja.test", password: "LeitoJa-demo-2026" },
  { label: "Secretaria", sub: "Admin", email: "admin@leitoja.test", password: "LeitoJa-demo-2026" },
];

export default async function LoginPage() {
  const stats = await queueStats();
  const demo = process.env.SHOW_DEMO_ACCOUNTS === "1" ? DEMO : [];

  return (
    <div className="grid min-h-dvh grid-cols-1 min-[720px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="hidden flex-col justify-between gap-12 border-r px-12 py-10 min-[720px]:flex">
        <span className="font-mono text-[13px] tracking-[0.12em]">
          <span className="font-semibold">LEITOJÁ</span>
          <span className="text-muted-foreground"> / REGULAÇÃO DE LEITOS</span>
        </span>
        <div className="flex max-w-[620px] flex-col gap-10">
          <p className="text-[40px] leading-[1.12] font-medium tracking-[-0.025em] text-balance">
            Pedidos de vaga completos, com fonte, e uma fila de regulação ordenada por gravidade.
          </p>
          <div className="grid grid-cols-3 border-y">
            <Stat label="NA FILA AGORA" value={stats.fila} />
            <Stat label="EMERGÊNCIAS" value={stats.p1} className="border-l pl-5 text-sev-alto" />
            <Stat label="ESPERA MÉDIA" value={stats.espera} className="border-l pl-5" />
          </div>
        </div>
        <span className="flex items-center gap-2 font-mono text-xs tracking-[0.08em] text-primary">
          <span className="size-[7px] animate-lj-pulse rounded-full bg-primary" />
          AO VIVO · <Clock />
        </span>
      </div>

      <div className="flex items-center justify-center bg-card px-8 py-12">
        <div className="flex w-full max-w-[min(380px,calc(100vw-56px))] flex-col gap-[30px]">
          <span className="font-mono text-[13px] tracking-[0.12em] min-[720px]:hidden">
            <span className="font-semibold">LEITOJÁ</span>
          </span>
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[28px] font-medium tracking-[-0.02em]">Entrar no LeitoJá</h1>
            <p className="text-muted-foreground">Use a conta do seu hospital ou da central de regulação.</p>
          </div>
          <LoginForm demo={demo} />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={`flex flex-col gap-1.5 py-[18px] ${className ?? ""}`}>
      <span className="font-mono text-[10.5px] tracking-[0.1em] text-muted-foreground">{label}</span>
      <span className="font-mono text-[40px] leading-none">{value}</span>
    </div>
  );
}
