import { useEffect } from 'react';
import { CheckCircle2, Lock, Network, ShieldCheck, X } from 'lucide-react';

interface PrivacyVerifyModalProps {
  open: boolean;
  onClose: () => void;
}

export function PrivacyVerifyModal({ open, onClose }: PrivacyVerifyModalProps) {
  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-[14px] border border-line bg-surface p-5 shadow-xl sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] border border-success-line bg-success-surface text-success-ink">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="privacy-modal-title" className="text-base font-bold text-ink">
                Verify Zero-Upload Local Execution
              </h2>
              <p className="text-xs text-ink-secondary">
                All detection, masking, CSV parsing, and restoration stay in browser memory.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy verification modal"
            className="rounded-[9px] border border-line p-1.5 text-ink-secondary hover:bg-surface-secondary hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm text-ink-secondary">
          <div className="rounded-[9px] border border-line bg-surface-secondary p-3.5">
            <div className="flex items-center gap-2 font-semibold text-ink">
              <Network className="h-4 w-4 text-brand" aria-hidden="true" />
              <span>How to verify in Browser DevTools</span>
            </div>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed">
              <li>
                Open DevTools (<code className="font-mono text-ink">F12</code> or{' '}
                <code className="font-mono text-ink">Ctrl+Shift+I</code>) and switch to the{' '}
                <strong className="text-ink">Network</strong> tab.
              </li>
              <li>
                Click <strong className="text-ink">Clear</strong> (or enable{' '}
                <strong className="text-ink">Offline</strong> throttling in DevTools).
              </li>
              <li>
                Paste prompts, load a sample CSV, mask, and restore—zero API requests are made.
              </li>
            </ol>
          </div>

          <ul className="space-y-2 text-xs">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-ink" aria-hidden="true" />
              <span>
                <strong className="text-ink">No Browser Persistence:</strong> Prompts, CSV rows, and
                mapping dictionaries are never written to <code className="font-mono">localStorage</code>{' '}
                or <code className="font-mono">sessionStorage</code>.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              <span>
                <strong className="text-ink">Review Before Sharing:</strong> Automated detectors are
                an engineering aid. Always inspect the masked preview before sending text to an AI
                assistant. Note: if static hosting analytics are enabled on a live host, only
                aggregate page-load metrics are measured, never your file or prompt contents.
              </span>
            </li>
          </ul>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[9px] bg-brand px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-hover"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
