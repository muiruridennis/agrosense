# Portfolio fixtures

Static, typed, hand-captured responses from `GET /dashboard/summary` and
`GET /dashboard/flocks`. They exist so every frontend state is renderable
without a database.

## What these are

- **Captured, not generated.** Each fixture is a verbatim copy of a real
  API response. When the backend response changes, the fixture updates to
  match — never the other way around.
- **Typed as `PortfolioResponse`.** If the backend shape changes and this
  file isn't updated, TypeScript fails. That's the whole point.
- **One fixture = one state.** Do not merge states. A fixture that exercises
  "attention farm with zero production" is different from "attention farm
  with populated production". Keep them separate so failures are diagnosable.

## What these are NOT

- **Not a seed script.** A separate script (`scripts/seed-dev-dataset.ts`)
  writes data to the database. These fixtures are what that script's data
  *looks like* when the API returns it.
- **Not mocks.** A mock invents data. A fixture captures reality. If the
  fixture is wrong, the backend is wrong — and we want to know.

## The fixtures

| Key | What it tests |
|---|---|
| `degraded-current` | Zero production, costs not recorded, never-logged flocks. The hardest states. |
| `golden-path` | *(pending)* Fully populated: 14 days of approved records, costed feed, one critical signal. |
| `worker-role` | *(pending)* `money: null` — finance not available. |
| `idle-farm` | *(pending)* A farm with zero open flocks. |
| `mixed-farms` | *(pending)* 5 farms, one per state. |
| `huge-numbers` | *(pending)* Millions of KES, 15+ debtors, 60-character names. |
| `partial-failure` | *(pending)* Two sections in `unavailable`. |
| `all-null-money` | *(pending)* `money: null` at portfolio scope. |
| `no-production` | *(pending)* `production: null` — no egg flocks. |
| `truncated` | *(pending)* `source_truncated` note present. |
| `partial-previous` | *(pending)* `previousPartial: true` — no comparison available. |

## The rule

If you're building or debugging a component and you cannot reproduce a bug
with a fixture, **create the fixture first**, then fix the bug. A bug that
can't be reproduced can't stay fixed.