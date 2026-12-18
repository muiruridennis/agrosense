// health/rules/health-messages.ts
//
// ╔══════════════════════════════════════════════════════════════════════╗
// ║  ALL WORDING HERE IS A DRAFT AWAITING VETERINARY REVIEW.             ║
// ║  Rules for editing this file:                                        ║
// ║   • Describe what changed and what to CHECK. Never name a disease,   ║
// ║     never suggest a drug, dose, or diagnosis.                        ║
// ║   • "Other things to check" must always include non-disease causes.  ║
// ║   • The vet prompt is the only place that escalates.                 ║
// ║  Keeping every sentence in one file is what makes review possible.   ║
// ╚══════════════════════════════════════════════════════════════════════╝

import { AlertRuleKey, AlertSeverity } from '../enums/health.enums';
import { RuleResult } from './health-rules';

export const MESSAGES_REVIEW_STATUS = 'DRAFT_NOT_VET_REVIEWED' as const;

/**
 * Regulatory notice for suspected notifiable disease. INTENTIONALLY NULL:
 * Kenya's Animal Diseases Act places duties on keepers of animals with a
 * (suspected) notifiable disease, but the exact current notifiable list and
 * the reporting steps must be confirmed with a Kenyan vet / the Directorate
 * of Veterinary Services before any text is shipped. Do not paraphrase the
 * law from memory here.
 */
export const NOTIFIABLE_DISEASE_NOTICE: string | null = null;

export interface AlertExplanation {
  otherCauses: string[];
  suggestedChecks: string[];
  vetPrompt: string;
  reviewStatus: typeof MESSAGES_REVIEW_STATUS;
  notifiableDiseaseNotice: string | null;
}

export interface AlertContent {
  title: string;
  summary: string;
  explanation: AlertExplanation;
}

const COMMON_OTHER_CAUSES = [
  'Drinking water supply, drinkers or water quality',
  'House temperature and ventilation (heat or cold stress)',
  'A recent feed change, feed quality or feeder problems',
  'Recent vaccination, handling, moving or other stress',
  'Recording errors — check the entry for this day',
];

const COMMON_CHECKS = [
  'Walk the house and look closely at the birds: activity, posture, breathing, droppings, eyes and heads',
  'Check that every drinker and feeder is working and reachable',
  'Compare different parts of the house — is it everywhere or one area?',
  'Record what you see as symptoms on today’s entry',
];

const VET_PROMPT: Record<AlertSeverity, string> = {
  [AlertSeverity.INFO]:
    'No action beyond checking is suggested. If anything looks wrong, speak to a vet or animal-health officer.',
  [AlertSeverity.WARNING]:
    'If the birds look unwell or this continues tomorrow, contact a vet or animal-health officer.',
  [AlertSeverity.URGENT]:
    'Consider contacting a vet or animal-health officer today. Keep affected birds separate from healthy ones where you can.',
};

const n = (v: unknown) => (v === null || v === undefined ? '—' : String(v));

/** "about 1 day in 200" reads better than 0.005; a vanishing chance says so plainly. */
const chance = (v: unknown, unit: 'day' | 'time') =>
  typeof v === 'number' && v >= 1_000_000
    ? `on fewer than 1 ${unit} in a million`
    : `on about 1 ${unit} in ${Number(v).toLocaleString('en-US')}`;

/** A spotless week still has a tiny floor "usual"; don't print 0.06 as if measured. */
const usualPhrase = (v: unknown) =>
  typeof v === 'number' && v < 0.2 ? 'almost no birds' : `about ${n(v)} a day`;

const WEAK_ALONE =
  ' On its own this is often a feed- or water-supply matter — worth a quick look.';

