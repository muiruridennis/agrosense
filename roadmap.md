# AgroSense — Inventory Module Roadmap

**Status:** v1 shipped (2026-10-16)
**Owner:** [your name]
**Module:** `/dashboard/inventory`

This document tracks what has been built, what has been deliberately
deferred, and the triggers that should bring deferred items back into
scope. It is a living file — update it as decisions change.

---

## ✅ v1 — shipped

### Pages
- `/dashboard/inventory` — item list with summary, alerts, reorder, expiry
- `/dashboard/inventory/[itemId]` — item detail with four history tabs

### Functionality
- Create, edit, deactivate, reactivate stock items
- Record purchases (creates a physical lot per purchase)
- Record consumption (draws from lots FIFO by earliest expiry)
- Record adjustments: spoilage, loss, theft, expired, damaged, recount, other
- Void purchases and consumption (restores lots to their original state)
- View history: purchases, usage, adjustments, lots — each with search + pagination
- Alerts: raise, acknowledge, resolve, auto-resolve on condition change
- Summary: stock value, days of supply, reorder list, expiry list

### Correctness guarantees
- Every stock mutation runs in one transaction and locks the (farm, item) row
- Cost is recognised on consumption/write-off, never on purchase
- Nothing is edited or deleted — mistakes are voided
- Idempotent source-synced consumption (unique partial index on active source)
- Finance events replayable via the reconciliation sweep (outbox pattern)
- Balance reconciliation between CurrentStock and lots

### Design decisions locked
- Item detail is a **full page**, not a sheet (dense tables need width)
- Tables are **trimmed** — no horizontal scroll; fewer columns, cleaner scan
- Voided records are **hidden** from operational views (audit lives in the DB)
- Pagination is **client-side** over a 500-record fetch (server-side only if
  any single item exceeds that)
- Status colors come from tokens; no hard-coded hex anywhere
- All dialogs responsive: bottom-sheet on mobile, centered modal on desktop

---

## 🚧 Backend prerequisites for v1 to fully work

These are **blockers**, not deferrals. The frontend assumes they exist;
until they do, some features silently degrade.

### 1. Expose `isActive` on `CurrentStockDto`
- **Why:** the item header can't reliably show active/inactive state, and the
  deactivate/reactivate menu item renders the wrong option
- **Where:** `dtos/inventory.dto.ts` + `inventory.service.ts` → `mapCurrentStock()`
- **Effort:** 5 minutes

### 2. `GET /inventory/adjustments` (query-param style)
- **Why:** the Adjustments tab 404s without it
- **Signature:** `GET /farms/:farmId/inventory/adjustments?itemId=&reason=&from=&to=&limit=&offset=`
- **Returns:** `StockAdjustmentDto[]`
- **Effort:** mirrors `getPurchases()` — 15 minutes

### 3. `GET /inventory/lots` (query-param style)
- **Why:** the Lots tab 404s without it
- **Signature:** `GET /farms/:farmId/inventory/lots?itemId=&status=&limit=&offset=`
- **Returns:** `StockLotDto[]`
- **Effort:** 20 minutes

**Trigger:** before any demo or user-facing rollout.

---

## 🟠 Deferred — high value, next up

### Farm-wide consumption log
- **Route:** `/dashboard/inventory/consumption`
- **What:** every usage record across every item, filterable by flock, item,
  date range, source type
- **Why:** this is the daily ops view. Item-level detail is for investigation;
  farm-level is for oversight.
- **Effort:** 1 day (page + filters + table + mobile cards)
- **Depends on:** existing `GET /inventory/consumption` — no backend work
- **Trigger:** first week of real usage; ops will ask for it

### Farm-wide purchases log
- **Route:** `/dashboard/inventory/purchases`
- **What:** every purchase across every item, filterable by supplier, item,
  date range
- **Why:** supplier-level rollups, monthly spend tracking
- **Effort:** 1 day
- **Depends on:** a new `GET /inventory/purchases` (farm-wide) — small backend addition
- **Trigger:** alongside or just after the farm-wide consumption log

---

## 🟡 Deferred — polish, cheap, do when asked

### Consumption detail dialog
- **What:** shows which lots a consumption drew from (allocation trail),
  recordedBy, createdAt, sourceId
- **Why:** traceability — "which vaccine batch did we give that flock?"
- **Effort:** 30 minutes
- **Pattern:** mirrors `purchase-detail-dialog.tsx`
- **Trigger:** a user asks "which batch did this come from?"

### CSV export
- **What:** download button in each table's toolbar
- **Why:** farm managers and accountants live in Excel
- **Effort:** 1 hour (shared `exportToCsv` util + 4 buttons)
- **Data source:** client-side over the loaded array (no backend needed)
- **Trigger:** first request for "how do I get this into a spreadsheet?"

### Column sorting in detail-page tables
- **What:** sortable headers (already the pattern in `item-table.tsx`)
- **Why:** currently sorted newest-first, which covers ~99% of use
- **Effort:** ~10 lines per table
- **Trigger:** a user asks for non-default ordering

### Bulk actions on item table
- **What:** export selected, deactivate selected, bulk-purchase for selected
- **Why:** the checkboxes exist but are non-functional — either wire them or
  remove them
- **Effort:** 1 day (frontend) + backend bulk endpoints
- **Trigger:** power-user feedback

### Column picker
- **What:** user-toggleable columns, persisted in localStorage
- **Why:** the tables are deliberately trimmed; this lets power users opt in
  to extra columns without cluttering the default view
- **Effort:** 1 hour
- **Trigger:** "I need the invoice number visible" complaints

---

## ⚪ Deferred — bigger, needs more data or more infrastructure

### Charts — item detail page
- **What:** stock value over time, consumption trend, cost trend, days-supply
  forecast
