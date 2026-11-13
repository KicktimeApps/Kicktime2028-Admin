import { useCallback, useEffect, useRef } from "react";
import { create } from "zustand";
import { usePinStore } from "./pin";

/**
 * Daten der Bereiche – außerhalb der Seiten gespeichert. Ein Bereich lädt nur
 * beim ersten Öffnen; beim Zurückwechseln ist alles sofort wieder da. Neu
 * geladen wird nur über den Aktualisieren-Knopf (oder nach eigenen Änderungen).
 * Ausdrücklicher Wunsch des Betreibers. Beim Sperren wird alles vergessen.
 */
type Cache = {
  values: Record<string, unknown>;
  loaded: Record<string, true>;
  /** Wann die Daten eines Bereichs zuletzt vom Server kamen („Stand 14:32“). */
  stamps: Record<string, number>;
};
const useCache = create<Cache>(() => ({ values: {}, loaded: {}, stamps: {} }));
/** Schlüssel, die Server-Daten halten (über `useLoadOnce` geladen) – nur die bekommen eine Zeit. */
const dataKeys = new Set<string>();

usePinStore.subscribe((s, prev) => {
  if (prev.pin && !s.pin) useCache.setState({ values: {}, loaded: {}, stamps: {} });
});

/** Zeit für `key` setzen – für Bereiche, deren Daten unter anderen Schlüsseln liegen. */
export function markLoaded(key: string) {
  useCache.setState((s) => ({ stamps: { ...s.stamps, [key]: Date.now() } }));
}

/** Ältester Stand der genannten Bereiche (ms) oder null, solange einer noch fehlt. */
export function useLoadedAt(keys: string[]): number | null {
  return useCache((s) => {
    let oldest: number | null = null;
    for (const k of keys) {
      const t = s.stamps[k];
      if (t === undefined) return null;
      oldest = oldest === null ? t : Math.min(oldest, t);
    }
    return oldest;
  });
}

/**
 * Daten von außen eintragen (Startbildschirm nach dem Entsperren). `loaded`
 * nennt die Bereiche, die damit fertig geladen sind – sie laden beim Öffnen nicht
 * noch einmal. Was fehlschlug, fehlt dort und lädt der Bereich dann selbst.
 */
export function primeCache(values: Record<string, unknown>, loaded: string[]) {
  const now = Date.now();
  useCache.setState((s) => ({
    values: { ...s.values, ...values },
    loaded: { ...s.loaded, ...Object.fromEntries(loaded.map((k) => [k, true as const])) },
    stamps: { ...s.stamps, ...Object.fromEntries(loaded.map((k) => [k, now])) },
  }));
}

/** Wie `useState`, aber der Wert bleibt über Seitenwechsel erhalten (Schlüssel = `key`). */
export function useCachedState<T>(
  key: string,
  initial: T,
): [T, (next: T | ((prev: T) => T)) => void] {
  // Fester Startwert – sonst sähe der Speicher bei jedem Zeichnen einen neuen Wert.
  const start = useRef(initial).current;
  const value = useCache((s) => (key in s.values ? (s.values[key] as T) : start));
  const set = useCallback(
    (next: T | ((prev: T) => T)) =>
      useCache.setState((s) => {
        const prev = (key in s.values ? s.values[key] : start) as T;
        const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        // Neue Server-Daten (nicht „lädt“ = null/undefined) → Zeit merken.
        const stamped = dataKeys.has(key) && v != null;
        return {
          values: { ...s.values, [key]: v },
          ...(stamped && { stamps: { ...s.stamps, [key]: Date.now() } }),
        };
      }),
    [key, start],
  );
  return [value, set];
}

/** Lädt nur, wenn `key` seit dem Entsperren noch nie geladen wurde. */
export function useLoadOnce(key: string, load: () => unknown) {
  dataKeys.add(key);
  useEffect(() => {
    if (useCache.getState().loaded[key]) return;
    useCache.setState((s) => ({ loaded: { ...s.loaded, [key]: true } }));
    void load();
  }, [key, load]);
}
