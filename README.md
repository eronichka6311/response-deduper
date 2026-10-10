# response-deduper

`response-deduper` reads JSONL model responses and groups them into normalized similarity buckets before dropping near-duplicates. It is a small learning project for TypeScript CLI work: the code stays on Node built-ins and avoids a build step.

## Why

- Model runs often return several paraphrases of the same answer.
- Manual comparison gets noisy once punctuation, casing, and whitespace differ.
- This tool keeps one representative per bucket and reports what it removed.

## Behavior

- Normalizes Unicode, lowercases text, and collapses non-letter/number runs.
- Builds a bucket key from the first `--bucket` normalized tokens.
- Compares candidates in the same bucket with token-set Jaccard similarity.
- Default threshold is `0.82`; use `--threshold` to tighten or loosen matching.
- `--keep first` keeps the earliest record, while `--keep last` keeps the latest.
- Blank lines are skipped; malformed JSON is reported with its line number.

## Usage

```bash
node --experimental-strip-types src/cli.ts responses.jsonl --bucket 3
```

```jsonl
{"id":"a","text":"The cat sat on the mat."}
{"id":"b","text":"the cat sat on a mat"}
{"id":"c","text":"A dog barked."}
```

```text
kept 2 of 3 responses
bucket "the cat sat": 1 kept
bucket "a dog barked": 1 kept
dropped b -> a (similarity 0.83)
```

## Notes

- Bucket keys are intentionally simple: responses that do not share the leading tokens may not be compared.
- The similarity score is token-set Jaccard, not an embedding distance.
- Add `--json` when another script needs the kept records and drop report.

## Tests

```bash
node --experimental-strip-types --test tests/*.test.ts
```
