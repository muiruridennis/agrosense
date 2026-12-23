// …/sales/[saleId]/components/sale-detail-tabs.tsx
"use client";

import { Banknote, CheckCircle2, Package, Receipt } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { SalesAccess } from "@/lib/sales/access";
import { useSalePayments, useAcknowledgement } from "@/lib/hooks/useSales";
import type { SaleView } from "@/types/sales";

import { SaleLinesTable } from "./sale-lines-table";
import { SalePaymentsTable } from "./sale-payments-table";
import { SaleDeliveriesTab } from "./sale-deliveries-tab";
import { SaleAcknowledgementTab } from "./sale-acknowledgement-tab";

interface Props {
  sale: SaleView;
  farmId: string;
  access: SalesAccess;
}

export function SaleDetailTabs({ sale, farmId, access }: Props) {
  const paymentsQuery = useSalePayments(farmId, sale.id, true);
  const ackQuery = useAcknowledgement(farmId, sale.id);

  const payments = paymentsQuery.data ?? [];
  const livePayments = payments.filter((p) => !p.voidedAt).length;
  const deliveredCount = sale.fulfilment?.lines.filter(
    (l) => l.dispatched > 0,
  ).length ?? 0;

  return (
    <Tabs defaultValue="lines" className="w-full">
      <TabsList className="flex h-auto w-full flex-row items-center gap-1 overflow-x-auto rounded-none border-b border-border bg-transparent p-0 sm:inline-flex sm:w-auto sm:overflow-visible sm:rounded-lg sm:border sm:bg-background-subtle sm:p-1">
        <TabTrigger
          value="lines"
          icon={Receipt}
          label="Lines"
          shortLabel="Lines"
          count={sale.lines.length}
        />
        <TabTrigger
          value="payments"
          icon={Banknote}
          label="Payments"
          shortLabel="Paid"
          count={livePayments}
          loading={paymentsQuery.isLoading}
        />
        <TabTrigger
          value="deliveries"
          icon={Package}
          label="Deliveries"
          shortLabel="Sent"
          count={deliveredCount}
        />
        <TabTrigger
          value="confirmation"
          icon={CheckCircle2}
          label="Buyer confirmation"
          shortLabel="Confirm"
          count={ackQuery.data?.state === "confirmed" ? 1 : 0}
          loading={ackQuery.isLoading}
        />
      </TabsList>

      <div className="mt-5">
        <TabsContent value="lines" className="m-0">
          <SaleLinesTable sale={sale} />
        </TabsContent>
        <TabsContent value="payments" className="m-0">
          <SalePaymentsTable
            sale={sale}
            farmId={farmId}
            payments={payments}
            loading={paymentsQuery.isLoading}
            access={access}
          />
        </TabsContent>
        <TabsContent value="deliveries" className="m-0">
          <SaleDeliveriesTab sale={sale} farmId={farmId} />
        </TabsContent>
        <TabsContent value="confirmation" className="m-0">
          <SaleAcknowledgementTab
            sale={sale}
            farmId={farmId}
            access={access}
            ack={ackQuery.data}
            loading={ackQuery.isLoading}
          />
        </TabsContent>
      </div>
    </Tabs>
  );
}

function TabTrigger({
  value,
  icon: Icon,
  label,
  shortLabel,
  count,
  loading,
}: {
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  shortLabel: string;
  count: number;
  loading?: boolean;
}) {
  return (
    <TabsTrigger
      value={value}
      className="group relative flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 border-transparent bg-transparent px-3 py-2.5 text-sm font-medium text-foreground-muted transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:border-primary data-[state=active]:text-foreground sm:rounded-md sm:border sm:border-transparent sm:px-3.5 sm:py-1.5 sm:data-[state=active]:border-border sm:data-[state=active]:bg-card sm:data-[state=active]:shadow-sm"
    >
      <Icon className="size-4 shrink-0" />
      <span className="hidden sm:inline">{label}</span>
      <span className="sm:hidden">{shortLabel}</span>
      {!loading && (
        <span
          className={`ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-background-subtle px-1.5 text-[10px] font-semibold tabular-nums text-foreground-muted transition-colors group-data-[state=active]:bg-primary group-data-[state=active]:text-primary-foreground ${count === 0 ? "opacity-60" : ""}`}
        >
          {count}
        </span>
      )}
    </TabsTrigger>
  );
}