// …/dispatch/components/dispatch-detail.tsx
"use client";

import { useState } from "react";
import { Check } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DispatchAccess } from "@/lib/dispatch/access";
import { canAuthorize, canCancel, canMarkReady, canRecordReceipt, canRelease, canVoid } from "@/lib/dispatch/insights";
import { cn } from "@/lib/utils";
import { DispatchReceiptStatus, DispatchStatus, type DispatchView } from "@/types/dispatch";
import { PURPOSE_LABEL, RECEIPT_LABEL, STATUS_LABEL, formatDate } from "@/utils/dispatch.utils";

export type DetailAction =
  | { type: "ready" | "authorize" | "release" }
  | { type: "cancel" | "void"; reason: string }
  | { type: "receipt"; receivedByName: string }
  | { type: "dispute"; notes: string };

type Panel = "release" | "cancel" | "void" | "receipt" | "dispute";

const PANEL: Record<Panel, { title: string; confirm: string; field?: string; min: number; max: number }> = {
  release: { title: "Stock leaves inventory now. Only a manager can reverse this.", confirm: "Release goods", min: 0, max: 0 },
  cancel: { title: "Why cancel this dispatch?", confirm: "Cancel dispatch", field: "Reason", min: 3, max: 300 },
  void: { title: "Voiding returns the stock to inventory.", confirm: "Void dispatch", field: "Reason", min: 3, max: 300 },
  receipt: { title: "Who received the goods?", confirm: "Confirm receipt", field: "Name", min: 1, max: 150 },
  dispute: { title: "What is wrong with the delivery?", confirm: "Record dispute", field: "Details", min: 1, max: 1000 },
};

const num = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 3 });

