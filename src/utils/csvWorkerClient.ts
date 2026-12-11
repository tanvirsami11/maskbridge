import { processCsvDataset } from '../engine/csvProcessor';
import type {
  CsvParsedDataset,
  CsvProcessResult,
  EntityMapping,
  RedactionStyle,
} from '../engine/types';
import type { CsvWorkerRequest, CsvWorkerResponse } from '../workers/csv.worker';

export const WORKER_ROW_THRESHOLD = 500;

let sharedWorker: Worker | null = null;
let nextRequestId = 1;

function getOrCreateWorker(): Worker | null {
  if (typeof Worker === 'undefined') {
    return null;
  }
  if (!sharedWorker) {
    sharedWorker = new Worker(new URL('../workers/csv.worker.ts', import.meta.url), {
      type: 'module',
    });
  }
  return sharedWorker;
}

export async function processCsvAsync(
  dataset: CsvParsedDataset,
  existingMappings: EntityMapping[] = [],
  redactionStyle: RedactionStyle = 'bracket'
): Promise<{ result: CsvProcessResult; usedWorker: boolean }> {
  if (dataset.rows.length < WORKER_ROW_THRESHOLD) {
    return {
      result: processCsvDataset(dataset, existingMappings, redactionStyle),
      usedWorker: false,
    };
  }

  const worker = getOrCreateWorker();
  if (!worker) {
    return {
      result: processCsvDataset(dataset, existingMappings, redactionStyle),
      usedWorker: false,
    };
  }

  const requestId = nextRequestId++;

  return new Promise<{ result: CsvProcessResult; usedWorker: boolean }>((resolve, reject) => {
    const handleMessage = (event: MessageEvent<CsvWorkerResponse>) => {
      if (event.data.requestId !== requestId) {
        return;
      }
      cleanup();
      if (event.data.ok && event.data.result) {
        resolve({ result: event.data.result, usedWorker: true });
      } else {
        reject(new Error(event.data.error ?? 'CSV worker returned an error.'));
      }
    };

    const handleError = (event: ErrorEvent) => {
      cleanup();
      reject(new Error(event.message || 'CSV worker crashed.'));
    };

    const cleanup = () => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);

    const payload: CsvWorkerRequest = {
      requestId,
      dataset,
      existingMappings,
      redactionStyle,
    };
    worker.postMessage(payload);
  });
}
