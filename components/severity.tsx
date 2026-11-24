import { cn } from "@/lib/utils";
import type { News2Band, Priority, RequestStatus } from "@/lib/types";

const BAND = {
  alto: { label: "Risco alto", cls: "bg-sev-alto-bg text-sev-alto ring-sev-alto/25", dot: "bg-sev-alto" },
  medio: { label: "Risco médio", cls: "bg-sev-medio-bg text-sev-medio ring-sev-medio/25", dot: "bg-sev-medio" },
  baixo: { label: "Risco baixo", cls: "bg-sev-baixo-bg text-sev-baixo ring-sev-baixo/25", dot: "bg-sev-baixo" },
} as const;

export function News2Badge({ score, band, className }: { score: number | null; band: News2Band | null; className?: string }) {
  if (score === null || !band) return <span className="text-xs text-muted-foreground">NEWS2 —</span>;
  const b = BAND[band];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset tabular-nums", b.cls, className)}>
      <span className={cn("size-1.5 rounded-full", b.dot)} />
      NEWS2 {score}
    </span>
  );
}

const PRIO: Record<Priority, { label: string; cls: string }> = {
  P1: { label: "P1 · Emergência", cls: "bg-sev-alto text-white" },
  P2: { label: "P2 · Urgente", cls: "bg-sev-medio text-white" },
  P3: { label: "P3 · Prioritário", cls: "bg-sev-baixo-bg text-sev-baixo ring-1 ring-inset ring-sev-baixo/30" },
  P4: { label: "P4 · Eletivo", cls: "bg-secondary text-muted-foreground ring-1 ring-inset ring-border" },
};

export function PriorityBadge({ priority, short, className }: { priority: Priority | null; short?: boolean; className?: string }) {
  if (!priority) return null;
  const p = PRIO[priority];
  return (
    <span className={cn("inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-semibold tracking-wide", p.cls, className)}>
      {short ? priority : p.label}
    </span>
  );
}

export const STATUS_LABEL: Record<RequestStatus, string> = {
  rascunho: "Rascunho",
  enviado: "Aguardando central",
  complemento_solicitado: "Complemento pedido",
  aprovado: "Aprovado",
  negado: "Negado",
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium",
        status === "complemento_solicitado" && "border-foreground/20 bg-foreground text-background",
        status !== "complemento_solicitado" && "bg-card text-muted-foreground",
      )}
    >
      {status === "aprovado" && <span className="size-1.5 rounded-full bg-foreground" />}
      {STATUS_LABEL[status]}
    </span>
  );
}

export function bandLabel(b: News2Band) {
  return BAND[b].label;
}
