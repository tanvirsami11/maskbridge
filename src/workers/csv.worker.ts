import { processCsvDataset } from '../engine/csvProcessor';
import type {
  CsvParsedDataset,
  CsvProcessResult,
  EntityMapping,
  RedactionStyle,
} from '../engine/types';

export interface CsvWorkerRequest {
  requestId: number;
  dataset: CsvParsedDataset;
  existingMappings: EntityMapping[];
  redactionStyle: RedactionStyle;
}

export interface CsvWorkerResponse {
  requestId: number;
  ok: boolean;
  result?: CsvProcessResult;
  error?: string;
}

self.onmessage = (event: MessageEvent<CsvWorkerRequest>) => {
  const { requestId, dataset, existingMappings, redactionStyle } = event.data;
  try {
    const result = processCsvDataset(dataset, existingMappings, redactionStyle);
    const response: CsvWorkerResponse = { requestId, ok: true, result };
    self.postMessage(response);
  } catch (error) {
    const response: CsvWorkerResponse = {
      requestId,
      ok: false,
      error: error instanceof Error ? error.message : 'Worker CSV processing failed.',
    };
    self.postMessage(response);
  }
};
