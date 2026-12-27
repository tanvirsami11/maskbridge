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
    <header className="sticky top-0 z-30 bg-[#0B3D36] text-white">
      <div className="mx-auto flex min-h-14 max-w-[1180px] flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#0B3D36]">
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
              <circle cx="25.5" cy="24.5" r="2.5" fill="#2FBF9B" />
              <circle cx="38.5" cy="24.5" r="2.5" fill="#2FBF9B" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-base font-extrabold tracking-tight text-white sm:text-lg">
                MaskBridge
              </span>
              <span className="hidden rounded-full border border-white/25 bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white/85 sm:inline-block">
                Client-Side
              </span>
            </div>
            <p className="hidden truncate text-[11px] font-medium uppercase tracking-wide text-white/70 sm:block">
              Reversible AI Prompt, Code Log &amp; CSV Anonymizer
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenPrivacyModal}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#2FBF9B]/50 bg-[#2FBF9B]/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>100% Local · Zero Uploads</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-white/20"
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
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Clear Session</span>
          </button>
        </div>
      </div>
    </header>
  );
}
