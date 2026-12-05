// CLI entry point: every .in file under IN_DIR -> .out file under OUT_DIR.
// The counting algorithm lives in solve.mjs so it can be tested directly.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { solve } from './solve.mjs';

const IN = process.env.IN_DIR ?? '/input';
const OUT = process.env.OUT_DIR ?? '/output';

for (const f of readdirSync(IN).filter((f) => f.endsWith('.in'))) {
  const buf = readFileSync(IN + '/' + f);
  writeFileSync(OUT + '/' + f.slice(0, -3) + '.out', solve(buf));
}
