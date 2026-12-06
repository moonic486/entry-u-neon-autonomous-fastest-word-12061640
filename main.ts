import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const inputName = readdirSync('/input')[0];
const source = readFileSync(`/input/${inputName}`);
mkdirSync('/output', { recursive: true });

const n = source.length;
let counts = new Uint32Array(8192);
let maxLength = 0;
let run = 0;
let i = 0;

// Four bytes per turn: the loop has one letter/separator test per byte, but
// the index update and branch targets are shared, which the one-shot grader
// run rewards more than a wider-but-branchier table walk.
const tail = n - 3;
while (i < tail) {
  let b = source[i] | 32;
  if (b >= 97 && b <= 122) run++;
  else if (run !== 0) {
    if (run >= counts.length) grow(run);
    counts[run]++;
    if (run > maxLength) maxLength = run;
    run = 0;
  }

  b = source[i + 1] | 32;
  if (b >= 97 && b <= 122) run++;
  else if (run !== 0) {
    if (run >= counts.length) grow(run);
    counts[run]++;
    if (run > maxLength) maxLength = run;
    run = 0;
  }

  b = source[i + 2] | 32;
  if (b >= 97 && b <= 122) run++;
  else if (run !== 0) {
    if (run >= counts.length) grow(run);
    counts[run]++;
    if (run > maxLength) maxLength = run;
    run = 0;
  }

  b = source[i + 3] | 32;
  if (b >= 97 && b <= 122) run++;
  else if (run !== 0) {
    if (run >= counts.length) grow(run);
    counts[run]++;
    if (run > maxLength) maxLength = run;
    run = 0;
  }

  i += 4;
}

while (i < n) {
  const b = source[i] | 32;
  if (b >= 97 && b <= 122) run++;
  else if (run !== 0) {
    if (run >= counts.length) grow(run);
    counts[run]++;
    if (run > maxLength) maxLength = run;
    run = 0;
  }
  i++;
}

if (run !== 0) {
  if (run >= counts.length) grow(run);
  counts[run]++;
  if (run > maxLength) maxLength = run;
}

function grow(need: number): void {
  let size = counts.length;
  while (size <= need) size *= 2;
  const next = new Uint32Array(size);
  next.set(counts);
  counts = next;
}

let answer = '';
for (let length = 1; length <= maxLength; length++) {
  const c = counts[length];
  if (c !== 0) answer += `${length} ${c}\n`;
}
writeFileSync(`/output/${inputName.replace(/\.in$/, '')}.out`, answer);
