import { readFileSync, writeFileSync, readdirSync } from "node:fs";

function squeeze(b: Buffer): Buffer {
  // Sample the head: whitespace-heavy input favours span copying,
  // ordinary text favours a single in-place byte pass.
  const sample = Math.min(b.length, 32768);
  let ws = 0;
  for (let i = 0; i < sample; i++) if (b[i] === 32 || b[i] === 9) ws++;
  if (sample > 4096 && ws * 2 > sample) {
    const out = Buffer.allocUnsafe(b.length);
    let w = 0, i = 0, start = 1, pend = 0;
    const n = b.length;
    while (i < n) {
      const c = b[i];
      if (c === 32 || c === 9) {
        if (!start) pend = 1;
        i++;
        while (i < n && (b[i] === 32 || b[i] === 9)) i++;
      } else if (c === 10) {
        out[w++] = 10; i++; start = 1; pend = 0;
      } else {
        if (pend) { out[w++] = 32; pend = 0; }
        let j = i + 1;
        while (j < n) { const d = b[j]; if (d === 32 || d === 9 || d === 10) break; j++; }
        b.copy(out, w, i, j); w += j - i; i = j; start = 0;
      }
    }
    return out.subarray(0, w);
  }
  let w = 0, pend = 0, start = 1;
  const n = b.length;
  for (let i = 0; i < n; i++) {
    const c = b[i];
    if (c === 10) { b[w++] = 10; pend = 0; start = 1; }
    else if (c === 32 || c === 9) { if (!start) pend = 1; }
    else {
      if (pend) { b[w++] = 32; pend = 0; }
      b[w++] = c; start = 0;
    }
  }
  return b.subarray(0, w);
}

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
let name: string | undefined;
try { name = readdirSync(inDir).find((f) => f.endsWith(".in")); } catch {}
if (name) {
  writeFileSync(outDir + "/" + name.slice(0, -3) + ".out", squeeze(readFileSync(inDir + "/" + name)));
} else if (process.argv[2]) {
  process.stdout.write(squeeze(readFileSync(process.argv[2])));
} else {
  process.stdout.write(squeeze(readFileSync(0)));
}
