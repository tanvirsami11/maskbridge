import { describe, expect, it } from 'vitest';
import {
  anonymizeText,
  parseMappingsJson,
  restoreText,
  serializeMappings,
} from '../anonymizer';
import { parseCsvText, processCsvDataset } from '../csvProcessor';
import {
  detectEntities,
  isValidIban,
  isValidIpv6,
  isValidLuhn,
} from '../detectors';
import { DEFAULT_DETECTOR_CONFIG, type DetectorConfig } from '../types';

function makeConfig(overrides: Partial<DetectorConfig> = {}): DetectorConfig {
  return {
    enabled: {
      ...DEFAULT_DETECTOR_CONFIG.enabled,
      ...(overrides.enabled ?? {}),
    },
    customKeywords: overrides.customKeywords ?? '',
    customRegex: overrides.customRegex ?? '',
  };
}

describe('detectors & validators', () => {
  it('detects emails and avoids malformed dot emails', () => {
    const text = 'Contact alice.mercer@northstar.example or invalid..dot@example.com';
    const { matches } = detectEntities(text, makeConfig());
    const emails = matches.filter((m) => m.type === 'EMAIL');
    expect(emails).toHaveLength(1);
    expect(emails[0]?.original).toBe('alice.mercer@northstar.example');
  });

  it('detects international/local phones while ignoring plain numbers, years, and ISO dates', () => {
    const text =
      'Call +1 (555) 014-8821 or +44 20 7946 0192 or 555-0199. Ignore year 2026, date 2026-12-11, port 8080, and plain 12345678.';
    const { matches } = detectEntities(text, makeConfig());
    const phones = matches.filter((m) => m.type === 'PHONE').map((m) => m.original);
    expect(phones).toEqual(['+1 (555) 014-8821', '+44 20 7946 0192', '555-0199']);
  });

  it('validates credit cards strictly with real Luhn checksum', () => {
    expect(isValidLuhn('4111-1111-1111-1111')).toBe(true);
    expect(isValidLuhn('4111-1111-1111-1112')).toBe(false);
    expect(isValidLuhn('0000-0000-0000-0000')).toBe(false);

    const text = 'Valid card: 4111-1111-1111-1111; invalid card: 4111-1111-1111-1112.';
    const { matches } = detectEntities(text, makeConfig());
    const cards = matches.filter((m) => m.type === 'CREDIT_CARD');
    expect(cards).toHaveLength(1);
    expect(cards[0]?.original).toBe('4111-1111-1111-1111');
  });

  it('validates IBANs strictly with mod-97 checksum even when spaced before prose', () => {
    expect(isValidIban('DE89 3704 0044 0532 0130 00')).toBe(true);
    expect(isValidIban('DE89 3704 0044 0532 0130 01')).toBe(false);
    expect(isValidIban('GB82 WEST 1234 5698 7654 32')).toBe(true);

    const text =
      'Pay DE89 3704 0044 0532 0130 00 due tomorrow or GB82 WEST 1234 5698 7654 32; ignore bad DE89 3704 0044 0532 0130 99.';
    const { matches } = detectEntities(text, makeConfig());
    const ibans = matches.filter((m) => m.type === 'IBAN').map((m) => m.original);
    expect(ibans).toEqual([
      'DE89 3704 0044 0532 0130 00',
      'GB82 WEST 1234 5698 7654 32',
    ]);
  });

  it('detects IPv4 and IPv6 addresses while skipping versions and timestamps', () => {
    expect(isValidIpv6('2001:db8::42')).toBe(true);
    expect(isValidIpv6('14:30:00')).toBe(false);

    const text =
      'Nodes 192.0.2.44 and 2001:db8::42 logged at 14:30:00 on release v1.2.3.4 (skip 999.1.2.3).';
    const { matches } = detectEntities(text, makeConfig());
    const ips = matches.filter((m) => m.type === 'IP_ADDRESS').map((m) => m.original);
    expect(ips).toEqual(['192.0.2.44', '2001:db8::42']);
  });

  it('detects API keys, JWTs, Bearer tokens, and key/secret assignments', () => {
    const openai = ['sk', 'proj', 'DemoTestKey0011223344556677'].join('-');
    const stripe = ['sk', 'live', '51DemoTest0000111122223333'].join('_');
    const github = ['ghp', 'SyntheticGitHubPat112233445566'].join('_');
    const jwt = [
      'eyJhbGciOiJIUzI1NiJ9',
      'eyJzdWIiOiJ1c3JfMDEifQ',
      'SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
    ].join('.');

    const log = [
      `OPENAI=${openai}`,
      'AWS=AKIAIOSFODNN7EXAMPLE',
      `STRIPE=${stripe}`,
      `GH=${github}`,
      `Authorization: Bearer ${jwt}`,
      'password="SuperSecretValue99"',
      'secret=my_inline_secret_value',
    ].join('\n');

    const { matches } = detectEntities(log, makeConfig());
    const secrets = matches.filter((m) => m.type === 'API_KEY').map((m) => m.original);

    expect(secrets).toContain(openai);
    expect(secrets).toContain('AKIAIOSFODNN7EXAMPLE');
    expect(secrets).toContain(stripe);
    expect(secrets).toContain(github);
    expect(secrets).toContain(jwt);
    expect(secrets).toContain('SuperSecretValue99');
    expect(secrets).toContain('my_inline_secret_value');
  });

  it('detects SSNs, optional URLs, custom keywords, and handles invalid custom regex safely', () => {
    const text =
      'SSN 123-45-6789 (ignore 000-12-3456), Northstar Logistics at https://docs.northstar.example/guide, order ORD-445566.';
    const offUrlResult = detectEntities(
      text,
      makeConfig({
        customKeywords: 'Northstar Logistics',
        customRegex: 'ORD-\\d{6}',
      })
    );
    expect(offUrlResult.matches.some((m) => m.type === 'URL')).toBe(false);
    expect(offUrlResult.matches.some((m) => m.original === '123-45-6789')).toBe(true);
    expect(offUrlResult.matches.some((m) => m.original === '000-12-3456')).toBe(false);
    expect(offUrlResult.matches.some((m) => m.original === 'Northstar Logistics')).toBe(true);
    expect(offUrlResult.matches.some((m) => m.original === 'ORD-445566')).toBe(true);

    const onUrlResult = detectEntities(
      text,
      makeConfig({
        enabled: { ...DEFAULT_DETECTOR_CONFIG.enabled, URL: true },
        customRegex: '[unclosed(',
      })
    );
    expect(onUrlResult.regexError).toBeTruthy();
    expect(onUrlResult.matches.some((m) => m.original === 'https://docs.northstar.example/guide')).toBe(
      true
    );
  });
});

