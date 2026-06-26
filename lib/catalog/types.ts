export type CatalogProduct = {
  id: string;
  externalId?: string;
  title: string;
  category: string;
  description: string;
  priceCents: number;
  imageUrl: string | null;
  inventoryAvailable: number;
  networkInventory?: number;
  availability: "IN_STORE" | "ORDERABLE" | "UNAVAILABLE";
};

export interface CatalogProvider {
  listProducts(input: { tenantId: string; storeId: string; query?: string }): Promise<CatalogProduct[]>;
  getProducts(input: { tenantId: string; storeId: string; productIds: string[] }): Promise<CatalogProduct[]>;
}
