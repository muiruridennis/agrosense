// health/rules/health-stats.ts
//
// PURE maths for "how surprising is this count?". No Nest, no DB.

/**
 * P(X ≥ k): the chance of seeing k or MORE deaths (or sick birds…) in a
 * window when the flock's normal is `mean`, allowing for day-to-day noise.
 *
 * Negative binomial: like a Poisson ("counts of rare events") but with an
 * extra `dispersion` knob for the fact that real farm numbers swing more than
 * pure chance would — heat, weather, how carefully somebody counted.
 *   • dispersion → ∞  : plain Poisson (counts as steady as chance allows)
 *   • dispersion = 4  : day-to-day swing of about ±50% around the mean
 *   • smaller         : noisier, so a given count is LESS surprising
 *
 * Why this and not "× baseline": a fixed multiplier means different things at
 * different sizes. 3 deaths is a shock in a flock that usually loses 0.2 a
 * day and nothing in one that loses 15. The probability scales by itself.
 *
 * Done in log space and summed from k upward, so tiny tails ("1 in a
 * million") stay accurate instead of rounding to zero.
 */
export function negativeBinomialSurvival(
  k: number,
  mean: number,
  dispersion: number,
): number {
  if (k <= 0) return 1;
  if (!(mean > 0)) return 0; // nothing expected, something happened
  if (k > 200_000) return 0;

  const poisson = !Number.isFinite(dispersion) || dispersion > 1e6;
  const ratio = poisson ? 0 : mean / (dispersion + mean);

  // log P(X = x), built up from x = 0
  let logP = poisson ? -mean : dispersion * Math.log(dispersion / (dispersion + mean));
  const step = (x: number): number =>
    poisson
      ? Math.log(mean) - Math.log(x + 1)
      : Math.log((x + dispersion) / (x + 1)) + Math.log(ratio);

  for (let x = 0; x < k; x++) logP += step(x);

  // sum P(X = x) for x ≥ k, until the terms are negligible
  let term = Math.exp(logP);
  let sum = term;
  for (let x = k; x < k + 200_000; x++) {
    logP += step(x);
    term = Math.exp(logP);
    sum += term;
    if (term < sum * 1e-13 && x > mean) break;
  }
  return Math.min(1, sum);
}