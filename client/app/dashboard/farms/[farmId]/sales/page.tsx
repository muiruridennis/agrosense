// app/dashboard/farms/[farmId]/sales/page.tsx
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Receipt, RefreshCw, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useScope } from "@/lib/hooks/useScope";
import { useSales } from "@/lib/hooks/useSales";
import { useSalesAccess } from "@/lib/sales/access";
import { buildSaleAttention } from "@/lib/sales/insights";
import type { StatusFilter } from "@/lib/sales/list";

import { SaleAttentionPanel } from "./components/sale-attention-panel";
import { SaleKpis } from "./components/sale-kpis";
import { SaleTable } from "./components/sale-table";
import { CreateSaleDialog } from "./components/create-sale-dialog";
import { BuyersDialog } from "./components/buyers-dialog";
import { EmptyState } from "./components/empty-state";

export default function SalesPage() {
  const router = useRouter();
  const { farmId } = useScope();
  const access = useSalesAccess();

  const [createOpen, setCreateOpen] = useState(false);
  const [buyersOpen, setBuyersOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [includeVoided, setIncludeVoided] = useState(false);

  const id = farmId ?? "";

  // One list request for the page. The backend list is server-paginated, but
  // the table filters/sorts the loaded set client-side (like Inventory does).
  const salesQuery = useSales(id, {
    includeVoided,
    limit: 200,
    offset: 0,
  });

  const sales = useMemo(() => salesQuery.data?.items ?? [], [salesQuery.data]);
  const attention = useMemo(() => buildSaleAttention(sales), [sales]);

  if (!farmId) return <EmptyState />;

  if (!access.canView) {
    return (
      <Card className="flex flex-col items-center gap-3 p-12 text-center">
        <Receipt className="size-10 text-foreground-subtle" />
        <div>
          <p className="font-medium">Sales is for managers and owners</p>
          <p className="text-sm text-foreground-muted">
            Ask a manager or the farm owner for access to sales records.
          </p>
        </div>
      </Card>
    );
  }

  const isLoading = salesQuery.isLoading;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Sales</h1>
          <p className="text-sm text-foreground-muted">
            What was sold, who bought it, and what has been paid.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="Refresh sales" onClick={() => salesQuery.refetch()} disabled={salesQuery.isFetching}>
            <RefreshCw className={salesQuery.isFetching ? "size-4 animate-spin" : "size-4"} />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setBuyersOpen(true)}
          >
            <Users className="mr-1.5 size-4" />
            Buyers
          </Button>
          {access.canManage && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1.5 size-4" />
              Record sale
            </Button>
          )}
        </div>
      </div>

      {salesQuery.isError && (
        <Card role="alert" className="flex-row items-center justify-between gap-3 p-4">
          <p className="text-sm text-danger">Sales didn’t load. Check your connection and try again.</p>
          <Button variant="outline" size="sm" onClick={() => salesQuery.refetch()}>Try again</Button>
        </Card>
      )}

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-2xl lg:h-52" />
      ) : salesQuery.data ? (
        <SaleKpis
          sales={sales}
          onSelect={(status) => {
            setStatusFilter(status);
            document.getElementById("sales-list")?.scrollIntoView();
          }}
        />
      ) : null}

      {!isLoading && attention.length > 0 && (
        <SaleAttentionPanel
          rows={attention}
          farmId={farmId}
          onOpen={(saleId) =>
            router.push(`/dashboard/farms/${farmId}/sales/${saleId}`)
          }
        />
      )}

      <section id="sales-list" className="scroll-mt-20 space-y-3">
        <h2 className="text-lg font-semibold">Sales records</h2>
        {isLoading ? (
          <Card className="space-y-2 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </Card>
        ) : !salesQuery.data ? null : (
          <SaleTable
            sales={sales}
            farmId={farmId}
            canManage={access.canManage}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            includeVoided={includeVoided}
            onIncludeVoidedChange={setIncludeVoided}
            onOpen={(sale) =>
              router.push(`/dashboard/farms/${farmId}/sales/${sale.id}`)
            }
            onCreate={() => setCreateOpen(true)}
          />
        )}
      </section>

      <CreateSaleDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        farmId={farmId}
      />
      <BuyersDialog
        open={buyersOpen}
        onOpenChange={setBuyersOpen}
        farmId={farmId}
      />
    </div>
  );
}