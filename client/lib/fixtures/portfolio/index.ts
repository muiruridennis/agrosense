// lib/fixtures/portfolio/index.ts
//
// Central registry of portfolio fixtures. Components and Storybook stories
// import from here, never from the individual fixture files, so a rename or
// move touches one place.
//
// Each entry carries a `description` explaining what state it exercises.
// That description is what a dev-tools picker shows when listing fixtures,
// and what a Storybook story's title should match.

import type { PortfolioResponse } from "@/types/portfolio";

import { degradedCurrent } from "./degraded-current";
import { goldenPath } from "./golden-path";

export { degradedCurrent, goldenPath };

/**
 * All portfolio fixtures, keyed by a stable identifier.
 *
 * The key is what a dev-tools picker or URL parameter uses to select a
 * fixture. Do not rename keys casually — they may be referenced in tests,
 * documentation, or shared links.
 */
export const portfolioFixtures = {
  "degraded-current": {
    description:
      "Current dev data. Zero production, costs not recorded, one never-logged flock. " +
      "The hardest states to render — if a component works here, it works.",
    data: degradedCurrent,
  },
  "golden-path": {
    description:
      "Fully populated: 14 days of approved egg records, costed feed, " +
      "profit computed, change percentages real. Every panel shows data.",
    data: goldenPath,
  },
} satisfies Record<string, { description: string; data: PortfolioResponse }>;

/** Type of a fixture key, derived from the registry above. */
export type PortfolioFixtureKey = keyof typeof portfolioFixtures;

/** Ordered list of keys, so pickers render deterministically. */
export const portfolioFixtureKeys: PortfolioFixtureKey[] = [
  "degraded-current",
  "golden-path",
];

/** Look up a fixture by key. Returns undefined for unknown keys. */
export function getPortfolioFixture(
  key: string,
): PortfolioResponse | undefined {
  return (portfolioFixtures as Record<string, { data: PortfolioResponse }>)[key]
    ?.data;
}