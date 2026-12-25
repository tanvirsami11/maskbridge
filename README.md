# MaskBridge

**Live App:** [https://maskbridge.danubeledger.com/](https://maskbridge.danubeledger.com/)

**MaskBridge** is a 100% client-side, privacy-first **AI Prompt, Code Log, and CSV Anonymizer** with reversible **Mask & Restore** functionality. All pattern detection, checksum validation, CSV parsing, masking, and restoration run strictly inside browser memory—with zero server uploads of your text or files and zero `localStorage`/`sessionStorage` persistence.

---

## Why MaskBridge?

Most quick redaction tools are **one-way**: replacing every email, IP, or API key with `[REDACTED]` strips context so LLMs can't tell distinct entities apart, and you still have to manually re-insert real identifiers into the AI's reply.

MaskBridge closes the full **Mask → AI → Restore** loop locally:

1. **Mask locally:** Paste prompts, stack traces, `.env` snippets, or upload CSVs. Replace sensitive entities deterministically with `[EMAIL_1]` / `[SECRET_1]` tokens, realistic synthetic aliases (`user1@example.com`, `192.0.2.1`), or one-way hard redaction.
2. **Inspect & copy safely:** Review every detected entity in the **Active Mapping Dictionary** drawer, edit placeholders, or exclude false positives with one click before copying.
3. **Restore in one click:** Paste the AI response into the **Restore** tab to swap placeholders back to their original values in a single longest-first pass (so `[EMAIL_1]` never collides with `[EMAIL_10]`).

---

## Core Capabilities & Local Detectors (`src/engine/`)

The core detection, masking, and CSV engine (`src/engine/`) is pure, strictly typed TypeScript with zero React or server dependencies:

| Category | Default Token | Validation / Detection Method | Default |
| --- | --- | --- | --- |
| **Email Addresses** | `[EMAIL_1]` | Strict email matcher rejecting consecutive dots | Enabled |
| **Phone Numbers** | `[PHONE_1]` | International (`+CC`) & formatted local patterns (skips ISO dates, years, plain numbers) | Enabled |
| **Credit Cards** | `[CARD_1]` | 13–19 digit sequences validated by real **Luhn checksum** | Enabled |
| **Bank IBANs** | `[IBAN_1]` | ISO 13616 country-length table + **Mod-97 checksum** (handles spaced IBANs cleanly) | Enabled |
| **IPv4 & IPv6** | `[IP_1]` | Strict octet bounds (`0–255`, rejects `v1.2.3.4`) & compressed/full IPv6 validation | Enabled |
| **API Keys & Secrets** | `[SECRET_1]` | OpenAI (`sk-...`), AWS (`AKIA...`), GitHub (`ghp_...`, `github_pat_...`), Stripe, Slack, Google API, JWT, `Bearer`, `password=`/`secret=` | Enabled |
| **SSNs & National IDs** | `[ID_1]` | US SSN (area/group bounds), UK NINO & labeled passport/tax IDs | Enabled |
| **HTTP / HTTPS URLs** | `[URL_1]` | Full URL matcher (toggleable to preserve public docs links) | Off |
| **Custom Keywords** | `[CUSTOM_1]` | Case-insensitive comma/newline list with smart word-boundary guards | Enabled |
| **Custom Regex** | `[REGEX_1]` | User regex compiled inside safe `try/catch` with empty-match loop guard | Enabled |

### CSV Anonymizer Highlights
- **Byte-Level File Guard (`src/engine/byteGuard.ts`):** Inspects raw leading bytes before text decoding to reject binary `.xlsx`/ZIP archives, UTF-16LE/BE files, Avro, and NUL-byte binaries while preserving UTF-8 BOMs.
- **Smart Column Risk Scoring (`src/engine/csvProcessor.ts`):** Uses `papaparse` (`dynamicTyping: false`, auto-detecting `,`, `;`, or `\t`), scans `_`-delimited header tokens (never naive `.includes()` substrings, so `product_name` stays safe) plus the first 25 rows per column, and lets you set `Keep`, `Token`, `Synthetic`, or `Redact` per column.
- **Background Web Worker (`src/workers/csv.worker.ts`):** Automatically offloads CSVs with **500+ rows** to an ES module Web Worker so the UI stays responsive.

---

## Verifying Zero Data Uploads

MaskBridge runs 100% client-side in your browser tab memory:
1. Open [https://maskbridge.danubeledger.com/](https://maskbridge.danubeledger.com/) and open Browser DevTools (`F12`) → **Network**.
2. Clear the network log (or switch to **Offline** mode).
3. Load any sample, paste logs, mask, process a CSV, and restore—**zero requests containing your text, CSV rows, or mapping dictionaries are sent**.

> **Honest Notes:**
> - The live Cloudflare Pages deployment uses Cloudflare Web Analytics to measure aggregate page-load metrics without accessing your prompt text or uploaded files.
> - Automated client-side detection is an engineering aid, not a guarantee of 100% PII removal or legal compliance. Always inspect masked previews and the mapping table before sharing content externally.

---

## Local Development & Verification

```bash
npm install
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm test` | Run Vitest unit & React Testing Library component tests (`23` tests) |
| `npm run typecheck` | Run strict TypeScript type check (`tsc --noEmit`) |
| `npm run build` | Type-check (`tsc -b`) and build static bundle into `dist/` |
| `npm run preview` | Preview the production `dist/` bundle locally |
| `npm run test:e2e` | Run Playwright Chromium E2E test suite (`e2e/maskbridge.spec.ts`) |

## Deploying to Cloudflare Pages

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- Security headers and CSP are configured in [public/_headers](public/_headers).

## License

Released under the [MIT License](LICENSE).
