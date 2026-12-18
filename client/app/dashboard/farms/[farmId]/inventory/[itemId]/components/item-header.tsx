// …/inventory/[itemId]/components/item-header.tsx
//
// Identity, actions and the key numbers in ONE card. Replaces ItemHeader +
// StatsStrip, which both showed stock value, days of supply and the minimum
// level. Actions follow the API's roles: workers can record usage; managers
// and owners can do everything else.
"use client";

import {
  Archive,
  ArchiveRestore,
  FlaskConical,
  History,
  MoreHorizontal,
  Package,
  Pencil,
  ShoppingCart,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { InventoryAccess } from "@/lib/inventory/access";
import { cn } from "@/lib/utils";
import type { CurrentStock } from "@/types/inventory";
import {
  CATEGORY_LABEL,
  formatDate,
  formatDaysSupply,
  formatMoneyShort,
  formatQty,
  statusVisual,
  UNIT_SHORT,
} from "@/utils/inventory.utils";

interface Props {
  item: CurrentStock;
  access: InventoryAccess;
  onEdit: () => void;
  onDeactivate: () => void;
  onReactivate: () => void;
  onRecordPurchase: () => void;
  onRecordConsumption: () => void;
  onRecordAdjustment: () => void;
}

export function ItemHeader({
  item,
  access,
  onEdit,
  onDeactivate,
  onReactivate,
  onRecordPurchase,
  onRecordConsumption,
  onRecordAdjustment,
}: Props) {
  const s = statusVisual(item.status);
  const canBuy = access.canManage && item.isActive;
  const canUse = access.canRecordUsage && item.isActive && item.quantityOnHand > 0;
  const avg = item.avgDailyConsumption30Days ?? item.avgDailyConsumption;
  const avgNote =
    item.avgDailyConsumption30Days != null
      ? "30-day average"
      : item.avgDailyConsumption != null
        ? "7-day average"
        : undefined;

  return (
    <div className="rounded-lg border border-border bg-card p-5 shadow-xs sm:p-6">
      <div className="flex items-start gap-4">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-border bg-background-subtle text-foreground-muted sm:size-16">
          <Package className="size-6 sm:size-7" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">
                  {item.itemName}
                </h1>
                <Badge variant="outline" className={s.badgeClass}>
                  {s.label}
                </Badge>
                {!item.isActive && (
                  <Badge variant="outline" className="text-warning">
                    Inactive
                  </Badge>
                )}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] text-foreground-subtle">
                <span>{CATEGORY_LABEL[item.category]}</span>
                {item.purchaseUnit && (
                  <>
                    <span aria-hidden>·</span>
                    <span>
                      Bought in {item.purchaseUnit} ({item.unitsPerPurchaseUnit}{" "}
                      {UNIT_SHORT[item.unit]} each)
                    </span>
                  </>
                )}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {canBuy && (
                <Button size="sm" className="h-9" onClick={onRecordPurchase}>
                  <ShoppingCart className="mr-1.5 size-3.5" />
                  Record purchase
                </Button>
              )}
              {canUse && (
                <Button size="sm" variant="outline" className="h-9" onClick={onRecordConsumption}>
                  <FlaskConical className="mr-1.5 size-3.5" />
                  Record usage
                </Button>
              )}
              {access.canManage && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon" className="size-9" aria-label="More actions">
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem onSelect={onEdit}>
                      <Pencil className="mr-2 size-4" />
                      Edit item
                    </DropdownMenuItem>
                    {item.isActive && (
                      <DropdownMenuItem onSelect={onRecordAdjustment}>
                        <History className="mr-2 size-4" />
                        Record adjustment
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    {item.isActive ? (
                      <DropdownMenuItem onSelect={onDeactivate} className="text-danger focus:text-danger">
                        <Archive className="mr-2 size-4" />
                        Deactivate item
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem onSelect={onReactivate}>
                        <ArchiveRestore className="mr-2 size-4" />
                        Reactivate item
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="my-5 h-px bg-border" />

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-6">
        <Fact
          label="On hand"
          value={formatQty(item.quantityOnHand, item.unit)}
          sub={
            item.purchaseUnit
              ? `≈ ${item.quantityInPurchaseUnits} ${UNIT_SHORT[item.purchaseUnit]}`
              : undefined
          }
        />
        <Fact
          label="Days of supply"
          value={formatDaysSupply(item.daysSupply)}
          valueClass={s.textClass}
          sub={
            item.estimatedRunoutDate
              ? `Runs out ${formatDate(item.estimatedRunoutDate)}`
              : undefined
          }
        />
        <Fact
          label="Used per day"
          value={avg != null ? formatQty(avg, item.unit) : "—"}
          sub={avgNote}
        />
        <Fact label="Stock value" value={formatMoneyShort(item.stockValue)} />
        <Fact
          label="Reorder level"
          value={formatQty(item.minStockLevel, item.unit)}
          sub={`${item.leadTimeDays}-day lead time`}
        />
        <Fact
          label="Nearest expiry"
          value={item.nearestExpiryDate ? formatDate(item.nearestExpiryDate) : "—"}
          sub={
            item.nearestExpiryBatchNumber ? `Batch ${item.nearestExpiryBatchNumber}` : undefined
          }
        />
      </dl>
    </div>
  );
}

function Fact({
  label,
  value,
  sub,
  valueClass,
}: {
  label: string;
  value: string;
  sub?: string;
  valueClass?: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-medium uppercase tracking-wider text-foreground-subtle">
        {label}
      </dt>
      <dd className={cn("mt-1 truncate text-base font-semibold tabular-nums sm:text-lg", valueClass)}>
        {value}
      </dd>
      {sub && <p className="mt-0.5 truncate text-[11px] text-foreground-subtle">{sub}</p>}
    </div>
  );
}