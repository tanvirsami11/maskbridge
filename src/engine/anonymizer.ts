import { detectEntities } from './detectors';
import {
  ALL_DETECTOR_CATEGORIES,
  TOKEN_PREFIX,
  type AnonymizeResult,
  type DetectorCategory,
  type DetectorConfig,
  type EntityMapping,
  type MappingExportPayload,
  type MaskedSpan,
  type MaskingMode,
  type RedactionStyle,
  type RestoredEntitySummary,
  type RestoredSpan,
  type RestoreResult,
} from './types';

const SYNTHETIC_COMPANY_LABELS = [
  'Alpha',
  'Bravo',
  'Cedar',
  'Delta',
  'Echo',
  'Falcon',
  'Granite',
  'Harbor',
  'Indigo',
  'Juniper',
  'Kestrel',
  'Lumen',
];

const SYNTHETIC_FIRST_NAMES = [
  'Alex',
  'Jordan',
  'Taylor',
  'Morgan',
  'Casey',
  'Riley',
  'Quinn',
  'Avery',
  'Cameron',
  'Devon',
  'Parker',
  'Rowan',
];

const SYNTHETIC_LAST_NAMES = [
  'Mercer',
  'Bennett',
  'Hayes',
  'Keller',
  'Sloan',
  'Foster',
  'Reed',
  'Vance',
  'Carter',
  'Brooks',
  'Ellis',
  'Grant',
];

export function createEmptyCategoryCounts(): Record<DetectorCategory, number> {
  return {
    EMAIL: 0,
    PHONE: 0,
    CREDIT_CARD: 0,
    IBAN: 0,
    IP_ADDRESS: 0,
    API_KEY: 0,
    SSN_ID: 0,
    URL: 0,
    CUSTOM_KEYWORDS: 0,
    CUSTOM_REGEX: 0,
  };
}

export function normalizeEntityKey(type: DetectorCategory, original: string): string {
  if (type === 'EMAIL' || type === 'CUSTOM_KEYWORDS') {
    return `${type}::${original.toLowerCase()}`;
  }
  return `${type}::${original}`;
}

function generateSyntheticAlias(
  type: DetectorCategory,
  index: number,
  hint?: string
): string {
  const n = index; // 1-based
  if (hint) {
    const h = hint.toLowerCase();
    if (h.includes('name')) {
      const first = SYNTHETIC_FIRST_NAMES[(n - 1) % SYNTHETIC_FIRST_NAMES.length] ?? 'Alex';
      const last =
        SYNTHETIC_LAST_NAMES[
          Math.floor((n - 1) / SYNTHETIC_FIRST_NAMES.length) % SYNTHETIC_LAST_NAMES.length
        ] ?? 'Mercer';
      const suffix = n > SYNTHETIC_FIRST_NAMES.length * SYNTHETIC_LAST_NAMES.length ? ` ${n}` : '';
      return `${first} ${last}${suffix}`;
    }
    if (h.includes('address')) {
      return `${100 + n} Maple Way, Suite ${n}`;
    }
    if (h.includes('salary') || h.includes('mrr') || h.includes('income')) {
      return `$${(60000 + ((n * 3500) % 75000)).toLocaleString('en-US')}`;
    }
  }

  switch (type) {
    case 'EMAIL':
      return `user${n}@example.com`;
    case 'PHONE':
      return `+1-555-010-${String(n).padStart(4, '0')}`;
    case 'CREDIT_CARD':
      return `4000-0000-0000-${String(n).padStart(4, '0')}`;
    case 'IBAN':
      return `DE0000000000000000${String(n).padStart(4, '0')}`;
    case 'IP_ADDRESS': {
      // RFC 5737 TEST-NET-1 / TEST-NET-2 / TEST-NET-3 addresses
      const octet = ((n - 1) % 250) + 1;
      const net = n <= 250 ? '192.0.2' : n <= 500 ? '198.51.100' : '203.0.113';
      return `${net}.${octet}`;
    }
    case 'API_KEY':
      return `demo_secret_alias_${n}`;
    case 'SSN_ID':
      return `000-00-${String(n).padStart(4, '0')}`;
    case 'URL':
      return `https://site-${n}.example.com`;
    case 'CUSTOM_KEYWORDS': {
      const label = SYNTHETIC_COMPANY_LABELS[(n - 1) % SYNTHETIC_COMPANY_LABELS.length];
      const round = Math.floor((n - 1) / SYNTHETIC_COMPANY_LABELS.length);
      return round === 0 ? `Entity_${label}` : `Entity_${label}_${round + 1}`;
    }
    case 'CUSTOM_REGEX':
      return `Alias_${n}`;
  }
}

