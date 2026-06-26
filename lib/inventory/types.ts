export type InventoryReservation = {
  id: string;
  expiresAt: Date;
  lines: Array<{ productId: string; quantity: number }>;
};

export interface InventoryProvider {
  reserve(input: {
    tenantId: string;
    storeId: string;
    sessionId: string;
    lines: Array<{ productId: string; quantity: number }>;
  }): Promise<InventoryReservation>;
  commit(reservationId: string): Promise<void>;
  release(reservationId: string): Promise<void>;
}
