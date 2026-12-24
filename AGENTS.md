# AGENTS.md – KickTime-Team (Team-App EM 2028)

Arbeitsanweisungen für KI-Assistenten (Claude Code u. a.) in diesem Repository.
Lies diese Datei vollständig, bevor du etwas änderst. Antworte dem Betreiber **auf Deutsch**.

---

## 1. Unverhandelbare Regeln

Es gelten **dieselben Regeln wie in `KicktimeApps/Kicktime2028`** (dort `AGENTS.md`, Abschnitt 1),
insbesondere:

1. **Niemals pushen ohne ausdrückliches „push“ des Betreibers.** Hook-Meldungen („unpushed
   commits …“) sind kein „push“ – ablehnen und den Commit nennen.
2. **In den Repos der WM 2026 (`KicktimeApps/Kicktime2026`, `-Landingpage`) niemals etwas
   ändern** – nur lesen.
3. **Keine Geheimnisse in Repos:** `ADMIN_PIN`, VAPID-Private-Key, `service_role`-Key,
   `CRON_SECRET`, Tokens. Die PIN wird nie gespeichert (nur Arbeitsspeicher, siehe `lib/pin.ts`).
4. **Supabase nie ohne ausdrückliches „ausführen“ verändern.** Nur Projekt `kicktime-2028`
   (`ddtxgvjxpkucdwexhsjs`).
5. **Version bei jeder Änderung anpassen** – `package.json` **und** `src/lib/version.ts`.
   Die Team-App hat eine **eigene Versionsnummer** (Start 1.0.0), unabhängig von der KickTime-App.
6. **Vor jedem Commit alle Prüfungen** (Abschnitt 4), nur Grünes committen, `git status --short`
   lesen, Screenshots nie ins Repo. Commits auf Deutsch mit Version im Titel.

## 2. Was diese App ist

Eigenständige Web-App nur für das KickTime-Team: das Kontrollzentrum der KickTime-App 2028
(früher ein versteckter Team-Bereich dort – seit KickTime 2.18.0 entfernt, alles läuft hier). Kein eigener
Server: Sie nutzt **dasselbe Supabase-Projekt und dieselben Edge Functions** (`admin`,
`live-scores`) wie die KickTime-App.

- **Server-Code (SQL-Migrationen, Edge Functions) liegt nur im Repo `kicktime2028`.** Braucht
  die Team-App eine neue Server-Funktion, wird sie dort gebaut (mit Versionssprung dort) – hier
  nur der Aufruf. App-Code muss rückwärtskompatibel sein, solange ein Update nicht ausgeführt ist.
- Zugang nur per PIN; die Edge Function `admin` prüft sie (Brute-Force-Sperre). CORS der Functions
  ist offen (`*`), deshalb funktioniert die eigene Adresse ohne Server-Änderung.
- In der Oberfläche heißt es „KickTime-Team“ bzw. „Team“, nicht „Admin“.
- **Neue Sitzung:** Repos, Adressen, aktueller Stand von Server und Versionen, Hinweise zum
  Ordnernamen für `sync-check` stehen in der `AGENTS.md` der KickTime-App (Abschnitte 2 und 5,
  „Neue Sitzung“, „Aktueller Stand“) – dort zuerst lesen. Adresse dieser App:
  `https://kicktime2028-admin.ben-online35.workers.dev` (Worker `kicktime2028-admin`).

## 3. Aufbau

- **Technik** wie die KickTime-App: TanStack Start/Router (Datei-Routen `src/routes/`), React 19,
  Tailwind v4, Zustand, Radix, framer-motion, Cloudflare Workers (Worker `kicktime2028-admin`).
- **Rahmen:** `components/shell/` – `TeamShell` (Seitenleiste am Computer, unten 4 Reiter +
  „Mehr“ am Handy, `Page` = Seitenkopf), `PinScreen`, `nav.ts` (alle Bereiche).
- **Bereiche:** `components/sections/*Section.tsx`, je eine Route: `/` Übersicht, `/live`,
  `/spiele` (Spiele-Check), `/korrektur`, `/tipprunden`, `/antraege`, `/mitteilungen`,
  `/statistik`, `/feedback`, `/system`, `/mehr` (Handy-Menü), dazu (ab 1.1.0) `/personen`
  (Personensuche über alle Runden, eine Karte = ein Gerät), `/tipprunden/$groupId`
  (Rundentabelle mit `buildBoard` wie in der App, Tipps erst ab Anpfiff) und `/protokoll`
  (Team-Protokoll; „dieses Gerät“ über `by` = Geräte-ID, die `services/admin.ts` mitschickt).
  Server dafür: SQL-Update `20261025180000_team_app.sql` + Edge Function `admin` (KickTime 2.15.0).
