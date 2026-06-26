import type { CSSProperties } from "react";
import type { KioskRuntimeConfig } from "./types";

const thbRuntime: KioskRuntimeConfig = {
  tenant: {
    id: "tenant_thb",
    slug: "thee-herbal-blessing",
    name: "Thee Herbal Blessing"
  },
  store: {
    id: "store_thb_farish",
    slug: "jackson-farish-st",
    name: "Thee Herbal Blessing Farish St",
    timezone: "America/Chicago"
  },
  branding: {
    logoUrl: "/tenants/thee-herbal-blessing/logo.png",
    appIconUrl: "/tenants/thee-herbal-blessing/app-logo.png",
    primaryColor: "#0F5132",
    secondaryColor: "#D4A017",
    accentColor: "#B87333",
    authorityColor: "#2C2C7A",
    surfaceColor: "#F6F1E7",
    darkColor: "#1A241D"
  },
  welcomeTitle: "Welcome to Thee Herbal Blessing",
  welcomePrompt: "What can we help you support today?",
  disclaimer: "Recommendations are educational only and are not medical diagnosis, treatment, or a substitute for professional medical advice.",
  goals: ["Gut Health", "Detox", "Energy", "Weight Management", "Inflammation", "Spiritual Alignment", "Custom Question"],
  tutorialEnabled: true,
  voiceEnabled: false,
  paymentMethods: ["STRIPE_CHECKOUT", "STRIPE_TERMINAL", "CASH"],
  apiBasePath: "/api/kiosk/thee-herbal-blessing/jackson-farish-st",
  tutorialStorageKey: "cosette-kiosk:tutorial:thee-herbal-blessing:jackson-farish-st",
  legacyApiHostname: process.env.THB_LEGACY_KIOSK_URL
};

const runtimes = [thbRuntime];

export function resolveRuntimeConfig(tenantSlug: string, storeSlug: string) {
  return runtimes.find((runtime) => runtime.tenant.slug === tenantSlug && runtime.store.slug === storeSlug) ?? null;
}

export function runtimeTheme(config: KioskRuntimeConfig): CSSProperties {
  return {
    "--brand-primary": hexToRgb(config.branding.primaryColor),
    "--brand-secondary": hexToRgb(config.branding.secondaryColor),
    "--brand-accent": hexToRgb(config.branding.accentColor),
    "--brand-authority": hexToRgb(config.branding.authorityColor),
    "--brand-surface": hexToRgb(config.branding.surfaceColor),
    "--brand-dark": hexToRgb(config.branding.darkColor)
  } as CSSProperties;
}

function hexToRgb(value: string) {
  const hex = value.replace("#", "");
  const number = Number.parseInt(hex, 16);
  return `${(number >> 16) & 255} ${(number >> 8) & 255} ${number & 255}`;
}
