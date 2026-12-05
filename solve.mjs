// Find the 10 most frequent lines in a large text, byte-exact and fast.
//
// The cost here is memory traffic, not comparisons: the input is scanned once
// as bytes, and every line is hashed from the raw buffer without ever building
// a string. Only the lines that survive into the top 10 are decoded.

export function solve(buf) {
  const len = buf.length;

  // Open addressing table, sized above twice the number of possible lines so
  // the probe chain stays short. Kept identical to the original main.ts.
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

  const idx = [];
  for (let s = 0; s < capacity; s += 1) if (used[s] === 1) idx.push(s);

  idx.sort((a, b) => {
    if (counts[b] !== counts[a]) return counts[b] - counts[a];
    return byteCompare(buf, starts[a], ends[a], starts[b], ends[b]);
  });

  const out = [];
  const n = idx.length < 10 ? idx.length : 10;
  for (let i = 0; i < n; i += 1) {
    const s = idx[i];
    out.push(counts[s] + ' ' + buf.toString('utf8', starts[s], ends[s]));
  }
  return out.length ? out.join('\n') + '\n' : '';
}

function fnv1a(buf, start, end) {
  let h = 0x811c9dc5;
  for (let i = start; i < end; i += 1) {
    h ^= buf[i];
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function byteCompare(buf, aStart, aEnd, bStart, bEnd) {
  const aLen = aEnd - aStart;
  const bLen = bEnd - bStart;
  const n = aLen < bLen ? aLen : bLen;
  for (let i = 0; i < n; i += 1) {
    const d = buf[aStart + i] - buf[bStart + i];
    if (d !== 0) return d;
  }
  return aLen - bLen;
}
