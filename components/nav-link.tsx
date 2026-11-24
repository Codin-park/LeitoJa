"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const active = usePathname().startsWith(href);
  return (
    <Link
      href={href}
      className={cn(
        "rounded-md px-2.5 py-1.5 text-muted-foreground transition-colors hover:text-foreground",
        active && "bg-secondary text-foreground",
      )}
    >
      {children}
    </Link>
  );
}
