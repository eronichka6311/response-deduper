export interface ResponseRecord {
  id: string;
  text: string;
  model?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export type KeepMode = "first" | "last";

export interface DedupeOptions {
  bucket: number;
  threshold?: number;
  keep?: KeepMode;
}

export interface DroppedRecord {
  record: ResponseRecord;
  duplicateOf: string;
  similarity: number;
}

export interface DedupeResult {
  kept: ResponseRecord[];
  dropped: DroppedRecord[];
  bucketSizes: Record<string, number>;
}

export interface ParsedArgs {
  input: string;
  bucket: number;
  threshold: number;
  keep: KeepMode;
  json: boolean;
  help: boolean;
}
