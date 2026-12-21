import { useEffect, useMemo, useState } from 'react';
import { AdSlot } from './components/AdSlot';
import { AppFooter } from './components/AppFooter';
import { CsvAnonymizerTab } from './components/CsvAnonymizerTab';
import { ExtensionProSection } from './components/ExtensionProSection';
import { MappingDrawer } from './components/MappingDrawer';
import { PrivacyVerifyModal } from './components/PrivacyVerifyModal';
import { RestoreTab } from './components/RestoreTab';
import { SeoContent } from './components/SeoContent';
import { TextMaskerTab } from './components/TextMaskerTab';
import { TopNav } from './components/TopNav';
import { WorkspaceTabs, type WorkspaceTabId } from './components/WorkspaceTabs';
import { anonymizeText } from './engine/anonymizer';
import {
  DEFAULT_DETECTOR_CONFIG,
  type CsvParsedDataset,
  type CsvProcessResult,
  type DetectorConfig,
  type EntityMapping,
  type MaskingMode,
  type RedactionStyle,
} from './engine/types';
import { processCsvAsync } from './utils/csvWorkerClient';

function cloneDefaultConfig(): DetectorConfig {
  return {
    enabled: { ...DEFAULT_DETECTOR_CONFIG.enabled },
    customKeywords: '',
    customRegex: '',
  };
}

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>('text');
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [mappingDrawerOpen, setMappingDrawerOpen] = useState(false);
  const [selectedMappingId, setSelectedMappingId] = useState<string | null>(null);

  // Text Masker state
  const [inputText, setInputText] = useState('');
  const [detectorConfig, setDetectorConfig] = useState<DetectorConfig>(cloneDefaultConfig);
  const [maskingMode, setMaskingMode] = useState<MaskingMode>('token');
  const [redactionStyle, setRedactionStyle] = useState<RedactionStyle>('bracket');
  const [sessionTextMappings, setSessionTextMappings] = useState<EntityMapping[]>([]);

  // CSV Anonymizer state
  const [csvDataset, setCsvDataset] = useState<CsvParsedDataset | null>(null);
  const [csvProcessResult, setCsvProcessResult] = useState<CsvProcessResult | null>(null);
  const [csvProcessing, setCsvProcessing] = useState(false);
  const [csvUsedWorker, setCsvUsedWorker] = useState(false);
  const [csvMappingOverrides, setCsvMappingOverrides] = useState<
    Record<string, Partial<Pick<EntityMapping, 'token' | 'synthetic' | 'excluded'>>>
  >({});

  // Restore state
  const [aiResponseText, setAiResponseText] = useState('');
  const [importedMappings, setImportedMappings] = useState<EntityMapping[]>([]);
  const [importedMode, setImportedMode] = useState<MaskingMode | null>(null);
  const [primarySource, setPrimarySource] = useState<'text' | 'csv' | 'import'>('text');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const textResult = useMemo(
    () =>
      anonymizeText(inputText, detectorConfig, maskingMode, {
        existingMappings: sessionTextMappings,
        redactionStyle,
      }),
    [inputText, detectorConfig, maskingMode, sessionTextMappings, redactionStyle]
  );

  // Process CSV asynchronously via Web Worker when >= 500 rows (main-thread otherwise).
  useEffect(() => {
    if (!csvDataset) {
      setCsvProcessResult(null);
      setCsvUsedWorker(false);
      setCsvProcessing(false);
      return;
    }

    let cancelled = false;
    setCsvProcessing(true);

    const overrideEntries: EntityMapping[] = Object.entries(csvMappingOverrides).map(
      ([id, patch]) => ({
        id,
        type: 'CUSTOM_KEYWORDS',
        original: '',
        token: patch.token ?? '',
        synthetic: patch.synthetic ?? '',
        occurrences: 0,
        excluded: patch.excluded,
      })
    );
    // Pass existing mappings from previous csvProcessResult merged with overrides if IDs match
    const existingForCsv = (csvProcessResult?.mappings ?? overrideEntries).map((m) =>
      csvMappingOverrides[m.id] ? { ...m, ...csvMappingOverrides[m.id] } : m
    );

    processCsvAsync(csvDataset, existingForCsv, redactionStyle)
      .then(({ result, usedWorker }) => {
        if (!cancelled) {
          setCsvProcessResult(result);
          setCsvUsedWorker(usedWorker);
          setCsvProcessing(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCsvProcessing(false);
        }
      });

    return () => {
      cancelled = true;
    };
    // Intentionally depend on dataset, redactionStyle, and explicit CSV mapping overrides.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [csvDataset, redactionStyle, csvMappingOverrides]);

  const activeCombinedMappings = useMemo(() => {
    const sources: EntityMapping[][] =
      primarySource === 'import'
        ? [importedMappings, textResult.mappings, csvProcessResult?.mappings ?? []]
        : primarySource === 'csv'
          ? [csvProcessResult?.mappings ?? [], textResult.mappings, importedMappings]
          : [textResult.mappings, csvProcessResult?.mappings ?? [], importedMappings];

    const merged: EntityMapping[] = [];
    const seenIds = new Set<string>();
    const seenTokens = new Set<string>();

    for (const list of sources) {
      for (const item of list) {
        if (seenIds.has(item.id) || seenTokens.has(item.token)) {
          continue;
        }
        seenIds.add(item.id);
        seenTokens.add(item.token);
        merged.push(item);
      }
    }

    return merged;
  }, [primarySource, importedMappings, textResult.mappings, csvProcessResult]);

  const handleOpenMappingDrawer = (mappingId?: string) => {
    setSelectedMappingId(mappingId ?? null);
    setMappingDrawerOpen(true);
  };

  const handleUpdateMapping = (
    id: string,
    updates: Partial<Pick<EntityMapping, 'token' | 'synthetic' | 'excluded'>>
  ) => {
    setSessionTextMappings((prev) => {
      const byId = new Map<string, EntityMapping>();
      for (const m of prev) {
        byId.set(m.id, m);
      }
      for (const m of textResult.mappings) {
        byId.set(m.id, m);
      }
      if (!byId.has(id)) {
        return prev;
      }
      return Array.from(byId.values()).map((m) =>
        m.id === id ? { ...m, ...updates } : m
      );
    });

    setImportedMappings((prev) =>
      prev.some((m) => m.id === id)
        ? prev.map((m) => (m.id === id ? { ...m, ...updates } : m))
        : prev
    );

    if (csvProcessResult?.mappings.some((m) => m.id === id)) {
      setCsvMappingOverrides((prev) => ({
        ...prev,
        [id]: { ...prev[id], ...updates },
      }));
    }
  };

  const handleClearSession = () => {
    setInputText('');
    setDetectorConfig(cloneDefaultConfig());
    setMaskingMode('token');
    setRedactionStyle('bracket');
    setSessionTextMappings([]);
    setCsvDataset(null);
    setCsvProcessResult(null);
    setCsvUsedWorker(false);
    setCsvMappingOverrides({});
    setAiResponseText('');
    setImportedMappings([]);
    setImportedMode(null);
    setPrimarySource('text');
    setSelectedMappingId(null);
    setMappingDrawerOpen(false);
  };

  const hasActiveSessionData =
    inputText.length > 0 ||
    csvDataset !== null ||
    aiResponseText.length > 0 ||
    importedMappings.length > 0 ||
    detectorConfig.customKeywords.trim().length > 0 ||
    detectorConfig.customRegex.trim().length > 0;

  return (
    <div className="flex min-h-screen flex-col bg-page text-ink">
      <TopNav
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        onOpenPrivacyModal={() => setPrivacyModalOpen(true)}
        onClearSession={handleClearSession}
        hasActiveSessionData={hasActiveSessionData}
      />

      <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-6 md:px-6">
        <div className="mb-5">
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            Mask Sensitive Data Before Pasting Into AI
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Detect and anonymize PII, API keys, IBANs, credit cards, and CSV columns in browser
            memory—then restore your real values when the AI replies.
          </p>
        </div>

        <WorkspaceTabs
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          activeMappingCount={activeCombinedMappings.filter((m) => !m.excluded).length}
        />

        {activeTab === 'text' && (
          <TextMaskerTab
            inputText={inputText}
            onChangeInputText={(val) => {
              setPrimarySource('text');
              setInputText(val);
            }}
            config={detectorConfig}
            onChangeConfig={setDetectorConfig}
            mode={maskingMode}
            onChangeMode={setMaskingMode}
            redactionStyle={redactionStyle}
            onChangeRedactionStyle={setRedactionStyle}
            result={textResult}
            onOpenMappingDrawer={handleOpenMappingDrawer}
            onGoToRestore={() => {
              setPrimarySource('text');
              setActiveTab('restore');
            }}
          />
        )}

        {activeTab === 'csv' && (
          <CsvAnonymizerTab
            dataset={csvDataset}
            onChangeDataset={(ds) => {
              setPrimarySource('csv');
              setCsvMappingOverrides({});
              setCsvDataset(ds);
            }}
            processResult={csvProcessResult}
            isProcessing={csvProcessing}
            usedWorker={csvUsedWorker}
            redactionStyle={redactionStyle}
            onChangeRedactionStyle={setRedactionStyle}
            onGoToRestore={() => {
              setPrimarySource('csv');
              setActiveTab('restore');
            }}
          />
        )}

        {activeTab === 'restore' && (
          <RestoreTab
            mappings={activeCombinedMappings}
            activeMode={importedMode ?? maskingMode}
            aiResponseText={aiResponseText}
            onChangeAiResponseText={setAiResponseText}
            latestMaskedPrompt={textResult.maskedText}
            onImportMappings={(imported, mode) => {
              setPrimarySource('import');
              setImportedMappings(imported);
              setImportedMode(mode);
            }}
            onOpenMappingDrawer={() => handleOpenMappingDrawer()}
          />
        )}

        <AdSlot id="footer-banner" />

        <ExtensionProSection />

        <SeoContent />
      </main>

      <AppFooter />

      <PrivacyVerifyModal
        open={privacyModalOpen}
        onClose={() => setPrivacyModalOpen(false)}
      />

      <MappingDrawer
        open={mappingDrawerOpen}
        onClose={() => setMappingDrawerOpen(false)}
        mappings={activeCombinedMappings}
        mode={maskingMode}
        selectedMappingId={selectedMappingId}
        onUpdateMapping={handleUpdateMapping}
      />
    </div>
  );
}

export default App;
