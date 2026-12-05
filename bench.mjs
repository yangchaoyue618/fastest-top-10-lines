// Micro-benchmark for solve(). Generates a deterministic 7 MB input and
// reports wall time plus peak heap. Run with `npm run bench`.
import { solve } from './solve.mjs';

function makeInput() {
  // 7 MB of repeated log-like lines, plus a long tail of unique lines so the
  // open-addressed table has to grow.
  const chunks = [];
  let total = 0;
  let i = 0;
  while (total < 7 * 1024 * 1024) {
    const line = i % 7 === 0
      ? `unique-${i}-${Math.imul(i, 2654435761) >>> 0}`
      : ['GET /api/users 200', 'GET /api/orders 200', 'POST /api/login 401',
         'cache hit', 'cache miss', 'worker ready'][i % 6];
    chunks.push(line);
    total += line.length + 1;
    i += 1;
  }
  return Buffer.from(chunks.join('\n') + '\n');
}

const buf = makeInput();
console.log(`input: ${(buf.length / 1024 / 1024).toFixed(2)} MB`);

// Warm up.
for (let i = 0; i < 3; i += 1) solve(buf);

const runs = 10;
const t0 = performance.now();
for (let i = 0; i < runs; i += 1) solve(buf);
const ms = (performance.now() - t0) / runs;

const out = solve(buf);
console.log(`solve: ${ms.toFixed(2)} ms/run over ${runs} runs`);
console.log(`peak heap: ${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1)} MB`);
console.log('top line:', out.split('\n')[0]);
