import test from 'node:test';
import assert from 'node:assert/strict';
import { solve } from './solve.mjs';

const buf = (s) => Buffer.from(s, 'utf8');

test('counts lines and sorts by count descending', () => {
  assert.equal(solve(buf('apple\nbanana\napple\ncherry\nbanana\napple\n')),
    '3 apple\n2 banana\n1 cherry\n');
});

test('a trailing LF does not add an empty line', () => {
  assert.equal(solve(buf('a\nb\n')), solve(buf('a\nb')));
  assert.equal(solve(buf('a\nb\n')), '1 a\n1 b\n');
});

test('empty lines are ignored', () => {
  assert.equal(solve(buf('a\n\n\nb\n\n')), '1 a\n1 b\n');
});

test('CR is part of the line, not a separator', () => {
  const r = solve(buf('done\r\ndone\n'));
  // "done\r" and "done" are two distinct lines, tie broken by byte order:
  // "done" is a prefix of "done\r", so it sorts first.
  assert.equal(r, '1 done\n1 done\r\n');
});

test('comparison is byte-exact and case sensitive', () => {
  assert.equal(solve(buf('A\na\nA\n')), '2 A\n1 a\n');
  // byte order: ' ' (0x20) < 'x' (0x78), so " x" sorts before "x"
  assert.equal(solve(buf(' x\nx\n')), '1  x\n1 x\n');
});

test('ties break on byte order, prefix before extension', () => {
  assert.equal(solve(buf('b\na\nc\n')), '1 a\n1 b\n1 c\n');
  assert.equal(solve(buf('ab\na\n')), '1 a\n1 ab\n');
});

test('keeps at most ten lines', () => {
  const input = Array.from({ length: 15 }, (_, i) => String.fromCharCode(97 + i) + '\n').join('');
  const out = solve(buf(input)).trimEnd().split('\n');
  assert.equal(out.length, 10);
  assert.equal(out[0], '1 a');
  assert.equal(out[9], '1 j');
});

test('empty input yields empty output', () => {
  assert.equal(solve(buf('')), '');
  assert.equal(solve(buf('\n\n')), '');
});

test('handles many distinct lines beyond initial table capacity', () => {
  // 5000 distinct lines forces table growth; every line appears once, so the
  // first ten by byte order must be 0,1,10,100,1000,1001,... (lexicographic).
  const lines = Array.from({ length: 5000 }, (_, i) => String(i));
  const out = solve(buf(lines.join('\n') + '\n')).trimEnd().split('\n');
  assert.equal(out.length, 10);
  assert.equal(out[0], '1 0');
  assert.equal(out.every((l) => l.startsWith('1 ')), true);
});

test('counts are correct under hash collisions and repeated lines', () => {
  const line = 'the quick brown fox jumps over the lazy dog';
  const input = Array(1000).fill(line).join('\n') + '\nother\n';
  assert.equal(solve(buf(input)), `1000 ${line}\n1 other\n`);
});
