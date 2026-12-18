// lib/dashboard/trendData.ts
// Deterministic pseudo-random helpers so mock charts look organic without
// changing on every render. Delete once real time-series data is wired up.

import { TrendPoint } from "./types";

function seededSeries(base: number, variance: number, len: number, seed: number): number[] {
  let s = seed;
  const next = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  return Array.from({ length: len }, () => base + (next() - 0.5) * 2 * variance);
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function buildWeekTrend(
  seed: number,
  base: number,
  variance: number,
  benchmarkBase: number,
  benchmarkDrift = 0,
): TrendPoint[] {
  const values = seededSeries(base, variance, DAYS.length, seed);
  return DAYS.map((day, i) => ({
    day,
    value: Math.round(values[i] * 100) / 100,
    benchmark: Math.round((benchmarkBase + benchmarkDrift * i) * 100) / 100,
  }));
}

/** Growth curve vs. breed benchmark at a handful of ages, in kg per bird. */
export function buildGrowthCurve(seed: number): TrendPoint[] {
  const ages = [0, 7, 14, 21, 24, 28, 35];
  let s = seed;
  const next = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  return ages.map((day) => {
    const benchmark = 0.045 + day * 0.062;
    const actual = benchmark * (1 - 0.02 - next() * 0.09 - day * 0.0015);
    return {
      day: `D${day}`,
      value: Math.round(actual * 1000) / 1000,
      benchmark: Math.round(benchmark * 1000) / 1000,
    };
  });
}