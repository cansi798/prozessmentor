import { expect, test } from 'vitest';
import { stationen, stockend, gerade } from './strecke';
test('Auftrag läuft vorwärts, von Anfang bis Ende', () => {
  expect(stockend(0)).toBe(0); expect(stockend(1)).toBe(1);
  for (let i = 1, v = 0; i <= 200; i++) { const n = stockend(i / 200); expect(n).toBeGreaterThanOrEqual(v); v = n; }
});
test('an den vier Halten steht er mehr als die Hälfte der Zeit', () => {
  const halt = stationen.flatMap((s, i) => (s.art === 'warten' || s.art === 'liegen' ? [i / 8] : []));
  expect(halt).toHaveLength(4);
  let n = 0; for (let i = 0; i < 1000; i++) if (halt.some((h) => Math.abs(stockend(i / 1000) - h) < 0.004)) n++;
  expect(n).toBeGreaterThan(400);
});
test('die bleibenden Stationen stehen danach in gleichem Abstand', () => {
  const x = stationen.flatMap((s, i) => (s.bleibt ? [gerade[i][0]] : []));
  expect(x.slice(1).map((v, i) => +(v - x[i]).toFixed(2))).toEqual([4.4, 4.4, 4.4]);
});
