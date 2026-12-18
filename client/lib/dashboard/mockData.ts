// lib/dashboard/mockData.ts
// Replace each export with a real API/hook call later — shapes are the contract.

import { Farm, Flock, Task } from "./types";

export const FARMS: Farm[] = [
  {
    id: "ridgeview",
    name: "Ridgeview Farm",
    birds: 8200,
    score: 71,
    status: "attention",
    trend: "down",
    seed: 11,
  },
  {
    id: "sunrise",
    name: "Sunrise Farm",
    birds: 12400,
    score: 94,
    status: "healthy",
    trend: "up",
    seed: 23,
  },
  {
    id: "meadowbrook",
    name: "Meadowbrook Farm",
    birds: 15900,
    score: 88,
    status: "healthy",
    trend: "stable",
    seed: 37,
  },
  {
    id: "hillcrest",
    name: "Hillcrest Farm",
    birds: 6100,
    score: 96,
    status: "healthy",
    trend: "up",
    seed: 41,
  },
];

export const FLOCKS_BY_FARM: Record<string, Flock[]> = {
  ridgeview: [
    {
      id: "b004",
      name: "Broiler Batch 004",
      type: "broilers",
      birds: 3800,
      day: 24,
      status: "critical",
      weightVsBenchmark: -9,
      mortality: 0.6,
      fcr: 1.78,
      fcrTarget: 1.62,
    },
    {
      id: "b003",
      name: "Broiler Batch 003",
      type: "broilers",
      birds: 2600,
      day: 38,
      status: "healthy",
      weightVsBenchmark: 1,
      mortality: 0.3,
      fcr: 1.64,
      fcrTarget: 1.62,
    },
    {
      id: "l012",
      name: "Layer Batch 012",
      type: "layers",
      birds: 1800,
      day: 210,
      status: "healthy",
      hdp: 89,
      mortality: 0.2,
      fcr: 2.05,
      fcrTarget: 2.1,
    },
  ],
  sunrise: [
    {
      id: "l001",
      name: "Layer Batch 001",
      type: "layers",
      birds: 6400,
      day: 180,
      status: "healthy",
      hdp: 92,
      mortality: 0.2,
      fcr: 2.02,
      fcrTarget: 2.1,
    },
    {
      id: "l002",
      name: "Layer Batch 002",
      type: "layers",
      birds: 6000,
      day: 95,
      status: "healthy",
      hdp: 90,
      mortality: 0.3,
      fcr: 2.08,
      fcrTarget: 2.1,
    },
  ],
  meadowbrook: [
    {
      id: "b010",
      name: "Broiler Batch 010",
      type: "broilers",
      birds: 8900,
      day: 18,
      status: "healthy",
      weightVsBenchmark: 2,
      mortality: 0.4,
      fcr: 1.55,
      fcrTarget: 1.58,
    },
    {
      id: "b011",
      name: "Broiler Batch 011",
      type: "broilers",
      birds: 7000,
      day: 30,
      status: "attention",
      weightVsBenchmark: -3,
      mortality: 0.5,
      fcr: 1.7,
      fcrTarget: 1.62,
    },
  ],
  hillcrest: [
    {
      id: "l020",
      name: "Layer Batch 020",
      type: "layers",
      birds: 6100,
      day: 140,
      status: "healthy",
      hdp: 94,
      mortality: 0.1,
      fcr: 1.98,
      fcrTarget: 2.1,
    },
  ],
};

export const TASKS_BY_FARM: Record<string, Task[]> = {
  ridgeview: [
    { id: 1, label: "Weigh sample — Broiler Batch 004", due: "Today" },
    { id: 2, label: "Newcastle vaccine — Layer Batch 012", due: "In 3 days" },
  ],
  sunrise: [{ id: 1, label: "IB booster — Layer Batch 002", due: "In 5 days" }],
  meadowbrook: [
    { id: 1, label: "Weigh sample — Broiler Batch 011", due: "Tomorrow" },
  ],
  hillcrest: [],
};

export function getFarm(farmId: string): Farm | undefined {
  return FARMS.find((f) => f.id === farmId);
}

export function getFlocks(farmId: string): Flock[] {
  return FLOCKS_BY_FARM[farmId] ?? [];
}

export function getTasks(farmId: string): Task[] {
  return TASKS_BY_FARM[farmId] ?? [];
}

export function getAllTasks(): Task[] {
  return Object.values(TASKS_BY_FARM).flat();
}

/** The flock the hero insight / diagnostic charts should focus on for a farm. */
export function getFocusFlock(farmId: string): Flock | undefined {
  const flocks = getFlocks(farmId);
  return flocks.find((f) => f.status !== "healthy") ?? flocks[0];
}
