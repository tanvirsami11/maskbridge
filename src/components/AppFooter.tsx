import { ShieldCheck } from 'lucide-react';
import { EDGE_EXTENSION_URL } from './ExtensionProSection';

const FOOTER_LINKS = [
  { href: '/anonymize-csv-for-chatgpt.html', label: 'Anonymize CSV for ChatGPT' },
  { href: '/mask-api-keys-before-chatgpt.html', label: 'Mask API keys' },
  { href: '/redact-pii-from-logs.html', label: 'Redact PII from logs' },
  { href: '/privacy.html', label: 'Privacy' },
  { href: '/terms.html', label: 'Terms' },
];

export function AppFooter() {
  return (
    <footer className="mt-12 border-t border-line bg-surface">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-3 px-4 py-6 text-xs text-ink-secondary sm:flex-row sm:items-center sm:justify-between md:px-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-success-ink" aria-hidden="true" />
          <span>
            <strong className="text-ink">MaskBridge</strong> — Local-first browser anonymizer.
            Prompts, logs, and CSVs stay in tab memory.
          </span>
        </div>
        <p className="text-ink-muted">
          Independent utility. Not affiliated with OpenAI, Anthropic, Google, AWS, Stripe, or GitHub.
        </p>
      </div>
      <nav
        aria-label="Guides and legal"
        className="mx-auto flex max-w-[1180px] flex-wrap gap-x-5 gap-y-2 border-t border-line px-4 py-4 text-xs md:px-6"
      >
        {FOOTER_LINKS.map((link) => (
          <a key={link.href} href={link.href} className="font-medium text-brand hover:underline">
            {link.label}
          </a>
        ))}
        <a
          href={EDGE_EXTENSION_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-brand hover:underline"
        >
          Edge extension
        </a>
      </nav>
    </footer>
  );
}
