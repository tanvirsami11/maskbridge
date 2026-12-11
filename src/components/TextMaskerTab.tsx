import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileText,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react';
import { CATEGORY_BADGE_CLASSES, TEXT_SAMPLES } from '../data/samples';
import { describeByteGuardRejection, inspectFileLeadingBytes } from '../engine/byteGuard';
import {
  ALL_DETECTOR_CATEGORIES,
  DETECTOR_LABELS,
  type AnonymizeResult,
  type DetectorCategory,
  type DetectorConfig,
  type MaskingMode,
  type RedactionStyle,
} from '../engine/types';
import { copyToClipboard, downloadTextFile } from '../utils/download';
import { readFileAsText } from '../utils/fileRead';

interface TextMaskerTabProps {
  inputText: string;
  onChangeInputText: (value: string) => void;
  config: DetectorConfig;
  onChangeConfig: (next: DetectorConfig) => void;
  mode: MaskingMode;
  onChangeMode: (mode: MaskingMode) => void;
  redactionStyle: RedactionStyle;
  onChangeRedactionStyle: (style: RedactionStyle) => void;
  result: AnonymizeResult;
  onOpenMappingDrawer: (mappingId?: string) => void;
  onGoToRestore: () => void;
}

const MAX_TEXT_FILE_BYTES = 2 * 1024 * 1024; // 2 MB safe local text limit

