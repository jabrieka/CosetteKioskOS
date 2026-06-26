import { notFound } from "next/navigation";
import { KioskExperience } from "@/components/kiosk/KioskExperience";
import { resolveRuntimeConfig, runtimeTheme } from "@/lib/tenancy/runtime-config";

export const dynamic = "force-dynamic";

export default async function KioskLaunchPage({
  params,
  searchParams
}: {
  params: Promise<{ tenantSlug: string; storeSlug: string }>;
  searchParams: Promise<{ device?: string }>;
}) {
  const { tenantSlug, storeSlug } = await params;
  const { device } = await searchParams;
  const config = resolveRuntimeConfig(tenantSlug, storeSlug);
  if (!config) notFound();

  return (
    <div style={runtimeTheme(config)}>
      <KioskExperience
        locationName={config.store.name}
        logoUrl={config.branding.logoUrl}
        kioskCode={device}
        welcomeTitle={config.welcomeTitle}
        welcomePrompt={config.welcomePrompt}
        disclaimer={config.disclaimer}
        voiceEnabled={config.voiceEnabled}
        goals={config.goals}
        apiBasePath={config.apiBasePath}
        tutorialEnabled={config.tutorialEnabled}
        tutorialStorageKey={config.tutorialStorageKey}
      />
    </div>
  );
}
