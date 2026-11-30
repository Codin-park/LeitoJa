import { cn } from "@/lib/utils";
import type { News2Band, Priority, RequestStatus } from "@/lib/types";

export const PRIORITY_LABEL: Record<Priority, string> = {
  P1: "EMERGÊNCIA",
  P2: "URGENTE",
  P3: "PRIORITÁRIO",
  P4: "ELETIVO",
};

const PRIO_CLS: Record<Priority, string> = {
  P1: "border-sev-alto bg-sev-alto text-on-sev",
  P2: "border-sev-medio bg-sev-medio text-on-sev",
  P3: "border-sev-baixo bg-transparent text-sev-baixo",
  P4: "border-line2 bg-transparent text-muted-foreground",
};

/** Chip de prioridade (P1–P4), opcionalmente com o rótulo ao lado. */
export function PriorityBadge({
  priority,
  withLabel,
  className,
}: {
  priority: Priority | null;
  withLabel?: boolean;
  className?: string;
}) {
  if (!priority) return null;
  const chip = (
    <span className={cn("inline-flex rounded-[4px] border px-2 py-[3px] font-mono text-xs leading-[1.3] font-semibold", PRIO_CLS[priority], className)}>
      {priority}
    </span>
  );
  if (!withLabel) return chip;
  return (
    <span className="inline-flex items-center gap-2.5">
      {chip}
      <span className="font-mono text-[11px] tracking-[0.1em] text-muted-foreground">{PRIORITY_LABEL[priority]}</span>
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

const STATUS_CLS: Record<RequestStatus, string> = {
  rascunho: "border-dashed border-line2 bg-transparent text-muted-foreground",
  enviado: "border-line2 bg-transparent text-muted-foreground",
  complemento_solicitado: "border-primary bg-primary-soft text-primary",
  aprovado: "border-primary bg-primary text-primary-foreground",
  negado: "border-line bg-panel2 text-muted-foreground",
};

const STATUS_SIZE = {
  sm: "h-5 px-1.5 text-[9.5px]",
  md: "h-[22px] px-2 text-[10.5px]",
  lg: "h-[26px] px-2.5 text-[11px]",
};

export function StatusBadge({ status, size = "md", className }: { status: RequestStatus; size?: keyof typeof STATUS_SIZE; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-[4px] border font-mono tracking-[0.08em] whitespace-nowrap uppercase",
        STATUS_CLS[status],
        STATUS_SIZE[size],
        className,
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

export const BAND_LABEL: Record<News2Band, string> = { alto: "ALTO", medio: "MÉDIO", baixo: "BAIXO" };

export function bandLabel(b: News2Band) {
  return `Risco ${BAND_LABEL[b].toLowerCase()}`;
}
