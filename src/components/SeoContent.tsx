import { useState } from 'react';
import { ChevronDown, ShieldAlert } from 'lucide-react';

export interface FaqEntry {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqEntry[] = [
  {
    question: 'Does MaskBridge upload my prompts, logs, or CSV files to any server?',
    answer:
      'No. All pattern detection, checksum validation, masking, CSV parsing, and response restoration run strictly inside your browser tab memory. You can verify this by checking the Network tab in your browser Developer Tools—no payload data is transmitted when masking or restoring. Note: if static hosting analytics are enabled on the live host, only aggregate page-load metrics are measured, never your text or files.',
  },
  {
    question: 'How does reversible Mask & Restore work safely?',
    answer:
      'MaskBridge scans your text or CSV locally and replaces each unique sensitive value with a deterministic token such as [EMAIL_1] or a synthetic alias such as user1@example.com while holding the mapping dictionary in browser memory. After an AI assistant replies using those placeholders, paste the response into the Restore tab to swap your original values back in.',
  },
  {
    question: 'Can I save and reuse my mapping dictionary later?',
    answer:
      'Yes. You can export the active mapping dictionary as a local .json key file from either the Mapping Drawer, CSV Anonymizer, or Restore tab, and re-import it later. Remember that the exported .json file contains your original sensitive values, so store it securely and never share it with third parties or AI services.',
  },
  {
    question: 'Are there limits on CSV size or file encoding?',
    answer:
      'MaskBridge handles CSV, TSV, and semicolon-delimited files locally. Datasets with 500 or more rows are automatically processed in a background Web Worker so the interface remains responsive. For safety, MaskBridge inspects leading file bytes and rejects binary formats such as Excel .xlsx workbooks or UTF-16 files rather than silently corrupting characters.',
  },
  {
    question: 'Does automated detection guarantee 100% PII removal?',
    answer:
      'No automated client-side detector is infallible. MaskBridge uses strict validators like Luhn checksums for credit cards and mod-97 checks for IBANs along with configurable pattern rules as an engineering aid, but custom formats, unstructured names, or ambiguous numbers can still slip through. Always review the masked preview and active mapping table before pasting content into external tools.',
  },
];

const DETECTION_CAPABILITIES = [
  {
    category: 'Email Addresses',
    token: '[EMAIL_1]',
    method: 'RFC-style address matching with consecutive-dot rejection',
    defaultOn: 'Enabled',
  },
  {
    category: 'Phone Numbers',
    token: '[PHONE_1]',
    method: 'International (+CC) & formatted local numbers; skips dates/years',
    defaultOn: 'Enabled',
  },
  {
    category: 'Credit Cards',
    token: '[CARD_1]',
    method: '13–19 digit sequences verified by Luhn checksum',
    defaultOn: 'Enabled',
  },
  {
    category: 'Bank IBANs',
    token: '[IBAN_1]',
    method: 'Country length table + ISO 13616 Mod-97 checksum',
    defaultOn: 'Enabled',
  },
  {
    category: 'IPv4 & IPv6',
    token: '[IP_1]',
    method: 'Strict octet validation (0–255) & compressed/full IPv6 syntax',
    defaultOn: 'Enabled',
  },
  {
    category: 'API Keys & Secrets',
    token: '[SECRET_1]',
    method: 'OpenAI, AWS, GitHub, Stripe, Slack, Google, JWT, Bearer & key=value',
    defaultOn: 'Enabled',
  },
  {
    category: 'SSNs & National IDs',
    token: '[ID_1]',
    method: 'US SSN (area/group bounds), UK NINO & labeled passport/tax IDs',
    defaultOn: 'Enabled',
  },
  {
    category: 'HTTP/HTTPS URLs',
    token: '[URL_1]',
    method: 'Full URL matching; toggleable to preserve public docs links',
    defaultOn: 'Off by default',
  },
  {
    category: 'Custom Keywords & Regex',
    token: '[CUSTOM_1] / [REGEX_1]',
    method: 'Case-insensitive word-bounded terms & safe try/catch regex',
    defaultOn: 'Enabled',
  },
];

export function SeoContent() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <section aria-label="How MaskBridge works and frequently asked questions" className="mt-10 space-y-10">
      {/* Step 1-2-3 Workflow */}
      <div className="rounded-[14px] border border-line bg-surface p-5 sm:p-7">
        <h2 className="text-lg font-bold tracking-tight text-ink sm:text-xl">
          How the 3-Step Mask &amp; Restore Workflow Works
        </h2>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Keep sensitive customer PII, production secrets, and financial identifiers off external AI
          prompts without losing AI usefulness.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-[12px] border border-line bg-surface-secondary p-4">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
              1
            </span>
            <h3 className="mt-3 text-sm font-bold text-ink">
              Mask Locally in Browser Memory
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
              Paste a prompt, drop a <code className="font-mono">.log</code> /{' '}
              <code className="font-mono">.env</code> file, or upload a CSV. MaskBridge replaces
              detected entities deterministically with tokens like{' '}
              <code className="font-mono text-ink">[EMAIL_1]</code> or realistic synthetic aliases.
            </p>
          </div>

