import { createFileRoute } from "@tanstack/react-router";
import { StatsSection } from "@/components/sections/StatsSection";
import { Page } from "@/components/shell/TeamShell";
import { usePin } from "@/lib/pin";

export const Route = createFileRoute("/statistik")({ component: RouteComponent });

function RouteComponent() {
  const pin = usePin();
  return (
    <Page
      title="Statistik"
      stand={["stats"]}
      text="Wie oft die App geöffnet wird – ohne persönliche Daten."
    >
      <StatsSection pin={pin} />
    </Page>
  );
}
