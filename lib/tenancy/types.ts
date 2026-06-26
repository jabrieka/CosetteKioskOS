export type BrandConfig = {
  logoUrl: string;
  appIconUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  authorityColor: string;
  surfaceColor: string;
  darkColor: string;
};

export type KioskRuntimeConfig = {
  tenant: { id: string; slug: string; name: string };
  store: { id: string; slug: string; name: string; timezone: string };
  branding: BrandConfig;
  welcomeTitle: string;
  welcomePrompt: string;
  disclaimer: string;
  goals: string[];
  tutorialEnabled: boolean;
  voiceEnabled: boolean;
  paymentMethods: Array<"STRIPE_CHECKOUT" | "STRIPE_TERMINAL" | "CASH">;
  apiBasePath: string;
  tutorialStorageKey: string;
  legacyApiHostname?: string;
};
