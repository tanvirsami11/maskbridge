export type DetectedByteFormat =
  | 'utf8'
  | 'utf8-bom'
  | 'utf16le'
  | 'utf16be'
  | 'zip-xlsx'
  | 'avro'
  | 'binary-nul';

export interface ByteInspectionResult {
  isBinaryOrUtf16: boolean;
  hasUtf8Bom: boolean;
  detectedFormat: DetectedByteFormat;
}

export function inspectLeadingBytesBuffer(bytes: Uint8Array): ByteInspectionResult {
  if (bytes.length >= 2) {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) {
      return { isBinaryOrUtf16: true, hasUtf8Bom: false, detectedFormat: 'utf16le' };
    }
    if (bytes[0] === 0xfe && bytes[1] === 0xff) {
      return { isBinaryOrUtf16: true, hasUtf8Bom: false, detectedFormat: 'utf16be' };
    }
  }

  if (bytes.length >= 4) {
    const isPkZip =
      bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
    if (isPkZip) {
      return { isBinaryOrUtf16: true, hasUtf8Bom: false, detectedFormat: 'zip-xlsx' };
    }
    const isAvro =
      bytes[0] === 0x4f && bytes[1] === 0x62 && bytes[2] === 0x6a && bytes[3] === 0x01;
    if (isAvro) {
      return { isBinaryOrUtf16: true, hasUtf8Bom: false, detectedFormat: 'avro' };
    }
  }

  const hasUtf8Bom =
    bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;

  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] === 0x00) {
      return { isBinaryOrUtf16: true, hasUtf8Bom: false, detectedFormat: 'binary-nul' };
    }
  }

  return {
    isBinaryOrUtf16: false,
    hasUtf8Bom,
    detectedFormat: hasUtf8Bom ? 'utf8-bom' : 'utf8',
  };
}

async function readBlobBytes(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') {
    return new Uint8Array(await blob.arrayBuffer());
  }
  if (typeof FileReader !== 'undefined') {
    return new Promise<Uint8Array>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve(new Uint8Array(reader.result as ArrayBuffer));
      };
      reader.onerror = () => reject(reader.error ?? new Error('Unable to read file bytes.'));
      reader.readAsArrayBuffer(blob);
    });
  }
  return new Uint8Array(await new Response(blob).arrayBuffer());
}

export async function inspectFileLeadingBytes(
  file: Blob,
  maxBytes = 8192
): Promise<ByteInspectionResult> {
  const slice = file.slice(0, maxBytes);
  const bytes = await readBlobBytes(slice);
  return inspectLeadingBytesBuffer(bytes);
}

export function describeByteGuardRejection(result: ByteInspectionResult): string {
  switch (result.detectedFormat) {
    case 'utf16le':
    case 'utf16be':
      return `Unsupported ${result.detectedFormat.toUpperCase()} encoding detected. Please re-save the file as UTF-8 text or UTF-8 CSV before uploading.`;
    case 'zip-xlsx':
      return 'Binary ZIP/Excel (.xlsx) archive detected. Please export the sheet as UTF-8 CSV or plain text first.';
    case 'avro':
      return 'Binary Apache Avro file detected. Only plain UTF-8 text, logs, JSON, or CSV files are supported.';
    case 'binary-nul':
      return 'Binary NUL bytes detected in file header. Please upload a valid UTF-8 text or CSV file.';
    default:
      return 'Unsupported file encoding detected.';
  }
}