describe('anonymizer & restoreText round-trip', () => {
  it('assigns deterministic identical tokens for repeated entities and supports all 3 modes', () => {
    const input =
      'Email alice@northstar.example twice: alice@northstar.example, and bob@northstar.example from 192.0.2.10.';
    const config = makeConfig();

    const tokenRes = anonymizeText(input, config, 'token');
    expect(tokenRes.maskedText).toBe(
      'Email [EMAIL_1] twice: [EMAIL_1], and [EMAIL_2] from [IP_1].'
    );
    expect(tokenRes.mappings).toHaveLength(3);

    const synthRes = anonymizeText(input, config, 'synthetic');
    expect(synthRes.maskedText).toBe(
      'Email user1@example.com twice: user1@example.com, and user2@example.com from 192.0.2.1.'
    );

    const redactRes = anonymizeText(input, config, 'redact', { redactionStyle: 'block' });
    expect(redactRes.maskedText).toBe(
      'Email ████████ twice: ████████, and ████████ from ████████.'
    );
  });

  it('handles 10+ entities without [EMAIL_1] colliding with [EMAIL_10] on restoreText', () => {
    const emails = Array.from({ length: 11 }, (_, i) => `person${i + 1}@example.com`);
    const prompt = emails.map((e, i) => `Item ${i + 1}: ${e}`).join('\n');
    const config = makeConfig();

    const maskedToken = anonymizeText(prompt, config, 'token');
    expect(maskedToken.maskedText).toContain('[EMAIL_10]');
    expect(maskedToken.maskedText).toContain('[EMAIL_11]');

    const restoredToken = restoreText(maskedToken.maskedText, maskedToken.mappings, 'token');
    expect(restoredToken.restoredText).toBe(prompt);
    expect(restoredToken.restoredCount).toBe(11);

    const maskedSynth = anonymizeText(prompt, config, 'synthetic');
    const restoredSynth = restoreText(
      maskedSynth.maskedText,
      maskedSynth.mappings,
      'synthetic'
    );
    expect(restoredSynth.restoredText).toBe(prompt);
    expect(restoredSynth.restoredCount).toBe(11);
  });

  it('respects excluded mappings and round-trips mapping JSON export/import', () => {
    const input = 'Contact alice@example.com and bob@example.com.';
    const initial = anonymizeText(input, makeConfig(), 'token');
    const modifiedMappings = initial.mappings.map((m) =>
      m.original === 'bob@example.com' ? { ...m, excluded: true } : m
    );

    const reMasked = anonymizeText(input, makeConfig(), 'token', {
      existingMappings: modifiedMappings,
    });
    expect(reMasked.maskedText).toBe('Contact [EMAIL_1] and bob@example.com.');

    const json = serializeMappings(reMasked.mappings, 'token');
    const imported = parseMappingsJson(json);
    expect(imported.mode).toBe('token');
    expect(imported.mappings).toHaveLength(2);

    const restored = restoreText(
      'Reply to [EMAIL_1] and bob@example.com.',
      imported.mappings,
      'token'
    );
    expect(restored.restoredText).toBe('Reply to alice@example.com and bob@example.com.');
    expect(() => parseMappingsJson('{"bad":true}')).toThrow();
  });
});

