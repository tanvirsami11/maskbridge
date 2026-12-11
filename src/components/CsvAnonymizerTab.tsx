import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Download,
  FileSpreadsheet,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { SAMPLE_CRM_CSV } from '../data/samples';
import { serializeMappings } from '../engine/anonymizer';
import { describeByteGuardRejection, inspectFileLeadingBytes } from '../engine/byteGuard';
import { parseCsvText } from '../engine/csvProcessor';
import type {
  CsvColumnRule,
  CsvParsedDataset,
  CsvProcessResult,
  RedactionStyle,
} from '../engine/types';
import { downloadTextFile } from '../utils/download';
import { readFileAsText } from '../utils/fileRead';

interface CsvAnonymizerTabProps {
  dataset: CsvParsedDataset | null;
  onChangeDataset: (dataset: CsvParsedDataset | null) => void;
  processResult: CsvProcessResult | null;
  isProcessing: boolean;
  usedWorker: boolean;
  redactionStyle: RedactionStyle;
  onChangeRedactionStyle: (style: RedactionStyle) => void;
  onGoToRestore: () => void;
}

const PREVIEW_ROW_LIMIT = 15;

export function CsvAnonymizerTab({
  dataset,
  onChangeDataset,
  processResult,
  isProcessing,
  usedWorker,
  redactionStyle,
  onChangeRedactionStyle,
  onGoToRestore,
}: CsvAnonymizerTabProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'masked' | 'diff'>('masked');
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pastedCsv, setPastedCsv] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPreviewMode('masked');
    setUploadError(null);
  }, [dataset?.fileName, dataset?.rows.length]);

  const handleLoadSampleCsv = () => {
    try {
      setUploadError(null);
      setPasteOpen(false);
      const parsed = parseCsvText(SAMPLE_CRM_CSV, 'sample_crm.csv', false);
      onChangeDataset(parsed);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Failed to parse sample CSV.');
    }
  };

  const handleCsvFile = async (file: File) => {
    setUploadError(null);
    const inspection = await inspectFileLeadingBytes(file);
    if (inspection.isBinaryOrUtf16) {
      setUploadError(describeByteGuardRejection(inspection));
      return;
    }

    try {
      const raw = await readFileAsText(file);
      const parsed = parseCsvText(raw, file.name, inspection.hasUtf8Bom);
      onChangeDataset(parsed);
      setPasteOpen(false);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Unable to parse CSV file.');
    }
  };

  const handleFileInputChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      await handleCsvFile(file);
    }
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      await handleCsvFile(file);
    }
  };

  const handleParsePastedCsv = () => {
    setUploadError(null);
    try {
      const parsed = parseCsvText(pastedCsv, 'pasted_data.csv', false);
      onChangeDataset(parsed);
      setPasteOpen(false);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Unable to parse pasted CSV.');
    }
  };

  const handleRuleChange = (columnIndex: number, nextRule: CsvColumnRule) => {
    if (!dataset) {
      return;
    }
    const nextColumns = dataset.columns.map((col) =>
      col.index === columnIndex
        ? { ...col, rule: nextRule, userConfirmed: true }
        : col
    );
    onChangeDataset({ ...dataset, columns: nextColumns });
  };

  const baseFileName = dataset
    ? dataset.fileName.replace(/\.(csv|tsv|txt)$/i, '') || 'dataset'
    : 'dataset';

  const previewRows = dataset ? dataset.rows.slice(0, PREVIEW_ROW_LIMIT) : [];
  const maskedPreviewRows = processResult
    ? processResult.maskedRows.slice(0, PREVIEW_ROW_LIMIT)
    : [];

  return (
    <section
      id="panel-csv"
      role="tabpanel"
      aria-labelledby="tab-csv"
      className="space-y-4"
    >
      {/* Upload / Sample Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-[14px] border-2 border-dashed bg-surface p-5 transition ${
          isDragging ? 'border-brand bg-brand-subtle/30' : 'border-line-strong'
        }`}
      >
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-line bg-brand-subtle text-brand">
              <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-ink">
                Upload or Drop CSV / TSV File
              </h2>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Auto-detects comma, semicolon, or tab delimiters, inspects leading bytes for UTF-8
                safety, and scans headers plus the first 25 rows locally.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={handleFileInputChange}
              className="sr-only"
              aria-label="Upload CSV file"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-[9px] bg-brand px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-hover"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Choose CSV</span>
            </button>
            <button
              type="button"
              onClick={handleLoadSampleCsv}
              className="inline-flex items-center gap-1.5 rounded-[9px] border border-line bg-surface-secondary px-3 py-2 text-xs font-semibold text-ink transition hover:border-line-strong"
            >
              <span>Load Sample CRM CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setPasteOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-[9px] border border-line bg-surface px-3 py-2 text-xs font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink"
            >
              <span>{pasteOpen ? 'Hide Paste Box' : 'Paste CSV'}</span>
            </button>
          </div>
        </div>

        {pasteOpen && (
          <div className="mt-4 space-y-2 border-t border-line pt-4">
            <textarea
              aria-label="Paste raw CSV text"
              value={pastedCsv}
              onChange={(e) => setPastedCsv(e.target.value)}
              rows={5}
              placeholder="name,email,phone&#10;Jordan Mercer,jordan@northstar.example,+1-555-010-2000"
              className="w-full rounded-[9px] border border-line bg-surface-secondary p-3 font-mono text-xs text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={!pastedCsv.trim()}
                onClick={handleParsePastedCsv}
                className="rounded-[8px] bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-45"
              >
                Parse Pasted CSV
              </button>
            </div>
          </div>
        )}

        {uploadError && (
          <div
            role="alert"
            className="mt-4 rounded-[9px] border border-danger-line bg-danger-surface px-3.5 py-2.5 text-xs font-medium text-danger-ink"
          >
            {uploadError}
          </div>
        )}
      </div>

      {dataset && (
        <>
          {/* Dataset Summary & Export Actions */}
          <div className="flex flex-col justify-between gap-3 rounded-[14px] border border-line bg-surface p-4 lg:flex-row lg:items-center">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-sm font-bold text-ink">{dataset.fileName}</h3>
                <span className="rounded-[6px] border border-line bg-surface-secondary px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                  {dataset.rows.length.toLocaleString()} rows · {dataset.headers.length} columns
                </span>
                <span className="rounded-[6px] border border-line bg-surface-secondary px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                  Delimiter:{' '}
                  {dataset.delimiter === '\t'
                    ? 'Tab'
                    : dataset.delimiter === ';'
                      ? 'Semicolon (;)'
                      : 'Comma (,)'}
                </span>
                {usedWorker && (
                  <span className="inline-flex items-center gap-1 rounded-[6px] border border-brand/30 bg-brand-subtle px-2 py-0.5 text-[11px] font-semibold text-brand">
                    <Cpu className="h-3 w-3" aria-hidden="true" />
                    <span>Web Worker</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-ink-secondary">
                {isProcessing
                  ? 'Processing dataset in background...'
                  : `${processResult?.maskedCellCount.toLocaleString() ?? 0} cells masked · ${
                      processResult?.mappings.length ?? 0
                    } unique reversible entities`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-[8px] border border-line bg-surface-secondary px-2.5 py-1 text-xs">
                <span className="text-ink-secondary">Redact style:</span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeRedactionStyle(redactionStyle === 'bracket' ? 'block' : 'bracket')
                  }
                  className="font-mono font-semibold text-ink hover:text-brand"
                >
                  {redactionStyle === 'bracket' ? '[REDACTED]' : '████████'}
                </button>
              </div>

              <button
                type="button"
                disabled={!processResult || isProcessing}
                onClick={() =>
                  processResult &&
                  downloadTextFile(
                    processResult.maskedCsv,
                    `masked_${baseFileName}.csv`,
                    'text/csv;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-[9px] bg-brand px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-hover disabled:opacity-45"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download Masked CSV</span>
              </button>

              <button
                type="button"
                disabled={!processResult || isProcessing || processResult.mappings.length === 0}
                onClick={() =>
                  processResult &&
                  downloadTextFile(
                    serializeMappings(processResult.mappings, 'token'),
                    `${baseFileName}_mapping_key.json`,
                    'application/json;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-[9px] border border-line bg-surface-secondary px-3 py-2 text-xs font-semibold text-ink transition hover:border-line-strong disabled:opacity-45"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download Mapping Key JSON</span>
              </button>
            </div>
          </div>

          {/* Column Rule Cards */}
          <div className="rounded-[14px] border border-line bg-surface p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-ink">Column Anonymization Rules</h3>
                <p className="text-xs text-ink-secondary">
                  Review auto-detected PII columns and choose Keep, Reversible Token, Synthetic
                  Fake, or Hard Redact per column.
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToRestore}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                <span>Open Restore Tab</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {dataset.columns.map((col) => {
                const riskBadge =
                  col.risk === 'high'
                    ? {
                        cls: 'border-danger-line bg-danger-surface text-danger-ink',
                        icon: AlertTriangle,
                        label: 'PII Detected',
                      }
                    : col.risk === 'medium'
                      ? {
                          cls: 'border-warning-line bg-warning-surface text-warning-ink',
                          icon: AlertTriangle,
                          label: 'Review Column',
                        }
                      : {
                          cls: 'border-success-line bg-success-surface text-success-ink',
                          icon: ShieldCheck,
                          label: 'Safe / Keep',
                        };
                const RiskIcon = riskBadge.icon;

                return (
                  <div
                    key={`${col.index}-${col.header}`}
                    className="flex min-w-0 flex-col justify-between rounded-[12px] border border-line bg-surface-secondary p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className="truncate font-mono text-xs font-bold text-ink"
                          title={col.header}
                        >
                          {col.header}
                        </span>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] border px-2 py-0.5 text-[10px] font-semibold ${riskBadge.cls}`}
                        >
                          <RiskIcon className="h-3 w-3" aria-hidden="true" />
                          <span>{riskBadge.label}</span>
                        </span>
                      </div>

                      <p className="mt-1.5 text-[11px] leading-snug text-ink-secondary">
                        {col.reasons.length > 0
                          ? col.reasons.join(' · ')
                          : 'No PII patterns or PII header tokens matched.'}
                      </p>

                      {col.headerUncertain && !col.userConfirmed && (
                        <button
                          type="button"
                          onClick={() => handleRuleChange(col.index, col.rule)}
                          className="mt-2 inline-flex items-center gap-1 rounded-[6px] border border-warning-line bg-warning-surface px-2 py-0.5 text-[10px] font-semibold text-warning-ink"
                        >
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          <span>Confirm keep or pick rule</span>
                        </button>
                      )}
                    </div>

                    <label className="mt-3 block">
                      <span className="sr-only">Rule for {col.header}</span>
                      <select
                        aria-label={`Rule for column ${col.header}`}
                        value={col.rule}
                        onChange={(e) =>
                          handleRuleChange(col.index, e.target.value as CsvColumnRule)
                        }
                        className="w-full rounded-[8px] border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink focus:border-brand focus:outline-none"
                      >
                        <option value="keep">Keep Original</option>
                        <option value="token">Reversible Token</option>
                        <option value="synthetic">Synthetic Fake</option>
                        <option value="redact">Hard Redact</option>
                      </select>
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 15-Row Live Preview Table */}
          <div className="rounded-[14px] border border-line bg-surface p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-ink">
                  Live Preview (First {previewRows.length} of {dataset.rows.length} rows)
                </h3>
                <p className="text-xs text-ink-secondary">
                  Verify masked columns before downloading your CSV.
                </p>
              </div>

              <div className="inline-flex rounded-[9px] border border-line bg-surface-secondary p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewMode('masked')}
                  className={`rounded-[7px] px-3 py-1 font-semibold transition ${
                    previewMode === 'masked'
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  Masked Output
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('diff')}
                  className={`rounded-[7px] px-3 py-1 font-semibold transition ${
                    previewMode === 'diff'
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  Side-by-Side
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-[10px] border border-line">
              <table className="w-full min-w-[680px] border-collapse text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-line bg-surface-secondary text-ink-secondary">
                    <th className="px-3 py-2 font-semibold">#</th>
                    {dataset.columns.map((col) => (
                      <th key={col.index} className="px-3 py-2 font-semibold whitespace-nowrap">
                        {col.header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {previewRows.map((origRow, rowIdx) => {
                    const maskedRow = maskedPreviewRows[rowIdx] ?? origRow;
                    return (
                      <tr key={rowIdx} className="hover:bg-surface-secondary/50">
                        <td className="px-3 py-2 text-ink-muted">{rowIdx + 1}</td>
                        {dataset.columns.map((col, colIdx) => {
                          const origVal = origRow[colIdx] ?? '';
                          const maskedVal = maskedRow[colIdx] ?? origVal;
                          const changed = origVal !== maskedVal;

                          return (
                            <td
                              key={col.index}
                              className="max-w-[240px] truncate px-3 py-2 text-ink"
                              title={
                                previewMode === 'diff' && changed
                                  ? `${origVal} -> ${maskedVal}`
                                  : maskedVal
                              }
                            >
                              {previewMode === 'diff' && changed ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <span className="text-ink-muted line-through">{origVal}</span>
                                  <span className="text-ink-muted" aria-hidden="true">
                                    →
                                  </span>
                                  <span className="font-semibold text-brand">{maskedVal}</span>
                                </span>
                              ) : changed ? (
                                <span className="rounded-[5px] bg-brand-subtle px-1.5 py-0.5 font-semibold text-brand">
                                  {maskedVal}
                                </span>
                              ) : (
                                maskedVal
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
