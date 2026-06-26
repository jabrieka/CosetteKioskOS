export type CashDeviceStatus = {
  available: boolean;
  accepting: boolean;
  canDispenseChange: boolean;
  message?: string;
};

export type CashTender = {
  transactionId: string;
  amountDueCents: number;
  amountAcceptedCents: number;
  changeDueCents: number;
  status: "ACCEPTING" | "TENDERED" | "COMPLETED" | "CANCELLED" | "FAILED";
};

export interface CashDevice {
  readonly provider: string;
  health(): Promise<CashDeviceStatus>;
  begin(input: { paymentId: string; amountDueCents: number }): Promise<CashTender>;
  insert(transactionId: string, denominationCents: number): Promise<CashTender>;
  complete(transactionId: string): Promise<CashTender>;
  cancel(transactionId: string): Promise<CashTender>;
}
