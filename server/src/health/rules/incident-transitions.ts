// health/rules/incident-transitions.ts
import { BadRequestException, ConflictException } from '@nestjs/common';
import { IncidentStatus } from '../enums/health.enums';

/**
 * CONFIRMED and CLOSED are intentionally not reachable through the generic
 * transition: confirming needs an accountable diagnosis source and closing
 * needs an outcome. They have their own endpoints.
 *
 *   suspected ─► investigating ─► treating ─► recovering ─► (close)
 *        │             │  ▲          ▲  │          │
 *        │             │  └──────────┘  └──────────┘ (relapse)
 *        ▼             ▼
 *    ruled_out ◄───────┘      ruled_out ─► investigating (mistake)
 *   confirmed (via diagnosis) ─► treating | recovering
 */
export const INCIDENT_TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  [IncidentStatus.SUSPECTED]: [
    IncidentStatus.INVESTIGATING,
    IncidentStatus.RULED_OUT,
  ],
  [IncidentStatus.INVESTIGATING]: [
    IncidentStatus.TREATING,
    IncidentStatus.RULED_OUT,
  ],
  [IncidentStatus.CONFIRMED]: [
    IncidentStatus.TREATING,
    IncidentStatus.RECOVERING,
  ],
  [IncidentStatus.TREATING]: [IncidentStatus.RECOVERING],
  [IncidentStatus.RECOVERING]: [IncidentStatus.TREATING],
  [IncidentStatus.RULED_OUT]: [IncidentStatus.INVESTIGATING],
  [IncidentStatus.CLOSED]: [], // only reopen() leaves CLOSED
};

export function assertTransitionAllowed(
  from: IncidentStatus,
  to: IncidentStatus,
): void {
  if (to === IncidentStatus.CONFIRMED) {
    throw new BadRequestException(
      'Use the diagnosis endpoint to confirm — it needs a named vet or laboratory as the source',
    );
  }
  if (to === IncidentStatus.CLOSED) {
    throw new BadRequestException(
      'Use the close endpoint — closing requires an outcome',
    );
  }
  if (!INCIDENT_TRANSITIONS[from].includes(to)) {
    throw new ConflictException(
      `An incident that is ${from} cannot move to ${to}`,
    );
  }
}