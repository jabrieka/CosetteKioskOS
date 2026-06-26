# Cosette Kiosk OS Extraction Plan

## 1. Current Kiosk Code Audit

### Customer kiosk

- `app/kiosk/page.tsx`
  - Resolves the current THB location from the request hostname.
  - Loads location-level kiosk settings.
  - Renders `KioskExperience`.
- `components/KioskExperience.tsx`
  - Welcome, first-use tutorial, wellness goals, consultation, recommendations, catalog, cart, sharing, and checkout.
  - Browser speech recognition fallback and browser speech synthesis.
  - ElevenLabs playback through the kiosk voice API.
  - Client-side cart state.
  - PWA service-worker registration.
- `public/sw.js`
  - THB-specific kiosk shell cache.
- `app/manifest.ts`
  - THB-specific PWA name, colors, icons, and `/kiosk` start URL.

### Kiosk APIs

- `app/api/kiosk/session/route.ts`
  - Creates a location-scoped kiosk session and updates device presence.
- `app/api/kiosk/products/route.ts`
  - Reads active THB products and location/network inventory directly from Prisma.
- `app/api/kiosk/consult/route.ts`
  - Persists messages and recommendations and invokes `runKioskConsultation`.
- `app/api/kiosk/checkout/route.ts`
  - Uses Stripe hosted Checkout.
  - Calculates THB-specific in-store and ordered-unit revenue allocation.
  - Uses a location Stripe Connect account when the location is not the central hub.
- `app/api/kiosk/share/route.ts`
  - Creates or updates a THB customer profile.
  - Saves delivery records.
  - Sends through Resend or Twilio when configured.
- `app/api/kiosk/voice/route.ts`
  - Uses location voice settings and ElevenLabs text-to-speech.

### AI

- `lib/kiosk-ai.ts`
  - Urgent-language safety checks.
  - THB-specific wellness persona and disclaimer.
  - Direct Prisma product retrieval.
  - Provider-agnostic generation through `src/lib/ai`.
  - Catalog keyword fallback.
- `src/lib/ai/**`
  - Anthropic, OpenAI, Ollama, and vLLM adapters.
  - Provider fallback router, health, logs, threads, and memory.
  - The implementation is reusable, but persistence is directly coupled to the THB Prisma schema.

### Catalog, inventory, and Shopify

- `Product`, `ProductVariant`, `ProductImage`, `Category`, `InventoryItem`, and
  `LocationInventory` are the runtime catalog source.
- `lib/shopify-import.ts` and `app/api/imports/shopify/route.ts` import Shopify CSV exports into
  the THB database.
- There is no runtime Shopify Storefront API provider in the kiosk today.
- Archived products are excluded by `status: "ACTIVE"`.
- Products with no local stock remain orderable.

### Payments

- `lib/stripe.ts` creates the Stripe SDK client.
- `app/api/kiosk/checkout/route.ts` uses Stripe hosted Checkout.
- Stripe Connect destination transfers are location-specific.
- There is currently no Stripe Terminal SDK, connection-token route, reader registration,
  PaymentIntent collection flow, or reader event handling.
- There is currently no cash tender workflow or cash-device integration.

### Admin

- `app/admin/kiosks/page.tsx`
- `components/KioskAdmin.tsx`
- `app/api/admin/kiosks/route.ts`
  - Device registration and status.
  - Welcome text, disclaimer, system prompt, ElevenLabs voice ID, and voice enablement.
  - Access is coupled to THB admin sessions, roles, and location assignments.
- Products, inventory, customers, orders, locations, imports, branding, and AI provider settings
  are managed by the wider THB admin.

### Database

Direct kiosk tables:

- `KioskDevice`
- `KioskSettings`
- `KioskSession`
- `KioskMessage`
- `KioskRecommendation`
- `KioskShare`

Required related tables:

- `Location`, `StripeAccount`
- `Product`, `ProductVariant`, `ProductImage`, `Category`
- `InventoryItem`, `LocationInventory`
- `User`, `Customer`
- AI provider settings, health, logs, threads, messages, and memories

The kiosk schema currently has no `Tenant` or `Business` boundary. Location is the highest scope.

### Store and branding resolution

- `lib/location-scope.ts` maps a hostname/subdomain to a THB `Location`.
- Vercel hostnames and unknown hosts fall back to the central hub.
- Location colors and logos live on `Location`.
- `lib/brand.ts`, `app/globals.css`, and Tailwind brand tokens apply those values.
- THB logos are in `public/assets/Logo4.png` and `public/assets/app-logo.png`.

