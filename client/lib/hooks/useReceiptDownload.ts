"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";

/**
 * Fetches the receipt PDF with the auth header and triggers a browser download.
 *
 * A plain <a href> can't send the Bearer token, so this is the correct
 * approach. Also means the browser doesn't cache or prefetch — a receipt
 * number is assigned on the server on first fetch, so we only want this
 * on explicit click.
 */
export function useReceiptDownload(entryId: string) {
  const { farmId } = useScope();

  return useMutation({
    mutationFn: async () => {
      const res = await apiClient.get<Blob>(
        `/farms/${farmId}/finance/revenue/${entryId}/receipt.pdf`,
        undefined,
        { responseType: "blob", responseEncoding: "binary" },
      );

      // res is ApiSuccess<Blob> — but our interceptor returns res.data which
      // is the blob itself. Depending on how apiClient is typed, this may be
      // a Blob directly or still an envelope. Handle both:
      const blob =
        res instanceof Blob ? res : ((res as any)?.data ?? (res as any));

      const url = URL.createObjectURL(
        blob instanceof Blob
          ? blob
          : new Blob([blob], { type: "application/pdf" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = `receipt-${entryId.slice(0, 8)}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not download receipt");
    },
  });
}
