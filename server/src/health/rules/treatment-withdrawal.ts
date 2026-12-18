// health/rules/treatment-withdrawal.ts
//
// PURE rules for the one part of treatment tracking that can hurt a
// consumer: selling eggs/meat inside a withdrawal period. Dates are never
// derived here — they are entered by the farmer from a vet or the label —
// this only enforces that a decision was made explicitly and that it can't
// be quietly loosened.

import { BadRequestException, ForbiddenException } from '@nestjs/common';

export interface WithdrawalState {
  eggWithdrawalEndsOn: string | null;
  meatWithdrawalEndsOn: string | null;
  withdrawalUnknown: boolean;
  noWithdrawalPeriod: boolean;
  withdrawalSource: string | null;
}

export interface WithdrawalInput {
  eggWithdrawalEndsOn?: string | null;
  meatWithdrawalEndsOn?: string | null;
  withdrawalUnknown?: boolean;
  noWithdrawalPeriod?: boolean;
  withdrawalSource?: string | null;
}

const hasDates = (s: Pick<WithdrawalState, 'eggWithdrawalEndsOn' | 'meatWithdrawalEndsOn'>) =>
  !!s.eggWithdrawalEndsOn || !!s.meatWithdrawalEndsOn;

/**
 * Merge `input` over `current` and validate that the result is exactly one
 * explicit state:  dates  |  unknown  |  none-with-source.
 * "Left blank" is rejected — that is the case that causes violations.
 */
export function resolveWithdrawal(
  current: WithdrawalState | null,
  input: WithdrawalInput,
  startDate: string,
): WithdrawalState {
  const next: WithdrawalState = {
    eggWithdrawalEndsOn:
      input.eggWithdrawalEndsOn !== undefined
        ? input.eggWithdrawalEndsOn
        : (current?.eggWithdrawalEndsOn ?? null),
    meatWithdrawalEndsOn:
      input.meatWithdrawalEndsOn !== undefined
        ? input.meatWithdrawalEndsOn
        : (current?.meatWithdrawalEndsOn ?? null),
    withdrawalUnknown:
      input.withdrawalUnknown !== undefined
        ? input.withdrawalUnknown
        : (current?.withdrawalUnknown ?? false),
    noWithdrawalPeriod:
      input.noWithdrawalPeriod !== undefined
        ? input.noWithdrawalPeriod
        : (current?.noWithdrawalPeriod ?? false),
    withdrawalSource:
      input.withdrawalSource !== undefined
        ? input.withdrawalSource
        : (current?.withdrawalSource ?? null),
  };

  // Explicitly choosing "none" clears dates; explicitly entering dates
  // clears unknown/none. Dates win over the flags.
  if (input.noWithdrawalPeriod === true) {
    if (!hasDates({
      eggWithdrawalEndsOn: input.eggWithdrawalEndsOn ?? null,
      meatWithdrawalEndsOn: input.meatWithdrawalEndsOn ?? null,
    })) {
      next.eggWithdrawalEndsOn = null;
      next.meatWithdrawalEndsOn = null;
    }
    next.withdrawalUnknown = false;
  }
  if (hasDates(next)) {
    next.withdrawalUnknown = false;
    next.noWithdrawalPeriod = false;
  }
  if (input.withdrawalUnknown === true && !hasDates(next)) {
    next.noWithdrawalPeriod = false;
  }

  for (const [label, d] of [
    ['egg', next.eggWithdrawalEndsOn],
    ['meat', next.meatWithdrawalEndsOn],
  ] as const) {
    if (d && d < startDate) {
      throw new BadRequestException(
        `The ${label} withdrawal end date cannot be before the treatment start date`,
      );
    }
  }

  const states = [hasDates(next), next.withdrawalUnknown, next.noWithdrawalPeriod];
  if (states.filter(Boolean).length !== 1) {
    throw new BadRequestException(
      'State the withdrawal period: give the egg and/or meat end dates, ' +
        'or set withdrawalUnknown, or set noWithdrawalPeriod if the label or vet says there is none',
    );
  }

  if ((hasDates(next) || next.noWithdrawalPeriod) && !next.withdrawalSource?.trim()) {
    throw new BadRequestException(
      'withdrawalSource is required — say where this withdrawal information came from (e.g. "product label", "Dr Otieno")',
    );
  }

  return next;
}

/**
 * A withdrawal date may be moved LATER freely. Moving one EARLIER (or
 * removing it, including switching to "no withdrawal") shortens a safety
 * window, so it needs a named professional prescriber AND a written reason.
 */
export function assertWithdrawalChangeAllowed(
  before: WithdrawalState,
  after: WithdrawalState,
  ctx: { isVerified: boolean; note?: string },
): { shortened: boolean } {
  const shortens = (a: string | null, b: string | null) => !!a && (!b || b < a);
  const shortened =
    shortens(before.eggWithdrawalEndsOn, after.eggWithdrawalEndsOn) ||
    shortens(before.meatWithdrawalEndsOn, after.meatWithdrawalEndsOn);

  if (!shortened) return { shortened: false };

  if (!ctx.isVerified) {
    throw new ForbiddenException(
      'A withdrawal period can only be shortened on a treatment prescribed by a named veterinarian or paraprofessional',
    );
  }
  if (!ctx.note?.trim()) {
    throw new BadRequestException(
      'withdrawalChangeNote is required when a withdrawal date is moved earlier',
    );
  }
  return { shortened: true };
}

/** Is a withdrawal still in force on `date` (YYYY-MM-DD)? */
export function isInForce(endsOn: string | null, date: string): boolean {
  return !!endsOn && endsOn >= date;
}