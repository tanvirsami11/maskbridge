# MaskBridge — Delivery Report

## 1. Verified
- **Unit & Integration Tests (`npm test`):** 4 test files, 23 tests passed via Vitest (`jsdom`):
  - `src/engine/__tests__/anonymizer.test.ts` (12 tests): email, phone (plus negative cases for years/ISO dates/plain integers), valid/invalid Luhn credit cards, valid/invalid mod-97 IBANs (including spaced IBANs before prose), IPv4 & IPv6, API keys/JWT/Bearer/assignments, SSNs, toggleable URLs, custom keywords, safe invalid custom regex, deterministic repeated entities across 3 masking modes, 10+ entity collision-free `restoreText` round-trip, excluded mapping persistence & JSON export/import, semicolon CSV delimiter & compound-header safety (`product_name`), and 2,500-row batch CSV masking.
  - `src/engine/__tests__/byteGuard.test.ts` (4 tests): UTF-8, UTF-8 BOM preservation, UTF-16LE/BE rejection, ZIP/XLSX, Avro, and NUL-byte rejection.
  - `src/utils/__tests__/canonicalUrl.test.ts` (3 tests): `main`/`master` hash stripping, preview branch isolation, and `VITE_SITE_URL` override.
  - `src/__tests__/App.test.tsx` (4 tests): RTL UI workflows for sample loading, custom regex error recovery, Text Mask -> Restore round-trip, Mapping Drawer false-positive exclusion, Privacy modal & Clear Session, and Sample CRM CSV rule changes + `.xlsx` rejection.
- **Type Checking (`npm run typecheck`):** `tsc --noEmit` passed with 0 errors.
- **Production Build (`npm run build`):** `tsc -b && vite build` passed with 0 errors and emitted static assets + worker bundle into `dist/`.
- **Built HTML SEO Inspection (`dist/index.html`):** Verified `<meta name="robots" content="index, follow" />`, `<link rel="canonical" href="https://maskbridge.pages.dev/" />`, `SoftwareApplication` JSON-LD, and `FAQPage` JSON-LD.
- **Production Dependency Audit (`npm audit --omit=dev`):** 0 vulnerabilities reported.

## 2. Prepared (Unverified Externally)
- `e2e/maskbridge.spec.ts` & `playwright.config.ts` (Playwright Chromium E2E test script checking `/favicon.svg`, `/robots.txt`, `/sitemap.xml`, full Mask/Restore & CSV downloads, canary leak checks, and 5-viewport overflow metrics).
- `public/_headers`, `public/robots.txt`, `public/sitemap.xml`, and `resolveCanonicalSiteUrl()` preview-branch behavior when deployed to Cloudflare Pages.
- `<AdSlot id="footer-banner" />` monetization container (inactive by default until `VITE_ENABLE_ADS=true` and CSP domains are added to `public/_headers`).

## 3. Blocked / Requires User Action
- **Playwright Browser E2E Verification (`npm run test:e2e`):** Skipped for now after `npx playwright test --reporter=list` failed in 1ms and hung past the 60s timeout during worker/browser launch in the current Windows sandbox environment. Run locally outside the sandbox via `npm run test:e2e` (after ensuring Playwright Chromium matches the installed `@playwright/test` version, or `npx playwright install chromium` if needed), or test interactively using `npm run dev`.
- **GitHub Push & Cloudflare Pages Deployment:** Local Git commit prepared on `main`; remote push and Cloudflare Pages deployment require explicit user approval.
