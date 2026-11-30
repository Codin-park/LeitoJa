import { AppHeader } from "@/components/app-header";
import { ConnectionBanner } from "@/components/live-indicator";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppHeader />
      <ConnectionBanner />
      <main className="px-3.5 pt-5 pb-20 min-[720px]:px-6 min-[720px]:pt-7 min-[720px]:pb-24">
        <div className="mx-auto w-full max-w-[1400px]">{children}</div>
      </main>
    </>
  );
}
