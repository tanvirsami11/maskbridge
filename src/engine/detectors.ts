import { type DetectionMatch, type DetectorCategory, type DetectorConfig } from './types';

export const CATEGORY_PRIORITY: Record<DetectorCategory, number> = {
  CUSTOM_KEYWORDS: 100,
  CUSTOM_REGEX: 95,
  API_KEY: 90,
  EMAIL: 85,
  IBAN: 80,
  CREDIT_CARD: 75,
  SSN_ID: 70,
  IP_ADDRESS: 65,
  PHONE: 55,
  URL: 40,
};

const IBAN_LENGTHS: Record<string, number> = {
  AD: 24,
  AE: 23,
  AL: 28,
  AT: 20,
  AZ: 28,
  BA: 20,
  BE: 16,
  BG: 22,
  BH: 22,
  BR: 29,
  BY: 28,
  CH: 21,
  CR: 22,
  CY: 28,
  CZ: 24,
  DE: 22,
  DK: 18,
  DO: 28,
  EE: 20,
  EG: 29,
  ES: 24,
  FI: 18,
  FO: 18,
  FR: 27,
  GB: 22,
  GE: 22,
  GI: 23,
  GL: 18,
  GR: 27,
  GT: 28,
  HR: 21,
  HU: 28,
  IE: 22,
  IL: 23,
  IQ: 23,
  IS: 26,
  IT: 27,
  JO: 30,
  KW: 30,
  KZ: 20,
  LB: 28,
  LC: 32,
  LI: 21,
  LT: 20,
  LU: 20,
  LV: 21,
  MC: 27,
  MD: 24,
  ME: 22,
  MK: 19,
  MR: 27,
  MT: 31,
  MU: 30,
  NL: 18,
  NO: 15,
  PK: 24,
  PL: 28,
  PS: 29,
  PT: 25,
  QA: 29,
  RO: 24,
  RS: 22,
  SA: 24,
  SC: 31,
  SE: 24,
  SI: 19,
  SK: 24,
  SM: 27,
  ST: 25,
  SV: 28,
  TL: 23,
  TN: 24,
  TR: 26,
  UA: 29,
  VA: 22,
  VG: 24,
  XK: 20,
};

const PLACEHOLDER_SECRET_VALUES = new Set([
  'redacted',
  'placeholder',
  'changeme',
  'example',
  'your_key_here',
  'your_api_key',
  'null',
  'undefined',
  'true',
  'false',
  'none',
  'empty',
]);

