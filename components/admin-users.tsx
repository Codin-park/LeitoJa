"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createUser, setUserActive } from "@/app/actions/admin";
import { fmtStamp } from "@/lib/format";
import { cn } from "@/lib/utils";

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  hospital: string | null;
  active: boolean;
  lastSignIn: string | null;
  isMe: boolean;
};

const card = "flex flex-col gap-4 rounded-[10px] border bg-card p-[18px]";
const cta =
  "flex h-11 items-center justify-center rounded-lg bg-primary px-4 text-[14.5px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50";
const ROLE_LABEL: Record<string, string> = { admin: "ADMIN", central: "CENTRAL", solicitante: "SOLICITANTE" };

/** Senha inicial legível, para o administrador repassar ao usuário. */
function randomPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export function AdminUsers({ users, hospitals }: { users: AdminUserRow[]; hospitals: { id: string; name: string }[] }) {
  return (
    <div className="grid items-start gap-5 min-[1080px]:grid-cols-[360px_minmax(0,1fr)]">
      <NewUserForm hospitals={hospitals} />
      <UserTable users={users} />
    </div>
  );
}

function NewUserForm({ hospitals }: { hospitals: { id: string; name: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"solicitante" | "central">("solicitante");
  const [hospital, setHospital] = useState(hospitals[0]?.id ?? "");
  const [password, setPassword] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = await createUser({ name, email, role, hospital_id: hospital, password });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Usuário criado. Repasse o e-mail e a senha inicial para ${name.trim()}.`);
      setName("");
      setEmail("");
      setPassword("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className={card}>
      <span className="label-mono">Novo usuário</span>

      <label className="flex flex-col gap-1.5">
        <span className="font-mono text-[11px] tracking-[0.08em] text-muted-foreground">NOME</span>
        <input value={name} onChange={(e) => setName(e.target.value)} className="field h-11 px-3.5 text-[14.5px]" placeholder="Dra. Maria Souza" required />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="font-mono text-[11px] tracking-[0.08em] text-muted-foreground">E-MAIL</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field h-11 px-3.5 text-[14.5px]" placeholder="nome@hospital.gov.br" required />
      </label>

      <div className="flex flex-col gap-1.5">
        <span className="font-mono text-[11px] tracking-[0.08em] text-muted-foreground">PERFIL</span>
        <div role="radiogroup" className="grid grid-cols-2 gap-1 rounded-lg border p-[3px] font-mono text-[11.5px] tracking-[0.06em]">
          {(["solicitante", "central"] as const).map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={role === r}
              onClick={() => setRole(r)}
              className={cn("rounded-md py-2 transition-colors", role === r ? "bg-panel2 text-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              {r === "solicitante" ? "HOSPITAL SOLICITANTE" : "CENTRAL"}
            </button>
          ))}
        </div>
      </div>

      {role === "solicitante" && (
        <label className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] tracking-[0.08em] text-muted-foreground">HOSPITAL</span>
          <select value={hospital} onChange={(e) => setHospital(e.target.value)} className="field h-11 px-2.5 text-[14.5px]">
            {hospitals.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        </label>
      )}

      <label className="flex flex-col gap-1.5">
        <span className="flex items-center justify-between font-mono text-[11px] tracking-[0.08em] text-muted-foreground">
          SENHA INICIAL
          <button type="button" onClick={() => setPassword(randomPassword())} className="text-primary hover:underline">
            GERAR
          </button>
        </span>
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="field h-11 px-3.5 font-mono text-[14.5px]"
          placeholder="mínimo 8 caracteres"
          minLength={8}
          required
        />
      </label>

      <button type="submit" className={cta} disabled={pending}>
        {pending ? "Criando…" : "Criar usuário"}
      </button>
      <p className="text-[12px] leading-snug text-muted-foreground">
        O acesso é concedido pela secretaria de saúde. O hospital define quais pacientes o solicitante vê.
      </p>
    </form>
  );
}

function UserTable({ users }: { users: AdminUserRow[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);

  function toggle(u: AdminUserRow) {
    setBusy(u.id);
    start(async () => {
      const res = await setUserActive(u.id, !u.active);
      if (res.ok) toast.success(u.active ? `Acesso de ${u.email} desativado.` : `Acesso de ${u.email} reativado.`);
      else toast.error(res.error);
      setBusy(null);
      router.refresh();
    });
  }

  return (
    <div className="overflow-hidden rounded-[10px] border bg-card">
      <div className="hidden grid-cols-[minmax(0,1.6fr)_110px_minmax(0,1.2fr)_120px_110px] gap-4 border-b px-[18px] py-3 font-mono text-[11px] tracking-[0.08em] text-muted-foreground min-[900px]:grid">
        <span>USUÁRIO</span>
        <span>PERFIL</span>
        <span>HOSPITAL</span>
        <span>ÚLTIMO ACESSO</span>
        <span />
      </div>
      <ul className="divide-y">
        {users.map((u) => (
          <li
            key={u.id}
            className={cn(
              "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-[18px] py-3.5 min-[900px]:grid-cols-[minmax(0,1.6fr)_110px_minmax(0,1.2fr)_120px_110px]",
              !u.active && "opacity-55",
            )}
          >
            <div className="min-w-0">
              <div className="truncate text-[15px]">
                {u.name || "—"} {u.isMe && <span className="font-mono text-[11px] text-muted-foreground">(você)</span>}
              </div>
              <div className="truncate font-mono text-[12px] text-muted-foreground">{u.email}</div>
            </div>
            <span className={cn("font-mono text-[11px] tracking-[0.08em]", u.role === "central" ? "text-primary" : "text-muted-foreground")}>
              {ROLE_LABEL[u.role] ?? "SEM PERFIL"}
            </span>
            <span className="col-span-2 truncate text-[13px] text-muted-foreground min-[900px]:col-span-1">{u.hospital ?? "—"}</span>
            <span className="font-mono text-[12px] text-muted-foreground">{u.lastSignIn ? fmtStamp(u.lastSignIn) : "nunca"}</span>
            <div className="flex justify-end">
              {u.role !== "admin" && !u.isMe && (
                <button
                  type="button"
                  onClick={() => toggle(u)}
                  disabled={pending && busy === u.id}
                  className={cn(
                    "rounded-md border px-2.5 py-1.5 font-mono text-[11px] tracking-[0.06em] transition-colors disabled:opacity-50",
                    u.active ? "text-muted-foreground hover:border-sev-alto-line hover:text-sev-alto" : "text-primary hover:bg-panel2",
                  )}
                >
                  {u.active ? "DESATIVAR" : "REATIVAR"}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
