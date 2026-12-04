// Find the 10 most frequent lines in a large text, as fast as Node can do it.
//
// The cost here is memory traffic, not comparisons: a 7.4 MB input is scanned
// once as bytes, and every line is hashed from the raw buffer without ever
// building a string. Only the lines that survive into the top 10 are decoded.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const IN = process.env.IN_DIR ?? '/input';
const OUT = process.env.OUT_DIR ?? '/output';

// A line's identity is its byte range in the buffer. Counting by range keeps
// the hot loop free of allocations.
type Entry = { hash: number; start: number; end: number; count: number };

function fnv1a(buf: Buffer, start: number, end: number): number {
  let h = 0x811c9dc5;
  for (let i = start; i < end; i += 1) {
    h ^= buf[i];
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function byteCompare(buf: Buffer, aStart: number, aEnd: number, bStart: number, bEnd: number): number {
  const aLen = aEnd - aStart;
  const bLen = bEnd - bStart;
  const n = aLen < bLen ? aLen : bLen;
  for (let i = 0; i < n; i += 1) {
    const d = buf[aStart + i] - buf[bStart + i];
    if (d !== 0) return d;
  }
  return aLen - bLen;
}

function solve(buf: Buffer): string {
  const len = buf.length;

  // Open addressing table. Capacity is a power of two above twice the number of
  // lines we can possibly see, so the probe chain stays short.
  let capacity = 1 << 12;
  while (capacity < (len >> 2) + 1024) capacity <<= 1;
  const mask = capacity - 1;

  const hashes = new Uint32Array(capacity);
  const starts = new Int32Array(capacity);
  const ends = new Int32Array(capacity);
  const counts = new Uint32Array(capacity);
  const used = new Uint8Array(capacity);

  let lineStart = 0;
  let distinct = 0;

  for (let i = 0; i <= len; i += 1) {
    // A line ends at LF, or at the end of the buffer.
    if (i !== len && buf[i] !== 10) continue;
    const lineEnd = i;
    if (lineEnd > lineStart) {
      const h = fnv1a(buf, lineStart, lineEnd);
      let slot = h & mask;
      for (;;) {
        if (used[slot] === 0) {
          used[slot] = 1;
          hashes[slot] = h;
          starts[slot] = lineStart;
          ends[slot] = lineEnd;
          counts[slot] = 1;
          distinct += 1;
          break;
        }
        if (
          hashes[slot] === h &&
          ends[slot] - starts[slot] === lineEnd - lineStart &&
          byteCompare(buf, starts[slot], ends[slot], lineStart, lineEnd) === 0
        ) {
          counts[slot] += 1;
          break;
        }
        slot = (slot + 1) & mask;
      }
    }
    lineStart = i + 1;
  }

  // Collect the occupied slots, then keep the best ten. A partial selection is
  // enough: the table is small next to the input.
  const idx: number[] = [];
  for (let s = 0; s < capacity; s += 1) if (used[s] === 1) idx.push(s);

  idx.sort((a, b) => {
    if (counts[b] !== counts[a]) return counts[b] - counts[a];
    return byteCompare(buf, starts[a], ends[a], starts[b], ends[b]);
  });

  const out: string[] = [];
  const n = idx.length < 10 ? idx.length : 10;
  for (let i = 0; i < n; i += 1) {
    const s = idx[i];
    out.push(counts[s] + ' ' + buf.toString('utf8', starts[s], ends[s]));
  }
  return out.length ? out.join('\n') + '\n' : '';
}

// Every .in file in /input is a case; each answer goes to /output under the
// same id.
const files = readdirSync(IN).filter((f) => f.endsWith('.in'));
for (const f of files) {
  const buf = readFileSync(IN + '/' + f);
  const answer = solve(buf);
  writeFileSync(OUT + '/' + f.slice(0, -3) + '.out', answer);
}
