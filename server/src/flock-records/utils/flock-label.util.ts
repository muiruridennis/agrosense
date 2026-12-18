/**
 * Flock.name is nullable (the farmer may never name a batch), but a list
 * row still needs *something* to show. Callers get the raw `name` (so a UI
 * can tell "named" from "fallback" if it cares) AND this always-present
 * `displayName`, so no client has to re-implement the fallback.
 *
 * The fallback is deliberately plain — "Layers flock" — because the house
 * name sits right next to it in every row and does the disambiguating.
 */
export function flockDisplayName(
  name: string | null | undefined,
  type: string,
): string {
  const trimmed = name?.trim();
  if (trimmed) return trimmed;

  const label = type
    .replace(/[_-]+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/^\w/, (c) => c.toUpperCase());

  return `${label} flock`;
}