export function buildAlertContent(r: RuleResult): AlertContent {
  const o = r.observed;
  const b = r.baseline;
  let title: string;
  let summary: string;
  let checks = COMMON_CHECKS;
  let causes = COMMON_OTHER_CAUSES;

  switch (r.ruleKey) {
    case AlertRuleKey.MORTALITY_SPIKE:
      title = 'Deaths are higher than usual';
      summary =
        o.usualKnown === 'no'
          ? `${n(o.deaths)} birds died today (${n(o.ratePct)}% of the flock). That is a very large loss in one day, though there is not yet enough history to say what is usual for this flock.`
          : `${n(o.deaths)} birds died today (${n(o.ratePct)}% of the flock). This flock usually loses ${usualPhrase(
              o.usualDeathsPerDay,
            )}, so that is ${n(o.timesUsual)} times usual — something that would happen by chance ${chance(
              o.chanceOneIn,
              'day',
            )}.`;
      break;
    case AlertRuleKey.MORTALITY_TREND:
      title = 'Deaths have been high over the last 3 days';
      summary = `Deaths over the last 3 days: ${n(o.deathsByDay)} (${n(
        o.windowTotal,
      )} in total). This flock usually loses ${usualPhrase(
        o.usualDeathsPerDay,
      )}, so that is ${n(o.timesUsual)} times usual — something that would happen by chance ${chance(
        o.chanceOneIn,
        'time',
      )}.`;
      break;
    case AlertRuleKey.FEED_DROP:
      title = 'Birds are eating less than usual';
      summary = `Feed was ${n(o.gramsPerBird)} g per bird, down ${n(o.dropPct)}% from this flock’s usual ${n(
        b.medianGramsPerBird,
      )} g.${o.recordedAsZero === 'yes' ? ' Feed was recorded as zero — check this is not a missing entry.' : ''}${
        r.severity === AlertSeverity.INFO ? WEAK_ALONE : ''
      }`;
      break;
    case AlertRuleKey.WATER_DROP:
      title = 'Birds are drinking less than usual';
      summary = `Water was ${n(o.mlPerBird)} ml per bird, down ${n(o.dropPct)}% from this flock’s usual ${n(
        b.medianMlPerBird,
      )} ml.${r.severity === AlertSeverity.INFO ? WEAK_ALONE : ''}`;
      break;
    case AlertRuleKey.EGG_DROP:
      title = 'Egg production is lower than usual';
      summary = `${n(o.eggs)} eggs (${n(o.henDayPct)}% of hens), down ${n(o.dropPct)}% from this flock’s usual ${n(
        b.medianHenDayPct,
      )}%.`;
      causes = [
        ...COMMON_OTHER_CAUSES,
        'Lighting hours, moulting, or the flock’s age and stage of lay',
      ];
      break;
    case AlertRuleKey.SICK_RATIO:
      title = 'More sick birds than usual';
      summary =
        o.timesUsual === null || o.timesUsual === undefined
          ? `${n(o.sickBirds)} sick birds (${n(o.ratioPct)}% of the flock). There is not yet enough history to say what is usual for this flock.`
          : `${n(o.sickBirds)} sick birds (${n(o.ratioPct)}% of the flock) — ${n(
              o.timesUsual,
            )} times this flock’s usual of about ${n(b.usualSickPerDay)} a day.`;
      break;
    case AlertRuleKey.COMPOUND_SIGNALS:
      title = 'Several things changed at the same time';
      summary = `More than one warning sign is showing together (${n(
        o.signalFamilies,
      )}). Several signs at once deserve a closer look than any one alone.`;
      break;
    case AlertRuleKey.MISSING_RECORDS:
      title = 'No records logged recently';
      summary = `No daily record for the last ${n(o.missingDays)} days (last record: ${n(
        o.lastRecordDate,
      )}). Warnings can’t work without records.`;
      checks = ['Log today’s record, and fill in any missed days you can'];
      causes = ['Staff absence, poor phone signal, or a task nobody owned'];
      break;
    default:
      title = 'Unusual pattern';
      summary = 'A pattern in the daily records is unusual for this flock.';
  }

  if (r.dataQuality.triggerRecordUnreviewed) {
    summary += ' Based on a record that has not been reviewed yet.';
  }

  return {
    title,
    summary,
    explanation: {
      otherCauses: causes,
      suggestedChecks: checks,
      vetPrompt: VET_PROMPT[r.severity],
      reviewStatus: MESSAGES_REVIEW_STATUS,
      notifiableDiseaseNotice: NOTIFIABLE_DISEASE_NOTICE,
    },
  };
}
