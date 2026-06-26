import { randomUUID } from "crypto";
import type { CashDevice, CashTender } from "./types";

export class MockCashDevice implements CashDevice {
  readonly provider = "mock";
  private readonly transactions = new Map<string, CashTender>();

  async health() {
    return { available: true, accepting: true, canDispenseChange: true };
  }

  async begin(input: { paymentId: string; amountDueCents: number }) {
    const tender: CashTender = {
      transactionId: randomUUID(),
      amountDueCents: input.amountDueCents,
      amountAcceptedCents: 0,
      changeDueCents: 0,
      status: "ACCEPTING"
    };
    this.transactions.set(tender.transactionId, tender);
    return tender;
  }

  async insert(transactionId: string, denominationCents: number) {
    const current = this.requireTransaction(transactionId);
    if (current.status !== "ACCEPTING") throw new Error("Cash device is not accepting money.");
    const amountAcceptedCents = current.amountAcceptedCents + denominationCents;
    const tender: CashTender = {
      ...current,
      amountAcceptedCents,
      changeDueCents: Math.max(0, amountAcceptedCents - current.amountDueCents),
      status: amountAcceptedCents >= current.amountDueCents ? "TENDERED" : "ACCEPTING"
    };
    this.transactions.set(transactionId, tender);
    return tender;
  }

  async complete(transactionId: string) {
    const current = this.requireTransaction(transactionId);
    if (current.status !== "TENDERED") throw new Error("Full payment has not been tendered.");
    const tender: CashTender = { ...current, status: "COMPLETED" };
    this.transactions.set(transactionId, tender);
    return tender;
  }

  async cancel(transactionId: string) {
    const current = this.requireTransaction(transactionId);
    if (current.status === "COMPLETED") throw new Error("Completed cash payments cannot be cancelled.");
    const tender: CashTender = { ...current, status: "CANCELLED" };
    this.transactions.set(transactionId, tender);
    return tender;
  }

  private requireTransaction(transactionId: string) {
    const transaction = this.transactions.get(transactionId);
    if (!transaction) throw new Error("Cash transaction not found.");
    return transaction;
  }
}