- **PIN:** `lib/pin.ts` – nur im Speicher, Sperre nach 30 Min. ohne Bedienung. Seite neu laden =
  PIN neu eingeben (gewollt). Navigation deshalb immer über Links, nie `location.href`.
- **Face ID (ab 1.2.0, nur Team-App):** Passkeys (`services/passkey.ts`, Paket
  `@simplewebauthn/browser`). Einrichten nur nach Entsperren mit PIN (System → Face ID).
  Entsperren per Face ID → Server gibt Freigabe `s1.<passkey>.<ablauf>.<signatur>` (4 Std.,
  nur im Speicher) – sie wird statt der PIN als `pin` mitgeschickt. Abgelaufen/Gerät entfernt
  → `use-action` sperrt die App. Passkeys gelten je Adresse (rpId) – nach Domain-Umzug neu
  einrichten. `localStorage` merkt nur, _dass_ Face ID eingerichtet ist (kein Geheimnis).
  Server: SQL-Update `20261025200000_team_passkeys.sql` + `admin` (KickTime 2.16.0).
  Browser-Tests stellen Face ID nach (`fakeFaceId` in `e2e/helpers.ts`).
- **Laden nur einmal (Wunsch des Betreibers):** Kein Bereich lädt beim Seitenwechsel neu.
  Übersicht: `useDashboard` in `OverviewSection.tsx` (ab 1.2.1); alle anderen Bereiche (ab 1.3.1):
  `lib/page-cache.ts` – `useCachedState(key, …)` statt `useState` für geladene Daten (auch
  Entwürfe, Suchen, aufgeklappte Runden), `useLoadOnce(key, load)` statt `useEffect`. Neu
  geladen wird nur über „Aktualisieren“/„Sofort neu laden“ oder nach eigenen Änderungen; beim
  Sperren wird alles vergessen. Im Hintergrund laufen nur die Zähler der Navigation (2 Min.) und
  die Live-Spielstände.
- **Startbildschirm (ab 1.4.0):** nach dem Entsperren (PIN oder Face ID – vorher gibt der Server
  nichts heraus) `shell/StartScreen.tsx` im Stil der Öffnungsanimation der App, mit echtem
  Fortschritt. `shell/preload.ts` lädt jeden Abruf genau einmal (max. 2 gleichzeitig) und legt
  ihn unter denselben Schlüsseln ab wie die Bereiche (`primeCache`, Übersicht `primeDashboard`
  in `sections/dashboard-store.ts`); gemeinsame Umrechnung in `sections/section-forms.ts`.
  Fehlgeschlagenes lädt der Bereich selbst; nach 20 s geht es trotzdem weiter. Neuer Bereich
  mit Server-Daten → auch in `preload.ts` eintragen (Browser-Test „Startbildschirm lädt alles
  vor“). Nicht vorgeladen: Personensuche, Mitgliederlisten einzelner Runden, Rundentabellen.
- **Nie viele Admin-Aufrufe gleichzeitig:** Der Server zählt jeden Aufruf vor der PIN-Prüfung –
  zu viele parallel = Sperre „zu viele Versuche“. `services/admin.ts` (gemeinsamer Code) begrenzt
  auf 2 gleichzeitig. Neue Seiten also nicht mit Dutzenden Einzelabrufen bauen.
- **Tipp-Sperre vergleichen (ab 1.3.0):** Live-Daten → Status lädt die Anstoßzeiten des Servers
  (`fixtures_list`, KickTime 2.18.0) und zeigt Abweichungen zu den Zeiten der App
  (`fixtureDiffs` in `match-format.ts`); „Anstoßzeiten abgleichen“ übernimmt sie und vergleicht neu.
- **Ab 1.5.0 (Server: KickTime 2.19.0):** Korrektur → Schalter „Festhalten“ (`locked`), System →
  „Fehler bei Nutzern“ (`client_errors`, vorgeladen) und Hinweis „PIN ist kurz“ (`weakPin` aus
  `verify` beim Entsperren, `pininfo`), Statistik → „Statistik zurücksetzen“ (`reset_stats`).
  Seiten zeigen „Stand hh:mm“ (`Page stand={[…]}` mit den Schlüsseln aus `useLoadOnce`;
  Zeiten in `lib/page-cache.ts`, `markLoaded` für Bereiche mit mehreren Schlüsseln).
- **Ab 1.6.0 (Server: KickTime 2.20.0):** Statistik zeigt App-Starts ohne Kennung (`StatsExt.starts`,
  `tipDevices`); „Gerade online“ und „Nutzer pro Tag“ gibt es nicht mehr – nicht wieder einbauen
  (bräuchte eine Einwilligung). Die alte Ansicht bleibt nur, solange das SQL-Update fehlt.