### Environment variables

Kiosk runtime:

- `DATABASE_URL`, `DIRECT_URL`
- `STRIPE_SECRET_KEY`
- `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`
- `OPENAI_API_KEY`, `OPENAI_MODEL`
- `OLLAMA_BASE_URL`, `OLLAMA_MODEL`
- `VLLM_BASE_URL`, `VLLM_API_KEY`, `VLLM_MODEL`
- `ELEVENLABS_API_KEY`, `ELEVENLABS_MODEL_ID`
- `RESEND_API_KEY`, `ADMIN_INVITE_FROM_EMAIL`
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`

Shared THB admin and deployment:

- `NEXT_PUBLIC_APP_URL`, `MAIN_SITE_URL`
- `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `ADMIN_COOKIE_DOMAIN`
- Initial admin bootstrap variables
- `BLOB_READ_WRITE_TOKEN`

## 2. Dependency Map

```text
/kiosk
  -> hostname resolution
    -> Location
      -> branding
      -> KioskSettings
      -> KioskDevice
  -> KioskExperience
    -> /api/kiosk/session
    -> /api/kiosk/products
      -> Product/Variant/Image/Category
      -> LocationInventory
    -> /api/kiosk/consult
      -> KioskSession/Message/Recommendation
      -> kiosk-ai
        -> inventory catalog query
        -> AI router
          -> provider settings/logs/threads/memory
          -> Anthropic/OpenAI/Ollama/vLLM
    -> /api/kiosk/voice
      -> KioskSettings
      -> ElevenLabs
    -> /api/kiosk/share
      -> User/Customer/KioskShare
      -> Resend/Twilio
    -> /api/kiosk/checkout
      -> Product/Inventory/Location/StripeAccount
      -> Stripe hosted Checkout + Connect
```

Required abstraction boundaries:

1. `TenantResolver`: hostname/path/device to tenant and store.
2. `CatalogProvider`: products, product details, and search.
3. `InventoryProvider`: store availability, reservation, and decrement.
4. `PaymentProvider`: create checkout and report payment state.
5. `CashDevice`: quote tender, accept money, dispense change, cancel, and health.
6. `AIService`: tenant personality plus supplied catalog facts.
7. `VoiceProvider`: synthesize speech.
8. `NotificationProvider`: email and SMS.

## 3. Extraction Plan

Phase 1 preserves the current user experience and hosted Stripe Checkout.

1. Create a separate Next.js application in `../CosetteKioskOS`.
2. Add `Tenant` above `StoreLocation`; every operational record carries a tenant boundary directly
   or through its parent.
3. Seed The Herbal Blessing as tenant `thee-herbal-blessing` and Farish Street as its first store.
4. Extract the kiosk UI and replace THB literals with a resolved `KioskRuntimeConfig`.
5. Port session, consultation, catalog, sharing, voice, and checkout routes behind narrow service
   interfaces.
6. Implement a database catalog/inventory provider first because that matches the current runtime.
7. Implement a Shopify adapter contract and CSV synchronization adapter without making Shopify a
   required runtime dependency.
8. Implement Stripe hosted Checkout first. Add the Stripe Terminal adapter as the next payment
   mode without changing cart/UI contracts.
9. Implement a cash workflow with a mock device. Keep real recyclers behind `CashDevice`.
10. Add tenant/store/device administration.
11. Point THB `/kiosk` to the standalone launch URL only after parity testing succeeds.
12. Keep all THB kiosk code during rollout as the rollback path.

## 4. Target Repository Structure

```text
CosetteKioskOS/
  app/
    admin/
    api/
      admin/
      kiosk/
      payments/
      devices/
    kiosk/
    launch/[tenantSlug]/[storeSlug]/
  components/
    admin/
    kiosk/
  lib/
    ai/
    auth/
    cash/
      mock.ts
      types.ts
    catalog/
      database.ts
      shopify.ts
      types.ts
    inventory/
    payments/
      stripe-checkout.ts
      stripe-terminal.ts
      cash.ts
      types.ts
    tenancy/
      resolver.ts
      runtime-config.ts
    voice/
  prisma/
    migrations/
    schema.prisma
    seed.ts
  public/
    tenants/thee-herbal-blessing/
  tests/
  docs/
```

## 5. Migration Checklist

