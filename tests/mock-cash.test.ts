import assert from "node:assert/strict";
import test from "node:test";
import { MockCashDevice } from "../lib/cash/mock";

test("mock cash device accepts tender and calculates change", async () => {
  const device = new MockCashDevice();
  const started = await device.begin({ paymentId: "payment-1", amountDueCents: 875 });
  const partial = await device.insert(started.transactionId, 500);
  assert.equal(partial.status, "ACCEPTING");
  const tendered = await device.insert(started.transactionId, 500);
  assert.equal(tendered.status, "TENDERED");
  assert.equal(tendered.changeDueCents, 125);
  const completed = await device.complete(started.transactionId);
  assert.equal(completed.status, "COMPLETED");
});

test("mock cash device prevents completion before full tender", async () => {
  const device = new MockCashDevice();
  const started = await device.begin({ paymentId: "payment-2", amountDueCents: 1000 });
  await assert.rejects(device.complete(started.transactionId), /Full payment/);
});
