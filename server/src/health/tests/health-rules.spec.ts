import { AlertRuleKey as K, AlertSeverity as S } from '../enums/health.enums';
import {
  DailyPoint,
  evaluateMissingRecords,
  evaluateRules,
  evaluateRulesDetailed,
  RuleContext,
} from '../rules/health-rules';
import { buildAlertContent } from '../rules/health-messages';
import { addDays, daysBetween, todayInTimezone } from '../utils/dates';

const ASOF = '2026-10-28';
const ctx: RuleContext = {
  flockId: 'f1',
  flockType: 'layers',
  placementDate: '2026-01-01',
  asOf: ASOF,
};

/** n days ending ASOF. Defaults: 1,000 birds, 1 death a day, steady feed. Overridable. */
const days = (
  n = 10,
  pop = 1000,
  usualDeaths = 1,
  over: Partial<DailyPoint> = {},
): DailyPoint[] =>
  Array.from({ length: n }, (_, i) => ({
    date: addDays(ASOF, -(n - 1 - i)),
    mortality: usualDeaths,
    culling: 0,
    sick: 0,
    feedKg: pop * 0.12,
    waterLitres: null,
    eggs: null,
    population: pop,
    unreviewed: false,
    ...over,
  }));

type Results = ReturnType<typeof evaluateRules>;
const keys = (r: Results) => r.map((x) => x.ruleKey).sort();
const has = (r: Results, k: K) => keys(r).includes(k);
const get = (r: Results, k: K) => r.find((x) => x.ruleKey === k);