export function isValidLuhn(raw: string): boolean {
  const digits = raw.replace(/[\s-]/g, '');
  if (!/^\d{13,19}$/.test(digits)) {
    return false;
  }
  if (/^(\d)\1+$/.test(digits)) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function isValidIban(raw: string): boolean {
  const cleaned = raw.replace(/[\s-]/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(cleaned)) {
    return false;
  }
  const country = cleaned.slice(0, 2);
  const expectedLength = IBAN_LENGTHS[country];
  if (!expectedLength || cleaned.length !== expectedLength) {
    return false;
  }

  const rearranged = cleaned.slice(4) + cleaned.slice(0, 4);
  let remainder = 0;

  for (let i = 0; i < rearranged.length; i++) {
    const code = rearranged.charCodeAt(i);
    if (code >= 48 && code <= 57) {
      remainder = (remainder * 10 + (code - 48)) % 97;
    } else if (code >= 65 && code <= 90) {
      const value = code - 55; // A=10 .. Z=35
      remainder = (remainder * 100 + value) % 97;
    } else {
      return false;
    }
  }

  return remainder === 1;
}

export function isValidIpv6(candidate: string): boolean {
  const trimmed = candidate.trim();
  if (!trimmed.includes(':') || /[^0-9A-Fa-f:]/.test(trimmed)) {
    return false;
  }
  if (trimmed.includes(':::')) {
    return false;
  }

  const doubleColonParts = trimmed.split('::');
  if (doubleColonParts.length > 2) {
    return false;
  }

  if (doubleColonParts.length === 2) {
    const leftRaw = doubleColonParts[0] ?? '';
    const rightRaw = doubleColonParts[1] ?? '';
    const leftGroups = leftRaw === '' ? [] : leftRaw.split(':');
    const rightGroups = rightRaw === '' ? [] : rightRaw.split(':');
    const allGroups = [...leftGroups, ...rightGroups];
    if (allGroups.length >= 8) {
      return false;
    }
    return allGroups.every((group) => /^[0-9A-Fa-f]{1,4}$/.test(group));
  }

  const groups = trimmed.split(':');
  if (groups.length !== 8) {
    return false;
  }
  return groups.every((group) => /^[0-9A-Fa-f]{1,4}$/.test(group));
}

function isWordChar(ch: string | undefined): boolean {
  return ch !== undefined && /[A-Za-z0-9_]/.test(ch);
}

function isAlnumChar(ch: string | undefined): boolean {
  return ch !== undefined && /[A-Za-z0-9]/.test(ch);
}

function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pushMatch(
  out: DetectionMatch[],
  type: DetectorCategory,
  original: string,
  start: number,
  end: number,
  label?: string
): void {
  if (end <= start || !original) {
    return;
  }
  out.push({
    type,
    original,
    start,
    end,
    priority: CATEGORY_PRIORITY[type],
    label,
  });
}

function detectEmails(text: string, out: DetectionMatch[]): void {
  const regex =
    /(?<![A-Za-z0-9._%+-])([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})(?![A-Za-z0-9_%+-]|\.[A-Za-z0-9])/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const value = match[1];
    if (!value || value.includes('..') || value.startsWith('.') || value.includes('@.')) {
      continue;
    }
    pushMatch(out, 'EMAIL', value, match.index, match.index + value.length);
  }
}

function detectPhones(text: string, out: DetectionMatch[]): void {
  const regex =
    /(?<![A-Za-z0-9_-]|\d\.)(\+\d{1,3}(?:[ .-]\(?\d{1,4}\)?){1,5}|\(\d{3}\)[ .-]?\d{3}[ .-]?\d{4}|0\d{2,4}[- ]\d{3,4}[- ]\d{3,4}|\d{3}[- .]\d{3}[- .]\d{4}|\d{3}[- .]\d{4})(?![A-Za-z0-9_-]|\.\d)/g;

  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const value = match[1];
    if (!value) {
      continue;
    }

    const before = text[match.index - 1];
    const after = text[match.index + value.length];
    if (before === '/' || after === '/' || (before === ':' && /^\d{2}:\d{2}/.test(value))) {
      continue;
    }

    // Reject ISO dates and dot-separated versions/IPs
    if (/^\d{4}[-./]\d{2}[-./]\d{2}$/.test(value)) {
      continue;
    }
    if (/^\d{1,3}\.\d{1,3}\.\d{1,3}(?:\.\d{1,3})?$/.test(value)) {
      continue;
    }
    // Reject decimal/semver-like dot chains without + or ()
    if (!value.startsWith('+') && !value.includes('(') && /^\d+\.\d+\.\d+$/.test(value)) {
      continue;
    }

    const digits = value.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      continue;
    }

    pushMatch(out, 'PHONE', value, match.index, match.index + value.length);
  }
}

function detectCreditCards(text: string, out: DetectionMatch[]): void {
  const regex = /(?<![A-Za-z0-9_+-]|\d\.)(\d(?:[ -]?\d){12,18})(?![A-Za-z0-9_+-]|\.\d)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const candidate = match[1];
    if (!candidate) {
      continue;
    }
    if (isValidLuhn(candidate)) {
      pushMatch(out, 'CREDIT_CARD', candidate, match.index, match.index + candidate.length);
    }
  }
}

