# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/TINYIUS/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/TINYIUS/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Entry for the make.fun bounty
[Fastest Bulk IBAN Checksum Validator in Node](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9).

`main.ts` validates one candidate IBAN per input line and writes
`<CC> VALID` / `<CC> INVALID` (or `XX INVALID` when fewer than two
leading ASCII letters) per line, in order. Spaces are stripped and
letters upper-cased; a line is valid when it is 15-34 characters,
matches `/^[A-Z]{2}\d{2}[A-Z0-9]+$/`, and the rearranged number
(first four characters moved to the end, A-Z read as 10-35) is
1 mod 97. No country list is checked.

## How it is fast

- One pass over the raw input bytes; no per-line strings, no regex,
  no BigInt. Spaces are skipped and `a-z` is upper-cased by clearing
  one bit, which also keeps `[`, `{`, backtick and bytes >= 0x80
  (UTF-8 pieces of non-ASCII letters) outside the letter range.
- The checksum never rearranges anything: the remainder accumulates
  only the characters from position 4 on, the first four are kept as
  a six-digit number, and one multiply by 10^6 folds them back at
  the end of the line.
- Reduction mod 97 is deferred until the remainder nears the exact
  integer limit of a double (9e14 before a digit step, 9e13 before
  a letter step), so most characters cost one multiply-add.
- Answers are written byte by byte into one preallocated buffer and
  flushed with a single `writeFileSync`.
