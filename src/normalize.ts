export function normalizeText(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function tokenize(text: string): string[] {
  const normalized = normalizeText(text);
  if (normalized.length === 0) return [];
  return normalized.split(" ");
}

export function bucketKey(text: string, bucket: number): string {
  if (!Number.isInteger(bucket) || bucket < 1 || bucket > 12) {
    throw new RangeError("bucket must be an integer from 1 to 12");
  }
  const tokens = tokenize(text);
  if (tokens.length === 0) return "empty";
  return tokens.slice(0, bucket).join(" ");
}

export function tokenSet(text: string): Set<string> {
  return new Set(tokenize(text));
}

export function jaccard(left: Set<string>, right: Set<string>): number {
  if (left.size === 0 && right.size === 0) return 1;
  let intersection = 0;
  for (const token of left) {
    if (right.has(token)) intersection += 1;
  }
  const union = left.size + right.size - intersection;
  return union === 0 ? 0 : intersection / union;
}
