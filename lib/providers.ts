import type { CatalogProvider } from "./catalog/types";
import type { InventoryProvider } from "./inventory/types";
import type { PaymentProvider } from "./payments/types";
import type { CashDevice } from "./cash/types";
import type { AiAssistant } from "./ai/types";
import type { VoiceProvider } from "./voice/types";

export type KioskProviders = {
  catalog: CatalogProvider;
  inventory: InventoryProvider;
  payments: Record<string, PaymentProvider>;
  cash: CashDevice;
  ai: AiAssistant;
  voice?: VoiceProvider;
};

export class ProviderRegistry {
  private readonly tenants = new Map<string, KioskProviders>();

  register(tenantId: string, providers: KioskProviders) {
    this.tenants.set(tenantId, providers);
  }

  get(tenantId: string) {
    const providers = this.tenants.get(tenantId);
    if (!providers) throw new Error(`Providers are not configured for tenant ${tenantId}.`);
    return providers;
  }
}
