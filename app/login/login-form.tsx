"use client";

import { useActionState, useRef } from "react";
import { Loader2 } from "lucide-react";
import { signIn, type LoginState } from "@/app/actions/auth";

export type DemoAccount = { label: string; sub: string; email: string; password: string };

const input = "field h-[46px] px-3.5 text-[15px]";

export function LoginForm({ demo = [] }: { demo?: DemoAccount[] }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  const form = useRef<HTMLFormElement>(null);

  function loginAs(d: DemoAccount) {
    const f = form.current;
    if (!f) return;
    (f.elements.namedItem("email") as HTMLInputElement).value = d.email;
    (f.elements.namedItem("password") as HTMLInputElement).value = d.password;
    f.requestSubmit();
  }

  return (
    <>
      <form ref={form} action={action} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          <span className="label-mono">E-mail</span>
          <input name="email" type="email" autoComplete="email" required defaultValue={state.email} placeholder="nome@hospital.gov.br" className={input} />
        </label>
        <label className="flex flex-col gap-2">
          <span className="label-mono">Senha</span>
          <input name="password" type="password" autoComplete="current-password" required placeholder="••••••••" className={input} />
        </label>
        {state.error && (
          <p role="alert" className="rounded-lg border border-sev-alto-line px-3.5 py-2.5 text-sm text-sev-alto">
            {state.error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="mt-1.5 flex h-[46px] items-center justify-center gap-2 rounded-lg bg-primary text-[15px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending && <Loader2 className="size-4 animate-spin" />}
          Entrar
        </button>
      </form>

      {demo.length > 0 && (
        <div className="flex flex-col gap-3 border-t pt-[22px]">
          <span className="label-mono">Contas de demonstração</span>
          <div className={demo.length > 2 ? "grid grid-cols-3 gap-2" : "grid grid-cols-2 gap-2"}>
            {demo.map((d) => (
              <button
                key={d.email}
                type="button"
                disabled={pending}
                onClick={() => loginAs(d)}
                className="flex flex-col items-start gap-0.5 rounded-lg border bg-background px-3.5 py-3 text-left transition-colors hover:border-line2"
              >
                <span className="font-semibold">{d.label}</span>
                <span className="text-[12.5px] text-muted-foreground">{d.sub}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