function detectIbans(text: string, out: DetectionMatch[]): void {
  const prefixRegex = /([A-Z]{2}\d{2})(?=[ -]?[A-Z0-9])/gi;
  let match: RegExpExecArray | null;

  while ((match = prefixRegex.exec(text)) !== null) {
    const start = match.index;
    const prevChar = text[start - 1];
    if (isAlnumChar(prevChar) || prevChar === '_') {
      continue;
    }

    const prefix = match[1] ?? '';
    const country = prefix.slice(0, 2).toUpperCase();
    const expectedLength = IBAN_LENGTHS[country];
    if (!expectedLength) {
      continue;
    }

    // Scan forward collecting exact expectedLength alphanumeric characters
    // separated at most by single spaces or hyphens on the same line.
    let cursor = start;
    let alnumCount = 0;
    let lastWasSeparator = false;
    let validScan = true;

    while (cursor < text.length && alnumCount < expectedLength) {
      const ch = text[cursor]!;
      if (/[A-Za-z0-9]/.test(ch)) {
        alnumCount += 1;
        lastWasSeparator = false;
        cursor += 1;
      } else if ((ch === ' ' || ch === '-') && !lastWasSeparator && alnumCount >= 4) {
        lastWasSeparator = true;
        cursor += 1;
      } else {
        validScan = false;
        break;
      }
    }

    if (!validScan || alnumCount !== expectedLength) {
      continue;
    }

    const nextChar = text[cursor];
    if (isAlnumChar(nextChar) || nextChar === '_') {
      continue;
    }

    const candidate = text.slice(start, cursor);
    if (isValidIban(candidate)) {
      pushMatch(out, 'IBAN', candidate, start, cursor);
    }
  }
}

function detectIpAddresses(text: string, out: DetectionMatch[]): void {
  // IPv4 (avoid matching version strings like v1.2.3.4 via lookbehind; allow trailing sentence period)
  const ipv4Regex =
    /(?<![A-Za-z0-9_.])((?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})(?![A-Za-z0-9_]|\.\d)/g;
  let match: RegExpExecArray | null;
  while ((match = ipv4Regex.exec(text)) !== null) {
    const value = match[1];
    if (!value) {
      continue;
    }
    pushMatch(out, 'IP_ADDRESS', value, match.index, match.index + value.length);
  }

  // IPv6
  const ipv6Regex = /(?<![A-Za-z0-9_:.])([0-9A-Fa-f:]{2,39})(?![A-Za-z0-9_:.])/g;
  while ((match = ipv6Regex.exec(text)) !== null) {
    const candidate = match[1];
    if (!candidate || !candidate.includes(':')) {
      continue;
    }
    if (isValidIpv6(candidate)) {
      pushMatch(out, 'IP_ADDRESS', candidate, match.index, match.index + candidate.length);
    }
  }
}

