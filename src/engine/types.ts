export type DetectorCategory =
  | 'EMAIL'
  | 'PHONE'
  | 'CREDIT_CARD'
  | 'IBAN'
  | 'IP_ADDRESS'
  | 'API_KEY'
  | 'SSN_ID'
  | 'URL'
  | 'CUSTOM_KEYWORDS'
  | 'CUSTOM_REGEX';

export type MaskingMode = 'token' | 'synthetic' | 'redact';
export type RedactionStyle = 'bracket' | 'block';

export interface DetectorConfig {
  enabled: Record<DetectorCategory, boolean>;
  customKeywords: string;
  customRegex: string;
}

export interface DetectionMatch {
  type: DetectorCategory;
  original: string;
  start: number;
  end: number;
  priority: number;
  label?: string;
}

export interface EntityMapping {
  id: string;
  type: DetectorCategory;
  original: string;
  token: string;
  synthetic: string;
  occurrences: number;
  excluded?: boolean;
  hint?: string;
}

export interface MaskedSpan {
  start: number;
  end: number;
  mappingId: string;
  type: DetectorCategory;
  original: string;
  replacement: string;
  mode: MaskingMode;
}

export interface AnonymizeResult {
  maskedText: string;
  mappings: EntityMapping[];
  spans: MaskedSpan[];
  totalReplacements: number;
  categoryCounts: Record<DetectorCategory, number>;
  regexError: string | null;
}

export interface RestoredSpan {
  start: number;
  end: number;
  mappingId: string;
  type: DetectorCategory;
  placeholder: string;
  original: string;
}

export interface RestoredEntitySummary {
  mappingId: string;
  type: DetectorCategory;
  placeholder: string;
  original: string;
  count: number;
}

export interface RestoreResult {
  restoredText: string;
  restoredCount: number;
  restoredEntities: RestoredEntitySummary[];
  spans: RestoredSpan[];
}

export interface MappingExportPayload {
  version: 1;
  exportedAt: string;
  mode: MaskingMode;
  mappings: EntityMapping[];
}

export type CsvColumnRule = 'keep' | 'token' | 'synthetic' | 'redact';
export type CsvRiskLevel = 'high' | 'medium' | 'none';

export interface CsvColumnProfile {
  index: number;
  header: string;
  normalizedHeader: string;
  risk: CsvRiskLevel;
  recommendedRule: CsvColumnRule;
  rule: CsvColumnRule;
  headerMatched: boolean;
  headerUncertain: boolean;
  userConfirmed: boolean;
  detectedCategories: DetectorCategory[];
  reasons: string[];
  sampleValues: string[];
  nonEmptyCount: number;
}

export interface CsvParsedDataset {
  fileName: string;
  delimiter: ',' | ';' | '\t';
  hasUtf8Bom: boolean;
  headers: string[];
  rows: string[][];
  columns: CsvColumnProfile[];
}

export interface CsvProcessResult {
  maskedCsv: string;
  maskedRows: string[][];
  mappings: EntityMapping[];
  maskedCellCount: number;
}

export const ALL_DETECTOR_CATEGORIES: DetectorCategory[] = [
  'EMAIL',
  'PHONE',
  'CREDIT_CARD',
  'IBAN',
  'IP_ADDRESS',
  'API_KEY',
  'SSN_ID',
  'URL',
  'CUSTOM_KEYWORDS',
  'CUSTOM_REGEX',
];

export const DETECTOR_LABELS: Record<DetectorCategory, string> = {
  EMAIL: 'Email Addresses',
  PHONE: 'Phone Numbers',
  CREDIT_CARD: 'Credit Cards (Luhn)',
  IBAN: 'IBANs (Mod-97)',
  IP_ADDRESS: 'IPv4 & IPv6 Addresses',
  API_KEY: 'API Keys & Secrets',
  SSN_ID: 'SSNs & National IDs',
  URL: 'HTTP / HTTPS URLs',
  CUSTOM_KEYWORDS: 'Custom Keywords',
  CUSTOM_REGEX: 'Custom Regex',
};

export const TOKEN_PREFIX: Record<DetectorCategory, string> = {
  EMAIL: 'EMAIL',
  PHONE: 'PHONE',
  CREDIT_CARD: 'CARD',
  IBAN: 'IBAN',
  IP_ADDRESS: 'IP',
  API_KEY: 'SECRET',
  SSN_ID: 'ID',
  URL: 'URL',
  CUSTOM_KEYWORDS: 'CUSTOM',
  CUSTOM_REGEX: 'REGEX',
};

export const DEFAULT_DETECTOR_CONFIG: DetectorConfig = {
  enabled: {
    EMAIL: true,
    PHONE: true,
    CREDIT_CARD: true,
    IBAN: true,
    IP_ADDRESS: true,
    API_KEY: true,
    SSN_ID: true,
    URL: false,
    CUSTOM_KEYWORDS: true,
    CUSTOM_REGEX: true,
  },
  customKeywords: '',
  customRegex: '',
};