          <div className="rounded-[12px] border border-line bg-surface-secondary p-4">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
              2
            </span>
            <h3 className="mt-3 text-sm font-bold text-ink">
              Copy Safe Prompt to Any AI Tool
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
              Review the highlighted preview and active mapping drawer, exclude any false positives,
              and copy the anonymized prompt or download the masked CSV to use with ChatGPT,
              Claude, or Gemini.
            </p>
          </div>

          <div className="rounded-[12px] border border-line bg-surface-secondary p-4">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
              3
            </span>
            <h3 className="mt-3 text-sm font-bold text-ink">
              Restore Real Values in One Click
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
              Paste the AI assistant&apos;s reply into the <strong className="text-ink">Restore</strong>{' '}
              tab. MaskBridge swaps every placeholder or synthetic alias back to your original
              values locally and highlights restored spans.
            </p>
          </div>
        </div>
      </div>

      {/* Detection Matrix */}
      <div className="rounded-[14px] border border-line bg-surface p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-ink sm:text-xl">
              What MaskBridge Detects Locally
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Every detector runs synchronously in TypeScript with deterministic overlap resolution.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-warning-line bg-warning-surface px-3 py-1.5 text-xs font-medium text-warning-ink">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Automated aid — always review output before sharing</span>
          </span>
        </div>

        <div className="mt-4 overflow-x-auto rounded-[10px] border border-line">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-surface-secondary text-ink-secondary">
                <th className="px-4 py-2.5 font-semibold">Category</th>
                <th className="px-4 py-2.5 font-semibold">Default Token</th>
                <th className="px-4 py-2.5 font-semibold">Local Detection &amp; Validation</th>
                <th className="px-4 py-2.5 font-semibold">Default State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {DETECTION_CAPABILITIES.map((row) => (
                <tr key={row.category} className="hover:bg-surface-secondary/60">
                  <td className="px-4 py-2.5 font-semibold text-ink">{row.category}</td>
                  <td className="px-4 py-2.5 font-mono text-brand">{row.token}</td>
                  <td className="px-4 py-2.5 text-ink-secondary">{row.method}</td>
                  <td className="px-4 py-2.5 text-ink-secondary">{row.defaultOn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FAQ Accordion */}
      <div className="rounded-[14px] border border-line bg-surface p-5 sm:p-7">
        <h2 className="text-lg font-bold tracking-tight text-ink sm:text-xl">
          Frequently Asked Questions
        </h2>
        <div className="mt-4 divide-y divide-line rounded-[12px] border border-line">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-sm font-semibold text-ink transition hover:bg-surface-secondary"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-ink-secondary transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-line bg-surface-secondary/50 px-4 py-3 text-xs leading-relaxed text-ink-secondary">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
