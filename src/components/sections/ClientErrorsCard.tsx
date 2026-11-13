import { RefreshCw } from "lucide-react";
import { useCallback, useState } from "react";
import { useCachedState, useLoadOnce } from "@/lib/page-cache";
import { usePin } from "@/lib/pin";
import { cn } from "@/lib/utils";
import { fetchClientErrors, type ClientError } from "@/services/admin";
import { Card } from "./shared";
import { fmtTime } from "./use-action";

const CATEGORY: Record<string, string> = {
  api: "Live-Daten",
  supabase: "Server",
  push: "Mitteilungen",
  render: "Anzeige",
  system: "System",
};

/**
 * Fehler, die die KickTime-App bei Nutzern gemeldet hat (`kt_report_error`):
 * Art, kurzer Text, Version – keine Geräte-ID in der Anzeige. Gelöscht nach 30 Tagen.
 * `null` = SQL-Update „Löschfristen …“ noch nicht ausgeführt.
 */
export function ClientErrorsCard() {
  const pin = usePin();
  const [rows, setRows] = useCachedState<ClientError[] | null | undefined>(
    "clienterrors",
    undefined,
  );
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetchClientErrors(pin);
    setLoading(false);
    if (r.ok) setRows(r.data.rows ?? null);
  }, [pin, setRows]);
  useLoadOnce("clienterrors", load);

  return (
    <Card
      title={`Fehler bei Nutzern${rows?.length ? ` (${rows.length})` : ""}`}
      text="Was die App auf den Handys der Nutzer gemeldet hat (letzte 30 Tage, neueste oben)."
      action={
        <button
          type="button"
          onClick={load}
          aria-label="Fehler neu laden"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-muted-foreground"
        >
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
        </button>
      }
    >
      {rows === null ? (
        <p className="text-[12.5px] text-muted-foreground">
          Noch nicht verfügbar – dafür fehlt das SQL-Update „Löschfristen, Fehlermeldungen …“.
        </p>
      ) : (
        <ul className="max-h-80 space-y-1.5 overflow-y-auto rounded-xl bg-subtle p-2 text-[12px]">
          {rows === undefined && <li className="text-muted-foreground">Lädt …</li>}
          {rows?.length === 0 && (
            <li className="text-muted-foreground">Keine Fehler gemeldet 🎉</li>
          )}
          {rows?.map((e) => (
            <li key={e.id} className="break-words">
              <span className="text-muted-foreground tabular">{fmtTime(e.created_at)}</span>{" "}
              <span className="text-primary">{CATEGORY[e.category] ?? e.category}</span>
              {e.app_version && <span className="text-muted-foreground"> · v{e.app_version}</span>}
              <div className="font-mono text-[11.5px]">{e.message}</div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Rät zu einer längeren PIN, wenn der Server meldet, dass sie kurz ist. */
export function PinHint() {
  const [info] = useCachedState<{ weakPin?: boolean } | null>("pininfo", null);
  if (!info?.weakPin) return null;
  return (
    <section className="rounded-2xl border border-gold/40 bg-gold/10 p-3.5 text-[13px]">
      <h3 className="text-[14.5px] font-semibold">PIN ist kurz</h3>
      <p className="mt-1 text-muted-foreground">
        Die Team-PIN hat weniger als 8 Zeichen. Der Server sperrt zwar nach Fehlversuchen, eine
        längere PIN macht Raten aber praktisch unmöglich. Ändern in Supabase → Edge Functions →
        Secrets → <span className="font-mono">ADMIN_PIN</span>.
      </p>
    </section>
  );
}
