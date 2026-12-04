# fastest-top-10-lines

Finds the ten most frequent lines in a large text, as fast as Node 22 can do it.

The program reads every `<id>.in` file under `/input` and writes `<id>.out`
under `/output`. Each answer line is `count line`, sorted by count descending,
then by the line's bytes ascending.

## Why it is fast

The cost of this task is memory traffic, not comparisons. Two choices carry it:

1. **A line is never turned into a string until it wins.** The whole input is
   read as one `Buffer` and scanned as bytes. Each line is identified by its
   `[start, end)` range in that buffer, so the hot loop allocates nothing.
2. **Counting is one open-addressed table keyed by a 32-bit FNV-1a hash.** No
   `Map`, no string keys, no per-line object. Collisions are resolved by
   comparing the raw bytes, so correctness never depends on the hash.

Only the ten surviving lines are decoded to UTF-8, which is what keeps a 7 MB
input inside a few milliseconds.

## Rules it follows exactly

- Lines split on LF; a trailing LF does not add an empty line.
- Empty lines are ignored and never counted.
- `\r` is part of the line: `done` and `done\r` are two different lines.
- Comparison is byte-for-byte: case sensitive, no trimming.
- Ties break on byte order, and a prefix sorts before its extension.

## Run it

```sh
IN_DIR=./input OUT_DIR=./output node --experimental-strip-types main.ts
```

Under the grader the paths are `/input` and `/output`, which are the defaults.

## Verified against

All four published examples, byte for byte, including the one with `\r` and the
4.6 MB practice file.
