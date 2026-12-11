# MaskBridge — Project Context

## Overview
- **Project Name:** MaskBridge
- **Purpose:** 100% client-side AI Prompt, Code Log, and CSV Anonymizer with reversible "Mask & Restore" functionality deployed to Cloudflare Pages (`dist/`).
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

## Current Verification, Git & Deployment State
- **Unit & RTL Tests (`npm test`):** 4 test files, 23 tests passing (`canonicalUrl.test.ts`, `byteGuard.test.ts`, `anonymizer.test.ts`, `App.test.tsx`).
- **Typecheck (`npm run typecheck`) & Build (`npm run build`):** Passing (`dist/` built cleanly).
- **Production Audit (`npm audit --omit=dev`):** 0 vulnerabilities.
- **Manual Browser QA (Chrome/Webview against `vite preview`):** 10/10 interactive workflow checks passed (`1440px` & `375px`, Trust modal, Dark/Light mode, all 4 text samples, all 3 masking modes, custom keyword/regex, Mapping Drawer exclusion, Restore round-trip, Sample CRM CSV rules & downloads, Clear Session, 0 console errors/warnings, 0 external network requests).
- **Standalone CLI Playwright E2E (`npm run test:e2e`):** Skipped in automated CLI run after hanging past 60s during worker/browser launch in the sandbox.
- **GitHub Repository:** `https://github.com/tanvirsami11/maskbridge` (private, `main` branch pushed).
- **Cloudflare Pages Deployment:**
  - **Live URL:** `https://maskbridge.pages.dev`
  - **Deployment URL:** `https://4d50a964.maskbridge.pages.dev`
  - **Deployment ID:** `4d50a964-dd3c-47aa-8148-4f14e3ef969c` (`environment: production`, `latest_stage.status: success`, verified commit `16223da12cb78f8041de764d1331b820d0a8e564`)
  - **Live HTTP Verification:** `200 OK` on `/`, `/favicon.svg`, `/robots.txt`, `/sitemap.xml`; canonical link `<link rel="canonical" href="https://maskbridge.pages.dev/" />`, `X-Frame-Options: DENY`, and `X-Content-Type-Options: nosniff` confirmed.
