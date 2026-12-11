import Papa from 'papaparse';
import { getReplacementValue, MappingRegistry } from './anonymizer';
import { detectEntities } from './detectors';
import {
  DEFAULT_DETECTOR_CONFIG,
  type CsvColumnProfile,
  type CsvColumnRule,
  type CsvParsedDataset,
  type CsvProcessResult,
  type DetectorCategory,
  type DetectorConfig,
  type EntityMapping,
  type RedactionStyle,
} from './types';

const CSV_SCAN_ROW_LIMIT = 25;

// Matched strictly against normalized underscore-delimited tokens (`_${norm}_`).
const HIGH_CONFIDENCE_HEADER_TOKENS: Array<{
  tokens: string[];
  category: DetectorCategory;
  label: string;
}> = [
  { tokens: ['email', 'e_mail', 'email_address', 'mail'], category: 'EMAIL', label: 'email' },
  {
    tokens: ['phone', 'phone_number', 'mobile', 'tel', 'telephone', 'cell'],
    category: 'PHONE',
    label: 'phone',
  },
  { tokens: ['iban', 'bank_account', 'account_iban'], category: 'IBAN', label: 'iban' },
  {
    tokens: ['credit_card', 'card_number', 'cc_number', 'pan'],
    category: 'CREDIT_CARD',
    label: 'credit_card',
  },
  {
    tokens: ['ssn', 'social_security', 'national_id', 'passport', 'tax_id'],
    category: 'SSN_ID',
    label: 'ssn/id',
  },
  {
    tokens: ['ip', 'ip_address', 'ipv4', 'ipv6', 'client_ip'],
    category: 'IP_ADDRESS',
    label: 'ip_address',
  },
  {
    tokens: ['api_key', 'secret', 'password', 'passwd', 'token', 'access_token'],
    category: 'API_KEY',
    label: 'secret',
  },
  {
    tokens: ['first_name', 'last_name', 'full_name', 'customer_name', 'employee_name'],
    category: 'CUSTOM_KEYWORDS',
    label: 'person name',
  },
  {
    tokens: ['street_address', 'home_address', 'mailing_address', 'billing_address'],
    category: 'CUSTOM_KEYWORDS',
    label: 'address',
  },
  {
    tokens: ['salary', 'annual_salary', 'compensation', 'wage'],
    category: 'CUSTOM_KEYWORDS',
    label: 'salary',
  },
];

// Exact normalized headers (avoid matching compound names like `product_name` or `ip_address_type`).
const EXACT_HIGH_CONFIDENCE_HEADERS: Record<
  string,
  { category: DetectorCategory; label: string }
> = {
  name: { category: 'CUSTOM_KEYWORDS', label: 'name' },
  address: { category: 'CUSTOM_KEYWORDS', label: 'address' },
  salary: { category: 'CUSTOM_KEYWORDS', label: 'salary' },
};

const UNCERTAIN_HEADER_TOKENS = [
  'notes',
  'note',
  'comment',
  'comments',
  'description',
  'contact',
  'company',
  'client',
  'owner',
  'account',
];

