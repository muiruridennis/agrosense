// …/sales/components/buyers-dialog.tsx
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Archive, ArchiveRestore, Pencil, Plus, Search, X } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FormField,
  FormSection,
  compactDialogClass,
  dialogBodyClass,
  dialogFooterClass,
  responsiveDialogClass,
  touchInputClass,
} from "@/app/dashboard/components/form-primitives";
import {
  createBuyerSchema,
  type CreateBuyerFormValues,
} from "@/lib/schemas/sales.schemas";
import {
  useArchiveBuyer,
  useBuyers,
  useCreateBuyer,
  useUpdateBuyer,
} from "@/lib/hooks/useSales";
import type { Buyer } from "@/types/sales";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
}

export function BuyersDialog({ open, onOpenChange, farmId }: Props) {
  const [search, setSearch] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [editing, setEditing] = useState<Buyer | null>(null);
  const [creating, setCreating] = useState(false);

  const buyersQuery = useBuyers(farmId, {
    search: search.trim() || undefined,
    includeArchived,
    limit: 200,
    offset: 0,
  });
  const buyers = buyersQuery.data?.items ?? [];

  useEffect(() => {
    if (!open) {
      setSearch("");
      setIncludeArchived(false);
      setEditing(null);
      setCreating(false);
    }
  }, [open]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className={responsiveDialogClass}>
          <DialogHeader className="border-b border-[var(--color-border)] px-4 py-4 sm:px-6">
            <DialogTitle>Buyers</DialogTitle>
            <DialogDescription>
              People and businesses you sell to. Buyers are archived, never
              deleted, because sales and receipts point at them.
            </DialogDescription>
          </DialogHeader>

          <div className={`${dialogBodyClass} space-y-4`}>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name or phone…"
                  className="h-10 pl-9 pr-9"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-foreground-subtle hover:bg-background-subtle"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
              <label className="flex items-center gap-2 text-xs text-foreground-muted">
                <input
                  type="checkbox"
                  checked={includeArchived}
                  onChange={(e) => setIncludeArchived(e.target.checked)}
                  className="size-4 accent-primary"
                />
                Show archived
              </label>
              <Button size="sm" onClick={() => setCreating(true)}>
                <Plus className="mr-1.5 size-4" />
                Add buyer
              </Button>
            </div>

            {buyersQuery.isLoading && (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            )}

            {!buyersQuery.isLoading && buyers.length === 0 && (
              <div className="rounded-lg border border-dashed border-border py-10 text-center">
                <p className="text-sm font-medium">No buyers yet</p>
                <p className="mt-1 text-xs text-foreground-subtle">
                  Add a buyer to sell on credit or keep a record of who bought.
                </p>
              </div>
            )}

            {!buyersQuery.isLoading && buyers.length > 0 && (
              <ul className="divide-y divide-border rounded-lg border border-border">
                {buyers.map((b) => (
                  <li
                    key={b.id}
                    className="flex items-center justify-between gap-3 px-3 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-medium">{b.name}</p>
                        {b.archivedAt && (
                          <Badge variant="outline" className="text-[10px]">
                            Archived
                          </Badge>
                        )}
                      </div>
                      <p className="truncate text-xs text-foreground-subtle">
                        {b.phoneNumber}
                        {b.location ? ` · ${b.location}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label="Edit buyer"
                        onClick={() => setEditing(b)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <ArchiveToggle buyer={b} farmId={farmId} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <DialogFooter className={dialogFooterClass}>
            <Button
              type="button"
              variant="outline"
              className="h-11 sm:h-10"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BuyerFormDialog
        open={creating}
        onOpenChange={setCreating}
        farmId={farmId}
        buyer={null}
      />
      <BuyerFormDialog
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        farmId={farmId}
        buyer={editing}
      />
    </>
  );
}

function ArchiveToggle({ buyer, farmId }: { buyer: Buyer; farmId: string }) {
  const mutation = useArchiveBuyer(farmId);
  const archived = !!buyer.archivedAt;
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-8"
      aria-label={archived ? "Restore buyer" : "Archive buyer"}
      disabled={mutation.isPending}
      onClick={() =>
        mutation.mutate({ buyerId: buyer.id, archive: !archived })
      }
    >
      {archived ? (
        <ArchiveRestore className="size-4" />
      ) : (
        <Archive className="size-4" />
      )}
    </Button>
  );
}

function BuyerFormDialog({
  open,
  onOpenChange,
  farmId,
  buyer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  buyer: Buyer | null;
}) {
  const createMutation = useCreateBuyer(farmId);
  const updateMutation = useUpdateBuyer(farmId, buyer?.id ?? "");
  const isEdit = !!buyer;

  const form = useForm<CreateBuyerFormValues>({
    resolver: zodResolver(createBuyerSchema),
    defaultValues: {
      name: "",
      phoneNumber: "",
      alternatePhone: "",
      idNumber: "",
      location: "",
      notes: "",
    },
  });

  const { register, handleSubmit, reset, formState } = form;

  useEffect(() => {
    if (!open) return;
    reset({
      name: buyer?.name ?? "",
      phoneNumber: buyer?.phoneNumber ?? "",
      alternatePhone: buyer?.alternatePhone ?? "",
      idNumber: buyer?.idNumber ?? "",
      location: buyer?.location ?? "",
      notes: buyer?.notes ?? "",
    });
  }, [open, buyer, reset]);

  const onSubmit = handleSubmit((values) => {
    const payload = {
      name: values.name,
      phoneNumber: values.phoneNumber,
      alternatePhone: values.alternatePhone || undefined,
      idNumber: values.idNumber || undefined,
      location: values.location || undefined,
      notes: values.notes || undefined,
    };
    if (isEdit) {
      updateMutation.mutate(payload, { onSuccess: () => onOpenChange(false) });
    } else {
      createMutation.mutate(payload, { onSuccess: () => onOpenChange(false) });
    }
  });

  const pending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={compactDialogClass}>
        <DialogHeader className="border-b border-[var(--color-border)] px-4 py-4 sm:px-6">
          <DialogTitle>{isEdit ? "Edit buyer" : "Add buyer"}</DialogTitle>
          <DialogDescription>
            The phone number is how a buyer is traced for a credit sale.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className={`${dialogBodyClass} space-y-4`}>
            <FormSection columns={1}>
              <FormField
                label="Name"
                span="full"
                error={formState.errors.name?.message}
              >
                <Input
                  className={touchInputClass}
                  maxLength={150}
                  {...register("name")}
                />
              </FormField>
              <FormField
                label="Phone number"
                span="full"
                error={formState.errors.phoneNumber?.message}
              >
                <Input
                  className={touchInputClass}
                  maxLength={25}
                  placeholder="07XX XXX XXX or +2547…"
                  {...register("phoneNumber")}
                />
              </FormField>
              <FormField label="Alternate phone (optional)" span="full">
                <Input
                  className={touchInputClass}
                  maxLength={25}
                  {...register("alternatePhone")}
                />
              </FormField>
              <FormField label="ID number (optional)" span="full">
                <Input
                  className={touchInputClass}
                  maxLength={30}
                  {...register("idNumber")}
                />
              </FormField>
              <FormField label="Location (optional)" span="full">
                <Input
                  className={touchInputClass}
                  maxLength={200}
                  placeholder="Village, market or stall"
                  {...register("location")}
                />
              </FormField>
              <FormField label="Notes (optional)" span="full">
                <Textarea rows={2} maxLength={1000} {...register("notes")} />
              </FormField>
            </FormSection>
          </div>

          <DialogFooter className={dialogFooterClass}>
            <Button
              type="button"
              variant="outline"
              className="h-11 sm:h-10"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" className="h-11 sm:h-10" disabled={pending}>
              {pending ? "Saving..." : isEdit ? "Save changes" : "Add buyer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}