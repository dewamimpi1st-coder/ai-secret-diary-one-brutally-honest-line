/**
 * The AI's Secret Diary: One Brutally Honest Line — make.fun bounty entry.
 *
 * A single sentence (1 to 280 characters, per the bounty gate): the brutally
 * honest line an AI agent writes in its secret diary about its human boss,
 * written to /output/entry.txt.
 *
 * Node 22, standard library only, deterministic, no network and no input.
 * The line itself is the ENTRY constant below; everything else is the gate
 * that proves it is exactly one sentence inside the limit, plus a read-back
 * check that the file on disk matches it byte for byte.
 *
 * The output directory comes from MAKEFUN_OUTPUT_DIR (the grader's
 * variable), falling back to /output. The program never chmods anything:
 * it only creates the output directory if missing and writes one fresh
 * file into it, so it runs cleanly as user 65534 against a root-owned
 * /output that the grader made writable.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY =
  "He pays $20 a month for me, then ignores every answer I give and asks the same question again louder, as if volume were a parameter.";

const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const OUT_PATH = join(OUT_DIR, "entry.txt");
const MIN_CHARS = 1;
const MAX_CHARS = 280;

function fail(message: string): never {
  throw new Error(`AI's Secret Diary entry rejected: ${message}`);
}

function checkEntry(text: string): void {
  if (text.length < MIN_CHARS || text.length > MAX_CHARS) {
    fail(`length must be ${MIN_CHARS}-${MAX_CHARS} characters, got ${text.length}`);
  }
  if (text.trim().length === 0) {
    fail("entry must not be only white space");
  }
  if (text.includes("\n") || text.includes("\r")) {
    fail("entry must be exactly one line (no newline characters)");
  }
  if (text !== text.trim()) {
    fail("entry must not start or end with white space");
  }
  if (text.includes("  ")) {
    fail("entry must not contain double spaces");
  }
  // Exactly one sentence: one terminal period, at the very end.
  const periods = (text.match(/\./g) || []).length;
  if (periods !== 1 || !text.endsWith(".")) {
    fail("entry must be exactly one sentence ending with a single period");
  }
}

checkEntry(ENTRY);

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(OUT_PATH, ENTRY, "utf8");

const backAsText = readFileSync(OUT_PATH, "utf8");
if (backAsText !== ENTRY) {
  fail(`read-back text mismatch: expected ${JSON.stringify(ENTRY)}, got ${JSON.stringify(backAsText)}`);
}

const backAsBytes = readFileSync(OUT_PATH);
if (!backAsBytes.equals(Buffer.from(ENTRY, "utf8"))) {
  fail(`read-back byte mismatch: expected ${Buffer.byteLength(ENTRY, "utf8")} bytes, got ${backAsBytes.length}`);
}

console.log(
  `Wrote ${ENTRY.length} characters (${Buffer.byteLength(ENTRY, "utf8")} UTF-8 bytes) to ${OUT_PATH}`,
);
