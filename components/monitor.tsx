import { cn } from "@/lib/utils";
import { fmtStamp, pad2 } from "@/lib/format";
import type { News2Param } from "@/lib/news2";
import type { News2Band } from "@/lib/types";
import { BAND_LABEL } from "./severity";

/**
 * NEWS2 no estilo "monitor multiparamétrico": número grande em mono,
 * mini-barras por parâmetro e cor apenas para pontuação.
 */

/** Ordem das barras: FR SAT O₂ T PA FC C */
const BAR_ORDER: News2Param["key"][] = ["respRate", "spo2", "onOxygen", "temperature", "systolic", "heartRate", "consciousness"];

export function orderParams(params: News2Param[]) {
  return BAR_ORDER.map((k) => params.find((p) => p.key === k)).filter(Boolean) as News2Param[];
}

/** Classe de texto para um parâmetro com N pontos (0 = texto normal). */
export const pointText = (pts: number) => ["text-foreground", "text-sev-baixo", "text-sev-medio", "text-sev-alto"][pts] ?? "text-foreground";
const pointBg = (pts: number) => ["bg-line2", "bg-sev-baixo", "bg-sev-medio", "bg-sev-alto"][pts] ?? "bg-line2";

export const bandText: Record<News2Band, string> = { alto: "text-sev-alto", medio: "text-sev-medio", baixo: "text-sev-baixo" };
/** Número grande: baixo fica na cor do texto. */
export const scoreText: Record<News2Band, string> = { alto: "text-sev-alto", medio: "text-sev-medio", baixo: "text-foreground" };
export const cardBorder = (band: News2Band | null) => (band === "alto" ? "border-sev-alto-line" : "border-line");

const BAR_SIZE = {
  lg: { w: "w-2.5", gap: "gap-1", box: "h-9", h: [4, 14, 24, 34], r: "rounded-[2px]" },
  md: { w: "w-[9px]", gap: "gap-1", box: "h-9", h: [4, 14, 24, 34], r: "rounded-[2px]" },
  sm: { w: "w-1.5", gap: "gap-[3px]", box: "h-[22px]", h: [3, 9, 15, 21], r: "rounded-[1.5px]" },
  xs: { w: "w-1", gap: "gap-0.5", box: "h-[22px]", h: [3, 9, 15, 21], r: "rounded-[1px]" },
} as const;

export function News2Bars({ params, size = "md", legend }: { params: News2Param[]; size?: keyof typeof BAR_SIZE; legend?: boolean }) {
  const s = BAR_SIZE[size];
  const ordered = orderParams(params);
  const bars = (
    <div className={cn("flex items-end", s.gap, s.box)} aria-hidden>
      {ordered.map((p) => (
        <span key={p.key} className={cn(s.w, s.r, pointBg(p.points))} style={{ height: s.h[p.points] ?? s.h[0] }} />
      ))}
    </div>
  );
  if (!legend) return bars;
  return (
    <div className="flex flex-col items-end gap-[5px]">
      {bars}
      <span className="font-mono text-[9px] tracking-[0.08em] text-faint">FR SAT O₂ T PA FC C</span>
    </div>
  );
}

/** Valor sem unidade (para a linha de sinais). */
const bare = (v: string) => v.replace(/\s*(irpm|bpm|mmHg|°C|%)\s*$/, "");

/** Linha de sinais da fila: FR · SpO₂ · PAS · FC · T (ou CONSC. se não alerta). */
export function VitalsRow({ params, className }: { params: News2Param[]; className?: string }) {
  const get = (k: News2Param["key"]) => params.find((p) => p.key === k);
  const consc = get("consciousness");
  const fifth = consc && consc.points > 0 ? { k: "CONSC.", p: consc } : { k: "T °C", p: get("temperature") };
  const cols = [
    { k: "FR", p: get("respRate") },
    { k: "SpO₂", p: get("spo2") },
    { k: "PAS", p: get("systolic") },
    { k: "FC", p: get("heartRate") },
    fifth,
  ];
  return (
    <div className={cn("grid w-full grid-cols-5 gap-1 border-y py-2.5 font-mono", className)}>
      {cols.map(({ k, p }) => (
        <div key={k} className="flex flex-col">
          <span className="text-[10px] text-faint">{k}</span>
          <span className={cn("text-[15px]", pointText(p?.points ?? 0))}>{p ? bare(p.value) : "—"}</span>
        </div>
      ))}
    </div>
  );
}

/** FR · SpO₂ · PAS · FC (tabela de pacientes). */
export function Vitals4({ params }: { params: News2Param[] }) {
  const keys: News2Param["key"][] = ["respRate", "spo2", "systolic", "heartRate"];
  return (
    <div className="grid grid-cols-4 gap-1 font-mono text-sm">
      {keys.map((k) => {
        const p = params.find((x) => x.key === k);
        return (
          <span key={k} className={pointText(p?.points ?? 0)}>
            {p ? bare(p.value) : "—"}
          </span>
        );
      })}
    </div>
  );
}

