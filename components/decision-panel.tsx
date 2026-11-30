"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, X, MessageSquareMore } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { approveRequest, denyRequest, requestComplement, type ActionResult } from "@/app/actions/pedidos";
import { DENIAL_REASONS, type Hospital } from "@/lib/types";

type Mode = "aprovar" | "negar" | "complemento" | null;

export function DecisionPanel({ id, specialty, destinations }: { id: string; specialty: string | null; destinations: Hospital[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(null);
  const [pending, start] = useTransition();
  const matching = destinations.filter((d) => !specialty || d.specialties.includes(specialty));
  const others = destinations.filter((d) => !matching.includes(d));
  const [dest, setDest] = useState(matching[0]?.id ?? "");
  const [code, setCode] = useState("");
  const [text, setText] = useState("");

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
    setMode(m);
  };

  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <Button size="lg" className="h-11" onClick={() => open("aprovar")}>
          <Check /> Aprovar
        </Button>
        <Button size="lg" variant="outline" className="h-11" aria-label="Pedir complemento" onClick={() => open("complemento")}>
          <MessageSquareMore /> <span className="hidden sm:inline">Pedir</span> complemento
        </Button>
        <Button size="lg" variant="outline" className="h-11" onClick={() => open("negar")}>
          <X /> Negar
        </Button>
      </div>

      <Dialog open={mode !== null} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent className="sm:max-w-md">
          {mode === "aprovar" && (
            <>
              <DialogHeader>
                <DialogTitle>Aprovar transferência</DialogTitle>
                <DialogDescription>Escolha o hospital de destino. Os que têm {specialty} aparecem primeiro.</DialogDescription>
              </DialogHeader>
              <NativeSelect value={dest} onChange={(e) => setDest(e.target.value)}>
                <option value="" disabled>
                  Selecione…
                </option>
                {matching.length > 0 && (
                  <optgroup label={`Com ${specialty}`}>
                    {matching.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} — {d.city}
                      </option>
                    ))}
                  </optgroup>
                )}
                {others.length > 0 && (
                  <optgroup label="Outros">
                    {others.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} — {d.city}
                      </option>
                    ))}
                  </optgroup>
                )}
              </NativeSelect>
              <DialogFooter>
                <Button variant="outline" onClick={() => setMode(null)}>Cancelar</Button>
                <Button disabled={!dest || pending} onClick={() => run(() => approveRequest(id, dest), "Pedido aprovado")}>
                  Confirmar aprovação
                </Button>
              </DialogFooter>
            </>
          )}

          {mode === "negar" && (
            <>
              <DialogHeader>
                <DialogTitle>Negar pedido</DialogTitle>
                <DialogDescription>O motivo é obrigatório e será enviado ao hospital solicitante.</DialogDescription>
              </DialogHeader>
              <NativeSelect value={code} onChange={(e) => setCode(e.target.value)}>
                <option value="" disabled>
                  Motivo…
                </option>
                {DENIAL_REASONS.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label}
                  </option>
                ))}
              </NativeSelect>
              <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Explique o motivo da negativa" />
              <DialogFooter>
                <Button variant="outline" onClick={() => setMode(null)}>Cancelar</Button>
                <Button variant="destructive" disabled={!code || !text.trim() || pending} onClick={() => run(() => denyRequest(id, code, text), "Pedido negado")}>
                  Confirmar negativa
                </Button>
              </DialogFooter>
            </>
          )}

          {mode === "complemento" && (
            <>
              <DialogHeader>
                <DialogTitle>Pedir complemento</DialogTitle>
                <DialogDescription>O pedido volta para o solicitante com a sua pergunta.</DialogDescription>
              </DialogHeader>
              <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Ex.: Enviar gasometria arterial recente e definição de medidas de suporte." />
              <DialogFooter>
                <Button variant="outline" onClick={() => setMode(null)}>Cancelar</Button>
                <Button disabled={!text.trim() || pending} onClick={() => run(() => requestComplement(id, text), "Complemento solicitado")}>
                  Enviar pergunta
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
