// lib/dashboard/types.ts

export type FlockType = "broilers" | "layers";
export type Status = "healthy" | "attention" | "critical";
export type Trend = "up" | "down" | "stable";

export interface Farm {
  id: string;
  name: string;
  birds: number;
  score: number;
  status: Status;
  trend: Trend;
  /** deterministic seed used to generate this farm's mock trend charts */
  seed: number;
}

export interface Flock {
  id: string;
  name: string;
  type: FlockType;
  birds: number;
  /** day of the current cycle (day of age for broilers, day of lay for layers) */
  day: number;
  status: Status;
  /** broilers only — % deviation from the breed weight benchmark at this day */
  weightVsBenchmark?: number;
  /** layers only — hen-day production % */
  hdp?: number;
  mortality: number;
  fcr: number;
  fcrTarget: number;
}

export interface Task {
  id: string | number;
  label: string;
  due: string;
}

export interface TrendPoint {
  day: string;
  value: number;
  benchmark: number;
}

export type DashboardScope = "portfolio" | string; // "portfolio" or a farmId