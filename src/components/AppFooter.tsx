import { ShieldCheck } from 'lucide-react';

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
    </footer>
  );
}
