# MaskBridge

**MaskBridge** is a 100% client-side, privacy-first **AI Prompt, Code Log, and CSV Anonymizer** with reversible **Mask & Restore** functionality. All detection, checksum validation, CSV parsing, masking, and restoration run strictly inside browser memory—no backend, no file uploads, and no `localStorage`/`sessionStorage` persistence of prompts or mappings.

## Features

- **Text & Code Masker (`src/components/TextMaskerTab.tsx`)**
  - Quick-load synthetic samples (*HR Email*, *Server Log w/ API Keys*, *Client Contract*, *Invoice w/ IBAN*)
  - File drop/upload (`.txt`, `.md`, `.json`, `.log`, `.env`, `.csv`, code files) guarded by `inspectFileLeadingBytes()`
  - 10 toggleable local detectors (`src/engine/detectors.ts`):
    - `EMAIL`, `PHONE` (avoids dates/years/plain integers), `CREDIT_CARD` (Luhn checksum), `IBAN` (country length + ISO 13616 mod-97 checksum), `IP_ADDRESS` (IPv4 & IPv6), `API_KEY` (OpenAI, AWS, GitHub, Stripe, Slack, Google, JWT, `Bearer`, `password=`/`secret=`), `SSN_ID`, `URL` (off by default), `CUSTOM_KEYWORDS` (case-insensitive with word-boundary guards), and `CUSTOM_REGEX` (safe `try/catch` validation)
  - 3 Masking Modes (`src/engine/anonymizer.ts`): **Reversible Tokens** (`[EMAIL_1]`), **Synthetic Aliases** (`user1@example.com`), and **Hard Redact** (`[REDACTED]` or `████████`)
  - Interactive **Active Mapping Dictionary** drawer (`src/components/MappingDrawer.tsx`) to inspect, edit placeholders, exclude false positives, or export `.json`

- **CSV Anonymizer (`src/components/CsvAnonymizerTab.tsx`)**
  - Auto-detects comma, semicolon, or tab delimiters via `papaparse` (`dynamicTyping: false`)
  - Inspects leading file bytes (`src/engine/byteGuard.ts`) to reject `.xlsx`/ZIP archives, UTF-16LE/BE files, Avro, and NUL-byte binaries while preserving UTF-8 BOM
  - Scans normalized whole `_`-delimited header tokens and the first 25 non-empty rows per column
  - Per-column rules: `Keep Original`, `Reversible Token`, `Synthetic Fake`, or `Hard Redact`
  - Automatic background Web Worker (`src/workers/csv.worker.ts`) for datasets with `>= 500` rows, with synchronous main-thread fallback for smaller files
  - Exports `masked_<filename>.csv` and `<filename>_mapping_key.json`

- **Restore AI Response (`src/components/RestoreTab.tsx`)**
  - Swaps tokens or synthetic aliases in AI replies back to original values in a single longest-first pass (`[EMAIL_1]` never collides with `[EMAIL_10]`)
  - Optional span highlighting and `.json` mapping key import/export

## Quick Start (Local Development)

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`) in your browser.

### Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite local development server |
| `npm test` | Run Vitest unit and React Testing Library component tests |
| `npm run typecheck` | Run TypeScript strict type checking (`tsc --noEmit`) |
| `npm run build` | Type-check (`tsc -b`) and build static bundle into `dist/` |
| `npm run preview` | Preview the built `dist/` bundle locally |
| `npm run test:e2e` | Run Playwright Chromium E2E tests (`e2e/maskbridge.spec.ts`) |

## Deploying to Cloudflare Pages

MaskBridge builds to static files in `dist/` with security headers configured in `public/_headers`.

1. Connect the repository to **Cloudflare Pages** (or deploy via Wrangler/Pages CLI after `npm run build`):
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
2. Optional environment variables:
   - `VITE_SITE_URL` — Custom canonical origin if deploying on a custom domain (otherwise `resolveCanonicalSiteUrl()` normalizes `https://<hash>.<project>.pages.dev` production builds to `https://<project>.pages.dev` and marks non-production branches `noindex, nofollow`).
   - `VITE_ENABLE_ADS=true` — Enables the `<AdSlot id="footer-banner" />` placeholder below the workspace (update `Content-Security-Policy` in `public/_headers` before loading external ad scripts).
   - `VITE_GOOGLE_SITE_VERIFICATION` — Injects the Google Search Console meta tag during build when explicitly set.

## Disclaimer

Automated client-side detection is an engineering aid, not a guarantee of complete PII removal or legal compliance. Always inspect masked previews and mapping tables before sharing output with external AI services. Independent utility—not affiliated with OpenAI, Anthropic, Google, AWS, Stripe, or GitHub.
