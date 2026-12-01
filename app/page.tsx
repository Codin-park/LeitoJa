import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "LeitoJá — pedidos de vaga completos e fila de regulação por gravidade",
  description:
    "O LeitoJá ajuda hospitais pequenos a pedir vaga em hospitais maiores: a IA monta o pedido a partir do prontuário, com fonte em cada afirmação, e a central de regulação recebe uma fila ordenada por gravidade.",
};

const REPO = "https://github.com/Codin-park/LeitoJa";

const AUDIENCE = [
  {
    kicker: "HOSPITAL SOLICITANTE",
    title: "Médico de plantão no hospital pequeno",
    text: "Pede a vaga sem perder tempo: a IA monta o pedido a partir do prontuário e avisa o que falta antes de enviar.",
  },
  {
    kicker: "CENTRAL DE REGULAÇÃO",
    title: "Médico regulador",
    text: "Recebe pedidos completos numa fila em tempo real, já ordenada por gravidade, e decide com um clique.",
  },
  {
    kicker: "SECRETARIA DE SAÚDE",
    title: "Gestão da regulação",
    text: "Concede e revoga acessos por perfil e hospital, e acompanha tempo de decisão e motivos de negativa.",
  },
];

const STEPS = [
  { n: "01", title: "A IA lê o prontuário", text: "Evoluções, sinais vitais, exames e medicações viram um pedido estruturado: motivo, especialidade, leito, prioridade e resumo clínico." },
  { n: "02", title: "Cada frase tem fonte", text: "Clique em qualquer afirmação e veja o trecho original do prontuário. Frase sem fonte confirmada é descartada: a IA não inventa dado." },
  { n: "03", title: "Pendências antes do envio", text: "O sistema aponta o que o regulador vai exigir e ainda não está no prontuário, como uma gasometria recente." },
  { n: "04", title: "Fila por gravidade, ao vivo", text: "A central vê os pedidos ordenados por prioridade e NEWS2, aprova escolhendo o destino, nega com motivo ou pede complemento." },
];

