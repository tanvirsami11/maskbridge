import { Check, Puzzle } from 'lucide-react';

export const EDGE_EXTENSION_URL =
  'https://microsoftedge.microsoft.com/addons/detail/ogpjcminecjhakcghnfngokockaclgak';

const PRO_FEATURES = [
  'Custom company/client redaction words',
  'Unlimited prompts',
  'Full .md exports',
];

export function ExtensionProSection() {
  return (
    <section
      aria-labelledby="extension-pro-heading"
      className="mt-10 rounded-[14px] border border-line bg-surface p-5 sm:p-7"
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-[8px] border border-line bg-brand-subtle px-2.5 py-1 text-xs font-semibold text-brand">
            <Puzzle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Edge extension
          </p>
          <h2
            id="extension-pro-heading"
            className="mt-3 text-lg font-bold tracking-tight text-ink sm:text-xl"
          >
            Mask inside your AI chat, without switching tabs
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-secondary">
            The MaskBridge extension brings the same local masking and one-click restore into
            your browser workflow. Core masking is free. Pro is a{' '}
            <strong className="text-ink">$9.99 one-time license</strong> — no subscription — and
            adds:
          </p>
          <ul className="mt-3 space-y-1.5 text-sm text-ink-secondary">
            {PRO_FEATURES.map((feature) => (
              <li key={feature} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success-ink" aria-hidden="true" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-muted">
            Prefer no install? The free web tool above keeps working exactly as it does now.
          </p>
        </div>
        <div className="flex flex-col items-stretch gap-2 md:items-end">
          <a
            href={EDGE_EXTENSION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-[9px] bg-brand px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-hover"
          >
            <Puzzle className="h-4 w-4 shrink-0" aria-hidden="true" />
            Get the Edge extension
          </a>
          <p className="text-center text-xs text-ink-muted md:text-right">
            Free core masking · Pro $9.99 one-time
          </p>
        </div>
      </div>
    </section>
  );
}
