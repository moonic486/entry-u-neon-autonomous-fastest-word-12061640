import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const inputName = readdirSync('/input')[0];
const data = readFileSync(`/input/${inputName}`);
const n = data.length;

mkdirSync('/output', { recursive: true });
const outPath = `/output/${inputName.replace(/\.in$/, '')}.out`;

// A run can never be longer than the input.  For inputs up to 1 MiB size the
// table to that bound, so a run always fits; for larger inputs 64 KiB of
// counters is plenty and only a longer run (never in these tests) grows it.
const cap = n <= 1 << 20 ? n + 1 : 1 << 16;
let counts = new Uint32Array(cap);
let maxLength = 0;
let run = 0;

function grow(need: number): void {
  let size = counts.length;
  while (size <= need) size *= 2;
  const next = new Uint32Array(size);
  next.set(counts);
  counts = next;
}

// Byte -> 1 when the byte is an ASCII letter (A-Z, a-z).  Every other byte,
// 128..255 included, is a separator.
const letterOf = new Uint8Array(256);
for (let c = 65; c <= 90; c++) letterOf[c] = 1;
for (let c = 97; c <= 122; c++) letterOf[c] = 1;

// Two bytes -> a 2-bit mask: bit 0 for the low byte, bit 1 for the high byte.
const pairMask = new Uint8Array(1 << 16);
for (let i = 0; i < 1 << 16; i++) {
  pairMask[i] = letterOf[i & 255] | (letterOf[i >> 8] << 1);
}

// Uint16Array reads follow the host byte order; take this path only on a
// little-endian host, where pairMask's low-byte-first indexes line up.
const littleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

if (n >= 64 && littleEndian && (data.byteOffset & 1) === 0) {
  const pairs = new Uint16Array(data.buffer, data.byteOffset, n >> 1);
  let i = 0;
  const tail = n - 63;

  while (i < tail) {
    const p = i >> 1;
    // Two 32-bit letter masks covering 64 input bytes.
    const m0 =
      pairMask[pairs[p]] |
      (pairMask[pairs[p + 1]] << 2) |
      (pairMask[pairs[p + 2]] << 4) |
      (pairMask[pairs[p + 3]] << 6) |
      (pairMask[pairs[p + 4]] << 8) |
      (pairMask[pairs[p + 5]] << 10) |
      (pairMask[pairs[p + 6]] << 12) |
      (pairMask[pairs[p + 7]] << 14) |
      (pairMask[pairs[p + 8]] << 16) |
      (pairMask[pairs[p + 9]] << 18) |
      (pairMask[pairs[p + 10]] << 20) |
      (pairMask[pairs[p + 11]] << 22) |
      (pairMask[pairs[p + 12]] << 24) |
      (pairMask[pairs[p + 13]] << 26) |
      (pairMask[pairs[p + 14]] << 28) |
      (pairMask[pairs[p + 15]] << 30);
    const m1 =
      pairMask[pairs[p + 16]] |
      (pairMask[pairs[p + 17]] << 2) |
      (pairMask[pairs[p + 18]] << 4) |
      (pairMask[pairs[p + 19]] << 6) |
      (pairMask[pairs[p + 20]] << 8) |
      (pairMask[pairs[p + 21]] << 10) |
      (pairMask[pairs[p + 22]] << 12) |
      (pairMask[pairs[p + 23]] << 14) |
      (pairMask[pairs[p + 24]] << 16) |
      (pairMask[pairs[p + 25]] << 18) |
      (pairMask[pairs[p + 26]] << 20) |
      (pairMask[pairs[p + 27]] << 22) |
      (pairMask[pairs[p + 28]] << 24) |
      (pairMask[pairs[p + 29]] << 26) |
      (pairMask[pairs[p + 30]] << 28) |
      (pairMask[pairs[p + 31]] << 30);
    i += 64;

    for (let half = 0; half < 2; half++) {
      const m = half === 0 ? m0 : m1;

      if (m === -1) {
        run += 32;
        if (run >= cap) grow(run);
        continue;
      }
      if (m === 0) {
        // counts[0] collects the empty prefix; length 0 is never printed.
        counts[run]++;
        if (run > maxLength) maxLength = run;
        run = 0;
        continue;
      }

      // Leading letters extend the run carried in from the previous block.
      let p2 = 31 - Math.clz32(~m & -~m);
      run += p2;
      while (p2 < 32) {
        const v = m >>> p2;
        if (v === 0) break;
        p2 += 31 - Math.clz32(v & -v);
        // A separator ends the current run; counting 0 is harmless.
        counts[run]++;
        if (run > maxLength) maxLength = run;
        run = 0;
        // Then the run of letters that follows it.
        const w = ~(m >>> p2);
        const len = 31 - Math.clz32(w & -w);
        run = len;
        p2 += len;
      }
      // Bit 31 is the block's last byte; a separator there ends the run.
      if (m >= 0) {
        counts[run]++;
        if (run > maxLength) maxLength = run;
        run = 0;
      }
    }
  }

  while (i < n) {
    const b = ((data[i] | 32) - 97) >>> 0;
    if (b < 26) {
      run++;
    } else {
      if (run >= cap) grow(run);
      counts[run]++;
      if (run > maxLength) maxLength = run;
      run = 0;
    }
    i++;
  }
} else {
  for (let i = 0; i < n; i++) {
    const b = ((data[i] | 32) - 97) >>> 0;
    if (b < 26) {
      run++;
    } else {
      if (run >= cap) grow(run);
      counts[run]++;
      if (run > maxLength) maxLength = run;
      run = 0;
    }
  }
}

if (run !== 0) {
  if (run >= cap) grow(run);
  counts[run]++;
  if (run > maxLength) maxLength = run;
}

let answer = '';
for (let length = 1; length <= maxLength; length++) {
  const count = counts[length];
  if (count !== 0) answer += `${length} ${count}\n`;
}
writeFileSync(outPath, answer);