function detectApiKeys(text: string, out: DetectionMatch[]): void {
  const tokenPatterns: Array<{ regex: RegExp; label: string }> = [
    { regex: /\b(sk-(?:proj-|svcacct-|live-|test-)?[A-Za-z0-9_-]{20,})\b/g, label: 'OpenAI Key' },
    { regex: /\b((?:AKIA|ASIA)[0-9A-Z]{16})\b/g, label: 'AWS Key' },
    {
      regex: /\b((?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{22,})\b/g,
      label: 'GitHub Token',
    },
    {
      regex: /\b((?:sk|pk|rk)_(?:live|test)_[0-9A-Za-z]{16,})\b/g,
      label: 'Stripe Key',
    },
    { regex: /\b(xox(?:b|p|a|r|s)-[0-9A-Za-z-]{10,})\b/g, label: 'Slack Token' },
    { regex: /\b(AIza[0-9A-Za-z_-]{35})\b/g, label: 'Google API Key' },
    {
      regex: /\b(eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,})\b/g,
      label: 'JWT',
    },
  ];

  for (const { regex, label } of tokenPatterns) {
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const value = match[1];
      if (!value) {
        continue;
      }
      pushMatch(out, 'API_KEY', value, match.index, match.index + value.length, label);
    }
  }

  // Bearer <token> — mask only the token segment
  const bearerRegex = /\bBearer[ \t]+([A-Za-z0-9._~+/-]{12,}=*)/gi;
  let bearerMatch: RegExpExecArray | null;
  while ((bearerMatch = bearerRegex.exec(text)) !== null) {
    const full = bearerMatch[0];
    const token = bearerMatch[1];
    if (!token) {
      continue;
    }
    const tokenOffset = full.indexOf(token);
    const start = bearerMatch.index + tokenOffset;
    pushMatch(out, 'API_KEY', token, start, start + token.length, 'Bearer Token');
  }

  // Key=value / key: value assignments (mask only the assigned secret value)
  const assignRegex =
    /\b(?:password|passwd|pwd|secret|api_key|apikey|access_token|auth_token|private_key|client_secret|db_pass|token)[ \t]*[:=][ \t]*(?:"([^"\r\n]{4,})"|'([^'\r\n]{4,})'|([^\s,;'"`\]}]{4,}))/gi;
  let assignMatch: RegExpExecArray | null;
  while ((assignMatch = assignRegex.exec(text)) !== null) {
    const full = assignMatch[0];
    const value = assignMatch[1] ?? assignMatch[2] ?? assignMatch[3];
    if (!value) {
      continue;
    }

    const lowered = value.toLowerCase();
    if (
      PLACEHOLDER_SECRET_VALUES.has(lowered) ||
      value.startsWith('[') ||
      value.startsWith('${') ||
      value.startsWith('<') ||
      value.startsWith('process.env.') ||
      /^\*+$/.test(value)
    ) {
      continue;
    }

    const offset = full.lastIndexOf(value);
    if (offset < 0) {
      continue;
    }
    const start = assignMatch.index + offset;
    pushMatch(out, 'API_KEY', value, start, start + value.length, 'Assigned Secret');
  }
}

function detectSsnAndIds(text: string, out: DetectionMatch[]): void {
  // US SSN (rejects area 000, 666, 9xx; group 00; serial 0000)
  const ssnRegex = /(?<!\d)((?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4})(?!\d)/g;
  let match: RegExpExecArray | null;
  while ((match = ssnRegex.exec(text)) !== null) {
    const value = match[1];
    if (!value) {
      continue;
    }
    pushMatch(out, 'SSN_ID', value, match.index, match.index + value.length);
  }

  // UK NINO
  const ninoRegex =
    /\b([A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z][ ]?\d{2}[ ]?\d{2}[ ]?\d{2}[ ]?[A-D])\b/g;
  while ((match = ninoRegex.exec(text)) !== null) {
    const value = match[1];
    if (!value) {
      continue;
    }
    pushMatch(out, 'SSN_ID', value, match.index, match.index + value.length);
  }

  // Explicitly labeled SSN / National ID / Passport ID
  const labeledIdRegex =
    /\b(?:ssn|national[ _-]?id|passport[ _-]?(?:no|number|id)?|tax[ _-]?id)[ \t]*[:=#][ \t]*([A-Z0-9-]{6,20})\b/gi;
  while ((match = labeledIdRegex.exec(text)) !== null) {
    const full = match[0];
    const value = match[1];
    if (!value) {
      continue;
    }
    const offset = full.lastIndexOf(value);
    const start = match.index + offset;
    pushMatch(out, 'SSN_ID', value, start, start + value.length);
  }
}

function detectUrls(text: string, out: DetectionMatch[]): void {
  const urlRegex = /https?:\/\/[^\s<>"'`\]]+/gi;
  let match: RegExpExecArray | null;
  while ((match = urlRegex.exec(text)) !== null) {
    let value = match[0];
    // Strip trailing sentence punctuation
    value = value.replace(/[.,;:!?)]+$/, '');
    if (value.length <= 'https://a.b'.length) {
      continue;
    }
    pushMatch(out, 'URL', value, match.index, match.index + value.length);
  }
}

