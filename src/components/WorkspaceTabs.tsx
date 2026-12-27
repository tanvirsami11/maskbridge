import { FileSpreadsheet, RotateCcw, Shield } from 'lucide-react';

export type WorkspaceTabId = 'text' | 'csv' | 'restore';

interface WorkspaceTabsProps {
  activeTab: WorkspaceTabId;
  onSelectTab: (tab: WorkspaceTabId) => void;
  activeMappingCount: number;
}

export function WorkspaceTabs({
  activeTab,
  onSelectTab,
  activeMappingCount,
}: WorkspaceTabsProps) {
  const tabs: Array<{
    id: WorkspaceTabId;
    label: string;
    shortLabel: string;
    icon: typeof Shield;
    badge?: number;
  }> = [
    {
      id: 'text',
      label: 'Text & Code Masker',
      shortLabel: 'Text & Code',
      icon: Shield,
    },
    {
      id: 'csv',
      label: 'CSV Anonymizer',
      shortLabel: 'CSV',
      icon: FileSpreadsheet,
    },
    {
      id: 'restore',
      label: 'Restore AI Response',
      shortLabel: 'Restore',
      icon: RotateCcw,
      badge: activeMappingCount,
    },
  ];

  return (
    <nav aria-label="MaskBridge workspace tabs" className="mb-5">
      <div
        role="tablist"
        aria-label="Workspace mode"
        className="grid grid-cols-1 gap-2 rounded-[28px] border border-line sm:rounded-full bg-surface p-1.5 shadow-[0_1px_2px_rgba(11,46,42,.05)] sm:inline-grid sm:grid-cols-3"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              id={`tab-${tab.id}`}
              aria-selected={isSelected}
              aria-controls={`panel-${tab.id}`}
              onClick={() => onSelectTab(tab.id)}
              className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
                isSelected
                  ? 'bg-brand text-white shadow-xs'
                  : 'text-ink-secondary hover:bg-surface-secondary hover:text-ink'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.shortLabel}</span>
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-brand-subtle text-brand'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
