import { getUser } from "@/lib/auth";
import { NotFoundView } from "@/components/states";

export default async function NotFound() {
  const user = await getUser();
  return user?.role === "central" ? (
    <NotFoundView href="/central" label="Voltar para a fila" />
  ) : (
    <NotFoundView href="/solicitante" label="Voltar para pacientes" />
  );
}