describe('csvProcessor auto-detection & batch processing', () => {
  it('auto-detects semicolon/tab delimiters and avoids false positives on compound product_name headers', () => {
    const semicolonCsv = [
      'customer_id;product_name;full_name;email;salary;notes',
      'C-1;Widget Pro;Claire Bennett;claire@alpha.example;95000;Follow up tomorrow',
      'C-2;Widget Lite;Devon Carter;devon@alpha.example;82000;Call +1-555-010-2200',
    ].join('\n');

    const parsed = parseCsvText(semicolonCsv, 'accounts.csv', false);
    expect(parsed.delimiter).toBe(';');

    const byHeader = Object.fromEntries(parsed.columns.map((c) => [c.header, c]));
    expect(byHeader.customer_id?.risk).toBe('none');
    expect(byHeader.product_name?.risk).toBe('none');
    expect(byHeader.product_name?.rule).toBe('keep');
    expect(byHeader.full_name?.risk).toBe('high');
    expect(byHeader.full_name?.rule).toBe('token');
    expect(byHeader.email?.risk).toBe('high');
    expect(byHeader.salary?.risk).toBe('high');
    expect(byHeader.notes?.risk).toBe('high'); // sampled row contained phone number

    const processed = processCsvDataset(parsed);
    expect(processed.maskedCsv).not.toContain('claire@alpha.example');
    expect(processed.maskedCsv).not.toContain('Claire Bennett');
    expect(processed.maskedCsv).toContain('Widget Pro');
    expect(processed.maskedCsv).toContain('[EMAIL_1]');
  });

  it('processes 2,500+ CSV rows deterministically with zero PII leaks', () => {
    const lines = ['id,email,phone,plan'];
    for (let i = 1; i <= 2500; i++) {
      lines.push(
        `ROW-${i},user${i}@batch-demo.example,+1-555-010-${String(1000 + (i % 9000))},Pro`
      );
    }
    const parsed = parseCsvText(lines.join('\n'), 'batch_2500.csv', false);
    expect(parsed.rows).toHaveLength(2500);

    const processed = processCsvDataset(parsed);
    expect(processed.maskedRows).toHaveLength(2500);
    expect(processed.maskedCellCount).toBe(5000);
    expect(processed.maskedCsv).not.toContain('@batch-demo.example');
    expect(processed.maskedCsv).toContain('[EMAIL_1]');
    expect(processed.maskedCsv).toContain('[EMAIL_2500]');
  });
});