function detectCustomKeywords(text: string, rawKeywords: string, out: DetectionMatch[]): void {
  const parts = rawKeywords
    .split(/[,\r\n]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

  if (parts.length === 0) {
    return;
  }

  const seen = new Set<string>();
  const uniqueSorted = parts
    .filter((item) => {
      const lower = item.toLowerCase();
      if (seen.has(lower)) {
        return false;
      }
      seen.add(lower);
      return true;
    })
    .sort((a, b) => b.length - a.length);

  const pattern = uniqueSorted.map(escapeRegExp).join('|');
  const regex = new RegExp(`(${pattern})`, 'gi');

  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const value = match[1];
    if (!value) {
      continue;
    }
    const start = match.index;
    const end = start + value.length;

    // Smart boundary checks: avoid matching mid-identifier when keyword starts/ends with word char
    if (isWordChar(value[0]) && isWordChar(text[start - 1])) {
      continue;
    }
    if (isWordChar(value[value.length - 1]) && isWordChar(text[end])) {
      continue;
    }

    pushMatch(out, 'CUSTOM_KEYWORDS', value, start, end);
  }
}

function detectCustomRegex(
  text: string,
  rawPattern: string,
  out: DetectionMatch[]
): string | null {
  const trimmed = rawPattern.trim();
  if (!trimmed) {
    return null;
  }

  let compiled: RegExp;
  try {
    compiled = new RegExp(trimmed, 'g');
  } catch (error) {
    return error instanceof Error ? error.message : 'Invalid regular expression.';
  }

  let guard = 0;
  let match: RegExpExecArray | null;
  while ((match = compiled.exec(text)) !== null && guard < 5000) {
    guard += 1;
    const value = match[0];
    if (value.length === 0) {
      compiled.lastIndex += 1;
      continue;
    }
    pushMatch(out, 'CUSTOM_REGEX', value, match.index, match.index + value.length);
  }

  return null;
}

export function resolveOverlaps(matches: DetectionMatch[]): DetectionMatch[] {
  if (matches.length <= 1) {
    return [...matches].sort((a, b) => a.start - b.start);
  }

  const ranked = [...matches].sort((a, b) => {
    if (b.priority !== a.priority) {
      return b.priority - a.priority;
    }
    const lenA = a.end - a.start;
    const lenB = b.end - b.start;
    if (lenB !== lenA) {
      return lenB - lenA;
    }
    return a.start - b.start;
  });

  const accepted: DetectionMatch[] = [];
  for (const candidate of ranked) {
    let overlaps = false;
    for (const existing of accepted) {
      if (candidate.start < existing.end && candidate.end > existing.start) {
        overlaps = true;
        break;
      }
    }
    if (!overlaps) {
      accepted.push(candidate);
    }
  }

  return accepted.sort((a, b) => a.start - b.start);
}

export function detectEntities(
  text: string,
  config: DetectorConfig
): { matches: DetectionMatch[]; regexError: string | null } {
  if (!text) {
    if (config.enabled.CUSTOM_REGEX && config.customRegex.trim()) {
      try {
        new RegExp(config.customRegex.trim(), 'g');
      } catch (error) {
        return {
          matches: [],
          regexError: error instanceof Error ? error.message : 'Invalid regular expression.',
        };
      }
    }
    return { matches: [], regexError: null };
  }

  const rawMatches: DetectionMatch[] = [];
  let regexError: string | null = null;

  if (config.enabled.EMAIL) {
    detectEmails(text, rawMatches);
  }
  if (config.enabled.PHONE) {
    detectPhones(text, rawMatches);
  }
  if (config.enabled.CREDIT_CARD) {
    detectCreditCards(text, rawMatches);
  }
  if (config.enabled.IBAN) {
    detectIbans(text, rawMatches);
  }
  if (config.enabled.IP_ADDRESS) {
    detectIpAddresses(text, rawMatches);
  }
  if (config.enabled.API_KEY) {
    detectApiKeys(text, rawMatches);
  }
  if (config.enabled.SSN_ID) {
    detectSsnAndIds(text, rawMatches);
  }
  if (config.enabled.URL) {
    detectUrls(text, rawMatches);
  }
  if (config.enabled.CUSTOM_KEYWORDS && config.customKeywords.trim()) {
    detectCustomKeywords(text, config.customKeywords, rawMatches);
  }
  if (config.enabled.CUSTOM_REGEX && config.customRegex.trim()) {
    regexError = detectCustomRegex(text, config.customRegex, rawMatches);
  }

  return {
    matches: resolveOverlaps(rawMatches),
    regexError,
  };
}