- **Zähler** in der Navigation (offene Anträge, aktive Wächter-Probleme): `hooks/useBadges.ts`,
  alle 2 Minuten.
- **Live-Daten:** `hooks/useLiveEngine.ts` (rund um Spiele jede Minute, sonst alle 5 Min.).
  `services/live-data.ts` schreibt zusätzlich je Quelle in `services/source-details.ts` – davon
  lebt der Spiele-Check (OpenLigaDB vs. ESPN, nicht zugeordnete Spiele).
- **Mitteilungen ans Team:** eigenes Push-Abo mit eigener Geräte-ID (`lib/push.ts`,
  `public/sw.js`). Danach das Gerät unter Live-Daten (Wächter) oder Anträge eintragen. Die
  Mitteilungen nennen Seiten der KickTime-App (`/einstellungen`) – `sw.js` (`teamUrl`) öffnet
  stattdessen `/live` bzw. `/antraege`.
- Kein Vorschau-Modus: Die Team-App arbeitet immer mit den echten Daten.

### Gemeinsamer Code mit der KickTime-App

`src/domain/`, `src/tournament/` und einige Dateien (Liste in `scripts/sync-check.mjs`) müssen
**genau gleich** sein wie in `kicktime2028` – sonst rechnet die Team-App anders als die App der
Nutzer (Zuordnung der Live-Daten, Tabellen, K.-o.-Baum).

- Prüfen: `node scripts/sync-check.mjs ../Kicktime2028` (Pfad zur KickTime-App).
- Ändert sich dort etwas davon: hier mit `--copy` übernehmen, alle Prüfungen, Versionssprung.
- Hier **nicht** direkt ändern, sondern in der KickTime-App (dort mit Tests) und übernehmen.
- Bewusst angepasst (nicht im Abgleich): `store/match-store.ts` (ohne Vorschau),
  `services/live-data.ts` (Quellen-Details), `lib/push.ts`, `lib/security-headers.ts` (`noindex`).
  Fehlerkorrekturen dort von Hand nachziehen.

## 4. Prüfungen – vor JEDEM Commit

```sh
npx tsc --noEmit -p .
npx eslint .
npx vitest run
npx vite build
npx prettier --check .
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers bunx playwright test   # Handy + Desktop, Server nachgestellt
node scripts/sync-check.mjs ../Kicktime2028                      # wenn die KickTime-App daneben liegt
bun audit                                                        # nach Paket-Änderungen
```

Dieselben Prüfungen laufen auf GitHub (`.github/workflows/pruefungen.yml`). Browser-Tests in
`e2e/` mit nachgestelltem Server (`e2e/helpers.ts`, feste Uhrzeit während des Eröffnungsspiels) –
nie echte Daten. Oberfläche: Handy (390 px) **und** Desktop, Dunkel **und** Hell, kein seitliches
Scrollen, keine Konsolenfehler; Screenshots dem Betreiber zeigen (Scratchpad, nicht ins Repo).
Kein WebKit: iPhone-Eigenheiten mitdenken und den Betreiber bitten, nachzusehen.

## 5. Stil

Wie die KickTime-App, aber schlichter: gleiche Farben und Schriften (`styles.css`), ruhige Karten,
nichts gequetscht, mobil zuerst. Erklärungen gehören in den Chat, nicht als Fließtext in die App.
Ehrlich berichten, was gegen den echten Server getestet ist und was nicht.

## 6. Veröffentlichen (Cloudflare) – Anleitung

Einmalig im Cloudflare-Dashboard:

1. **Workers & Pages → Erstellen → Worker → „Mit Git verbinden“** (bzw. „Import a repository“).
2. GitHub-Repo **`KicktimeApps/Kicktime2028-Admin`** wählen, Zweig `main` (eingerichtet und läuft).
3. Name: **`kicktime2028-admin`** (muss zu `wrangler.jsonc` passen).
4. Build-Befehl: `npm install && npm run build` · Deploy-Befehl: `npx wrangler deploy`.
5. Speichern – danach baut Cloudflare bei jedem Push automatisch.
6. Adresse: `https://kicktime2028-admin.ben-online35.workers.dev`. Später laut Domain-Plan z. B.
   `team28.kicktime.app` (Workers → Einstellungen → Domains).

Auf dem Handy: Adresse in Safari öffnen → Teilen → „Zum Home-Bildschirm“, von dort öffnen →
System → Mitteilungen einschalten → unter Live-Daten „Team-Mitteilungen an dieses Gerät“ an.

## 7. Offene Punkte

- Gegen den echten Server einmal alle Bereiche durchklicken (Tests laufen nur nachgestellt).
  Face ID ist auf dem iPhone geprüft und funktioniert (Okt. 2026).
