import type { DedupeOptions, DedupeResult, DroppedRecord, ResponseRecord } from "./types.ts";
import { bucketKey, jaccard, tokenSet } from "./normalize.ts";

export const DEFAULT_THRESHOLD = 0.82;

interface Representative {
  record: ResponseRecord;
  tokens: Set<string>;
}

export function dedupeResponses(records: ResponseRecord[], options: DedupeOptions): DedupeResult {
  const threshold = options.threshold ?? DEFAULT_THRESHOLD;
  const keep = options.keep ?? "first";
  if (!Number.isInteger(options.bucket) || options.bucket < 1 || options.bucket > 12) {
    throw new RangeError("bucket must be an integer from 1 to 12");
  }
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
    throw new RangeError("threshold must be between 0 and 1");
  }
  if (keep !== "first" && keep !== "last") {
    throw new RangeError("keep must be first or last");
  }

  const buckets = new Map<string, Representative[]>();
  const selected = new Set<number>();
  const droppedEntries: Array<{ index: number; item: DroppedRecord }> = [];
  const order = records.map((_, index) => index);
  if (keep === "last") order.reverse();

  for (const index of order) {
    const record = records[index];
    if (typeof record.text !== "string") {
      throw new TypeError(`record ${index + 1} is missing text`);
    }
    const key = bucketKey(record.text, options.bucket);
    const tokens = tokenSet(record.text);
    const representatives = buckets.get(key) ?? [];
    let match: Representative | undefined;
    let best = 0;

    for (const representative of representatives) {
      const score = jaccard(tokens, representative.tokens);
      if (score >= threshold && score >= best) {
        best = score;
        match = representative;
      }
    }

    if (match) {
      droppedEntries.push({
        index,
        item: {
          record,
          duplicateOf: match.record.id,
          similarity: Number(best.toFixed(4)),
        },
      });
      continue;
    }

    representatives.push({ record, tokens });
    buckets.set(key, representatives);
    selected.add(index);
  }

  droppedEntries.sort((left, right) => left.index - right.index);
  const bucketSizes: Record<string, number> = {};
  for (const [key, representatives] of buckets) {
    bucketSizes[key] = representatives.length;
  }

  return {
    kept: records.filter((_, index) => selected.has(index)),
    dropped: droppedEntries.map((entry) => entry.item),
    bucketSizes,
  };
}
