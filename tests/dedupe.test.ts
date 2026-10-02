import test from "node:test";
import assert from "node:assert/strict";
import { bucketKey, jaccard, normalizeText } from "../src/normalize.ts";
import { dedupeResponses } from "../src/dedupe.ts";
import { parseArgs, parseJsonl } from "../src/cli.ts";

const records = [
  { id: "a", text: "The cat sat on the mat." },
  { id: "b", text: "the cat sat on a mat" },
  { id: "c", text: "A dog barked." },
];

test("normalizes case and punctuation", () => {
  assert.equal(normalizeText("  Hello,   WORLD! "), "hello world");
});

test("builds bucket keys from leading tokens", () => {
  assert.equal(bucketKey("The cat sat on the mat", 3), "the cat sat");
  assert.equal(bucketKey("...", 3), "empty");
});

test("scores token sets with jaccard", () => {
  assert.equal(jaccard(new Set(), new Set()), 1);
  assert.equal(jaccard(new Set(["a"]), new Set(["b"])), 0);
});

test("keeps the first response in a duplicate bucket", () => {
  const result = dedupeResponses(records, { bucket: 3 });
  assert.equal(result.kept.length, 2);
  assert.equal(result.dropped.length, 1);
  assert.equal(result.dropped[0].duplicateOf, "a");
});

test("can keep the last response instead", () => {
  const result = dedupeResponses(records, { bucket: 3, keep: "last" });
  assert.deepEqual(result.kept.map((record) => record.id), ["b", "c"]);
});

test("parses cli flags", () => {
  const args = parseArgs(["responses.jsonl", "--bucket", "4", "--threshold", "0.5", "--keep", "last", "--json"]);
  assert.equal(args.input, "responses.jsonl");
  assert.equal(args.bucket, 4);
  assert.equal(args.threshold, 0.5);
  assert.equal(args.keep, "last");
  assert.equal(args.json, true);
});

test("assigns fallback ids while reading jsonl", () => {
  const parsed = parseJsonl('{"text":"one"}\n\n{"id":"x","text":"two"}\n');
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].id, "line-1");
  assert.equal(parsed[1].id, "x");
});

test("rejects unknown options", () => {
  assert.throws(() => parseArgs(["--wat"]), /unknown option/);
});
