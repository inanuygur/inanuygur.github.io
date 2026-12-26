// Compares the browser version (src/lib/voting.ts) with the Python results. Run: node scripts/voting-sim/check-lib.mjs
import { readFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Efficiency, designs, simulate } from '../../src/lib/voting.ts';

const read = (f) => JSON.parse(readFileSync(new URL(`results/${f}.json`, import.meta.url), 'utf8'));
const base = { candidates: 10, quality: 1, tactical: 0.5, panelNoise: 0.5, panelShared: 0, captured: 0 };
const cases = [
  ['single', 'temel', {}], ['single', 'kalite onemsiz', { quality: 0 }], ['single', 'taktik yok', { tactical: 0 }], ['single', 'herkes taktik', { tactical: 1 }],
  ['single', '5 aday', { candidates: 5 }], ['single', '15 aday', { candidates: 15 }], ['single', 'panel halktan daha yanli', { panelNoise: 1, panelShared: 0.7 }],
  ['single', 'panel %40 ele gecmis', { captured: 10 }], ['single', 'panel %60 ele gecmis', { captured: 15 }],
  ['single_ek', 'panel=halk (ayni bilgi, ayni medya hatasi)', { panelNoise: 1, panelShared: 0.3 }], ['single_ek', 'b=0.25', { quality: 0.25 }], ['single_ek', 'b=0 15 aday', { quality: 0, candidates: 15 }],
];
const keys = { plurality: '-|tek oy', condorcet: '-|Condorcet', staged: '-|eleme+Condorcet', panelPlurality: 'panel|tek oy', panelStaged: 'panel|eleme+Condorcet', panelOnly: 'panel|karari panel verir' };

if (isMainThread) {
  let bad = 0;
  const run = (i) => new Promise((done, fail) => new Worker(new URL(import.meta.url), { workerData: i }).once('message', done).once('error', fail));
  const rows = [];
  for (let i = 0; i < cases.length; i += 6) rows.push(...await Promise.all(cases.slice(i, i + 6).map((_, k) => run(i + k))));
  for (const [i, row] of rows.entries()) {
    const python = read(cases[i][0])[cases[i][1]];
    const line = row.map(({ name, value, error }) => {
      const runs = python[keys[name]].map((r) => 100 * r[0]);
      const mean = runs.reduce((a, b) => a + b) / runs.length;
      const se = Math.sqrt(runs.reduce((a, r) => a + (r - mean) ** 2, 0) / (runs.length - 1) / runs.length);
      const z = (value - mean) / Math.hypot(se, error, 0.02);
      if (Math.abs(z) > 3.5) bad++;
      return `${value.toFixed(1)}/${mean.toFixed(1)}${Math.abs(z) > 3.5 ? '!' : ''}`;
    });
    console.log(cases[i][1].padEnd(44), line.join('  '));
  }
  console.log(bad ? `${bad} mismatches` : 'all within 3.5 standard errors');
  process.exitCode = bad ? 1 : 0;
} else {
  const total = new Efficiency();
  for (let s = 0; s < 5000; s++) total.add(simulate({ ...base, ...cases[workerData][2] }, 7919 * s + 13));
  parentPort.postMessage(designs.map((name) => ({ name, ...total.of(name) })));
}
