// Fastest Bulk IBAN Checksum Validator.
//
// One pass over the raw input bytes. Spaces are skipped and a-z is
// upper-cased on the fly, so no per-line strings are ever built.
// Bytes >= 0x80 (UTF-8 pieces of letters outside A-Z) never fall in
// the digit/letter ranges below, which is exactly how the brief
// treats such letters: they break the pattern and are never one of
// the two leading ASCII letters.
//
// The checksum moves the first four characters to the end. Instead
// of rearranging anything, the running remainder accumulates only
// the characters from position 4 on, while the first four are kept
// as one small number (two letters expand to four digits, plus the
// two check digits: six digits in all). At the end of a line the
// moved block is folded back with a single multiply by 10^6.
//
// The remainder is reduced mod 97 only when it grows too large
// for the next step: a digit step (x10 + 9) is exact below 9e14
// and a letter step (x100 + 35) below 9e13, both far under 2^53,
// so every intermediate value is an exact integer.

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const files = readdirSync(inDir);
const name = files.find((f) => f.endsWith('.in')) || files[0];
const data = readFileSync(inDir + '/' + name);

// An answer is at most 11 bytes ("CC INVALID\n") and every input
// line holds at least its LF, so this can never overflow.
const out = Buffer.allocUnsafe(11 * (data.length + 1));
const VALID = [86, 65, 76, 73, 68, 10]; // "VALID\n"
const INVALID = [73, 78, 86, 65, 76, 73, 68, 10]; // "INVALID\n"
let o = 0;

// Per-line state, reset at every LF.
let n = 0; // non-space characters seen
let c0 = 0; // upper-cased first character (byte value)
let c1 = 0; // upper-cased second character
let ok = 1; // still matches /^[A-Z]{2}\d{2}[A-Z0-9]+$/
let head = 0; // first four characters, letters expanded to 10-35
let r = 0; // running number from position 4 on, reduced lazily

function answer() {
  const cc =
    c0 >= 65 && c0 <= 90 && c1 >= 65 && c1 <= 90;
  out[o++] = cc ? c0 : 88; // 'X'
  out[o++] = cc ? c1 : 88;
  out[o++] = 32; // ' '
  const valid =
    ok === 1 &&
    n >= 15 &&
    n <= 34 &&
    ((r % 97) * 1000000 + head) % 97 === 1;
  const word = valid ? VALID : INVALID;
  for (let i = 0; i < word.length; i++) out[o++] = word[i];
  n = 0;
  c0 = 0;
  c1 = 0;
  ok = 1;
  head = 0;
  r = 0;
}

for (let i = 0; i < data.length; i++) {
  const b = data[i];
  if (b === 10) {
    answer(); // LF: one answer per line, empty lines included
    continue;
  }
  if (b === 32) continue; // spaces are stripped wherever they sit

  const pos = n++;
  const d = b - 48; // 0-9 for digits
  if (d >= 0 && d <= 9) {
    if (pos < 2) {
      ok = 0; // a digit among the two leading letters
      if (pos === 0) c0 = b;
      else c1 = b;
      head = head * 10 + d;
    } else if (pos < 4) {
      head = head * 10 + d; // check digits
    } else {
      if (r >= 9e14) r %= 97;
      r = r * 10 + d;
    }
    continue;
  }

  // Clearing bit 5 upper-cases a-z and leaves A-Z alone; every
  // other byte lands outside 65-90 ('[' and '{' both become 91,
  // '`' and '@' become 64, bytes >= 0x80 stay >= 0x80).
  const u = b & 223;
  const v = u - 55; // A=10 .. Z=35
  if (v >= 10 && v <= 35) {
    if (pos < 2) {
      if (pos === 0) c0 = u;
      else c1 = u;
      head = head * 100 + v;
    } else if (pos < 4) {
      ok = 0; // a letter in the check digits
      head = head * 100 + v;
    } else {
      if (r >= 9e13) r %= 97;
      r = r * 100 + v;
    }
  } else {
    ok = 0; // punctuation or a letter outside A-Z
    if (pos === 0) c0 = u;
    else if (pos === 1) c1 = u;
  }
}
// The brief's lines all end with LF; answer a trailing partial
// line too, should one ever appear.
if (data.length > 0 && data[data.length - 1] !== 10) answer();

writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out.subarray(0, o));
