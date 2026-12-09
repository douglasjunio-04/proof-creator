// Pilha de desfazer/refazer genérica, com agrupamento de alterações rápidas
// (ex.: digitação) num único passo.

export interface HistoryState<T> {
  past: T[];
  future: T[];
  lastKey: string | null;
  lastAt: number;
}

export const MAX_HISTORY = 100;
export const COALESCE_MS = 800;

export const emptyHistory = <T,>(): HistoryState<T> => ({ past: [], future: [], lastKey: null, lastAt: 0 });

/** Registra `prev` como passo anterior antes de aplicar uma alteração. */
export function record<T>(h: HistoryState<T>, prev: T, key: string | null, now = Date.now()): HistoryState<T> {
  const coalesce = key !== null && key === h.lastKey && now - h.lastAt < COALESCE_MS && h.past.length > 0;
  if (coalesce) return { ...h, future: [], lastAt: now };
  const past = [...h.past, prev];
  if (past.length > MAX_HISTORY) past.shift();
  return { past, future: [], lastKey: key, lastAt: now };
}

export function undo<T>(h: HistoryState<T>, current: T): { h: HistoryState<T>; value: T } | null {
  if (!h.past.length) return null;
  const value = h.past[h.past.length - 1];
  return { h: { past: h.past.slice(0, -1), future: [current, ...h.future], lastKey: null, lastAt: 0 }, value };
}

export function redo<T>(h: HistoryState<T>, current: T): { h: HistoryState<T>; value: T } | null {
  if (!h.future.length) return null;
  const [value, ...rest] = h.future;
  return { h: { past: [...h.past, current], future: rest, lastKey: null, lastAt: 0 }, value };
}
