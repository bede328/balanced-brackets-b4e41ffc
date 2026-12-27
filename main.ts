// Balanced brackets checker.
//
// Reads the single /input/<id>.in file (MAKEFUN_INPUT_DIR overrides the
// directory) and writes /output/<id>.out with one lowercase true/false
// verdict per input line.
//
// The scan is byte-level on purpose: the six bracket characters and LF are
// ASCII, and no byte of a multi-byte UTF-8 sequence, a BOM, or a NUL can
// equal any of them, so every other character is ignored exactly as the
// brief requires. A line ends only at LF (0x0A); other separators such as
// VT, FF, U+0085, U+2028 and U+2029 stay part of their line because their
// bytes never match LF. The stack is a plain array, so nesting depth is
// bounded only by the input size, never by the call stack.
import { readdirSync, readFileSync, writeFileSync, chmodSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function verdicts(data: Buffer): string {
  const out: string[] = [];
  // Expected closing byte for each bracket currently open on this line,
  // in a typed array that doubles when a nest outgrows it: the deepest
  // nest the brief allows is 10,800, well past a fixed small buffer.
  let stack = new Uint8Array(1024);
  let depth = 0;
  let bad = false;

  const open = (closer: number): void => {
    if (depth === stack.length) {
      const grown = new Uint8Array(stack.length * 2);
      grown.set(stack);
      stack = grown;
    }
    stack[depth++] = closer;
  };

  for (let i = 0; i < data.length; i++) {
    const b = data[i];
    if (b === 10) {
      // LF: end of line. Balanced iff nothing mismatched and nothing is
      // left open (an empty or bracket-free line is balanced).
      out.push(!bad && depth === 0 ? "true" : "false");
      depth = 0;
      bad = false;
    } else if (bad) {
      // This line is already unbalanced; only its LF still matters.
      continue;
    } else if (b === 40) {
      open(41); // ( expects )
    } else if (b === 91) {
      open(93); // [ expects ]
    } else if (b === 123) {
      open(125); // { expects }
    } else if (b === 41 || b === 93 || b === 125) {
      if (depth === 0 || stack[depth - 1] !== b) {
        bad = true;
      } else {
        depth--;
      }
    }
    // Every other byte is ignored.
  }

  // The brief guarantees a trailing LF, so this only fires on a final
  // unterminated line; answering it beats dropping it.
  if (data.length > 0 && data[data.length - 1] !== 10) {
    out.push(!bad && depth === 0 ? "true" : "false");
  }

  return out.length === 0 ? "" : out.join("\n") + "\n";
}

for (const name of readdirSync(inputDir).sort()) {
  if (!name.endsWith(".in")) continue;
  const answer = verdicts(readFileSync(join(inputDir, name)));
  const target = join(outputDir, name.slice(0, -3) + ".out");
  writeFileSync(target, answer);
  chmodSync(target, 0o644);
}
