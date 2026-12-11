import { useEffect, useState } from 'react';
import { Download, Eye, EyeOff, Search, X } from 'lucide-react';
import { CATEGORY_BADGE_CLASSES, CATEGORY_SHORT_LABELS } from '../data/samples';
import { serializeMappings } from '../engine/anonymizer';
import type { EntityMapping, MaskingMode } from '../engine/types';
import { downloadTextFile } from '../utils/download';

interface MappingDrawerProps {
  open: boolean;
  onClose: () => void;
  mappings: EntityMapping[];
  mode: MaskingMode;
  selectedMappingId: string | null;
  onUpdateMapping: (
    id: string,
    updates: Partial<Pick<EntityMapping, 'token' | 'synthetic' | 'excluded'>>
  ) => void;
}

export function MappingDrawer({
  open,
  onClose,
  mappings,
  mode,
  selectedMappingId,
  onUpdateMapping,
}: MappingDrawerProps) {
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    setSearchQuery('');
  }, [open]);

  if (!open) {
    return null;
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = mappings.filter((item) => {
    if (!normalizedQuery) {
      return true;
    }
    return (
      item.original.toLowerCase().includes(normalizedQuery) ||
      item.token.toLowerCase().includes(normalizedQuery) ||
      item.synthetic.toLowerCase().includes(normalizedQuery) ||
      item.type.toLowerCase().includes(normalizedQuery)
    );
  });

  const activeCount = mappings.filter((m) => !m.excluded).length;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mapping-drawer-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full flex-col border-l border-line bg-surface shadow-2xl md:max-w-[560px]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <h2 id="mapping-drawer-title" className="truncate text-base font-bold text-ink">
              Active Mapping Dictionary
            </h2>
            <p className="text-xs text-ink-secondary">
              {activeCount} active · {mappings.length} total detected in session
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={mappings.length === 0}
              onClick={() =>
                downloadTextFile(
                  serializeMappings(mappings, mode),
                  'maskbridge_mapping_key.json',
                  'application/json;charset=utf-8'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-[9px] border border-line bg-surface-secondary px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-line-strong disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close mapping drawer"
              className="rounded-[9px] border border-line p-1.5 text-ink-secondary hover:bg-surface-secondary hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="border-b border-line px-4 py-3 sm:px-5">
          <label className="relative block">
            <span className="sr-only">Search active mappings</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by original value, token, synthetic alias, or type..."
              className="w-full rounded-[9px] border border-line bg-surface-secondary py-2 pr-3 pl-9 text-xs text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
            />
          </label>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4 sm:px-5">
          {filtered.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-line p-6 text-center text-xs text-ink-secondary">
              {mappings.length === 0
                ? 'No sensitive entities mapped yet. Paste text or load a sample to inspect mappings.'
                : 'No mappings match your search filter.'}
            </div>
          ) : (
            filtered.map((mapping) => {
              const isHighlighted = selectedMappingId === mapping.id;
              return (
                <div
                  key={mapping.id}
                  className={`rounded-[12px] border p-3.5 transition ${
                    mapping.excluded
                      ? 'border-line bg-surface-secondary/60 opacity-65'
                      : isHighlighted
                        ? 'border-brand bg-brand-subtle/40'
                        : 'border-line bg-surface'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`rounded-[6px] border px-2 py-0.5 text-[11px] font-semibold ${CATEGORY_BADGE_CLASSES[mapping.type]}`}
                      >
                        {CATEGORY_SHORT_LABELS[mapping.type]}
                      </span>
                      <span className="text-[11px] text-ink-secondary">
                        {mapping.occurrences} match{mapping.occurrences === 1 ? '' : 'es'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateMapping(mapping.id, { excluded: !mapping.excluded })
                      }
                      aria-label={
                        mapping.excluded
                          ? `Include ${mapping.token} in masking`
                          : `Exclude ${mapping.token} from masking`
                      }
                      className={`inline-flex items-center gap-1 rounded-[7px] border px-2.5 py-1 text-[11px] font-semibold transition ${
                        mapping.excluded
                          ? 'border-warning-line bg-warning-surface text-warning-ink'
                          : 'border-line bg-surface-secondary text-ink hover:border-line-strong'
                      }`}
                    >
                      {mapping.excluded ? (
                        <>
                          <Eye className="h-3 w-3" aria-hidden="true" />
                          <span>Excluded · Re-enable</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3 w-3" aria-hidden="true" />
                          <span>Exclude Match</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-2.5 rounded-[8px] border border-line bg-surface-secondary px-2.5 py-1.5 font-mono text-xs break-all text-ink">
                    {mapping.original}
                  </div>

                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <label className="block min-w-0">
                      <span className="block text-[11px] font-medium text-ink-secondary">
                        Token Placeholder
                      </span>
                      <input
                        type="text"
                        value={mapping.token}
                        disabled={mapping.excluded}
                        onChange={(e) =>
                          onUpdateMapping(mapping.id, { token: e.target.value })
                        }
                        className="mt-1 w-full rounded-[8px] border border-line bg-surface px-2.5 py-1.5 font-mono text-xs text-ink disabled:opacity-50"
                      />
                    </label>
                    <label className="block min-w-0">
                      <span className="block text-[11px] font-medium text-ink-secondary">
                        Synthetic Alias
                      </span>
                      <input
                        type="text"
                        value={mapping.synthetic}
                        disabled={mapping.excluded}
                        onChange={(e) =>
                          onUpdateMapping(mapping.id, { synthetic: e.target.value })
                        }
                        className="mt-1 w-full rounded-[8px] border border-line bg-surface px-2.5 py-1.5 font-mono text-xs text-ink disabled:opacity-50"
                      />
                    </label>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
