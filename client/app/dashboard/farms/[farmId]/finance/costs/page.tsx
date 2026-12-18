"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Receipt, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useScope } from "@/lib/hooks/useScope";
import { useCosts } from "@/lib//hooks/useFinance";
import { COST_CATEGORY_LABEL, periodRange } from "@/utils/finance.utils";
import { CostCategory, CostEntryType, PaymentStatus } from "@/types/finance";
import { CostsTable } from "../components/costs-table";
import {
  TablePagination,
  DEFAULT_PAGE_SIZE,
} from "@/app/dashboard/farms/[farmId]/inventory/components/table-pagination";
import { AddCostDialog } from "../components/add-cost-dialog";
import { FinancePageHeader } from "../components/finance-page-header";

export default function CostsPage() {
  const router = useRouter();
  const { farmId } = useScope();
  const [addOpen, setAddOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [type, setType] = useState<string>("all");
  const [includeVoided, setIncludeVoided] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const range = useMemo(() => periodRange("last_90_days"), []);

  const filters = useMemo(
    () => ({
      from: range.from,
      to: range.to,
      category: category === "all" ? undefined : (category as CostCategory),
      paymentStatus: status === "all" ? undefined : (status as PaymentStatus),
      entryType: type === "all" ? undefined : (type as CostEntryType),
      counterparty: search.trim() || undefined,
      includeVoided,
      limit: pageSize,
      offset: (page - 1) * pageSize,
    }),
    [range, category, status, type, search, includeVoided, page, pageSize],
  );

  const q = useCosts(farmId ?? "", filters);

  const items = q.data?.items ?? [];
  const total = q.data?.total ?? 0;

  return (
    <div className="space-y-4">
      <FinancePageHeader
        icon={Receipt}
        title="Costs"
        subtitle="Every expense, payable and stock usage across the farm."
        actions={
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="mr-1.5 size-4" />
            Add cost
          </Button>
        }
      />

      <Card className="p-4">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search supplier or invoice..."
              className="h-10 pl-9"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-foreground-subtle hover:bg-background-subtle"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <Select
            value={category}
            onValueChange={(v) => {
              setCategory(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {Object.values(CostCategory).map((c) => (
                <SelectItem key={c} value={c}>
                  {COST_CATEGORY_LABEL[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="unpaid">Unpaid</SelectItem>
              <SelectItem value="partial">Partial</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={type}
            onValueChange={(v) => {
              setType(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="expense">Expense</SelectItem>
              <SelectItem value="stock_purchase">Stock purchase</SelectItem>
              <SelectItem value="stock_usage">Stock usage</SelectItem>
            </SelectContent>
          </Select>

          <label className="flex h-10 items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={includeVoided}
              onChange={(e) => {
                setIncludeVoided(e.target.checked);
                setPage(1);
              }}
              className="size-4"
            />
            Include voided
          </label>
        </div>
      </Card>

      <CostsTable
        costs={items}
        loading={q.isLoading}
        onOpen={(c) =>
          router.push(`/dashboard/farms/${farmId}/finance/costs/${c.id}`)
        }
      />

      {total > pageSize && (
        <TablePagination
          total={total}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(s) => {
            setPageSize(s);
            setPage(1);
          }}
          noun="costs"
        />
      )}

      <AddCostDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        farmId={farmId ?? ""}
      />
    </div>
  );
}
