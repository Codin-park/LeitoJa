"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useLiveStatus, liveStatus } from "@/lib/live-status";
import { cn } from "@/lib/utils";

const TZ = "America/Sao_Paulo";
const clockNow = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: TZ });

/** Relógio HH:MM que se atualiza sozinho. */
export function Clock() {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    setNow(clockNow());
    const t = setInterval(() => setNow(clockNow()), 15_000);
    return () => clearInterval(t);
  }, []);
  return <span suppressHydrationWarning>{now ?? "--:--"}</span>;
}

/** Ponto pulsante "ao vivo" (fica vermelho sem conexão). */
export function LiveDot({ className }: { className?: string }) {
  const { online } = useLiveStatus();
  return (
    <span
      aria-label={online ? "Ao vivo" : "Sem conexão em tempo real"}
      className={cn("size-[7px] shrink-0 rounded-full", online ? "animate-lj-pulse bg-primary" : "animate-lj-pulse-alto bg-sev-alto", className)}
    />
  );
}

/** Faixa sticky abaixo do header quando o Realtime cai. */
export function ConnectionBanner() {
  const { online, since, reconnecting } = useLiveStatus();
  if (online) return null;
  const at = since ? new Date(since).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }) : "";
  return (
    <div role="status" className="sticky top-14 z-39 flex flex-wrap items-center gap-3.5 border-b border-sev-alto-line bg-background px-5 py-2.5">
      <span className="size-2 rounded-full bg-sev-alto" />
      <span className="font-mono text-[11px] tracking-[0.1em] text-sev-alto">SEM CONEXÃO EM TEMPO REAL</span>
      <span className="min-w-[200px] flex-1 text-[13.5px] text-muted-foreground">Os dados exibidos podem estar desatualizados desde {at}.</span>
      <button
        onClick={() => liveStatus.retry()}
        disabled={reconnecting}
        className="h-8 rounded-[7px] border border-line2 px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-panel2 disabled:opacity-60"
      >
        {reconnecting ? "Reconectando…" : "Tentar agora"}
      </button>
    </div>
  );
}

/** Alterna claro/escuro e salva a escolha em cookie (lida no layout, sem piscar). */
export function ThemeToggle() {
  const [dark, setDark] = useState(true);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    document.cookie = `theme=${next ? "dark" : "light"}; path=/; max-age=31536000; samesite=lax`;
    setDark(next);
  }
  return (
    <button
      onClick={toggle}
      title="Alternar tema"
      aria-label="Alternar tema"
      className="grid size-[30px] place-items-center rounded-md text-muted-foreground transition-colors hover:bg-panel2 hover:text-foreground"
    >
      {dark ? <Sun className="size-[15px]" strokeWidth={1.8} /> : <Moon className="size-[15px]" strokeWidth={1.8} />}
    </button>
  );
}
