# MaskBridge — Project Context

## Overview
- **Project Name:** MaskBridge
- **Purpose:** 100% client-side AI Prompt, Code Log, and CSV Anonymizer with reversible "Mask & Restore" functionality targeting Cloudflare Pages (`dist/`).
- **Stack:** React 18 (`^18.3.1`), TypeScript (`~5.7.3`, `strict: true`, `noUncheckedIndexedAccess: true`), Vite 6 (`^6.2.0`), Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`, `papaparse`, Vitest + React Testing Library (`jsdom`), Playwright.
- **Privacy Architecture:** Zero backend, zero external API calls, zero `localStorage`/`sessionStorage` persistence for prompts, CSVs, or mappings.

## Key Files
- `src/engine/types.ts` — Strictly typed detector, masking, restore, and CSV interfaces.
- `src/engine/byteGuard.ts` — Leading-byte inspection rejecting UTF-16LE/BE, ZIP/XLSX, Avro, and NUL-byte binaries while preserving UTF-8 BOM.
- `src/engine/detectors.ts` — 10 category detectors, Luhn validator (`isValidLuhn`), ISO 13616 mod-97 IBAN validator (`isValidIban`), IPv6 validator (`isValidIpv6`), and deterministic overlap resolution (`resolveOverlaps`).
- `src/engine/anonymizer.ts` — Deterministic mapping registry (`MappingRegistry`), 3 masking modes, single-pass longest-first `restoreText()`, and JSON mapping export/import.
- `src/engine/csvProcessor.ts` — `papaparse` delimiter auto-detection, token-boundary header scanning + 25-row PII sampling, and full CSV masking/export.
- `src/workers/csv.worker.ts` & `src/utils/csvWorkerClient.ts` — Background ES module Web Worker for datasets with `>= 500` rows.
- `src/utils/canonicalUrl.ts` — Canonical URL normalization and preview-branch indexing guard (`resolveCanonicalSiteUrl`, `isPreviewDeployment`).
- `src/components/` — `TopNav`, `PrivacyVerifyModal`, `WorkspaceTabs`, `TextMaskerTab`, `CsvAnonymizerTab`, `RestoreTab`, `MappingDrawer`, `AdSlot`, `SeoContent`, `AppFooter`.
- `public/_headers`, `public/robots.txt`, `public/sitemap.xml`, `public/favicon.svg`, `index.html`.

## Current Verification & Git State
- **Unit & RTL Tests (`npm test`):** 4 test files, 23 tests passing (`canonicalUrl.test.ts`, `byteGuard.test.ts`, `anonymizer.test.ts`, `App.test.tsx`).
- **Typecheck (`npm run typecheck`) & Build (`npm run build`):** Passing (`dist/` built cleanly).
- **Production Audit (`npm audit --omit=dev`):** 0 vulnerabilities.
- **Playwright E2E (`e2e/maskbridge.spec.ts`):** Suite written, skipped in automated run after browser/worker launch hung past the 60s timeout in this sandbox environment.
- **Git / Deployment:** Local repository initialized on `main`; not pushed to GitHub or deployed to Cloudflare Pages yet (awaiting user approval).