export function TextMaskerTab({
  inputText,
  onChangeInputText,
  config,
  onChangeConfig,
  mode,
  onChangeMode,
  redactionStyle,
  onChangeRedactionStyle,
  result,
  onOpenMappingDrawer,
  onGoToRestore,
}: TextMaskerTabProps) {
  const [controlsOpen, setControlsOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [loadedFileName, setLoadedFileName] = useState<string | null>(null);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCopied(false);
  }, [result.maskedText, activeSampleId]);

  const handleToggleCategory = (category: DetectorCategory) => {
    onChangeConfig({
      ...config,
      enabled: {
        ...config.enabled,
        [category]: !config.enabled[category],
      },
    });
  };

  const handleLoadSample = (sampleId: string) => {
    const sample = TEXT_SAMPLES.find((s) => s.id === sampleId);
    if (!sample) {
      return;
    }
    setActiveSampleId(sample.id);
    setLoadedFileName(null);
    setFileError(null);
    onChangeInputText(sample.content);
    onChangeConfig({
      ...config,
      customKeywords: sample.suggestedKeywords ?? '',
    });
  };

  const handleFile = async (file: File) => {
    setFileError(null);
    if (file.size > MAX_TEXT_FILE_BYTES) {
      setFileError('File exceeds 2 MB browser text limit. Use the CSV tab for large tables.');
      return;
    }

    const inspection = await inspectFileLeadingBytes(file);
    if (inspection.isBinaryOrUtf16) {
      setFileError(describeByteGuardRejection(inspection));
      return;
    }

    const raw = await readFileAsText(file);
    const cleaned = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
    setActiveSampleId(null);
    setLoadedFileName(file.name);
    onChangeInputText(cleaned);
  };

  const handleFileInputChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      await handleFile(file);
    }
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      await handleFile(file);
    }
  };

  const handleCopySafePrompt = async () => {
    if (!result.maskedText) {
      return;
    }
    const ok = await copyToClipboard(result.maskedText);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const renderHighlightedPreview = (): ReactNode => {
    if (!result.maskedText) {
      return (
        <span className="text-ink-muted">
          Safe anonymized output will appear here in real time as you type or load a sample.
        </span>
      );
    }

    if (result.spans.length === 0) {
      return result.maskedText;
    }

    const nodes: ReactNode[] = [];
    let cursor = 0;

    result.spans.forEach((span, idx) => {
      if (span.start > cursor) {
        nodes.push(result.maskedText.slice(cursor, span.start));
      }

      const badgeClass =
        span.mode === 'redact'
          ? 'bg-slate-800 text-white border-slate-700 dark:bg-slate-700 dark:border-slate-500'
          : CATEGORY_BADGE_CLASSES[span.type];

      nodes.push(
        <button
          key={`${span.mappingId}-${idx}`}
          type="button"
          onClick={() => onOpenMappingDrawer(span.mappingId)}
          title={`Masked ${span.type} — click to inspect or exclude`}
          className={`mask-token ${badgeClass}`}
        >
          {span.replacement}
        </button>
      );

      cursor = span.end;
    });

    if (cursor < result.maskedText.length) {
      nodes.push(result.maskedText.slice(cursor));
    }

    return nodes;
  };

  const activeMappingCount = result.mappings.filter((m) => !m.excluded).length;
  const enabledCount = ALL_DETECTOR_CATEGORIES.filter((cat) => config.enabled[cat]).length;

  return (
    <section
      id="panel-text"
      role="tabpanel"
      aria-labelledby="tab-text"
      className="space-y-4"
    >
      {/* Quick-Load Sample Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-line bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
            <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>Quick Samples:</span>
          </span>
          {TEXT_SAMPLES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => handleLoadSample(sample.id)}
              title={sample.description}
              className={`rounded-[8px] border px-2.5 py-1 text-xs font-medium transition ${
                activeSampleId === sample.id
                  ? 'border-brand bg-brand-subtle text-brand'
                  : 'border-line bg-surface-secondary text-ink hover:border-line-strong'
              }`}
            >
              {sample.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onOpenMappingDrawer()}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[8px] border border-line bg-surface-secondary px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-brand hover:text-brand"
        >
          <span>Mapping Table ({result.mappings.length})</span>
        </button>
      </div>

      {/* Collapsible Detection Controls */}
      <div className="rounded-[14px] border border-line bg-surface">
        <button
          type="button"
          aria-expanded={controlsOpen}
          onClick={() => setControlsOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        >
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <span className="text-sm font-bold text-ink">Detection Controls</span>
            <span className="rounded-[6px] border border-line bg-surface-secondary px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
              {enabledCount}/10 detectors · Mode:{' '}
              {mode === 'token'
                ? 'Reversible Tokens'
                : mode === 'synthetic'
                  ? 'Synthetic Aliases'
                  : 'Hard Redact'}
            </span>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-ink-secondary transition-transform ${
              controlsOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {controlsOpen && (
          <div className="space-y-4 border-t border-line px-4 py-4">
            {/* Masking Mode Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Masking mode">
                <span className="text-xs font-semibold text-ink-secondary">Masking Mode:</span>
                {(
                  [
                    { id: 'token', label: 'Reversible Tokens' },
                    { id: 'synthetic', label: 'Synthetic Aliases' },
                    { id: 'redact', label: 'Hard Redact' },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={mode === option.id}
                    onClick={() => onChangeMode(option.id)}
                    className={`rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition ${
                      mode === option.id
                        ? 'border-brand bg-brand text-white'
                        : 'border-line bg-surface-secondary text-ink hover:border-line-strong'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              {mode === 'redact' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-ink-secondary">Style:</span>
                  <button
                    type="button"
                    aria-pressed={redactionStyle === 'bracket'}
                    onClick={() => onChangeRedactionStyle('bracket')}
                    className={`rounded-[7px] border px-2.5 py-1 font-mono text-xs ${
                      redactionStyle === 'bracket'
                        ? 'border-brand bg-brand-subtle font-semibold text-brand'
                        : 'border-line bg-surface-secondary text-ink'
                    }`}
                  >
                    [REDACTED]
                  </button>
                  <button
                    type="button"
                    aria-pressed={redactionStyle === 'block'}
                    onClick={() => onChangeRedactionStyle('block')}
                    className={`rounded-[7px] border px-2.5 py-1 font-mono text-xs ${
                      redactionStyle === 'block'
                        ? 'border-brand bg-brand-subtle font-semibold text-brand'
                        : 'border-line bg-surface-secondary text-ink'
                    }`}
                  >
                    ████████
                  </button>
                </div>
              )}
            </div>

            {/* Category Checkboxes */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {ALL_DETECTOR_CATEGORIES.map((category) => {
                const count = result.categoryCounts[category] ?? 0;
                const checked = config.enabled[category];
                return (
                  <label
                    key={category}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-[9px] border px-2.5 py-2 text-xs transition ${
                      checked
                        ? 'border-line-strong bg-surface-secondary text-ink'
                        : 'border-line bg-surface text-ink-muted'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleCategory(category)}
                        className="h-3.5 w-3.5 rounded border-line-strong accent-brand"
                      />
                      <span className="truncate font-medium">{DETECTOR_LABELS[category]}</span>
                    </span>
                    {count > 0 && (
                      <span className="shrink-0 rounded-full bg-brand-subtle px-1.5 py-0.5 text-[10px] font-bold text-brand">
                        {count}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>

            {/* Custom Keywords + Custom Regex */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <label className="block min-w-0">
                <span className="block text-xs font-semibold text-ink">
                  Custom Keywords (comma or newline separated)
                </span>
                <input
                  type="text"
                  value={config.customKeywords}
                  onChange={(e) =>
                    onChangeConfig({ ...config, customKeywords: e.target.value })
                  }
                  placeholder="e.g. Northstar Logistics, Project Falcon, InternalCodename"
                  className="mt-1.5 w-full rounded-[9px] border border-line bg-surface-secondary px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
                />
              </label>

              <label className="block min-w-0">
                <span className="block text-xs font-semibold text-ink">
                  Custom Regex Pattern (JavaScript syntax)
                </span>
                <input
                  type="text"
                  value={config.customRegex}
                  onChange={(e) =>
                    onChangeConfig({ ...config, customRegex: e.target.value })
                  }
                  placeholder="e.g. ORD-\d{6}|EMP_[A-Z0-9]{5}"
                  className="mt-1.5 w-full rounded-[9px] border border-line bg-surface-secondary px-3 py-2 font-mono text-xs text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
                />
                {result.regexError && (
                  <p role="alert" className="mt-1 text-xs font-medium text-danger-ink">
                    Regex error: {result.regexError}
                  </p>
                )}
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Split-Pane Editor & Preview */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left Pane: Original Input */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex min-w-0 flex-col rounded-[14px] border bg-surface transition ${
            isDragging ? 'border-brand ring-2 ring-focus' : 'border-line'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-ink">Original Input</h2>
              <p className="truncate text-[11px] text-ink-secondary">
                {loadedFileName
                  ? `Loaded file: ${loadedFileName}`
                  : 'Paste prompts, stack traces, or drop .txt, .md, .json, .log, .env'}
              </p>
            </div>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.json,.log,.env,.csv,.ts,.tsx,.js,.py"
                onChange={handleFileInputChange}
                className="sr-only"
                aria-label="Upload text or log file"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-line bg-surface-secondary px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-line-strong"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload File</span>
              </button>
            </div>
          </div>

          {fileError && (
            <div
              role="alert"
              className="mx-4 mt-3 rounded-[9px] border border-danger-line bg-danger-surface px-3 py-2 text-xs font-medium text-danger-ink"
            >
              {fileError}
            </div>
          )}

          <div className="flex-1 p-3">
            <textarea
              aria-label="Original input text"
              value={inputText}
              onChange={(e) => {
                setActiveSampleId(null);
                onChangeInputText(e.target.value);
              }}
              placeholder="Paste an email, support ticket, server log, or config snippet containing emails, API keys, IBANs, IPs, or card numbers..."
              rows={14}
              className="h-full min-h-[300px] w-full resize-y rounded-[9px] border border-line bg-surface-secondary p-3 font-mono text-xs leading-relaxed text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[11px] text-ink-secondary">
            <span>
              {inputText.length.toLocaleString()} chars · {result.totalReplacements} masked
            </span>
            <span>{activeMappingCount} unique active entities</span>
          </div>
        </div>

        {/* Right Pane: Safe AI Prompt */}
        <div className="flex min-w-0 flex-col rounded-[14px] border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-ink">Safe AI Prompt</h2>
              <p className="truncate text-[11px] text-ink-secondary">
                Click any colored badge to inspect, edit, or exclude a false positive
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!result.maskedText}
                onClick={handleCopySafePrompt}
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
                    <span>Copy Safe Prompt</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={!result.maskedText}
                onClick={() => downloadTextFile(result.maskedText, 'masked_prompt.txt')}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-line bg-surface-secondary px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-line-strong disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download .txt</span>
              </button>
            </div>
          </div>

          <div className="flex-1 p-3">
            <div
              aria-label="Safe AI prompt preview"
              data-testid="masked-preview"
              className="h-full min-h-[300px] overflow-auto rounded-[9px] border border-line bg-surface-secondary p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-ink"
            >
              {renderHighlightedPreview()}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-ink-secondary">
              <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {mode === 'redact'
                  ? 'Hard redaction is one-way and cannot be restored.'
                  : 'Reversible dictionary active in browser memory.'}
              </span>
            </span>

            {mode !== 'redact' && (
              <button
                type="button"
                onClick={onGoToRestore}
                className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
              >
                <span>Paste AI reply in Restore Tab</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
