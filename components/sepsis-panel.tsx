import { FlaskConical } from "lucide-react";
import type { SepsisRisk } from "@/lib/ml/sepsis";
import { cn } from "@/lib/utils";

const BAND = {
  alto: { label: "Alto", cls: "bg-sev-alto-bg text-sev-alto ring-sev-alto/25", dot: "bg-sev-alto" },
  moderado: { label: "Moderado", cls: "bg-sev-medio-bg text-sev-medio ring-sev-medio/25", dot: "bg-sev-medio" },
  baixo: { label: "Baixo", cls: "bg-sev-baixo-bg text-sev-baixo ring-sev-baixo/25", dot: "bg-sev-baixo" },
} as const;

const pct = (n: number) => `${(n * 100).toLocaleString("pt-BR", { maximumFractionDigits: n < 0.01 ? 1 : 0 })}%`;
const times = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: n < 2 ? 1 : 0 })}×`;

export function SepsisBadge({ risk, className }: { risk: SepsisRisk | null; className?: string }) {
  if (!risk) return null;
  const b = BAND[risk.band];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", b.cls, className)}>
      <span className={cn("size-1.5 rounded-full", b.dot)} />
      Sepse {b.label.toLowerCase()}
    </span>
  );
}

/** Risco de sepse (experimental): informação ao lado do NEWS2, nunca usado para ordenar a fila. */
export function SepsisPanel({ risk }: { risk: SepsisRisk | null }) {
  if (!risk) return <p className="text-sm text-muted-foreground">Sinais vitais incompletos — risco não calculável.</p>;
  const b = BAND[risk.band];
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold ring-1 ring-inset", b.cls)}>
          <span className={cn("size-2 rounded-full", b.dot)} />
          {b.label}
        </span>
        <span className="text-sm tabular-nums">
          {pct(risk.probability)} <span className="text-muted-foreground">· {times(risk.relative)} a média</span>
        </span>
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">Chance de sepse em curso ou nas próximas 6 horas.</p>

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        <span className="font-medium text-foreground">Usou:</span> {risk.used.map((u) => `${u.label} ${u.value}`).join(" · ")}
      </p>
      {risk.missing.length > 0 && (
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">Sem dado:</span> {risk.missing.join(", ")}
        </p>
      )}

      <div className="mt-3 flex gap-2 rounded-lg bg-surface px-2.5 py-2 text-[11px] leading-snug text-muted-foreground">
        <FlaskConical className="mt-px size-3.5 shrink-0" />
        <span>
          Experimental. Modelo treinado em {risk.model.patients.toLocaleString("pt-BR")} pacientes reais de UTI (EUA,{" "}
          <a href="https://physionet.org/content/challenge-2019/1.0.0/" target="_blank" rel="noreferrer" className="underline underline-offset-2">
            PhysioNet 2019
          </a>
          ), AUROC {risk.model.auroc.toLocaleString("pt-BR")}. Não validado no Brasil e não altera a ordem da fila.
        </span>
      </div>
    </div>
  );
}
