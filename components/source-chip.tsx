"use client";

import { FileText, Activity, FlaskConical, Pill, Stethoscope } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { findQuote } from "@/lib/highlight";
import type { Segment } from "@/lib/prontuario/segment";
import { cn } from "@/lib/utils";

const ICON = { evolucao: FileText, "sinal-vital": Activity, exame: FlaskConical, medicacao: Pill, diagnostico: Stethoscope };

export type SegmentMap = Record<string, Segment>;

function shortLabel(s: Segment) {
  if (s.kind === "evolucao") return s.label.split(" · ")[0];
  if (s.kind === "sinal-vital") return "Sinais vitais";
  if (s.kind === "exame") return s.text.split(":")[0];
  if (s.kind === "medicacao") return "Medicação";
  return "Diagnóstico";
}

/** Chip clicável que mostra o trecho ORIGINAL do prontuário, com a citação destacada. */
export function SourceChip({ sourceId, quote, segments, className }: { sourceId: string; quote: string; segments: SegmentMap; className?: string }) {
  const seg = segments[sourceId];
  if (!seg) return null;
  const Icon = ICON[seg.kind];
  const range = findQuote(seg.text, quote);

  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          "inline-flex max-w-44 shrink-0 cursor-pointer items-center gap-1 rounded-md border bg-card px-1.5 py-0.5 align-middle text-[11px] font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground",
          className,
        )}
        aria-label={`Ver fonte: ${seg.label}`}
      >
        <Icon className="size-3" />
        <span className="truncate">{shortLabel(seg)}</span>
      </PopoverTrigger>
      <PopoverContent className="w-80 max-w-[calc(100vw-2rem)] gap-2 p-3" align="start">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Icon className="size-3.5" />
          <span>{seg.label}</span>
        </div>
        <p className="rounded-md bg-surface p-2.5 font-mono text-[12.5px] leading-relaxed text-foreground">
          {range ? (
            <>
              {seg.text.slice(0, range[0])}
              <mark className="rounded-sm bg-primary/10 px-0.5 font-semibold text-foreground underline decoration-foreground/40 underline-offset-2">{seg.text.slice(range[0], range[1])}</mark>
              {seg.text.slice(range[1])}
            </>
          ) : (
            seg.text
          )}
        </p>
        <p className="text-[11px] text-muted-foreground">Trecho original do prontuário · ID {seg.id}</p>
      </PopoverContent>
    </Popover>
  );
}
