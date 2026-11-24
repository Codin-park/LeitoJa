"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"

const dot = (cls: string) => <span className={`size-[7px] rounded-full ${cls}`} />

/** Toast "sala de controle": topo central, painel com borda accent e um ponto. */
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      position="top-center"
      offset={68}
      mobileOffset={68}
      icons={{
        success: dot("bg-primary"),
        info: dot("bg-primary"),
        warning: dot("bg-sev-medio"),
        error: dot("bg-sev-alto"),
        loading: dot("bg-primary animate-lj-pulse"),
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-center gap-2.5 rounded-lg border border-primary bg-panel2 px-4 py-[11px] font-sans text-sm text-foreground shadow-pop",
          error: "border-sev-alto",
          icon: "flex items-center",
          title: "font-normal",
          description: "text-muted-foreground",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
