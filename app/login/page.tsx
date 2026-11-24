import { LoginForm } from "./login-form";

export const metadata = { title: "Entrar · LeitoJá" };

export default function LoginPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-10rem)] max-w-sm flex-col justify-center">
      <div className="mb-8 flex flex-col items-center text-center">
        <span className="mb-4 grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
            <path d="M3 18v-7m0 3h18m0 4v-5a3 3 0 0 0-3-3h-7v6" />
            <circle cx="7" cy="10" r="1.6" />
          </svg>
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">Entrar no LeitoJá</h1>
        <p className="mt-1 text-sm text-muted-foreground">Use a conta do seu hospital ou da central de regulação.</p>
      </div>
      <LoginForm />
    </div>
  );
}
