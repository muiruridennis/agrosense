// components/farm-records/record-detail-dialog-placeholder.tsx
"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Props {
  recordId: string;
  onClose: () => void;
}

/**
 * Placeholder — the flock page owns the real RecordDetailDialog.
 * Drop-in swap: import that component here and render it with the
 * same `recordId` / `onClose` props. Everything else on the page is
 * already wired to open this on row click.
 */
export function RecordDetailDialogPlaceholder({ recordId, onClose }: Props) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogHeader>
        <DialogTitle>Record detail</DialogTitle>
      </DialogHeader>
      <DialogContent>
        <p className="text-sm text-muted-foreground">
          Detail view for <code className="text-xs">{recordId}</code> — wire this
          to <code>RecordDetailDialog</code>.
        </p>
      </DialogContent>
    </Dialog>
  );
}