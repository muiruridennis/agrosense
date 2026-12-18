import { AlertRuleKey } from '../enums/health.enums';
import { DailyPoint, evaluateRules, RuleContext } from '../rules/health-rules';
import { addDays } from '../utils/dates';

/**
 * CALIBRATION GUARD — not proof about real farms.
 *
 * Simulates flocks whose deaths follow chance plus day-to-day swing, then
 * checks the mortality rules stay within a false-alarm budget and still
 * catch real outbreaks. It exists so a future threshold change cannot
 * quietly make the pager noisy (or deaf) without a test going red.
 *
 * The NOISE MODEL IS AN ASSUMPTION (day-to-day swing of roughly ±58%).
 * When shadow mode gives real numbers, replace it and re-derive the budgets.
 * Seeded, so it is deterministic.
 */

// ── seeded random numbers (same generators as tools/mortality-sim.js) ────
function makeRng(seed: number) {
  let s = seed >>> 0;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  const normal = () =>
    Math.sqrt(-2 * Math.log(rnd() || 1e-12)) * Math.cos(2 * Math.PI * rnd());
  const gamma = (k: number): number => {
    const d = k - 1 / 3;
    const c = 1 / Math.sqrt(9 * d);
    for (;;) {
      let x: number;
      let v: number;
      do {
        x = normal();
        v = 1 + c * x;
      } while (v <= 0);
      v = v ** 3;
      const u = rnd();
      if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) {
        return d * v;
      }
    }
  };
  const poisson = (l: number): number => {
    if (l <= 0) return 0;
    if (l > 60) return Math.max(0, Math.round(l + Math.sqrt(l) * normal()));
    const L = Math.exp(-l);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= rnd();
    } while (p > L);
    return k - 1;
  };
  return { draw: (mean: number, noisy: boolean) => poisson(mean * (noisy ? gamma(3) / 3 : 1)) };
}

const START = '2026-01-01';
const ctx = (asOf: string): RuleContext => ({
  flockId: 'f',
  flockType: 'layers',
  placementDate: '2025-01-01',
  asOf,
});

const point = (date: string, deaths: number, pop: number): DailyPoint => ({
  date,
  mortality: deaths,
  culling: 0,
  sick: 0,
  feedKg: pop * 0.12, // constant, so ONLY the mortality rules can fire
  waterLitres: null,
  eggs: null,
  population: pop,
  unreviewed: false,
});

const MORTALITY = [AlertRuleKey.MORTALITY_SPIKE, AlertRuleKey.MORTALITY_TREND];
const firesMortality = (pts: DailyPoint[], asOf: string) =>
  evaluateRules(pts, ctx(asOf)).some((r) => MORTALITY.includes(r.ruleKey));

/** Alert EPISODES per healthy flock-year (a run of consecutive days is one episode). */
function falseAlarmsPerYear(pop: number, dailyRate: number, noisy: boolean, flocks: number, seed: number) {
  const rng = makeRng(seed);
  let episodes = 0;
  for (let f = 0; f < flocks; f++) {
    const pts: DailyPoint[] = [];
    let firing = false;
    for (let d = 0; d < 365; d++) {
      const date = addDays(START, d);
      pts.push(point(date, rng.draw(dailyRate * pop, noisy), pop));
      const fired = firesMortality(pts.slice(-14), date);
      if (fired && !firing) episodes++;
      firing = fired;
    }
  }
  return episodes / flocks;
}

/** % of outbreaks (rate × multiplier for 3 days) flagged by the end of day 3. */
function detectedByDay3(pop: number, dailyRate: number, multiplier: number, runs: number, seed: number) {
  const rng = makeRng(seed);
  let hits = 0;
  for (let r = 0; r < runs; r++) {
    const pts: DailyPoint[] = [];
    for (let d = 0; d < 14; d++) pts.push(point(addDays(START, d), rng.draw(dailyRate * pop, true), pop));
    let caught = false;
    for (let d = 14; d < 17; d++) {
      const date = addDays(START, d);
      pts.push(point(date, rng.draw(dailyRate * multiplier * pop, true), pop));
      if (firesMortality(pts.slice(-14), date)) caught = true;
    }
    if (caught) hits++;
  }
  return (100 * hits) / runs;
}

describe('mortality rule calibration (simulated flocks)', () => {
  // Budgets are measured values (1.5 / 6.2 / 1.4 / 5.9 / 8.2 alerts a year;
  // 70 / 76 / 48 % detected) plus margin for Monte Carlo noise.

  it('a healthy 1,500-bird flock with steady counts raises a handful of alerts a year, not dozens', () => {
    // The v1 rule produced roughly 19–28 a year here.
    expect(falseAlarmsPerYear(1500, 0.001, false, 40, 11) <= 4).toBe(true);
  });

  it('…and stays inside budget when day-to-day counts are noisy', () => {
    expect(falseAlarmsPerYear(1500, 0.001, true, 40, 12) <= 10).toBe(true);
    expect(falseAlarmsPerYear(1500, 0.0003, true, 40, 13) <= 4).toBe(true);
  });

  it('small and very large flocks stay inside the same budget', () => {
    expect(falseAlarmsPerYear(300, 0.001, true, 40, 14) <= 10).toBe(true);
    expect(falseAlarmsPerYear(15000, 0.001, true, 25, 15) <= 12).toBe(true);
  });

  it('still catches a real outbreak within three days, at every size', () => {
    expect(detectedByDay3(1500, 0.0005, 5, 250, 21) >= 55).toBe(true); // 5× usual, mid-size
    expect(detectedByDay3(15000, 0.001, 3, 250, 22) >= 65).toBe(true); // 3× usual, large
    expect(detectedByDay3(300, 0.001, 5, 250, 23) >= 35).toBe(true); // 5× usual, small
  });
});3