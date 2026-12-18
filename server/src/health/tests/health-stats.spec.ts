import { negativeBinomialSurvival as sf } from '../rules/health-stats';

const POISSON = Infinity;
const close = (a: number, b: number, tol = 1e-3) => Math.abs(a - b) <= tol;

describe('negativeBinomialSurvival — chance of k or more by luck', () => {
  it('matches known Poisson values (usual 1 a day)', () => {
    expect(close(sf(1, 1, POISSON), 1 - Math.exp(-1))).toBe(true); // 0.6321
    expect(close(sf(3, 1, POISSON), 0.0803)).toBe(true);
  });

  it('matches hand-worked negative-binomial values (usual 1, dispersion 4)', () => {
    expect(close(sf(3, 1, 4), 0.0989)).toBe(true);
    expect(close(sf(6, 1, 4), 0.00307, 1e-4)).toBe(true);
  });

  it('is certain for zero, impossible when nothing was expected', () => {
    expect(sf(0, 5, 4)).toBe(1);
    expect(sf(2, 0, 4)).toBe(0);
  });

  it('falls as the count rises, and rises as the usual rises', () => {
    expect(sf(8, 1, 4) < sf(5, 1, 4)).toBe(true);
    expect(sf(8, 3, 4) > sf(8, 1, 4)).toBe(true);
  });

  it('noise makes a count LESS surprising: lower dispersion → bigger chance', () => {
    expect(sf(8, 1, 2) > sf(8, 1, 4)).toBe(true);
    expect(sf(8, 1, 4) > sf(8, 1, POISSON)).toBe(true);
  });

  it('keeps tiny tails accurate instead of rounding to zero', () => {
    const tiny = sf(40, 1, POISSON);
    expect(tiny > 0 && tiny < 1e-30).toBe(true);
  });

  it('stays sane for large flocks (usual 15 a day)', () => {
    const middle = sf(15, 15, 4);
    expect(middle > 0.3 && middle < 0.7).toBe(true); // "about usual" is ~even odds
    expect(sf(60, 15, 4) < 0.001).toBe(true);
  });
});