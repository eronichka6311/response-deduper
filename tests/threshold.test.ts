import test from "node:test";
import assert from "node:assert/strict";
import { dedupeResponses } from "../src/dedupe.ts";

test("respects a strict similarity threshold", () => {
  const records = [
    { id: "a", text: "alpha beta gamma delta" },
    { id: "b", text: "alpha beta gamma epsilon" },
  ];
  const loose = dedupeResponses(records, { bucket: 3, threshold: 0.5 });
  const strict = dedupeResponses(records, { bucket: 3, threshold: 0.9 });
  assert.equal(loose.dropped.length, 1);
  assert.equal(strict.dropped.length, 0);
});
