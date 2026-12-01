import { cn } from "@/lib/utils";
import type { SepsisBand, SepsisRisk } from "@/lib/ml/sepsis";

/** Mesma linguagem do cartão NEWS2: número grande em mono, cor só para a faixa de risco. */
const LABEL: Record<SepsisBand, string> = { alto: "ALTO", moderado: "MODERADO", baixo: "BAIXO" };
const TEXT: Record<SepsisBand, string> = { alto: "text-sev-alto", moderado: "text-sev-medio", baixo: "text-sev-baixo" };
const BIG: Record<SepsisBand, string> = { alto: "text-sev-alto", moderado: "text-sev-medio", baixo: "text-foreground" };

const pct = (n: number) => (n * 100).toLocaleString("pt-BR", { maximumFractionDigits: n < 0.01 ? 1 : 0 });
const times = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: n < 2 ? 1 : 0 });

/** Selo curto para a fila (só aparece em moderado e alto). */
export function SepsisTag({ band, className }: { band: SepsisBand | null; className?: string }) {
  if (!band || band === "baixo") return null;
  return (
    <span className={cn("font-mono text-[10.5px] tracking-[0.1em]", TEXT[band], className)} title="Risco de sepse (experimental)">
      SEPSE {LABEL[band]}
    </span>
  );
}

/** Risco de sepse (experimental): informação ao lado do NEWS2, nunca usada para ordenar a fila. */
export function SepsisCard({ risk }: { risk: SepsisRisk | null }) {
  return (
    <div className={cn("flex flex-col gap-3.5 rounded-[10px] border bg-card p-[18px]", risk?.band === "alto" ? "border-sev-alto-line" : "border-line")}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="label-mono">RISCO DE SEPSE</span>
        {risk && <span className={cn("font-mono text-[11px] tracking-[0.1em]", TEXT[risk.band])}>RISCO {LABEL[risk.band]}</span>}
      </div>

      {!risk ? (
        <p className="text-muted-foreground">Sinais vitais incompletos — risco não calculável.</p>
      ) : (
        <>
          <div className="flex items-end justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="font-mono text-[10.5px] tracking-[0.1em] text-faint">AGORA OU EM 6 H</span>
              <span className={cn("font-mono text-[56px] leading-[0.85] font-medium", BIG[risk.band])}>
                {pct(risk.probability)}
                <span className="text-[28px]">%</span>
              </span>
            </div>
            <span className="pb-1 font-mono text-[12px] text-muted-foreground">{times(risk.relative)}× a média</span>
          </div>

          <div className="flex flex-col gap-1.5 border-t pt-3 text-[12.5px] leading-relaxed">
            <p className="text-muted-foreground">
              <span className="text-foreground">Usou:</span> {risk.used.map((u) => `${u.label} ${u.value}`).join(" · ")}
            </p>
            {risk.missing.length > 0 && (
              <p className="text-muted-foreground">
                <span className="text-foreground">Sem dado:</span> {risk.missing.join(", ")}
              </p>
            )}
          </div>

          <p className="rounded-md bg-panel2 px-2.5 py-2 text-[11.5px] leading-snug text-muted-foreground">
            <span className="font-mono tracking-[0.08em] text-sev-medio">DEMONSTRAÇÃO · DADOS FICTÍCIOS · </span>
            Modelo de machine learning treinado com {risk.model.patients.toLocaleString("pt-BR")} pacientes inventados por script. Como os
            dados seguem uma regra criada por nós, o modelo apenas decora essa regra (overfitting): serve para mostrar o funcionamento, não
            tem valor clínico e não altera a ordem da fila.
          </p>
        </>
      )}
    </div>
  );
}
