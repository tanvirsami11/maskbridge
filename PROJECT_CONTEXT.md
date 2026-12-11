# MaskBridge — Project Context

## Overview
- **Project Name:** MaskBridge
- **Purpose:** 100% client-side AI Prompt, Code Log, and CSV Anonymizer with reversible "Mask & Restore" functionality deployed to Cloudflare Pages (`dist/`).
- **Stack:** React 18 (`^18.3.1`), TypeScript (`~5.7.3`, `strict: true`, `noUncheckedIndexedAccess: true`), Vite 6 (`^6.2.0`), Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`, `papaparse`, Vitest + React Testing Library (`jsdom`), Playwright.
- **Privacy Architecture:** Zero backend, zero external API calls for user data, zero `localStorage`/`sessionStorage` persistence for prompts, CSVs, or mappings. Cloudflare Web Analytics is enabled on Cloudflare Pages (injecting the aggregate page-load beacon into served HTML without accessing user text or files).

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
- **Manual Browser QA (against `vite preview`):** 10/10 interactive workflow checks passed (`1440px` & `375px`, Trust modal, Dark/Light mode, all 4 text samples, all 3 masking modes, custom keyword/regex, Mapping Drawer exclusion, Restore round-trip, Sample CRM CSV rules & downloads, Clear Session, 0 console errors/warnings, 0 external network requests).
- **Standalone CLI Playwright E2E (`npm run test:e2e`):** Skipped in automated CLI run after hanging past 60s during worker/browser launch in the sandbox.
- **GitHub Repository:** `https://github.com/tanvirsami11/maskbridge` (public, MIT License, `main` branch pushed; local marketing drafts/logs `LAUNCH_POSTS.md` and `METRICS_LOG.md` gitignored).
- **Cloudflare Pages Deployment & Web Analytics:**
  - **Live URL:** `https://maskbridge.pages.dev`
  - **Latest Deployment:** `f7e208d5-33c5-4664-9083-7f37a7a6fc1b` (`https://f7e208d5.maskbridge.pages.dev`, `environment: production`, `latest_stage.status: success`, commit `148e5a63f846d2e810ab16f7999f1dd06424de83`)
  - **Web Analytics:** Enabled on Pages project `maskbridge` (`web_analytics_tag: 6b2e36d5f43b46508d9dd320aa93469d`); Cloudflare Pages injects `<script defer src='https://static.cloudflareinsights.com/beacon.min.js' ...>` in live HTML, and `public/_headers` CSP allows `https://static.cloudflareinsights.com` (`script-src`) and `https://cloudflareinsights.com` (`connect-src`).
  - **Live Browser & HTTP Check:** `https://maskbridge.pages.dev/` returns `200 OK` with `0` console errors and `0` CSP errors (note: the subagent's sandboxed browser view recorded only same-origin static assets in `networkRequests()`, while direct HTTP verification confirmed the beacon `<script>` in live HTML and `200 OK` on `https://static.cloudflareinsights.com/beacon.min.js`).
- **Google Search Console:**
  - Property `https://maskbridge.pages.dev/` verified via HTML tag (`<meta name="google-site-verification" content="fBiH7eBJZ5_CzGLgcOHQ7pfgYh-8N-CmtJ53TG6G7KI" />`).
  - Sitemap `/sitemap.xml` submitted (`Dec 11, 2026`); live `/sitemap.xml` returns `200 OK` valid XML, while GSC initially shows `Couldn't fetch` pending Googlebot fetch.
