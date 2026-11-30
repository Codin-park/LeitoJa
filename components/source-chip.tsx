"use client";

import { Popover } from "@base-ui/react/popover";
import { findQuote } from "@/lib/highlight";
import { fmtDayMonth } from "@/lib/format";
import type { Segment } from "@/lib/prontuario/segment";
import { cn } from "@/lib/utils";

export type SegmentMap = Record<string, Segment>;

function shortLabel(s: Segment) {
  const day = s.datetime ? ` ${fmtDayMonth(s.datetime)}` : "";
  if (s.kind === "evolucao") return `EVOLUÇÃO${day}`;
  if (s.kind === "sinal-vital") return `SINAIS VITAIS${day}`;
  if (s.kind === "exame") return s.text.split(":")[0].toUpperCase();
  if (s.kind === "medicacao") return "MEDICAÇÃO";
  return "DIAGNÓSTICO";
}

/** Chip clicável que mostra o trecho ORIGINAL do prontuário, com a citação destacada. */
export function SourceChip({
  sourceId,
  quote,
  segments,
  align = "start",
  className,
}: {
  sourceId: string;
  quote: string;
  segments: SegmentMap;
  align?: "start" | "end";
  className?: string;
}) {
  const seg = segments[sourceId];
  if (!seg) return null;
  const range = quote ? findQuote(seg.text, quote) : null;

  return (
    <Popover.Root>
      <Popover.Trigger
        className={cn(
          "inline-flex h-[22px] max-w-52 shrink-0 cursor-pointer items-center rounded-[4px] border border-line2 bg-panel2 px-2 align-middle font-mono text-[10.5px] tracking-[0.06em] text-muted-foreground transition-colors hover:border-primary hover:text-foreground data-[popup-open]:border-primary data-[popup-open]:text-foreground",
          className,
        )}
        aria-label={`Ver fonte: ${seg.label}`}
      >
        <span className="truncate">↗ {shortLabel(seg)}</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align={align} sideOffset={8} className="z-50">
          <Popover.Popup className="animate-lj-pop flex w-[min(380px,calc(100vw-56px))] flex-col gap-2.5 rounded-[10px] border border-line2 bg-panel2 p-3.5 text-foreground shadow-pop outline-none">
            <span className="text-xs text-muted-foreground">{seg.label}</span>
            <p className="m-0 font-mono text-[12.5px] leading-[1.7] text-foreground">
              {range ? (
                <>
                  {seg.text.slice(0, range[0])}
                  <mark className="rounded-[2px] bg-primary-soft px-0.5 text-primary">{seg.text.slice(range[0], range[1])}</mark>
                  {seg.text.slice(range[1])}
                </>
              ) : (
                seg.text
              )}
            </p>
            <span className="font-mono text-[10.5px] tracking-[0.08em] text-faint">TRECHO ORIGINAL DO PRONTUÁRIO · {seg.id.toUpperCase()}</span>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
