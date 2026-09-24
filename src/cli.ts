import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import type { DedupeResult, ParsedArgs, ResponseRecord } from "./types.ts";
import { dedupeResponses } from "./dedupe.ts";

export function parseArgs(argv: string[]): ParsedArgs {
  let input = "";
  let bucket = 3;
  let threshold = 0.82;
  let keep: "first" | "last" = "first";
  let json = false;
  let help = false;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      help = true;
      continue;
    }
    if (arg === "--json") {
      json = true;
      continue;
    }
    if (arg === "--bucket" || arg === "--threshold" || arg === "--keep") {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith("--")) {
        throw new Error(`${arg} needs a value`);
      }
      index += 1;
      if (arg === "--bucket") bucket = Number(value);
      else if (arg === "--threshold") threshold = Number(value);
      else {
        if (value !== "first" && value !== "last") {
          throw new Error("--keep must be first or last");
        }
        keep = value;
      }
      continue;
    }
    if (arg.startsWith("-")) throw new Error(`unknown option: ${arg}`);
    if (input.length > 0) throw new Error("only one input file is supported");
    input = arg;
  }

  if (!help && input.length === 0) throw new Error("input file is required");
  if (!Number.isInteger(bucket) || bucket < 1 || bucket > 12) {
    throw new Error("--bucket must be an integer from 1 to 12");
  }
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
    throw new Error("--threshold must be between 0 and 1");
  }

  return { input, bucket, threshold, keep, json, help };
}

export function parseJsonl(content: string): ResponseRecord[] {
  const records: ResponseRecord[] = [];
  const lines = content.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (line.length === 0) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch {
      throw new Error(`line ${index + 1}: invalid JSON`);
    }
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error(`line ${index + 1}: expected an object`);
    }
    const obj = parsed as Record<string, unknown>;
    if (typeof obj.text !== "string") {
      throw new Error(`line ${index + 1}: text must be a string`);
    }
    const id = typeof obj.id === "string" && obj.id.length > 0 ? obj.id : `line-${index + 1}`;
    records.push({ ...obj, id, text: obj.text });
  }
  return records;
}

export function formatHuman(result: DedupeResult, total: number): string {
  const lines = [`kept ${result.kept.length} of ${total} responses`];
  for (const [key, count] of Object.entries(result.bucketSizes)) {
    lines.push(`bucket ${JSON.stringify(key)}: ${count} kept`);
  }
  for (const item of result.dropped) {
    lines.push(`dropped ${item.record.id} -> ${item.duplicateOf} (similarity ${item.similarity.toFixed(2)})`);
  }
  return lines.join("\n");
}

export function usage(): string {
  return [
    "Usage: rdedupe responses.jsonl --bucket 3",
    "",
    "Options:",
    "  --bucket <n>       leading normalized tokens used for bucketing (default: 3)",
    "  --threshold <n>    Jaccard similarity threshold from 0 to 1 (default: 0.82)",
    "  --keep <mode>      first or last representative (default: first)",
    "  --json             print kept records and drop report as JSON",
    "  -h, --help         show this help",
  ].join("\n");
}

export function main(argv: string[] = process.argv.slice(2)): number {
  let args: ParsedArgs;
  try {
    args = parseArgs(argv);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
  if (args.help) {
    console.log(usage());
    return 0;
  }

  let content: string;
  try {
    content = readFileSync(args.input, "utf8");
  } catch {
    console.error(`cannot read ${args.input}`);
    return 2;
  }

  let records: ResponseRecord[];
  try {
    records = parseJsonl(content);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }

  let result: DedupeResult;
  try {
    result = dedupeResponses(records, {
      bucket: args.bucket,
      threshold: args.threshold,
      keep: args.keep,
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }

  if (args.json) {
    console.log(JSON.stringify({ kept: result.kept, dropped: result.dropped, bucketSizes: result.bucketSizes }, null, 2));
  } else {
    console.log(formatHuman(result, records.length));
  }
  return 0;
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  process.exitCode = main();
}
