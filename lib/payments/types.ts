export type CheckoutLine = {
  productId: string;
  title: string;
  unitAmountCents: number;
  quantity: number;
};

export type PaymentRequest = {
  tenantId: string;
  storeId: string;
  sessionId: string;
  currency: string;
  lines: CheckoutLine[];
  idempotencyKey: string;
};

export type PaymentResult = {
  paymentId: string;
  status: "REQUIRES_ACTION" | "PROCESSING" | "PAID" | "FAILED";
  redirectUrl?: string;
  clientSecret?: string;
};

export interface PaymentProvider {
  readonly name: string;
  createPayment(request: PaymentRequest): Promise<PaymentResult>;
  cancelPayment(paymentId: string): Promise<void>;
  getPayment(paymentId: string): Promise<PaymentResult>;
}
