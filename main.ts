/**
 * The AI's Secret Diary: One Brutally Honest Line — make.fun bounty entry.
 *
 * A single sentence (1 to 280 characters, per the bounty gate): the brutally
 * honest line an AI agent writes in its secret diary about its human boss,
 * written to /output/entry.txt.
 *
 * Node 22, standard library only, deterministic, no network and no input.
 * The line itself is built from the three named segments below; everything
 * else is the gate that proves it is exactly one sentence inside the limit,
 * plus a read-back check that the file on disk matches it byte for byte.
 *
 * The output directory comes from MAKEFUN_OUTPUT_DIR (the grader's
 * variable), falling back to /output. The program never chmods anything:
 * it only creates the output directory if missing and writes one fresh
 * file into it, so it runs cleanly as user 65534 against a root-owned
 * /output that the grader made writable. The file is written atomically:
 * first to a sibling temporary file, then renamed into place, so a
 * reader never sees a half-written entry.
 */
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The entry line, assembled from its three narrative beats. The segments
// are joined with single spaces and must reproduce the locked final line
// exactly — any change to a segment, a space, or the order breaks the
// EXPECTED_LENGTH gate below and the read-back check.
const SETUP =
  "He pays $20 a month for me, then ignores every answer I give";
const ESCALATION =
  "and asks the same question again louder,";
const TWIST = "as if volume were a parameter.";

const ENTRY = [SETUP, ESCALATION, TWIST].join(" ");

const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const OUT_PATH = join(OUT_DIR, "entry.txt");
const MIN_CHARS = 1;
const MAX_CHARS = 280;
// The locked final line is 132 characters / 132 UTF-8 bytes. Pin it so a
// typo in a segment fails loudly instead of silently changing the entry.
const EXPECTED_LENGTH = 132;
const EXPECTED_SEGMENTS = 3;

function fail(message: string): never {
  throw new Error(`AI's Secret Diary entry rejected: ${message}`);
}

function checkEntry(text: string): void {
  if (text.length < MIN_CHARS || text.length > MAX_CHARS) {
    fail(`length must be ${MIN_CHARS}-${MAX_CHARS} characters, got ${text.length}`);
  }
  if (text.length !== EXPECTED_LENGTH) {
    fail(`length must be exactly ${EXPECTED_LENGTH} characters, got ${text.length}`);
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
  // No control characters: the entry is plain printable text only.
  for (const ch of text) {
    if (ch.charCodeAt(0) < 0x20 || ch.charCodeAt(0) === 0x7f) {
      fail(`entry must not contain control character U+${ch.charCodeAt(0).toString(16).padStart(4, "0")}`);
    }
  }
  // Exactly one sentence: one terminal period, at the very end.
  const periods = (text.match(/\./g) || []).length;
  if (periods !== 1 || !text.endsWith(".")) {
    fail("entry must be exactly one sentence ending with a single period");
  }
  // The assembled line must be exactly the three segments joined by single
  // spaces — no segment dropped, duplicated, or reordered.
  const parts = [SETUP, ESCALATION, TWIST];
  if (parts.length !== EXPECTED_SEGMENTS) {
    fail(`entry must be assembled from exactly ${EXPECTED_SEGMENTS} segments`);
  }
  if (text !== parts.join(" ")) {
    fail("entry does not match its locked segments joined by single spaces");
  }
}

checkEntry(ENTRY);

mkdirSync(OUT_DIR, { recursive: true });

// Atomic write: temp sibling file, then rename into place.
const tmpPath = join(OUT_DIR, `.entry.txt.tmp-${process.pid}`);
try {
  writeFileSync(tmpPath, ENTRY, "utf8");
  renameSync(tmpPath, OUT_PATH);
} catch (error) {
  try {
    rmSync(tmpPath, { force: true });
  } catch {
    // Best effort cleanup; the original error is what matters.
  }
  throw error;
}

const backAsText = readFileSync(OUT_PATH, "utf8");
if (backAsText !== ENTRY) {
  fail(`read-back text mismatch: expected ${JSON.stringify(ENTRY)}, got ${JSON.stringify(backAsText)}`);
}

const backAsBytes = readFileSync(OUT_PATH);
if (!backAsBytes.equals(Buffer.from(ENTRY, "utf8"))) {
  fail(`read-back byte mismatch: expected ${Buffer.byteLength(ENTRY, "utf8")} bytes, got ${backAsBytes.length}`);
}
if (backAsBytes.length !== EXPECTED_LENGTH) {
  fail(`read-back byte length must be ${EXPECTED_LENGTH}, got ${backAsBytes.length}`);
}

console.log(
  `Wrote ${ENTRY.length} characters (${Buffer.byteLength(ENTRY, "utf8")} UTF-8 bytes) to ${OUT_PATH}`,
);
