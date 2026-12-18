// vaccination/vaccination-rules.ts
//
// PURE decision logic for the vaccination module: no Nest providers, no DB,
// no clock (callers pass "today"). Everything a farm could get wrong if it
// drifted — name matching, coverage status, the late-completion window, the
// missed grace period — is here so it can be unit-tested directly.

import { BadRequestException } from '@nestjs/common';
import { VaccinationStatus } from './enums/vaccination-status.enum';
import {
  addDays,
  daysBetween,
  isStrictIsoDate,
  todayInFarmTimezone,
} from '../common/utils/farm-date.util';

// ── Operational settings (NOT veterinary guidance) ─────────────────────────
/** A record auto-links to a pending schedule this close (either side) to its date. */
export const AUTO_MATCH_WINDOW_DAYS = 7;
/** A PENDING schedule is auto-marked MISSED this many days after its date. */
export const MISSED_GRACE_PERIOD_DAYS = 3;
/**
 * A MISSED schedule can still be completed late if the vaccination happened
 * within this many days of its scheduled date. Beyond it the farm should
 * reschedule, so the history doesn't claim an old plan was met.
 */
export const LATE_COMPLETION_WINDOW_DAYS = 30;
/** An identical record created inside this many seconds is treated as a double-tap. */
export const DUPLICATE_RECORD_WINDOW_SECONDS = 60;

// ── Vaccine identity ──────────────────────────────────────────────────────
/**
 * ONE definition of "same vaccine name", used for matching, for the stored
 * `vaccineKey`, and for the database uniqueness guarantee. Before this the
 * SQL match was case-sensitive while the in-code check wasn't, so
 * "newcastle" never matched a planned "Newcastle".
 */
export const normalizeVaccineName = (name: string): string =>
  name.trim().replace(/\s+/g, ' ').toLowerCase();