export function DispatchDetail({
  dispatch: d,
  access,
  onAction,
  onEdit,
}: {
  dispatch: DispatchView;
  access: DispatchAccess;
  onAction: (action: DetailAction) => Promise<unknown>;
  onEdit: () => void;
}) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (action: DetailAction) => {
    setBusy(true);
    setError("");
    try {
      await onAction(action);
      setPanel(null);
    } catch (e) {
      // Axios puts the server's explanation on response.data.message.
      const err = e as { response?: { data?: { message?: string } }; message?: string };
      setError(err.response?.data?.message ?? err.message ?? "That didn’t work. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const open = (p: Panel) => {
    setPanel(p);
    setText(p === "receipt" ? (d.recipientName ?? "") : "");
    setError("");
  };
  const confirm = () => {
    const value = text.trim();
    if (panel === "release") run({ type: "release" });
    else if (panel === "cancel" || panel === "void") run({ type: panel, reason: value });
    else if (panel === "receipt") run({ type: "receipt", receivedByName: value });
    else if (panel === "dispute") run({ type: "dispute", notes: value });
  };

  const closed = d.status === DispatchStatus.CANCELLED || d.status === DispatchStatus.VOIDED;
  const short = d.stockCheck?.filter((s) => !s.sufficient) ?? [];
  const steps = [
    { label: "Prepared", done: true, at: d.createdAt },
    { label: "Ready", done: !!d.readyAt, at: d.readyAt },
    ...(d.authorizationRequired ? [{ label: "Authorized", done: !!d.authorizedAt, at: d.authorizedAt }] : []),
    { label: "Released", done: !!d.dispatchedAt, at: d.dispatchedAt },
    { label: "Received", done: d.receiptStatus === DispatchReceiptStatus.RECEIVED, at: d.receivedAt },
  ];

  return (
    <div className="space-y-6">
      <header className="theme-dark rounded-2xl border border-border bg-card p-5 text-foreground sm:p-7">
        <div className="flex flex-wrap items-center gap-2 text-sm text-foreground-muted">
          <span>{d.dispatchNumber} · {PURPOSE_LABEL[d.purpose]} · {formatDate(d.dispatchDate)}</span>
          <Badge variant="outline">{STATUS_LABEL[d.status]}</Badge>
          {d.receiptStatus && (
            <Badge variant="outline" className={cn(d.receiptStatus === DispatchReceiptStatus.DISPUTED && "border-danger text-danger")}>
              {RECEIPT_LABEL[d.receiptStatus]}
            </Badge>
          )}
        </div>
        <h1 className="mt-2 break-words text-3xl font-semibold tracking-tight">{d.recipientName ?? "No recipient yet"}</h1>
        <p className="text-sm text-foreground-muted">{[d.destinationLocation, d.recipientPhone].filter(Boolean).join(" · ")}</p>
        {!closed && (
          <ol className="mt-6 flex flex-col gap-3 sm:flex-row">
            {steps.map((s) => (
              <li key={s.label} className={cn("flex-1 border-l-4 pl-3 sm:border-t-4 sm:border-l-0 sm:pt-3 sm:pl-0", s.done ? "border-signal" : "border-muted")}>
                <p className={cn("flex items-center gap-1 text-sm font-medium", !s.done && "text-foreground-subtle")}>
                  {s.done && <Check className="size-4" />} {s.label}
                </p>
                <p className="text-caption text-foreground-subtle">{s.done && s.at ? formatDate(s.at.slice(0, 10)) : "Pending"}</p>
              </li>
            ))}
          </ol>
        )}
      </header>

      {closed && (
        <p className="rounded-lg bg-muted p-4 text-sm">
          {STATUS_LABEL[d.status]}: {d.voidReason ?? d.cancellationReason}
        </p>
      )}
      {d.receiptNotes && <p className="rounded-lg bg-muted p-4 text-sm">Delivery note: {d.receiptNotes}</p>}
      {short.length > 0 && (
        <p role="alert" className="rounded-lg bg-danger-bg p-4 text-sm text-danger">
          Not enough stock: {short.map((s) => `${s.name} needs ${num(s.requested)} ${s.unit}, ${num(s.available)} available`).join("; ")}.
        </p>
      )}

      <div className="card overflow-hidden">
        <Table>
          <TableHeader className="bg-table-header">
            <TableRow>
              <TableHead className="px-4">Item</TableHead>
              <TableHead className="px-4 text-right">Quantity</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {d.lines?.map((l) => (
              <TableRow key={l.id}>
                <TableCell className="px-4 py-3 whitespace-normal">
                  <p className="font-medium">{l.productNameSnapshot}</p>
                  {l.notes && <p className="text-caption text-foreground-subtle">{l.notes}</p>}
                </TableCell>
                <TableCell className="px-4 py-3 text-right tabular-nums">
                  <p className="font-semibold">
                    {l.saleQuantity != null ? `${num(l.saleQuantity)} ${l.saleUnitSnapshot}` : `${num(l.quantity)} ${l.unitSnapshot}`}
                  </p>
                  {l.saleQuantity != null && l.saleUnitSnapshot !== l.unitSnapshot && (
                    <p className="text-caption text-foreground-subtle">{num(l.quantity)} {l.unitSnapshot} from stock</p>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {d.notes && <p className="text-sm text-foreground-muted">{d.notes}</p>}

      <div className="card sticky bottom-0 space-y-3 p-4">
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {panel ? (
          <>
            <p className="text-sm font-medium">{PANEL[panel].title}</p>
            {PANEL[panel].field &&
              (panel === "receipt" ? (
                <Input aria-label={PANEL[panel].field} value={text} maxLength={PANEL[panel].max} onChange={(e) => setText(e.target.value)} />
              ) : (
                <Textarea aria-label={PANEL[panel].field} placeholder={PANEL[panel].field} value={text} maxLength={PANEL[panel].max} onChange={(e) => setText(e.target.value)} />
              ))}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPanel(null)}>Go back</Button>
              <Button disabled={busy || text.trim().length < PANEL[panel].min} onClick={confirm}>
                {busy ? "Working…" : PANEL[panel].confirm}
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {d.status === DispatchStatus.READY && d.authorizationRequired && !d.authorizedAt && !access.canAuthorize && (
              <p className="mr-auto text-sm text-foreground-muted">Waiting for a manager to authorize.</p>
            )}
            {d.status === DispatchStatus.DRAFT && !d.recipientName && (
              <p className="mr-auto text-sm text-foreground-muted">Add a recipient before marking this ready.</p>
            )}
            {access.canOperate && canCancel(d).allowed && <Button variant="ghost" onClick={() => open("cancel")}>Cancel dispatch</Button>}
            {access.canVoid && canVoid(d).allowed && <Button variant="ghost" className="text-danger" onClick={() => open("void")}>Void</Button>}
            {access.canOperate && canRecordReceipt(d).allowed && (
              <>
                {d.receiptStatus !== DispatchReceiptStatus.DISPUTED && <Button variant="outline" onClick={() => open("dispute")}>Report a problem</Button>}
                {d.receiptStatus !== DispatchReceiptStatus.RECEIVED && <Button onClick={() => open("receipt")}>Confirm receipt</Button>}
              </>
            )}
            {access.canOperate && d.status === DispatchStatus.DRAFT && (
              <Button variant="outline" onClick={onEdit}>Edit draft</Button>
            )}
            {access.canOperate && d.status === DispatchStatus.DRAFT && (
              <Button disabled={busy || !canMarkReady(d).allowed} onClick={() => run({ type: "ready" })}>Mark ready</Button>
            )}
            {access.canAuthorize && canAuthorize(d).allowed && (
              <Button disabled={busy} onClick={() => run({ type: "authorize" })}>Authorize</Button>
            )}
            {access.canOperate && canRelease(d).allowed && (
              <Button disabled={short.length > 0} onClick={() => open("release")}>Release goods</Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}