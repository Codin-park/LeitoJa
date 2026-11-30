"use client";

import { useSyncExternalStore } from "react";

/** Estado compartilhado da conexão Realtime (header, faixa de aviso e LiveRefresh). */
export type LiveState = { online: boolean; since: number | null; reconnecting: boolean; attempt: number };

let state: LiveState = { online: true, since: null, reconnecting: false, attempt: 0 };
const listeners = new Set<() => void>();

function set(next: Partial<LiveState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export const liveStatus = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  connected() {
    set({ online: true, since: null, reconnecting: false });
  },
  lost() {
    if (state.online) set({ online: false, since: Date.now(), reconnecting: false });
    else if (state.reconnecting) set({ reconnecting: false });
  },
  /** Pede ao LiveRefresh que assine o canal de novo. */
  retry() {
    if (state.reconnecting) return;
    set({ reconnecting: true, attempt: state.attempt + 1 });
    // Sem resposta do canal: libera o botão para outra tentativa.
    setTimeout(() => {
      if (state.reconnecting) set({ reconnecting: false });
    }, 8000);
  },
};

const serverState: LiveState = { online: true, since: null, reconnecting: false, attempt: 0 };

export function useLiveStatus() {
  return useSyncExternalStore(liveStatus.subscribe, liveStatus.get, () => serverState);
}
