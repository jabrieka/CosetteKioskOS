# Cosette Kiosk OS

Cosette Kiosk OS is the standalone, multi-tenant extraction of the existing Thee Herbal Blessing
kiosk. The Herbal Blessing is Tenant #1.

## Current phase

This repository contains the Phase 0/1 foundation:

- Extracted THB kiosk interface
- Tenant/store launch route
- Tenant-aware Prisma schema
- THB seed configuration
- Catalog, inventory, payment, cash, AI, and voice contracts
- Mock cash device and tests
- Temporary proxy bridge to the existing THB kiosk APIs

The compatibility bridge deliberately keeps THB as the production backend while services are
migrated one at a time.

## Run

```bash
cp .env.example .env
npm install
npm run db:migrate:deploy
npm run db:seed
npm run dev
```

Open:

```text
http://localhost:3000/launch/thee-herbal-blessing/jackson-farish-st
```

Set `THB_LEGACY_KIOSK_URL` to the current THB Vercel deployment to use the existing catalog,
consultation, sharing, voice, and checkout APIs during extraction.

## Migration status

See `docs/THB_EXTRACTION_AUDIT.md` for the audit, dependency map, risks, and phased checklist.