- [ ] Create independent repository and install dependencies.
- [ ] Add tenant-aware Prisma schema and initial migration.
- [ ] Seed THB tenant, store, branding, personality, and kiosk defaults.
- [ ] Extract kiosk presentation with runtime configuration props.
- [ ] Extract catalog and inventory contracts.
- [ ] Port current database catalog provider.
- [ ] Add Shopify provider contract and synchronization configuration.
- [ ] Port AI router and tenant-specific personality configuration.
- [ ] Port session, recommendation, sharing, and voice services.
- [ ] Port hosted Stripe Checkout without changing current THB behavior.
- [ ] Add Stripe Terminal interface and connection-token/payment routes.
- [ ] Add cash payment state machine and mock cash device.
- [ ] Add tenant/store/device/payment/inventory admin screens.
- [ ] Add stable launch URLs and device tokens.
- [ ] Run parity tests against THB.
- [ ] Configure standalone Vercel project and database.
- [ ] Switch THB `/kiosk` using redirect or rewrite.
- [ ] Monitor sessions, checkout starts, payment completion, and provider errors.
- [ ] Retain THB implementation until the rollback window closes.

## 6. Risks

1. **Cross-tenant data leakage**
   - Every query must be tenant-scoped. Device launch tokens must resolve to exactly one tenant/store.
2. **Payment attribution**
   - THB's current 100% local in-store and 50/50 ordered-unit split is business-specific and must be
     a payment/allocation policy, not global logic.
3. **Inventory races**
   - Current checkout calculates availability but does not reserve inventory transactionally.
4. **Hosted Checkout versus Terminal**
   - Current functionality cannot be described as Terminal-ready. Terminal requires a separate
     PaymentIntent and reader flow.
5. **Cash hardware reliability**
   - Real cash devices require a local bridge/controller, reconciliation, jam recovery, and
     idempotent device commands. Vercel cannot directly control serial/USB hardware.
6. **AI safety and tenant prompts**
   - Tenant customization must not override platform safety rules.
7. **Customer consent and privacy**
   - Contact details, AI conversations, and cross-visit memory require explicit tenant-aware
     retention and access policies.
8. **PWA cache crossover**
   - Cache names and assets must be tenant/version aware.
9. **Deployment cutover**
   - Redirects are simplest but change the visible origin. Rewrites require compatible cookies,
     asset paths, and API routing. An iframe is a last resort due to payment and accessibility issues.
10. **Uncommitted THB work**
    - The current THB tree contains unrelated uncommitted admin/education changes. Extraction must
      copy files without resetting or rewriting that work.

## 7. Step-by-Step Implementation

### Phase 0: Baseline

1. Record current THB build/test results and kiosk routes.
2. Create the sibling repository without modifying THB runtime code.
3. Add this extraction document to both repositories.

### Phase 1: Multi-tenant standalone parity

1. Scaffold Next.js, TypeScript, Tailwind, Prisma, and tests.
2. Create tenant, store, device, branding, kiosk settings, product, inventory, session, and payment
   models.
3. Seed THB as Tenant #1.
4. Extract `KioskExperience` and make all labels, goals, branding, tutorial storage keys, disclaimer,
   and API base paths configurable.
5. Port current APIs using database providers.
6. Preserve hosted Stripe Checkout and THB allocation policy.
7. Verify consultation, catalog, cart, sharing, voice, and checkout parity.

### Phase 2: Operational adapters

1. Add `CatalogProvider` and `InventoryProvider` registries.
2. Add Shopify configuration and synchronization adapter.
3. Add configurable payment provider/mode settings.
4. Add Stripe Terminal server routes and client reader integration.
5. Add cash tender UI and mock cash device.
6. Add order and payment state persistence with idempotency keys.

### Phase 3: Admin and launch

1. Add super-admin and tenant-admin access.
2. Add tenant, store, kiosk device, branding, AI personality, catalog, inventory, and payment
   configuration.
3. Generate `/launch/{tenant}/{store}?device=...` URLs.
4. Add device heartbeat and health visibility.

### Phase 4: THB cutover

1. Deploy Cosette Kiosk OS separately.
2. Import or synchronize THB kiosk configuration and catalog.
3. Run side-by-side acceptance tests.
4. Configure THB `/kiosk` as a temporary redirect to the THB tenant launch URL.
5. Replace redirect with a Vercel rewrite only if same-origin behavior is required and validated.
6. Keep the original THB implementation available behind a rollback flag until production metrics
   are stable.
