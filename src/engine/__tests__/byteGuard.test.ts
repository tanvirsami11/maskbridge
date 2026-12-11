import { describe, expect, it } from 'vitest';
import {
  describeByteGuardRejection,
  inspectFileLeadingBytes,
  inspectLeadingBytesBuffer,
} from '../byteGuard';

function makeBinaryFile(bytes: number[], name: string): File {
  const arr = new Uint8Array(bytes);
  return new File([arr], name, { type: 'application/octet-stream' });
}

describe('byteGuard leading-byte inspection', () => {
  it('accepts plain UTF-8 files without BOM', async () => {
    const encoder = new TextEncoder();
    const file = new File([encoder.encode('email,name\nalice@example.com,Alice\n')], 'ok.csv', {
      type: 'text/csv',
    });
    const res = await inspectFileLeadingBytes(file);
    expect(res.isBinaryOrUtf16).toBe(false);
    expect(res.hasUtf8Bom).toBe(false);
    expect(res.detectedFormat).toBe('utf8');
  });

  it('preserves hasUtf8Bom flag for UTF-8 BOM files', async () => {
    const encoder = new TextEncoder();
    const body = encoder.encode('email\nalice@example.com');
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...body]);
    const file = new File([bytes], 'bom.csv', { type: 'text/csv' });
    const res = await inspectFileLeadingBytes(file);
    expect(res.isBinaryOrUtf16).toBe(false);
    expect(res.hasUtf8Bom).toBe(true);
    expect(res.detectedFormat).toBe('utf8-bom');
  });

  it('rejects UTF-16LE and UTF-16BE BOM files', async () => {
    const le = await inspectFileLeadingBytes(makeBinaryFile([0xff, 0xfe, 0x61, 0x00], 'le.csv'));
    expect(le.isBinaryOrUtf16).toBe(true);
    expect(le.detectedFormat).toBe('utf16le');
    expect(describeByteGuardRejection(le)).toMatch(/UTF16LE/i);

    const be = await inspectFileLeadingBytes(makeBinaryFile([0xfe, 0xff, 0x00, 0x61], 'be.csv'));
    expect(be.isBinaryOrUtf16).toBe(true);
    expect(be.detectedFormat).toBe('utf16be');
  });

  it('rejects ZIP/XLSX, Avro, and binary NUL files', async () => {
    const xlsx = await inspectFileLeadingBytes(
      makeBinaryFile([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00], 'book.xlsx')
    );
    expect(xlsx.isBinaryOrUtf16).toBe(true);
    expect(xlsx.detectedFormat).toBe('zip-xlsx');
    expect(describeByteGuardRejection(xlsx)).toMatch(/xlsx/i);

    const avro = await inspectFileLeadingBytes(
      makeBinaryFile([0x4f, 0x62, 0x6a, 0x01, 0x02], 'data.avro')
    );
    expect(avro.isBinaryOrUtf16).toBe(true);
    expect(avro.detectedFormat).toBe('avro');

    const nul = inspectLeadingBytesBuffer(new Uint8Array([0x41, 0x42, 0x00, 0x43]));
    expect(nul.isBinaryOrUtf16).toBe(true);
    expect(nul.detectedFormat).toBe('binary-nul');
  });
});
