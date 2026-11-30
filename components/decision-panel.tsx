"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { toast } from "sonner";
import { approveRequest, denyRequest, requestComplement, type ActionResult } from "@/app/actions/pedidos";
import { DENIAL_REASONS, type Hospital } from "@/lib/types";
import { cn } from "@/lib/utils";

type Mode = "aprovar" | "negar" | "complemento";

const outline =
  "h-[42px] rounded-lg border border-line2 bg-transparent px-4 text-sm font-medium text-foreground transition-colors hover:bg-card disabled:opacity-50";
const primary = "h-[42px] rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90";

const COPY: Record<Mode, { kicker: string; title: string; btn: string; placeholder?: string }> = {
  aprovar: { kicker: "APROVAR", title: "Aprovar transferência", btn: "Confirmar aprovação" },
  negar: { kicker: "NEGAR", title: "Negar pedido", btn: "Confirmar negativa", placeholder: "Explique o motivo da negativa" },
  complemento: {
    kicker: "COMPLEMENTO",
    title: "Pedir complemento",
    btn: "Enviar pergunta",
    placeholder: "Ex.: Enviar gasometria arterial recente e definição de medidas de suporte.",
  },
};

/** Barra "DECISÃO DA CENTRAL" + modais de aprovar / negar / pedir complemento. */
export function DecisionPanel({
  id,
  specialty,
  destinations,
  pendLine,
}: {
  id: string;
  specialty: string | null;
  destinations: Hospital[];
  pendLine: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode | null>(null);
  const [pending, start] = useTransition();
  const matching = destinations.filter((d) => !!specialty && d.specialties.includes(specialty));
  const sorted = [...matching, ...destinations.filter((d) => !matching.includes(d))];
  const [dest, setDest] = useState(matching[0]?.id ?? "");
  const [code, setCode] = useState("");
  const [text, setText] = useState("");

  const valid = mode === "aprovar" ? !!dest : mode === "negar" ? !!code && !!text.trim() : mode === "complemento" ? !!text.trim() : false;

  const run = (fn: () => Promise<ActionResult>, msg: string) =>
    start(async () => {
      const res = await fn();
      if (res.ok) {
        toast.success(msg);
        setMode(null);
        router.push("/central");
        return;
      }
      toast.error(res.error);
      // Se outro regulador decidiu antes, fecha o diálogo e mostra o estado atual do pedido.
      if (res.error.startsWith("Outro regulador")) {
        setMode(null);
        router.refresh();
      }
    });

  const open = (m: Mode) => {
    setText("");
    setCode("");
    setDest(matching[0]?.id ?? "");
    setMode(m);
  };

  function confirm() {
    if (!valid || pending) return;
    if (mode === "aprovar") run(() => approveRequest(id, dest), "Pedido aprovado");
    if (mode === "negar") run(() => denyRequest(id, code, text), "Pedido negado");
    if (mode === "complemento") run(() => requestComplement(id, text), "Complemento solicitado");
  }

  const copy = mode ? COPY[mode] : null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-4 rounded-[10px] border border-line2 bg-panel2 py-3.5 pr-3.5 pl-[18px]">
        <span className="label-mono">Decisão da central</span>
        <span className="min-w-[160px] flex-1 text-[13.5px] text-muted-foreground">{pendLine}</span>
        <div className="flex flex-wrap gap-2 max-[719px]:w-full max-[719px]:[&>button]:flex-1">
          <button className={outline} onClick={() => open("complemento")}>
            Pedir complemento
          </button>
          <button className={outline} onClick={() => open("negar")}>
            Negar
          </button>
          <button className={primary} onClick={() => open("aprovar")}>
            Aprovar transferência
          </button>
        </div>
      </div>

      <Dialog.Root open={mode !== null} onOpenChange={(o) => !o && setMode(null)}>
        <Dialog.Portal>
          <Dialog.Backdrop className="animate-lj-pop fixed inset-0 z-50 bg-overlay" />
          <Dialog.Popup className="animate-lj-pop fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-48px)] w-[calc(100%-48px)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 flex-col gap-[18px] overflow-y-auto rounded-xl border border-line2 bg-card p-6 text-foreground shadow-pop outline-none">
            {copy && (
              <>
                <div className="flex flex-col gap-1.5">
                  <span className="label-mono">{copy.kicker}</span>
                  <Dialog.Title className="text-[22px] font-medium tracking-[-0.015em]">{copy.title}</Dialog.Title>
                  <Dialog.Description className="text-muted-foreground">
                    {mode === "aprovar"
                      ? specialty
                        ? `Escolha o hospital de destino. Os que têm ${specialty} aparecem primeiro.`
                        : "Escolha o hospital de destino."
                      : mode === "negar"
                        ? "O motivo é obrigatório e será enviado ao hospital solicitante."
                        : "O pedido volta para o solicitante com a sua pergunta."}
                  </Dialog.Description>
                </div>

                {mode === "aprovar" && (
                  <div role="radiogroup" aria-label="Hospital de destino" className="flex flex-col gap-1.5">
                    {sorted.map((d) => {
                      const on = dest === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => setDest(d.id)}
                          className={cn(
                            "flex items-center gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors",
                            on ? "border-primary bg-primary-soft" : "border-line bg-transparent hover:border-line2",
                          )}
                        >
                          <span className={cn("grid size-4 shrink-0 place-items-center rounded-full border-[1.5px]", on ? "border-primary" : "border-line2")}>
                            <span className={cn("size-[7px] rounded-full", on ? "bg-primary" : "bg-transparent")} />
                          </span>
                          <span className="flex flex-1 flex-col">
                            <span className="font-medium">{d.name}</span>
                            <span className="text-[12.5px] text-muted-foreground">{d.city}</span>
                          </span>
                          {matching.includes(d) && specialty && (
                            <span className="font-mono text-[10px] tracking-[0.08em] text-primary">TEM {specialty.toUpperCase()}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {mode === "negar" && (
                  <select value={code} onChange={(e) => setCode(e.target.value)} aria-label="Motivo da negativa" className="field h-11 px-2.5 text-[14.5px]">
                    <option value="" disabled>
                      Motivo…
                    </option>
                    {DENIAL_REASONS.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                )}

                {(mode === "negar" || mode === "complemento") && (
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    rows={3}
                    placeholder={copy.placeholder}
                    aria-label={mode === "negar" ? "Explicação da negativa" : "Pergunta para o solicitante"}
                    className="field resize-y px-3.5 py-3 text-[14.5px] leading-[1.55]"
                  />
                )}

                <div className="flex justify-end gap-2">
                  <Dialog.Close className="h-[42px] rounded-lg border border-line2 px-4 text-sm text-foreground transition-colors hover:bg-panel2">
                    Cancelar
                  </Dialog.Close>
                  <button
                    onClick={confirm}
                    aria-disabled={!valid || pending}
                    className={cn(
                      "h-[42px] rounded-lg px-[18px] text-sm font-semibold transition-opacity",
                      mode === "negar" ? "bg-sev-alto text-on-sev" : "bg-primary text-primary-foreground",
                      valid && !pending ? "hover:opacity-90" : "cursor-not-allowed opacity-45",
                    )}
                  >
                    {pending ? "Enviando…" : copy.btn}
                  </button>
                </div>
              </>
            )}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