export function getReplacementValue(
  mapping: EntityMapping,
  mode: MaskingMode,
  redactionStyle: RedactionStyle = 'bracket'
): string {
  if (mode === 'token') {
    return mapping.token;
  }
  if (mode === 'synthetic') {
    return mapping.synthetic;
  }
  return redactionStyle === 'block' ? '████████' : '[REDACTED]';
}

export class MappingRegistry {
  private readonly byKey = new Map<string, EntityMapping>();
  private readonly categoryCounters: Record<DetectorCategory, number> =
    createEmptyCategoryCounts();
  private readonly usedTokens = new Set<string>();
  private readonly usedSynthetics = new Set<string>();
  private nextId = 1;

  constructor(initialMappings: EntityMapping[] = []) {
    for (const existing of initialMappings) {
      const copy: EntityMapping = {
        ...existing,
        occurrences: 0,
      };
      const key = normalizeEntityKey(copy.type, copy.original);
      this.byKey.set(key, copy);
      this.usedTokens.add(copy.token);
      this.usedSynthetics.add(copy.synthetic);
      this.categoryCounters[copy.type] = (this.categoryCounters[copy.type] ?? 0) + 1;
      const numericId = Number(copy.id.replace(/\D/g, ''));
      if (Number.isFinite(numericId) && numericId >= this.nextId) {
        this.nextId = numericId + 1;
      }
    }
  }

  getOrCreate(type: DetectorCategory, original: string, hint?: string): EntityMapping {
    const key = normalizeEntityKey(type, original);
    const existing = this.byKey.get(key);
    if (existing) {
      existing.occurrences += 1;
      return existing;
    }

    let counter = (this.categoryCounters[type] ?? 0) + 1;
    const prefix = TOKEN_PREFIX[type];
    let token = `[${prefix}_${counter}]`;
    while (this.usedTokens.has(token)) {
      counter += 1;
      token = `[${prefix}_${counter}]`;
    }

    let synthCounter = counter;
    let synthetic = generateSyntheticAlias(type, synthCounter, hint);
    while (this.usedSynthetics.has(synthetic)) {
      synthCounter += 1;
      synthetic = generateSyntheticAlias(type, synthCounter, hint);
    }

    this.categoryCounters[type] = counter;
    this.usedTokens.add(token);
    this.usedSynthetics.add(synthetic);

    const created: EntityMapping = {
      id: `map-${this.nextId++}`,
      type,
      original,
      token,
      synthetic,
      occurrences: 1,
      excluded: false,
      hint,
    };

    this.byKey.set(key, created);
    return created;
  }

  toArray(includeZeroOccurrences = false): EntityMapping[] {
    const all = Array.from(this.byKey.values());
    if (includeZeroOccurrences) {
      return all;
    }
    return all.filter((m) => m.occurrences > 0 || m.excluded);
  }
}

export interface AnonymizeOptions {
  existingMappings?: EntityMapping[];
  redactionStyle?: RedactionStyle;
  preserveZeroOccurrenceMappings?: boolean;
}

export function anonymizeText(
  text: string,
  config: DetectorConfig,
  mode: MaskingMode,
  options: AnonymizeOptions = {}
): AnonymizeResult {
  const { matches, regexError } = detectEntities(text, config);
  const registry = new MappingRegistry(options.existingMappings ?? []);
  const categoryCounts = createEmptyCategoryCounts();
  const spans: MaskedSpan[] = [];
  const redactionStyle = options.redactionStyle ?? 'bracket';

  if (matches.length === 0) {
    return {
      maskedText: text,
      mappings: registry.toArray(options.preserveZeroOccurrenceMappings ?? false),
      spans: [],
      totalReplacements: 0,
      categoryCounts,
      regexError,
    };
  }

  let output = '';
  let cursor = 0;
  let totalReplacements = 0;

  for (const match of matches) {
    if (match.start < cursor) {
      continue;
    }
    output += text.slice(cursor, match.start);

    const mapping = registry.getOrCreate(match.type, match.original);
    if (mapping.excluded) {
      output += match.original;
      cursor = match.end;
      continue;
    }

    const replacement = getReplacementValue(mapping, mode, redactionStyle);
    const spanStart = output.length;
    output += replacement;
    const spanEnd = output.length;

    spans.push({
      start: spanStart,
      end: spanEnd,
      mappingId: mapping.id,
      type: mapping.type,
      original: match.original,
      replacement,
      mode,
    });

    categoryCounts[mapping.type] += 1;
    totalReplacements += 1;
    cursor = match.end;
  }

  output += text.slice(cursor);

  return {
    maskedText: output,
    mappings: registry.toArray(options.preserveZeroOccurrenceMappings ?? false),
    spans,
    totalReplacements,
    categoryCounts,
    regexError,
  };
}

