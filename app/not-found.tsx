import { getUser } from "@/lib/auth";
import { NotFoundView } from "@/components/states";

/** Rotas inexistentes (fora do grupo autenticado). */
export default async function NotFound() {
  const user = await getUser().catch(() => null);
  return (
    <main className="px-3.5 pt-5 pb-20 min-[720px]:px-6 min-[720px]:pt-7">
      <div className="mx-auto w-full max-w-[1400px]">
        <NotFoundView
          href={user ? (user.role === "central" ? "/central" : "/solicitante") : "/login"}
          label={user ? (user.role === "central" ? "Voltar para a fila" : "Voltar para pacientes") : "Ir para o login"}
        />
      </div>
    </main>
  );
}
