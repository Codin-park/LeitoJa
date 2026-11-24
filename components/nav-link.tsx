"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const active = usePathname().startsWith(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-full items-center border-b-2 border-transparent px-3 text-muted-foreground transition-colors hover:text-foreground",
        active && "border-primary text-foreground",
      )}
    >
      {children}
    </Link>
  );
}
