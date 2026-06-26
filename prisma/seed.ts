import { randomBytes } from "crypto";
import { PrismaClient } from "../generated/prisma";

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.upsert({
    where: { slug: "thee-herbal-blessing" },
    update: {},
    create: {
      name: "Thee Herbal Blessing",
      slug: "thee-herbal-blessing",
      branding: {
        create: {
          logoUrl: "/tenants/thee-herbal-blessing/logo.png",
          appIconUrl: "/tenants/thee-herbal-blessing/app-logo.png",
          primaryColor: "#0F5132",
          secondaryColor: "#D4A017",
          accentColor: "#B87333",
          authorityColor: "#2C2C7A",
          surfaceColor: "#F6F1E7",
          darkColor: "#1A241D"
        }
      },
      aiPersonality: {
        create: {
          name: "THB Wellness Educator",
          systemPrompt: "Be direct, warm, practical, passionate, spiritually grounded, and accountability-focused. Explain clearly and make the reasoning make sense.",
          safetyPrompt: "Provide educational product guidance only. Never diagnose, prescribe, claim a cure, discourage professional care, or imply guaranteed outcomes.",
          disclaimer: "Recommendations are educational only and are not medical diagnosis, treatment, or a substitute for professional medical advice.",
          goals: ["Gut Health", "Detox", "Energy", "Weight Management", "Inflammation", "Spiritual Alignment", "Custom Question"]
        }
      },
      providerConfigurations: {
        create: [
          { kind: "catalog", provider: "database", settings: { source: "thb-import" } },
          { kind: "inventory", provider: "database" },
          { kind: "payment", provider: "stripe", settings: { modes: ["STRIPE_CHECKOUT", "STRIPE_TERMINAL", "CASH"] } },
          { kind: "cash", provider: "mock", settings: { enabled: true } },
          { kind: "voice", provider: "elevenlabs", enabled: false }
        ]
      }
    }
  });

  await prisma.storeLocation.upsert({
    where: { tenantId_slug: { tenantId: tenant.id, slug: "jackson-farish-st" } },
    update: {},
    create: {
      tenantId: tenant.id,
      name: "Thee Herbal Blessing Farish St",
      slug: "jackson-farish-st",
      timezone: "America/Chicago",
      kioskSettings: {
        create: {
          welcomeTitle: "Welcome to Thee Herbal Blessing",
          welcomePrompt: "What can we help you support today?",
          disclaimer: "Recommendations are educational only and are not medical diagnosis, treatment, or a substitute for professional medical advice.",
          paymentMethods: ["STRIPE_CHECKOUT", "STRIPE_TERMINAL", "CASH"],
          tutorialEnabled: true
        }
      },
      kiosks: {
        create: {
          name: "Farish Street iPad Pilot",
          code: "thb-farish-ipad-1",
          launchToken: randomBytes(24).toString("base64url"),
          capabilities: { touch: true, camera: true, cashDevice: "mock" }
        }
      }
    }
  });
}

main()
  .finally(async () => prisma.$disconnect());
