"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Plus, Search, X } from "lucide-react";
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
import { usePayments } from "@/lib/hooks/useFinance";
import { PAYMENT_METHOD_LABEL, periodRange } from "@/utils/finance.utils";
import { PaymentDirection, PaymentMethod } from "@/types/finance";
import { PaymentsTable } from "../components/payments-table";
import { RecordPaymentDialog } from "../components/record-payment-dialog";
import { FinancePageHeader } from "../components/finance-page-header";
import {
  TablePagination,
  DEFAULT_PAGE_SIZE,
} from "@/app/dashboard/farms/[farmId]/inventory/components/table-pagination";

export default function PaymentsPage() {
  const router = useRouter();
  const { farmId } = useScope();
  const [recordOpen, setRecordOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [direction, setDirection] = useState<string>("all");
  const [method, setMethod] = useState<string>("all");
  const [includeVoided, setIncludeVoided] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const range = useMemo(() => periodRange("last_90_days"), []);

  const filters = useMemo(
    () => ({
      from: range.from,
      to: range.to,
      direction:
        direction === "all" ? undefined : (direction as PaymentDirection),
      method: method === "all" ? undefined : (method as PaymentMethod),
      entryId: search.trim() || undefined,
      includeVoided,
      limit: pageSize,
      offset: (page - 1) * pageSize,
    }),
    [range, direction, method, search, includeVoided, page, pageSize],
  );

  const q = usePayments(farmId ?? "", filters);
  const items = q.data?.items ?? [];
  const total = q.data?.total ?? 0;

  return (
    <div className="space-y-6">
      <FinancePageHeader
        icon={CreditCard}
        title="Payments"
        subtitle="Every cash movement, in and out — record payments against costs, or receipts against revenue."
        actions={
          <Button size="sm" onClick={() => setRecordOpen(true)}>
            <Plus className="mr-1.5 size-4" />
            Record payment
          </Button>
        }
      />

      <Card className="p-4">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Entry ID..."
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
            value={direction}
            onValueChange={(v) => {
              setDirection(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10">
              <SelectValue placeholder="All directions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All directions</SelectItem>
              <SelectItem value="in">Money in</SelectItem>
              <SelectItem value="out">Money out</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={method}
            onValueChange={(v) => {
              setMethod(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10">
              <SelectValue placeholder="All methods" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All methods</SelectItem>
              {Object.values(PaymentMethod).map((m) => (
                <SelectItem key={m} value={m}>
                  {PAYMENT_METHOD_LABEL[m]}
                </SelectItem>
              ))}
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

      <PaymentsTable
        payments={items}
        loading={q.isLoading}
        onOpen={(p) =>
          router.push(`/dashboard/farms/${farmId}/finance/payments/${p.id}`)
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
          noun="payments"
        />
      )}

      <RecordPaymentDialog
        open={recordOpen}
        onOpenChange={setRecordOpen}
        farmId={farmId ?? ""}
      />
    </div>
  );
}
