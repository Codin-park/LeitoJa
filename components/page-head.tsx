import Link from "next/link";
import { cn } from "@/lib/utils";

/** Título de página (30px) + subtítulo mono, com algo opcional à direita. */
export function PageHead({ title, sub, aside }: { title: string; sub?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-5">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[30px] leading-tight font-medium tracking-[-0.02em]">{title}</h1>
        {sub && <span className="font-mono text-xs tracking-[0.04em] text-muted-foreground">{sub}</span>}
      </div>
      {aside}
    </div>
  );
}

/** Abas segmentadas em mono (links ou botões). */
export function Segmented({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex w-fit max-w-full overflow-x-auto rounded-lg border p-[3px] font-mono text-[11.5px] tracking-[0.06em]", className)}>
      {children}
    </div>
  );
}

export const segmentCls = (active: boolean) =>
  cn(
    "rounded-md px-[13px] py-2 whitespace-nowrap transition-colors hover:text-foreground",
    active ? "bg-panel2 text-foreground" : "text-muted-foreground",
  );

export function SegmentLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={segmentCls(active)} aria-current={active ? "page" : undefined}>
      {children}
    </Link>
  );
}

/** "← FILA" */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 self-start font-mono text-[11.5px] tracking-[0.08em] text-muted-foreground transition-colors hover:text-foreground">
      ← {children}
    </Link>
  );
}

/** Cartão/painel padrão. */
export function Panel({ className, children, as: As = "section" }: { className?: string; children: React.ReactNode; as?: "section" | "div" }) {
  return <As className={cn("flex flex-col rounded-[10px] border bg-card p-[22px]", className)}>{children}</As>;
}

export function SectionLabel({ children, aside, className }: { children: React.ReactNode; aside?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-2", className)}>
      <span className="label-mono">{children}</span>
      {aside}
    </div>
  );
}