- **Why deferred:**
  - `avgDailyConsumption` and `daysSupply` on the item header already answer
    the daily-use questions
  - Charts need 30+ days of real data before they show anything meaningful
  - A range selector (7d/30d/90d) plus a 6th tab adds layout disruption to a
    page we just stabilized
  - The farm-wide charts (below) are more valuable for the same effort
- **Effort:** 3–4 hours
- **Where they should live:** a `Reports` page, not the item detail page
- **Trigger:** when the Reports page is being built, OR when an owner asks
  "how has feed cost trended this year?"

### Charts — farm-wide reports
- **Route:** `/dashboard/inventory/reports`
- **What:** total stock value over time, top items by value, consumption vs
  purchase trend, wastage trend, days-supply distribution
- **Why:** the executive view. Where "how is the farm doing?" gets answered.
- **Effort:** 2–3 days (page + chart library integration + range selectors)
- **Trigger:** after 60 days of real data exist

### `syncConsumptionForSource` HTTP route
- **What:** expose the idempotent source-sync service method as an endpoint so
  flock records, health events, and vaccinations can auto-deduct stock
- **Why:** without it, every feed/vaccine consumption has to be entered twice
  — once as a flock record, once as inventory consumption
- **Effort:** 30 minutes backend
- **Trigger:** when the flock module is being integrated with inventory

### `runDailySweep` HTTP trigger
- **What:** manual "reconcile now" endpoint
- **Why:** the sweep runs on a schedule but has no manual trigger for
  debugging or on-demand reconciliation
- **Effort:** 20 minutes backend
- **Trigger:** when the scheduler is set up, or when drift needs manual repair

### Finance listener
- **What:** subscribe to `CONSUMPTION_RECORDED`, `CONSUMPTION_VOIDED`,
  `ADJUSTMENT_RECORDED`; create/reverse cost entries; call
  `inventoryService.acknowledgeFinance()` on success
- **Why:** cost currently reaches Finance only in theory — the events fire,
  but nothing consumes them
- **Effort:** 1 day (Finance module side)
- **Trigger:** when the Finance module ships

### Alerts → notifications integration
- **What:** subscribe to `ALERT_RAISED`; send SMS / push / email
- **Why:** alerts are visible only if the user opens the app. Real value is
  proactive delivery.
- **Effort:** half a day (notifications module side)
- **Trigger:** when the notifications module ships

### Reorder → purchase order flow
- **What:** from the reorder list, one-click "Order from last supplier"
  pre-filling a purchase form
- **Why:** closes the loop between "stock is low" and "stock is ordered"
- **Effort:** half a day
- **Trigger:** after farm-wide purchase log exists

---

## ❌ Explicitly NOT doing

Items we considered and rejected, so they don't come back as "we should have…"

### Edit purchases or consumption records
- **Rejected because:** the module's correctness depends on immutability.
  Wrong records are voided and re-recorded. Editing would break the audit
  trail, finance reconciliation, and lot allocation history.
- **Alternative:** void + re-record (already supported)

### Weighted-average cost
- **Rejected because:** lot-level exact cost is more accurate and already
  implemented. Averaging would lose batch-level traceability.

### Deleting stock items
- **Rejected because:** deletion would break historical records that
  reference the item. Deactivate is the correct pattern.

### Deleting lots
- **Rejected because:** lots are immutable physical records. Depleted lots
  remain in the DB for traceability. Depleted lots can be filtered out of
  the UI but are never removed.

### Allowing negative stock
- **Rejected because:** a farm cannot physically consume what it doesn't
  have. The backend rejects over-consumption; adjustments handle the case
  where the count was wrong.

---

## 📋 Version history

| Version | Date | Notes |
|---|---|---|
| v1 | 2026-10-16 | Item list, item detail, purchases, usage, adjustments, lots, alerts, void/restore, pagination, responsive dialogs |
| v1.1 | TBD | Backend prerequisites: `isActive`, `GET /adjustments`, `GET /lots` |
| v2 | TBD | Farm-wide consumption + purchase logs |
| v3 | TBD | Reports page with charts |
| v4 | TBD | Flock/finance/notification integrations |

---

## Notes for future contributors

1. **Lots are the physical unit; purchases are the commercial record.** Every
   purchase creates one lot. Adjustments can also create lots (recount surplus).
   Consumption draws from lots, never from purchases.

2. **Consumption is FIFO by expiry, not by arrival.** A newer lot with an
   earlier expiry is used before an older lot with a later expiry.

3. **Cost flows from lots, not items.** Each lot carries its own
   `costPerBaseUnit`. Consumption cost is the sum of what it drew from each
   lot, not a weighted average.

4. **Voided ≠ deleted.** Voided rows stay in the DB with `voidedAt` set.
   They are hidden from operational views but visible to audit tools and to
   the Finance listener.

5. **Analytics refresh asynchronously.** After any stock change, the
   `STOCK_CHANGED` event triggers `refreshStockAnalytics` and `evaluateAlerts`.
   In practice this is sub-second, but charts of "today" may lag by one sweep
   cycle.

6. **Status codes** (from `computeStockStatus`):
   - `CRITICAL` — out of stock, or `daysSupply < leadTimeDays`
   - `LOW` — `quantityOnHand <= minStockLevel` (but supply ≥ lead time)
   - `EXCESS` — `daysSupply > optimalStockDays × 1.5`
   - `ADEQUATE` — everything else
   - `UNKNOWN` — insufficient data (e.g. no consumption history)

7. **The frontend never edits a lot.** Lots are created by purchase or
   adjustment, consumed by usage, and either depleted or written off. If the
   UI ever needs to "correct" a lot, the correct action is an adjustment.

---

*Last updated: 2026-10-16*