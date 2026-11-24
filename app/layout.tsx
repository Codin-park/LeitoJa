import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "LeitoJá",
  description: "Pedidos de vaga completos, com fonte, e uma fila de regulação ordenada por gravidade.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Escuro é o padrão; o claro fica salvo em cookie pelo botão de tema.
  const light = (await cookies()).get("theme")?.value === "light";
  return (
    <html lang="pt-BR" className={`${geistSans.variable} ${geistMono.variable} ${light ? "" : "dark"}`} suppressHydrationWarning>
      <body className="min-h-dvh font-sans antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
