import assert from "node:assert/strict";
import test from "node:test";
import { resolveRuntimeConfig } from "../lib/tenancy/runtime-config";

test("The Herbal Blessing is tenant one", () => {
  const runtime = resolveRuntimeConfig("thee-herbal-blessing", "jackson-farish-st");
  assert.equal(runtime?.tenant.name, "Thee Herbal Blessing");
  assert.equal(runtime?.store.slug, "jackson-farish-st");
  assert.match(runtime?.apiBasePath ?? "", /thee-herbal-blessing/);
});

test("unknown tenant and store pairs do not fall back across tenants", () => {
  assert.equal(resolveRuntimeConfig("unknown", "jackson-farish-st"), null);
});