const CONSC: Record<string, string> = { A: "Alerta", C: "Confusão", V: "Voz", P: "Dor", U: "Irresponsivo" };
const PARAM_LABEL: Record<News2Param["key"], string> = {
  respRate: "Frequência respiratória",
  spo2: "Saturação de O₂",
  onOxygen: "O₂ suplementar",
  temperature: "Temperatura",
  systolic: "PA sistólica",
  heartRate: "Frequência cardíaca",
  consciousness: "Consciência",
};

export const paramValue = (p: News2Param) =>
  p.key === "consciousness" ? (CONSC[p.value.trim().toUpperCase()] ?? p.value) : p.key === "onOxygen" ? (p.value === "Sim" ? "Sim" : "Não") : p.value;

/** Lista de parâmetros com 3 células preenchidas até o nº de pontos. */
export function ParamList({ params }: { params: News2Param[] }) {
  return (
    <div className="flex flex-col border-t">
      {orderParams(params).map((p) => (
        <div key={p.key} className="flex items-center gap-2.5 border-b py-2 text-[13px]">
          <span className="flex-1 text-muted-foreground">{PARAM_LABEL[p.key]}</span>
          <span className={cn("font-mono", pointText(p.points))}>{paramValue(p)}</span>
          <span className="flex gap-0.5" title={`${p.points} ponto(s)`}>
            {[1, 2, 3].map((i) => (
              <span key={i} className={cn("h-3 w-1.5 rounded-[1px]", i <= p.points ? pointBg(p.points) : "bg-line")} />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Número NEWS2 grande com o rótulo "NEWS2 · ALTO". */
export function News2Readout({ score, band, size = 64 }: { score: number | null; band: News2Band | null; size?: 26 | 30 | 56 | 64 }) {
  if (score === null || !band) {
    return (
      <div className="flex flex-col gap-0.5">
        <span className="font-mono text-[10.5px] tracking-[0.1em] text-muted-foreground">NEWS2</span>
        <span className="font-mono text-[40px] leading-[0.9] font-medium text-line2">—</span>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-mono text-[10.5px] tracking-[0.1em] text-muted-foreground">
        NEWS2 · <span className={bandText[band]}>{BAND_LABEL[band]}</span>
      </span>
      <span className={cn("font-mono leading-[0.9] font-medium", scoreText[band])} style={{ fontSize: size }}>
        {pad2(score)}
      </span>
    </div>
  );
}

/** Cartão lateral: "GRAVIDADE AGORA" / "NEWS2 NO PEDIDO". */
export function News2Card({
  title,
  score,
  band,
  params,
  measuredAt,
  suffix,
  showNews2Label,
}: {
  title: string;
  score: number | null;
  band: News2Band | null;
  params: News2Param[];
  measuredAt?: string;
  suffix?: string;
  showNews2Label?: boolean;
}) {
  const stale = measuredAt && Date.now() - new Date(measuredAt).getTime() > 6 * 3600_000;
  return (
    <div className={cn("flex flex-col gap-3.5 rounded-[10px] border bg-card p-[18px]", cardBorder(band))}>
      <div className="flex items-baseline justify-between">
        <span className="label-mono">{title}</span>
        {band && <span className={cn("font-mono text-[11px] tracking-[0.1em]", bandText[band])}>RISCO {BAND_LABEL[band]}</span>}
      </div>
      {score === null || !band ? (
        <p className="text-muted-foreground">Sinais vitais incompletos — NEWS2 não calculável.</p>
      ) : (
        <>
          <div className="flex items-end justify-between">
            <div className="flex flex-col gap-0.5">
              {showNews2Label && <span className="font-mono text-[10.5px] tracking-[0.1em] text-faint">NEWS2</span>}
              <span className={cn("font-mono text-[76px] leading-[0.85] font-medium", scoreText[band])}>{pad2(score)}</span>
            </div>
            <News2Bars params={params} size="lg" />
          </div>
          {measuredAt && (
            <span className={cn("font-mono text-[11.5px]", stale ? "text-sev-medio" : "text-muted-foreground")}>
              sinais de {fmtStamp(measuredAt)}
              {suffix ? ` · ${suffix}` : ""}
              {stale ? " · desatualizados" : ""}
            </span>
          )}
          <ParamList params={params} />
        </>
      )}
    </div>
  );
}

/** Versão compacta (editor de rascunho). */
export function News2Compact({ score, band, params }: { score: number | null; band: News2Band | null; params: News2Param[] }) {
  return (
    <div className={cn("flex items-end justify-between rounded-[10px] border bg-card p-[18px]", cardBorder(band))}>
      <News2Readout score={score} band={band} size={56} />
      {band && <News2Bars params={params} size="md" />}
    </div>
  );
}
