import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import {
  Check,
  Copy,
  Download,
  Highlighter,
  KeyRound,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  detectRestoreMode,
  parseMappingsJson,
  restoreText,
  serializeMappings,
} from '../engine/anonymizer';
import { describeByteGuardRejection, inspectFileLeadingBytes } from '../engine/byteGuard';
import type { EntityMapping, MaskingMode } from '../engine/types';
import { copyToClipboard, downloadTextFile } from '../utils/download';
import { readFileAsText } from '../utils/fileRead';

interface RestoreTabProps {
  mappings: EntityMapping[];
  activeMode: MaskingMode;
  aiResponseText: string;
  onChangeAiResponseText: (value: string) => void;
  latestMaskedPrompt: string;
  onImportMappings: (mappings: EntityMapping[], mode: MaskingMode) => void;
  onOpenMappingDrawer: () => void;
}

export function RestoreTab({
  mappings,
  activeMode,
  aiResponseText,
  onChangeAiResponseText,
  latestMaskedPrompt,
  onImportMappings,
  onOpenMappingDrawer,
}: RestoreTabProps) {
  const [restoreMode, setRestoreMode] = useState<'token' | 'synthetic'>(
    activeMode === 'synthetic' ? 'synthetic' : 'token'
  );
  const [highlightRestored, setHighlightRestored] = useState(true);
  const [copied, setCopied] = useState(false);
  const [importStatus, setImportStatus] = useState<{
    kind: 'ok' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (activeMode === 'synthetic' || activeMode === 'token') {
      setRestoreMode(activeMode);
    }
  }, [activeMode]);

  useEffect(() => {
    setCopied(false);
  }, [aiResponseText, restoreMode]);

  const detectedMode = useMemo(
    () => (aiResponseText.trim() ? detectRestoreMode(aiResponseText, mappings) : null),
    [aiResponseText, mappings]
  );

  const restoreResult = useMemo(
    () => restoreText(aiResponseText, mappings, restoreMode),
    [aiResponseText, mappings, restoreMode]
  );

  const activeMappingCount = mappings.filter((m) => !m.excluded).length;

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setImportStatus(null);
    const inspection = await inspectFileLeadingBytes(file);
    if (inspection.isBinaryOrUtf16) {
      setImportStatus({
        kind: 'error',
        message: describeByteGuardRejection(inspection),
      });
      return;
    }

    try {
      const raw = await readFileAsText(file);
      const parsed = parseMappingsJson(raw);
      onImportMappings(parsed.mappings, parsed.mode);
      if (parsed.mode === 'synthetic' || parsed.mode === 'token') {
        setRestoreMode(parsed.mode);
      }
      setImportStatus({
        kind: 'ok',
        message: `Imported ${parsed.mappings.length} mappings from ${file.name}.`,
      });
    } catch (error) {
      setImportStatus({
        kind: 'error',
        message: error instanceof Error ? error.message : 'Unable to parse JSON mapping file.',
      });
    }
  };

  const handleCopyRestored = async () => {
    if (!restoreResult.restoredText) {
      return;
    }
    const ok = await copyToClipboard(restoreResult.restoredText);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const renderRestoredPreview = (): ReactNode => {
    if (!restoreResult.restoredText) {
      return (
        <span className="text-ink-muted">
          Your restored response with real values swapped back in will appear here.
        </span>
      );
    }

    if (!highlightRestored || restoreResult.spans.length === 0) {
      return restoreResult.restoredText;
    }

    const nodes: ReactNode[] = [];
    let cursor = 0;

    restoreResult.spans.forEach((span, idx) => {
      if (span.start > cursor) {
        nodes.push(restoreResult.restoredText.slice(cursor, span.start));
      }
      nodes.push(
        <mark
          key={`${span.mappingId}-${idx}`}
          title={`Restored from ${span.placeholder}`}
          className="rounded-[5px] border border-success-line bg-success-surface px-1 py-0.5 font-semibold text-success-ink"
        >
          {span.original}
        </mark>
      );
      cursor = span.end;
    });

    if (cursor < restoreResult.restoredText.length) {
      nodes.push(restoreResult.restoredText.slice(cursor));
    }

    return nodes;
  };

  return (
    <section
      id="panel-restore"
      role="tabpanel"
      aria-labelledby="tab-restore"
      className="space-y-4"
    >
      {/* Mapping Dictionary Status & Import/Export Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-[14px] border border-line bg-surface p-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenMappingDrawer}
            className="inline-flex items-center gap-2 rounded-[9px] border border-line bg-surface-secondary px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-brand hover:text-brand"
          >
            <KeyRound className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>{activeMappingCount} Active Mappings</span>
          </button>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Placeholder type to restore">
            <span className="text-xs text-ink-secondary">Match Mode:</span>
            <button
              type="button"
              aria-pressed={restoreMode === 'token'}
              onClick={() => setRestoreMode('token')}
              className={`rounded-[8px] border px-2.5 py-1 text-xs font-semibold transition ${
                restoreMode === 'token'
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-surface-secondary text-ink'
              }`}
            >
              Tokens ([EMAIL_1])
            </button>
            <button
              type="button"
              aria-pressed={restoreMode === 'synthetic'}
              onClick={() => setRestoreMode('synthetic')}
              className={`rounded-[8px] border px-2.5 py-1 text-xs font-semibold transition ${
                restoreMode === 'synthetic'
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-surface-secondary text-ink'
              }`}
            >
              Synthetic Aliases
            </button>
          </div>

          {detectedMode && detectedMode !== restoreMode && restoreResult.restoredCount === 0 && (
            <button
              type="button"
              onClick={() => setRestoreMode(detectedMode)}
              className="inline-flex items-center gap-1 rounded-[7px] border border-warning-line bg-warning-surface px-2.5 py-1 text-[11px] font-semibold text-warning-ink"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Detected {detectedMode} placeholders — switch mode</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="sr-only"
            aria-label="Import mapping JSON file"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-[9px] border border-line bg-surface-secondary px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-line-strong"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Import Mapping JSON</span>
          </button>

          <button
            type="button"
            disabled={mappings.length === 0}
            onClick={() =>
              downloadTextFile(
                serializeMappings(mappings, restoreMode),
                'maskbridge_mapping_key.json',
                'application/json;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-[9px] border border-line bg-surface-secondary px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-line-strong disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {importStatus && (
        <div
          role={importStatus.kind === 'error' ? 'alert' : 'status'}
          className={`rounded-[9px] border px-3.5 py-2 text-xs font-medium ${
            importStatus.kind === 'error'
              ? 'border-danger-line bg-danger-surface text-danger-ink'
              : 'border-success-line bg-success-surface text-success-ink'
          }`}
        >
          {importStatus.message}
        </div>
      )}

      {/* Split-Pane Restore Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left Pane: AI Response Input */}
        <div className="flex min-w-0 flex-col rounded-[14px] border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-ink">AI Assistant Response</h2>
              <p className="truncate text-[11px] text-ink-secondary">
                Paste the reply from ChatGPT, Claude, or Gemini containing masked placeholders
              </p>
            </div>

            {latestMaskedPrompt && (
              <button
                type="button"
                onClick={() =>
                  onChangeAiResponseText(
                    `Summary based on your masked data:\n\n${latestMaskedPrompt}`
                  )
                }
                className="inline-flex items-center gap-1 rounded-[8px] border border-line bg-surface-secondary px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-brand hover:text-brand"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Test w/ Masked Prompt</span>
              </button>
            )}
          </div>

          <div className="flex-1 p-3">
            <textarea
              aria-label="Paste AI assistant response"
              value={aiResponseText}
              onChange={(e) => onChangeAiResponseText(e.target.value)}
              rows={14}
              placeholder="Paste the AI response containing [EMAIL_1], [SECRET_1], [IBAN_1], or synthetic aliases..."
              className="h-full min-h-[300px] w-full resize-y rounded-[9px] border border-line bg-surface-secondary p-3 font-mono text-xs leading-relaxed text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
            />
          </div>

          <div className="border-t border-line px-4 py-2.5 text-[11px] text-ink-secondary">
            {aiResponseText.length.toLocaleString()} characters pasted
          </div>
        </div>

        {/* Right Pane: Restored Output */}
        <div className="flex min-w-0 flex-col rounded-[14px] border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-ink">Restored Output</h2>
              <p className="truncate text-[11px] text-ink-secondary">
                {restoreResult.restoredCount > 0
                  ? `Restored ${restoreResult.restoredCount} occurrences (${restoreResult.restoredEntities.length} unique entities)`
                  : 'Original values will replace placeholders instantly'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={highlightRestored}
                onClick={() => setHighlightRestored((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-[8px] border px-2.5 py-1.5 text-xs font-medium transition ${
                  highlightRestored
                    ? 'border-success-line bg-success-surface text-success-ink'
                    : 'border-line bg-surface-secondary text-ink-secondary'
                }`}
              >
                <Highlighter className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Highlight</span>
              </button>

              <button
                type="button"
                disabled={!restoreResult.restoredText}
                onClick={handleCopyRestored}
                className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Restored Text</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex-1 p-3">
            <div
              aria-label="Restored response output"
              data-testid="restored-preview"
              className="h-full min-h-[300px] overflow-auto rounded-[9px] border border-line bg-surface-secondary p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-ink"
            >
              {renderRestoredPreview()}
            </div>
          </div>

          {restoreResult.restoredEntities.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-4 py-2.5">
              <span className="text-[11px] font-semibold text-ink-secondary">Restored:</span>
              {restoreResult.restoredEntities.map((item) => (
                <span
                  key={item.mappingId}
                  className="rounded-[6px] border border-success-line bg-success-surface px-2 py-0.5 font-mono text-[11px] text-success-ink"
                >
                  {item.placeholder} ({item.count})
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