describe('ruleset v2', () => {
  it('raises nothing for a calm flock', () => {
    expect(evaluateRules(days(), ctx)).toEqual([]);
  });

  describe('mortality — "how surprising is this, for THIS flock?"', () => {
    it('3 deaths against a usual 1 a day is within chance; 6 is not; 12 is urgent', () => {
      const three = days();
      three[9].mortality = 3;
      expect(has(evaluateRules(three, ctx), K.MORTALITY_SPIKE)).toBe(false);

      const six = days();
      six[9].mortality = 6;
      expect(get(evaluateRules(six, ctx), K.MORTALITY_SPIKE)?.severity).toBe(S.WARNING);

      const twelve = days();
      twelve[9].mortality = 12;
      expect(get(evaluateRules(twelve, ctx), K.MORTALITY_SPIKE)?.severity).toBe(S.URGENT);
    });

    it('a spotless week: 2 deaths is not enough, 3 is', () => {
      const two = days(10, 1000, 0);
      two[9].mortality = 2;
      expect(has(evaluateRules(two, ctx), K.MORTALITY_SPIKE)).toBe(false);
      const three = days(10, 1000, 0);
      three[9].mortality = 3;
      expect(has(evaluateRules(three, ctx), K.MORTALITY_SPIKE)).toBe(true);
    });

    it('SMALL flock: 2 deaths in 30 birds fires (a fixed floor of 3 could never see this); 1 does not', () => {
      const one = days(10, 30, 0);
      one[9].mortality = 1;
      expect(has(evaluateRules(one, ctx), K.MORTALITY_SPIKE)).toBe(false);
      const two = days(10, 30, 0);
      two[9].mortality = 2;
      expect(has(evaluateRules(two, ctx), K.MORTALITY_SPIKE)).toBe(true);
    });

    it('LARGE flock: 20 deaths against a usual 15 is noise; 45 is a real jump', () => {
      const noise = days(10, 15000, 15);
      noise[9].mortality = 20;
      expect(has(evaluateRules(noise, ctx), K.MORTALITY_SPIKE)).toBe(false);
      const jump = days(10, 15000, 15);
      jump[9].mortality = 45;
      expect(has(evaluateRules(jump, ctx), K.MORTALITY_SPIKE)).toBe(true);
    });

    it('3-DAY WINDOW: a small flock losing birds steadily is caught with no single dramatic day', () => {
      const p = days(10, 300, 0);
      p[7].mortality = 1;
      p[8].mortality = 1;
      p[9].mortality = 1;
      const r = evaluateRules(p, ctx);
      expect(has(r, K.MORTALITY_SPIKE)).toBe(false);
      expect(has(r, K.MORTALITY_TREND)).toBe(true);
    });

    it('3-day window: elevated days do not raise their own bar (baseline is the week BEFORE the window)', () => {
      const p = days(10, 300, 0);
      p[7].mortality = 2;
      p[8].mortality = 2;
      p[9].mortality = 2;
      const t = get(evaluateRules(p, ctx), K.MORTALITY_TREND);
      expect(t?.dataQuality.baselineDaysUsed).toBe(7);
      expect(t?.observed.windowTotal).toBe(6);
    });

    it('a flock that always loses a lot is not alarmed by its own normal', () => {
      const p = days(10, 300, 1);
      p[7].mortality = 3;
      p[8].mortality = 3;
      p[9].mortality = 3;
      expect(evaluateRules(p, ctx)).toEqual([]);
    });

    it('NEW flock with no history: only an unmistakably large day speaks, and says so', () => {
      const big = days(3, 300, 0);
      big[2].mortality = 5; // 1.7% of the flock
      const r = get(evaluateRules(big, ctx), K.MORTALITY_SPIKE);
      expect(r?.severity).toBe(S.WARNING);
      expect(r?.dataQuality.baselineStrength).toBe('insufficient');
      expect(r?.observed.usualKnown).toBe('no');

      const small = days(3, 300, 0);
      small[2].mortality = 2; // 0.7%
      expect(has(evaluateRules(small, ctx), K.MORTALITY_SPIKE)).toBe(false);
    });

    it('explains itself in farmer words, with the chance by luck', () => {
      const p = days();
      p[9].mortality = 8;
      const text = buildAlertContent(get(evaluateRules(p, ctx), K.MORTALITY_SPIKE)!).summary;
      expect(/usually loses about 1 a day/.test(text)).toBe(true);
      expect(/8 times usual/.test(text)).toBe(true);
      expect(/by chance on about 1 day in/.test(text)).toBe(true);
    });
  });

  describe('feed and water are weak evidence on their own', () => {
    it('a feed drop alone is INFO — it can never page anyone', () => {
      const p = days();
      p[9].feedKg = 100; // -17%
      expect(get(evaluateRules(p, ctx), K.FEED_DROP)?.severity).toBe(S.INFO);
    });

    it('feed + water together are still weak: both INFO, and no compound alert', () => {
      const p = days().map((x) => ({ ...x, waterLitres: 120 }));
      p[9].feedKg = 100;
      p[9].waterLitres = 80;
      const r = evaluateRules(p, ctx);
      expect(get(r, K.FEED_DROP)?.severity).toBe(S.INFO);
      expect(get(r, K.WATER_DROP)?.severity).toBe(S.INFO);
      expect(has(r, K.COMPOUND_SIGNALS)).toBe(false);
    });

    it('beside a strong sign (sick jump) the feed drop stands as a WARNING', () => {
      const p = days();
      p[9].feedKg = 100;
      p[9].sick = 30;
      const r = evaluateRules(p, ctx);
      expect(get(r, K.FEED_DROP)?.severity).toBe(S.WARNING);
      expect(get(r, K.SICK_RATIO)?.severity).toBe(S.WARNING);
    });

    it('feed is judged per bird: a shrinking flock eating the same per bird is calm', () => {
      const p = days();
      p[9].population = 800;
      p[9].feedKg = 96;
      expect(has(evaluateRules(p, ctx), K.FEED_DROP)).toBe(false);
    });

    it('the wording says a lone feed or water change is often a supply matter', () => {
      const p = days();
      p[9].feedKg = 100;
      const text = buildAlertContent(get(evaluateRules(p, ctx), K.FEED_DROP)!).summary;
      expect(/often a feed- or water-supply matter/.test(text)).toBe(true);
    });
  });

  describe('eggs', () => {
    const laying = (hens = 0.81) => days(10, 1000, 1, { eggs: Math.round(1000 * hens) });

    it('a drop in a flock that is genuinely laying is a WARNING by itself', () => {
      const p = laying();
      p[9].eggs = 650;
      expect(get(evaluateRules(p, ctx), K.EGG_DROP)?.severity).toBe(S.WARNING);
    });

    it('a flock below 40% hen-day is not in full lay, so a "drop" means nothing', () => {
      const p = laying(0.3);
      p[9].eggs = 150;
      expect(has(evaluateRules(p, ctx), K.EGG_DROP)).toBe(false);
    });
  });

  describe('sick birds — a JUMP, not a level', () => {
    it('a flock sitting at ~5% sick every day is not re-paged each evening', () => {
      const p = days(10, 1411, 1, { sick: 70 });
      p[9].sick = 75;
      expect(has(evaluateRules(p, ctx), K.SICK_RATIO)).toBe(false);
    });

    it('…but 70 → 190 sick (13%) is a real jump and is URGENT', () => {
      const p = days(10, 1411, 1, { sick: 70 });
      p[9].sick = 190;
      expect(get(evaluateRules(p, ctx), K.SICK_RATIO)?.severity).toBe(S.URGENT);
    });

    it('tiny flock: 2 sick birds is quiet, 3 is not', () => {
      const two = days(10, 30, 0);
      two[9].sick = 2;
      expect(has(evaluateRules(two, ctx), K.SICK_RATIO)).toBe(false);
      const three = days(10, 30, 0);
      three[9].sick = 3;
      expect(has(evaluateRules(three, ctx), K.SICK_RATIO)).toBe(true);
    });

    it('no history: only an unmistakably high share fires, and it makes no "jump" claim', () => {
      const p = days(3, 1000, 0);
      p[2].sick = 30; // 3%: not enough with no history
      expect(has(evaluateRules(p, ctx), K.SICK_RATIO)).toBe(false);
      p[2].sick = 60; // 6%
      const r = get(evaluateRules(p, ctx), K.SICK_RATIO);
      expect(r?.observed.timesUsual).toBeNull();
      expect(r?.severity).toBe(S.WARNING);
    });
  });

  describe('compound — severity grows with corroboration', () => {
    it('two strong families → WARNING', () => {
      const p = days();
      p[9].sick = 30;
      p[9].mortality = 8;
      expect(get(evaluateRules(p, ctx), K.COMPOUND_SIGNALS)?.severity).toBe(S.WARNING);
    });

    it('three families → URGENT', () => {
      const p = days();
      p[9].mortality = 8;
      p[9].sick = 40;
      p[9].feedKg = 90;
      expect(get(evaluateRules(p, ctx), K.COMPOUND_SIGNALS)?.severity).toBe(S.URGENT);
    });

    it('a single family is never compound', () => {
      const p = days();
      p[9].mortality = 12;
      expect(has(evaluateRules(p, ctx), K.COMPOUND_SIGNALS)).toBe(false);
    });
  });

  describe('data quality', () => {
    it('stale data: signal rules are blind, and the outcome SAYS so', () => {
      const p = days().map((x) => ({ ...x, date: addDays(x.date, -6) }));
      p[9].mortality = 20;
      const out = evaluateRulesDetailed(p, ctx);
      expect(out.signalRulesEvaluated).toBe(false);
      expect(keys(out.results)).toEqual([K.MISSING_RECORDS]);
    });

    it('fresh data: signal rules evaluated', () => {
      expect(evaluateRulesDetailed(days(), ctx).signalRulesEvaluated).toBe(true);
    });

    it('missing records counts only fully elapsed days, never today', () => {
      const old = days(5).map((x) => ({ ...x, date: addDays(x.date, -3) }));
      expect(evaluateMissingRecords(old, ctx)).not.toBeNull();
      const onlyToday = [{ ...days(1)[0], date: ASOF }];
      expect(evaluateMissingRecords(onlyToday, ctx)).not.toBeNull();
      const yesterday = [{ ...days(1)[0], date: addDays(ASOF, -1) }];
      expect(evaluateMissingRecords(yesterday, ctx)).toBeNull();
    });

    it('a brand-new flock has not "missed" days it did not exist for', () => {
      expect(evaluateMissingRecords([], { ...ctx, placementDate: addDays(ASOF, -1) })).toBeNull();
    });

    it('flags records that are still unreviewed', () => {
      const p = days();
      p[9].mortality = 12;
      p[9].unreviewed = true;
      const r = get(evaluateRules(p, ctx), K.MORTALITY_SPIKE)!;
      expect(r.dataQuality.triggerRecordUnreviewed).toBe(true);
      expect(/not been reviewed/.test(buildAlertContent(r).summary)).toBe(true);
    });
  });

  describe('wording safety', () => {
    it('never names a disease or a drug, always offers non-disease causes, ships as unreviewed draft', () => {
      const p = days(10, 1000, 1, { eggs: 810, waterLitres: 120 });
      p[9].sick = 60;
      p[9].mortality = 12;
      p[9].feedKg = 70;
      p[9].waterLitres = 80;
      p[9].eggs = 600;
      const banned =
        /(newcastle|gumboro|coccidio|influenza|typhoid|cholera|antibiotic|tetracycline|oxytetra|\bmg\b|\bdose\b)/i;

      const results = evaluateRules(p, ctx);
      expect(results.length > 3).toBe(true);
      for (const r of results) {
        const c = buildAlertContent(r);
        expect(banned.test(JSON.stringify(c))).toBe(false);
        expect(c.explanation.otherCauses.length > 0).toBe(true);
        expect(c.explanation.reviewStatus).toBe('DRAFT_NOT_VET_REVIEWED');
        expect(c.explanation.notifiableDiseaseNotice).toBeNull();
      }
    });
  });
});

describe('date helpers', () => {
  it('uses the Nairobi calendar day, not the server clock', () => {
    expect(todayInTimezone('Africa/Nairobi', new Date('2026-10-27T21:30:00Z'))).toBe('2026-10-28');
    expect(todayInTimezone('Africa/Nairobi', new Date('2026-10-27T20:30:00Z'))).toBe('2026-10-27');
  });
  it('does calendar arithmetic across month ends', () => {
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(daysBetween('2026-10-01', '2026-10-28')).toBe(27);
  });
});