export const normalizeText = (value: string | null | undefined): string =>
  (value ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

// ── Coverage ──────────────────────────────────────────────────────────────
/** What a schedule is judged against: the birds alive, never more than planned. */
export const effectiveTarget = (targetBirds: number, currentCount: number): number =>
  Math.min(targetBirds, currentCount);

export interface CoverageInput {
  status: VaccinationStatus;
  totalVaccinated: number;
  effectiveTarget: number;
  /** The schedule has been MISSED at some point (missedAt is set). */
  wasMissed: boolean;
  completedLate: boolean;
}

/**
 * The single rule for PENDING ⇄ COMPLETED.
 *
 * MISSED and CANCELLED are decisions, not arithmetic: they are never changed
 * here. A late record reopens a MISSED schedule BEFORE this runs.
 *
 * COMPLETED requires at least one bird actually vaccinated. Without that,
 * a flock that has shrunk to zero has an effective target of 0, and
 * `0 >= 0` would mark a schedule "completed" on a vaccination nobody did.
 */
export function resolveCoverage(i: CoverageInput): {
  status: VaccinationStatus;
  completedLate: boolean;
} {
  if (
    i.status === VaccinationStatus.MISSED ||
    i.status === VaccinationStatus.CANCELLED
  ) {
    return { status: i.status, completedLate: i.completedLate };
  }

  const done = i.totalVaccinated > 0 && i.totalVaccinated >= i.effectiveTarget;
  if (done) {
    return {
      status: VaccinationStatus.COMPLETED,
      // Keep the flag if it was already completed; set it when it newly
      // completes after having been missed.
      completedLate:
        i.status === VaccinationStatus.COMPLETED ? i.completedLate : i.wasMissed,
    };
  }
  return { status: VaccinationStatus.PENDING, completedLate: false };
}

// ── Matching a record to a schedule ───────────────────────────────────────
export interface MatchCandidate {
  id: string;
  status: VaccinationStatus;
  scheduledDate: string; // YYYY-MM-DD
  vaccineKey: string;
}

/** A MISSED schedule can take a late record if it's within the late window. */
export const canLinkToMissed = (scheduledDay: string, vaccinationDay: string): boolean =>
  daysBetween(scheduledDay, vaccinationDay) <= LATE_COMPLETION_WINDOW_DAYS;

/**
 * Picks the schedule a record should auto-link to:
 *   1. a PENDING schedule of the same vaccine within ±AUTO_MATCH_WINDOW_DAYS
 *      (the closest one), else
 *   2. a MISSED schedule of the same vaccine inside the late window
 *      (the closest one) — this is what stops a late vaccination from
 *      creating a duplicate schedule and leaving a false "missed" behind.
 * COMPLETED and CANCELLED schedules are never candidates.
 */
export function chooseMatchingSchedule(
  candidates: MatchCandidate[],
  vaccineKey: string,
  vaccinationDay: string,
): MatchCandidate | null {
  const distance = (c: MatchCandidate) =>
    Math.abs(daysBetween(c.scheduledDate, vaccinationDay));
  const nearest = (a: MatchCandidate, b: MatchCandidate) =>
    distance(a) - distance(b) ||
    a.scheduledDate.localeCompare(b.scheduledDate) ||
    a.id.localeCompare(b.id);

  const same = candidates.filter((c) => c.vaccineKey === vaccineKey);

  const pending = same
    .filter(
      (c) =>
        c.status === VaccinationStatus.PENDING &&
        distance(c) <= AUTO_MATCH_WINDOW_DAYS,
    )
    .sort(nearest);
  if (pending[0]) return pending[0];

  const missed = same
    .filter(
      (c) =>
        c.status === VaccinationStatus.MISSED &&
        canLinkToMissed(c.scheduledDate, vaccinationDay),
    )
    .sort(nearest);
  return missed[0] ?? null;
}

// ── Missed grace period ───────────────────────────────────────────────────
export const graceDeadlineDay = (today: string): string =>
  addDays(today, -MISSED_GRACE_PERIOD_DAYS);

/**
 * Is a PENDING schedule past its grace period?
 * A schedule reopened by a late (partial) record gets a FRESH grace period
 * from the day it was reopened — otherwise the very next sweep would mark it
 * missed again, straight after someone recorded work against it.
 */
export function isGraceExpired(
  scheduledDay: string,
  reopenedDay: string | null,
  graceDay: string,
): boolean {
  return scheduledDay <= graceDay && (reopenedDay === null || reopenedDay <= graceDay);
}

// ── Date rules ────────────────────────────────────────────────────────────
/**
 * A vaccination is something that HAPPENED: it must be a real calendar day
 * and not after today on the farm's calendar. (It is deliberately NOT
 * required to be on or after the flock's placement date: day-old chicks are
 * often vaccinated at the hatchery before they arrive.)
 */
export function assertVaccinationDay(
  day: string,
  today: string = todayInFarmTimezone(),
): void {
  if (!isStrictIsoDate(day)) {
    throw new BadRequestException(
      'vaccinationDate must be a real calendar date in YYYY-MM-DD format',
    );
  }
  if (day > today) {
    throw new BadRequestException(
      `vaccinationDate ${day} is in the future — today on this farm is ${today}. ` +
        `Record a vaccination once it has been given; to plan one, create a schedule.`,
    );
  }
}

/** A planned date can be any real day (past dates allow back-filling). */
export function assertScheduledDay(day: string): void {
  if (!isStrictIsoDate(day)) {
    throw new BadRequestException(
      'scheduledDate must be a real calendar date in YYYY-MM-DD format',
    );
  }
}

export function assertExpiryDay(vaccinationDay: string, expiryDay: string | null): void {
  if (expiryDay === null) return;
  if (!isStrictIsoDate(expiryDay)) {
    throw new BadRequestException(
      'expiryDate must be a real calendar date in YYYY-MM-DD format',
    );
  }
  if (expiryDay < vaccinationDay) {
    throw new BadRequestException(
      'Vaccine expiry date cannot be before the vaccination date',
    );
  }
}