const FEATURES = [
  { k: "NEWS2", t: "Escore de gravidade calculado pelo sistema a partir dos sinais vitais, nunca pela IA." },
  { k: "SEPSE", t: "Risco experimental estimado por um modelo treinado em 40.336 pacientes reais de UTI (PhysioNet 2019, AUROC 0,75)." },
  { k: "ACESSO", t: "Cada hospital vê só os próprios pacientes; a central vê só pedidos enviados. Sem cadastro aberto." },
  { k: "PAINEL", t: "Tempo médio até a decisão, taxa de aprovação e motivos de negativa mais comuns." },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-40 flex h-14 items-center gap-4 border-b bg-background/90 px-4 font-mono text-xs tracking-[0.1em] backdrop-blur min-[720px]:px-8">
        <span>
          <span className="font-semibold">LEITOJÁ</span>
          <span className="hidden text-muted-foreground min-[520px]:inline"> / REGULAÇÃO DE LEITOS</span>
        </span>
        <nav className="ml-auto flex items-center gap-1">
          <a href={REPO} target="_blank" rel="noreferrer" className="rounded-md px-3 py-2 text-muted-foreground transition-colors hover:text-foreground">
            GITHUB
          </a>
          <Link href="/login" className="rounded-md bg-primary px-3.5 py-2 font-semibold text-primary-foreground transition-opacity hover:opacity-90">
            ENTRAR
          </Link>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-[1120px] flex-col gap-20 px-4 pt-16 pb-24 min-[720px]:px-8 min-[720px]:pt-24">
        {/* Hero */}
        <section className="flex flex-col gap-8">
          <span className="flex items-center gap-2 font-mono text-xs tracking-[0.1em] text-primary">
            <span className="size-[7px] animate-lj-pulse rounded-full bg-primary" />
            PROJETO DE HACKATHON · DADOS DE PACIENTES FICTÍCIOS
          </span>
          <h1 className="max-w-[900px] text-[40px] leading-[1.08] font-medium tracking-[-0.03em] text-balance min-[720px]:text-[60px]">
            Pedidos de vaga completos, com fonte, e uma fila de regulação ordenada por gravidade.
          </h1>
          <p className="max-w-[680px] text-[17px] leading-relaxed text-muted-foreground text-pretty">
            Quando um hospital pequeno precisa transferir um paciente, o pedido chega à central de regulação incompleto e confuso. O
            regulador demora para entender o caso e muitas vezes devolve ou nega por falta de informação. O LeitoJá resolve os dois
            lados: monta o pedido a partir do prontuário e entrega à central uma fila clara, priorizada pela gravidade.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/login"
              className="flex h-12 items-center rounded-lg bg-primary px-6 text-[15px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Testar o LeitoJá
            </Link>
            <a
              href={REPO}
              target="_blank"
              rel="noreferrer"
              className="flex h-12 items-center rounded-lg border px-6 text-[15px] text-foreground transition-colors hover:bg-panel2"
            >
              Ver o código e o README
            </a>
          </div>
        </section>

        {/* Para quem */}
        <section className="flex flex-col gap-6">
          <h2 className="label-mono">Para quem é</h2>
          <div className="grid gap-3 min-[860px]:grid-cols-3">
            {AUDIENCE.map((a) => (
              <div key={a.kicker} className="flex flex-col gap-2.5 rounded-[10px] border bg-card p-[22px]">
                <span className="font-mono text-[11px] tracking-[0.1em] text-primary">{a.kicker}</span>
                <h3 className="text-[19px] font-medium tracking-[-0.01em]">{a.title}</h3>
                <p className="leading-relaxed text-muted-foreground">{a.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Como funciona */}
        <section className="flex flex-col gap-6">
          <h2 className="label-mono">Como funciona</h2>
          <ol className="grid gap-px overflow-hidden rounded-[10px] border bg-border min-[860px]:grid-cols-4">
            {STEPS.map((s) => (
              <li key={s.n} className="flex flex-col gap-3 bg-card p-[22px]">
                <span className="font-mono text-[32px] leading-none font-medium text-line2">{s.n}</span>
                <h3 className="text-[17px] font-medium">{s.title}</h3>
                <p className="text-[14.5px] leading-relaxed text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Diferenciais */}
        <section className="flex flex-col gap-6">
          <h2 className="label-mono">O que tem dentro</h2>
          <div className="grid gap-x-10 gap-y-5 min-[720px]:grid-cols-2">
            {FEATURES.map((f) => (
              <div key={f.k} className="flex gap-4 border-t pt-5">
                <span className="w-16 shrink-0 font-mono text-[12px] tracking-[0.1em] text-primary">{f.k}</span>
                <p className="leading-relaxed text-muted-foreground">{f.t}</p>
              </div>
            ))}
          </div>
          <p className="text-[13.5px] text-muted-foreground">
            A IA sugere; quem decide é sempre um médico. O LeitoJá complementa o sistema oficial de regulação, não o substitui.
          </p>
        </section>

        {/* Testar */}
        <section className="flex flex-col gap-6 rounded-[10px] border bg-card p-[22px] min-[720px]:p-8">
          <div className="flex flex-col gap-2">
            <h2 className="label-mono">Teste agora</h2>
            <p className="text-[22px] font-medium tracking-[-0.01em]">Na tela de entrada há botões que entram com um clique em cada perfil.</p>
            <p className="text-muted-foreground">
              Dica: abra o Hospital numa janela e a Central numa janela anônima, lado a lado, para ver o pedido chegar na fila em tempo real.
            </p>
          </div>
          <div className="grid gap-px overflow-hidden rounded-lg border bg-border font-mono text-[13px] min-[720px]:grid-cols-3">
            {[
              ["HOSPITAL", "solicitante@leitoja.test"],
              ["CENTRAL", "central@leitoja.test"],
              ["SECRETARIA", "admin@leitoja.test"],
            ].map(([k, e]) => (
              <div key={k} className="flex flex-col gap-1 bg-background px-4 py-3">
                <span className="text-[11px] tracking-[0.1em] text-muted-foreground">{k}</span>
                <span className="break-all">{e}</span>
              </div>
            ))}
          </div>
          <p className="font-mono text-[12.5px] text-muted-foreground">
            SENHA DAS TRÊS CONTAS: <span className="text-foreground">LeitoJa-demo-2026</span>
          </p>
          <Link
            href="/login"
            className="flex h-12 w-fit items-center rounded-lg bg-primary px-6 text-[15px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Entrar no LeitoJá
          </Link>
        </section>
      </main>

      <footer className="border-t px-4 py-8 font-mono text-[11.5px] tracking-[0.06em] text-muted-foreground min-[720px]:px-8">
        <div className="mx-auto flex max-w-[1120px] flex-wrap justify-between gap-3">
          <span>LEITOJÁ · PACIENTES FICTÍCIOS · NÃO USAR COM DADOS REAIS</span>
          <span>
            MODELO DE SEPSE:{" "}
            <a href="https://physionet.org/content/challenge-2019/1.0.0/" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">
              PHYSIONET/CINC 2019
            </a>{" "}
            (CC BY 4.0)
          </span>
        </div>
      </footer>
    </div>
  );
}