function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function restoreText(
  aiResponse: string,
  mappings: EntityMapping[],
  mode: 'token' | 'synthetic'
): RestoreResult {
  if (!aiResponse || mappings.length === 0) {
    return {
      restoredText: aiResponse,
      restoredCount: 0,
      restoredEntities: [],
      spans: [],
    };
  }

  const active = mappings.filter((m) => !m.excluded);
  const lookup = new Map<string, EntityMapping>();

  for (const mapping of active) {
    const key = mode === 'token' ? mapping.token : mapping.synthetic;
    if (key && !lookup.has(key)) {
      lookup.set(key, mapping);
    }
  }

  if (lookup.size === 0) {
    return {
      restoredText: aiResponse,
      restoredCount: 0,
      restoredEntities: [],
      spans: [],
    };
  }

  // Longest-first avoids partial collisions ([EMAIL_1] vs [EMAIL_10]).
  const placeholders = Array.from(lookup.keys()).sort((a, b) => b.length - a.length);
  const pattern = placeholders.map(escapeRegExp).join('|');
  const matcher = new RegExp(pattern, 'g');

  let output = '';
  let cursor = 0;
  let restoredCount = 0;
  const spans: RestoredSpan[] = [];
  const summaryMap = new Map<string, RestoredEntitySummary>();

  let match: RegExpExecArray | null;
  while ((match = matcher.exec(aiResponse)) !== null) {
    const matchedPlaceholder = match[0];
    const mapping = lookup.get(matchedPlaceholder);
    if (!mapping) {
      continue;
    }

    output += aiResponse.slice(cursor, match.index);
    const spanStart = output.length;
    output += mapping.original;
    const spanEnd = output.length;

    spans.push({
      start: spanStart,
      end: spanEnd,
      mappingId: mapping.id,
      type: mapping.type,
      placeholder: matchedPlaceholder,
      original: mapping.original,
    });

    const existingSummary = summaryMap.get(mapping.id);
    if (existingSummary) {
      existingSummary.count += 1;
    } else {
      summaryMap.set(mapping.id, {
        mappingId: mapping.id,
        type: mapping.type,
        placeholder: matchedPlaceholder,
        original: mapping.original,
        count: 1,
      });
    }

    restoredCount += 1;
    cursor = match.index + matchedPlaceholder.length;
  }

  output += aiResponse.slice(cursor);

  return {
    restoredText: output,
    restoredCount,
    restoredEntities: Array.from(summaryMap.values()),
    spans,
  };
}

export function detectRestoreMode(
  text: string,
  mappings: EntityMapping[]
): 'token' | 'synthetic' {
  let tokenHits = 0;
  let syntheticHits = 0;

  for (const m of mappings) {
    if (m.excluded) {
      continue;
    }
    if (m.token && text.includes(m.token)) {
      tokenHits += 1;
    }
    if (m.synthetic && text.includes(m.synthetic)) {
      syntheticHits += 1;
    }
  }

  return syntheticHits > tokenHits ? 'synthetic' : 'token';
}

export function serializeMappings(
  mappings: EntityMapping[],
  mode: MaskingMode = 'token'
): string {
  const payload: MappingExportPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    mode,
    mappings,
  };
  return JSON.stringify(payload, null, 2);
}

function isValidCategory(value: unknown): value is DetectorCategory {
  return (
    typeof value === 'string' &&
    ALL_DETECTOR_CATEGORIES.includes(value as DetectorCategory)
  );
}

export function parseMappingsJson(raw: string): {
  mappings: EntityMapping[];
  mode: MaskingMode;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Invalid JSON mapping file.');
  }

  let rawList: unknown;
  let mode: MaskingMode = 'token';

  if (Array.isArray(parsed)) {
    rawList = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    rawList = obj.mappings;
    if (obj.mode === 'token' || obj.mode === 'synthetic' || obj.mode === 'redact') {
      mode = obj.mode;
    }
  }

  if (!Array.isArray(rawList)) {
    throw new Error('Mapping file must contain a "mappings" array.');
  }

  const mappings: EntityMapping[] = [];
  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i];
    if (!item || typeof item !== 'object') {
      throw new Error(`Invalid mapping entry at index ${i}.`);
    }
    const rec = item as Record<string, unknown>;
    if (
      typeof rec.original !== 'string' ||
      typeof rec.token !== 'string' ||
      typeof rec.synthetic !== 'string'
    ) {
      throw new Error(`Missing original, token, or synthetic field at entry ${i}.`);
    }

    const type: DetectorCategory = isValidCategory(rec.type) ? rec.type : 'CUSTOM_KEYWORDS';
    mappings.push({
      id: typeof rec.id === 'string' && rec.id ? rec.id : `imported-${i + 1}`,
      type,
      original: rec.original,
      token: rec.token,
      synthetic: rec.synthetic,
      occurrences: typeof rec.occurrences === 'number' ? rec.occurrences : 1,
      excluded: Boolean(rec.excluded),
      hint: typeof rec.hint === 'string' ? rec.hint : undefined,
    });
  }

  return { mappings, mode };
}
