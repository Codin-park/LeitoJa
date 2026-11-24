import Link from "next/link";

const block = "rounded bg-panel2";

/** Skeleton no formato do cartão da fila. */
export function QueueSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-live="polite">
      <div className="flex flex-col gap-2.5">
        <span className="h-[30px] w-[280px] max-w-[70%] animate-lj-skel rounded-md bg-panel2" />
        <span className="h-3 w-[440px] max-w-[90%] animate-lj-skel rounded bg-panel2" />
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3 min-[720px]:grid-cols-[repeat(auto-fill,minmax(360px,1fr))]">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="flex animate-lj-skel flex-col gap-4 rounded-[10px] border bg-card p-[18px]">
            <div className="flex gap-2.5">
              <span className={`h-[22px] w-[30px] ${block}`} />
              <span className={`h-[22px] w-[90px] ${block}`} />
              <span className={`ml-auto h-[22px] w-11 ${block}`} />
            </div>
            <div className="flex flex-col gap-2">
              <span className={`h-[18px] w-[65%] ${block}`} />
              <span className={`h-3 w-[85%] ${block}`} />
              <span className={`h-3 w-[55%] ${block}`} />
            </div>
            <div className="flex items-end justify-between">
              <span className="h-[58px] w-24 rounded-md bg-panel2" />
              <span className={`h-[34px] w-[88px] ${block}`} />
            </div>
            <span className={`h-11 ${block}`} />
          </div>
        ))}
      </div>
      <span className="font-mono text-[11px] tracking-[0.1em] text-faint">CARREGANDO DADOS…</span>
    </div>
  );
}

/** 404 "monitor": número grande apagado + volta para a área do perfil. */
export function NotFoundView({ href, label }: { href: string; label: string }) {
  return (
    <div className="flex max-w-[560px] flex-col items-start gap-4 py-14">
      <span className="label-mono">Erro 404</span>
      <span className="font-mono text-[120px] leading-[0.85] font-medium text-line2">404</span>
      <h1 className="mt-2 text-[28px] font-medium tracking-[-0.02em]">Pedido não encontrado</h1>
      <p className="text-[15px] text-pretty text-muted-foreground">
        O pedido pode ter sido descartado pelo hospital solicitante, ou este link não pertence ao seu perfil.
      </p>
      <Link
        href={href}
        className="mt-2 flex h-11 items-center rounded-lg bg-primary px-[18px] text-[14.5px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
      >
        {label}
      </Link>
    </div>
  );
}
