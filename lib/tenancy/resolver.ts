import type { KioskRuntimeConfig } from "./types";

export interface TenantResolver {
  resolve(input: {
    hostname?: string | null;
    tenantSlug?: string;
    storeSlug?: string;
    deviceToken?: string;
  }): Promise<KioskRuntimeConfig | null>;
}
