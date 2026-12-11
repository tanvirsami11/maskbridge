import { Moon, ShieldCheck, Sun, Trash2 } from 'lucide-react';

interface TopNavProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenPrivacyModal: () => void;
  onClearSession: () => void;
  hasActiveSessionData: boolean;
}

export function TopNav({
  theme,
  onToggleTheme,
  onOpenPrivacyModal,
  onClearSession,
  hasActiveSessionData,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-brand text-white shadow-xs">
            <svg
              viewBox="0 0 64 64"
              className="h-6 w-6"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M16 22C16 18.6863 18.6863 16 22 16H42C45.3137 16 48 18.6863 48 22V31C48 40.3888 40.8366 48 32 48C23.1634 48 16 40.3888 16 31V22Z"
                fill="currentColor"
                fillOpacity="0.18"
                stroke="currentColor"
                strokeWidth="3.2"
              />
              <path
                d="M23 32C26 27.5 38 27.5 41 32"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <circle cx="25.5" cy="24.5" r="2.5" fill="#A7F3D0" />
              <circle cx="38.5" cy="24.5" r="2.5" fill="#A7F3D0" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-base font-bold tracking-tight text-ink sm:text-lg">
                MaskBridge
              </span>
              <span className="hidden rounded-[6px] border border-line bg-surface-secondary px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary sm:inline-block">
                Client-Side
              </span>
            </div>
            <p className="hidden truncate text-xs text-ink-secondary sm:block">
              Reversible AI Prompt, Code Log &amp; CSV Anonymizer
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenPrivacyModal}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-success-line bg-success-surface px-3 py-1.5 text-xs font-semibold text-success-ink transition hover:opacity-90"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>100% Local · Zero Uploads</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] border border-line bg-surface text-ink-secondary transition hover:border-line-strong hover:text-ink"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onClearSession}
            disabled={!hasActiveSessionData}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[9px] border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-danger-line hover:bg-danger-surface hover:text-danger-ink disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Clear Session</span>
          </button>
        </div>
      </div>
    </header>
  );
}