export function normalizeHeaderName(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function hasWholeToken(normalizedHeader: string, token: string): boolean {
  if (!normalizedHeader || !token) {
    return false;
  }
  const padded = `_${normalizedHeader}_`;
  return padded.includes(`_${token}_`);
}

function inferHeaderCategory(normalizedHeader: string): {
  category: DetectorCategory;
  hint: string;
  confident: boolean;
  uncertain: boolean;
} {
  const exact = EXACT_HIGH_CONFIDENCE_HEADERS[normalizedHeader];
  if (exact) {
    return {
      category: exact.category,
      hint: exact.label,
      confident: true,
      uncertain: false,
    };
  }

  for (const entry of HIGH_CONFIDENCE_HEADER_TOKENS) {
    if (entry.tokens.some((t) => hasWholeToken(normalizedHeader, t))) {
      return {
        category: entry.category,
        hint: entry.label,
        confident: true,
        uncertain: false,
      };
    }
  }

  for (const token of UNCERTAIN_HEADER_TOKENS) {
    if (hasWholeToken(normalizedHeader, token)) {
      return {
        category: 'CUSTOM_KEYWORDS',
        hint: token,
        confident: false,
        uncertain: true,
      };
    }
  }

  return {
    category: 'CUSTOM_KEYWORDS',
    hint: '',
    confident: false,
    uncertain: false,
  };
}

function getCsvSampleDetectorConfig(): DetectorConfig {
  return {
    ...DEFAULT_DETECTOR_CONFIG,
    enabled: {
      ...DEFAULT_DETECTOR_CONFIG.enabled,
      URL: false,
      CUSTOM_KEYWORDS: false,
      CUSTOM_REGEX: false,
    },
  };
}

export function analyzeCsvColumns(
  headers: string[],
  rows: string[][]
): CsvColumnProfile[] {
  const scanConfig = getCsvSampleDetectorConfig();

  return headers.map((header, colIdx) => {
    const normalizedHeader = normalizeHeaderName(header);
    const headerInfo = inferHeaderCategory(normalizedHeader);

    const nonEmptyValues: string[] = [];
    for (let r = 0; r < rows.length && nonEmptyValues.length < CSV_SCAN_ROW_LIMIT; r++) {
      const cell = rows[r]?.[colIdx] ?? '';
      const trimmed = cell.trim();
      if (trimmed) {
        nonEmptyValues.push(trimmed);
      }
    }

    const detectedCategories = new Set<DetectorCategory>();
    let matchedRows = 0;

    for (const sample of nonEmptyValues) {
      const { matches } = detectEntities(sample, scanConfig);
      if (matches.length > 0) {
        matchedRows += 1;
        for (const m of matches) {
          detectedCategories.add(m.type);
        }
      }
    }

    const reasons: string[] = [];
    if (headerInfo.confident) {
      reasons.push(`Header matches PII token (${headerInfo.hint})`);
      detectedCategories.add(headerInfo.category);
    } else if (headerInfo.uncertain) {
      reasons.push(`Header suggests potential free-text/entity context (${headerInfo.hint})`);
    }

    if (matchedRows > 0) {
      reasons.push(
        `${matchedRows}/${nonEmptyValues.length} sampled rows matched ${Array.from(detectedCategories).join(', ')}`
      );
    }

    let risk: CsvColumnProfile['risk'] = 'none';
    let recommendedRule: CsvColumnRule = 'keep';

    if (headerInfo.confident || matchedRows > 0) {
      risk = 'high';
      recommendedRule = 'token';
    } else if (headerInfo.uncertain) {
      risk = 'medium';
      recommendedRule = 'keep';
    }

    return {
      index: colIdx,
      header: header || `column_${colIdx + 1}`,
      normalizedHeader,
      risk,
      recommendedRule,
      rule: recommendedRule,
      headerMatched: headerInfo.confident,
      headerUncertain: headerInfo.uncertain && !headerInfo.confident && matchedRows === 0,
      userConfirmed: !headerInfo.uncertain || headerInfo.confident || matchedRows > 0,
      detectedCategories: Array.from(detectedCategories),
      reasons,
      sampleValues: nonEmptyValues.slice(0, 3),
      nonEmptyCount: nonEmptyValues.length,
    };
  });
}

function normalizeCsvDelimiter(rawDelimiter: string | undefined): ',' | ';' | '\t' {
  if (rawDelimiter === ';') {
    return ';';
  }
  if (rawDelimiter === '\t') {
    return '\t';
  }
  return ',';
}

export function parseCsvText(
  rawText: string,
  fileName = 'dataset.csv',
  hasUtf8Bom = false
): CsvParsedDataset {
  const cleanedText = rawText.charCodeAt(0) === 0xfeff ? rawText.slice(1) : rawText;
  const detectedBom = hasUtf8Bom || rawText.charCodeAt(0) === 0xfeff;

  const parsed = Papa.parse<string[]>(cleanedText, {
    header: false,
    dynamicTyping: false,
    skipEmptyLines: 'greedy',
    delimitersToGuess: [',', ';', '\t'],
  });

  if (parsed.data.length === 0) {
    throw new Error('The CSV input is empty. Provide a header row and at least one data row.');
  }

  const rawHeaders = parsed.data[0] ?? [];
  const headers = rawHeaders.map((cell, idx) => {
    const trimmed = String(cell ?? '').trim();
    return trimmed || `column_${idx + 1}`;
  });

  if (headers.length === 0) {
    throw new Error('No CSV columns could be parsed from the header row.');
  }

  const rows = parsed.data.slice(1).map((row) => {
    const normalizedRow: string[] = [];
    for (let i = 0; i < headers.length; i++) {
      normalizedRow.push(row[i] !== undefined ? String(row[i]) : '');
    }
    return normalizedRow;
  });

  const delimiter = normalizeCsvDelimiter(parsed.meta.delimiter);
  const columns = analyzeCsvColumns(headers, rows);

  return {
    fileName,
    delimiter,
    hasUtf8Bom: detectedBom,
    headers,
    rows,
    columns,
  };
}

function resolveColumnCategory(profile: CsvColumnProfile): DetectorCategory {
  if (profile.detectedCategories.length > 0 && profile.detectedCategories[0]) {
    return profile.detectedCategories[0];
  }
  const info = inferHeaderCategory(profile.normalizedHeader);
  return info.category;
}

export function processCsvDataset(
  dataset: CsvParsedDataset,
  existingMappings: EntityMapping[] = [],
  redactionStyle: RedactionStyle = 'bracket'
): CsvProcessResult {
  const registry = new MappingRegistry(existingMappings);
  const scanConfig = getCsvSampleDetectorConfig();
  let maskedCellCount = 0;

  const maskedRows: string[][] = dataset.rows.map((row) =>
    dataset.columns.map((col, colIdx) => {
      const cellValue = row[colIdx] ?? '';
      if (col.rule === 'keep' || !cellValue.trim()) {
        return cellValue;
      }

      const mode = col.rule === 'redact' ? 'redact' : col.rule;
      const { matches } = detectEntities(cellValue, scanConfig);
      const colCategory = resolveColumnCategory(col);
      const hint = col.normalizedHeader || col.header;

      // If the entire cell contains inline detected entities AND it's a free-text/mixed cell
      // (or single exact detected entity), replace embedded matches when appropriate,
      // otherwise mask the whole cell value as one deterministic entity.
      if (matches.length > 0 && (col.headerUncertain || matches.length > 1 || matches[0]!.original.length < cellValue.trim().length)) {
        let out = '';
        let cursor = 0;
        let replacedInline = false;

        for (const m of matches) {
          if (m.start < cursor) {
            continue;
          }
          out += cellValue.slice(cursor, m.start);
          const mapping = registry.getOrCreate(m.type, m.original, hint);
          if (mapping.excluded) {
            out += m.original;
          } else {
            out += getReplacementValue(mapping, mode, redactionStyle);
            replacedInline = true;
          }
          cursor = m.end;
        }
        out += cellValue.slice(cursor);

        if (replacedInline) {
          maskedCellCount += 1;
        }
        return out;
      }

      const exactType = matches[0]?.type ?? colCategory;
      const mapping = registry.getOrCreate(exactType, cellValue, hint);
      if (mapping.excluded) {
        return cellValue;
      }
      maskedCellCount += 1;
      return getReplacementValue(mapping, mode, redactionStyle);
    })
  );

  const csvBody = Papa.unparse(
    {
      fields: dataset.headers,
      data: maskedRows,
    },
    {
      delimiter: dataset.delimiter,
      newline: '\n',
    }
  );

  const maskedCsv = dataset.hasUtf8Bom ? `\ufeff${csvBody}` : csvBody;

  return {
    maskedCsv,
    maskedRows,
    mappings: registry.toArray(false),
    maskedCellCount,
  };
}
