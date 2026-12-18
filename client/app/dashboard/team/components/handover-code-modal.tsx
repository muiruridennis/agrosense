"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Check, Copy, Clock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CreateMemberResult } from "@/types/farm-members";
import { toast } from "sonner";

interface Props {
  result: CreateMemberResult | null;
  onClose: () => void;
}

export function HandoverCodeModal({ result, onClose }: Props) {
  const [copied, setCopied] = useState(false);
  const [copiedManually, setCopiedManually] = useState(false);
  const [remaining, setRemaining] = useState<number>(0);

  const code = result?.loginCode?.code ?? "";
  const expiresAt = result?.loginCode?.expiresAt ?? "";
  const memberName = result?.member.user.fullName ?? "";
  const phone = result?.member.user.phoneNumber ?? "";

  // Stable function — used by both effects below.
  const updateRemaining = useCallback(() => {
    if (!expiresAt) {
      setRemaining(0);
      return;
    }
    const ms = new Date(expiresAt).getTime() - Date.now();
    setRemaining(Math.max(0, Math.floor(ms / 1000)));
  }, [expiresAt]);

  // Reset local state when a new code arrives.
  useEffect(() => {
    if (result) {
      setCopied(false);
      setCopiedManually(false);
      updateRemaining();
    }
  }, [result, updateRemaining]);

  // Live countdown.
  useEffect(() => {
    if (!expiresAt) return;
    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [expiresAt, updateRemaining]);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setCopiedManually(true);
      toast.success("Code copied to clipboard");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Could not copy — select the code and copy it manually");
    }
  };

  const onSelectManual = () => {
    setCopiedManually(true);
  };

  const canClose = copiedManually;

  const handleClose = () => {
    if (!canClose) return;
    onClose();
  };

  if (!result) return null;

  // Countdown text
  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;
  const countdownText =
    hours > 0
      ? `${hours}h ${minutes}m`
      : `${minutes}m ${seconds.toString().padStart(2, "0")}s`;
  const isExpired = remaining === 0;
  const isUrgent = remaining > 0 && remaining < 3600;

  return (
    <Dialog open={!!result} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="fixed z-50 flex flex-col gap-0 p-0 inset-x-0 bottom-0 top-auto max-h-[92dvh] w-full translate-x-0 translate-y-0 rounded-t-2xl rounded-b-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:max-h-[85vh] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:w-full sm:max-w-md overflow-hidden border border-border bg-[var(--color-background-elevated)] shadow-2xl">
        {/* Warning header */}
        <div className="border-b border-border bg-warning-bg px-5 py-4">
          <div className="flex gap-3">
            <AlertTriangle className="size-5 shrink-0 text-warning" />
            <div>
              <DialogTitle className="text-base font-semibold text-warning">
                This code will be shown only once
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs text-warning/90">
                If you close this window without copying the code,{" "}
                {memberName} won't be able to log in until you send a new one.
              </DialogDescription>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="px-5 py-6 space-y-5">
          {/* Member info */}
          <div className="text-center">
            <p className="text-xs font-medium uppercase tracking-wide text-foreground-subtle">
              Login code for
            </p>
            <p className="mt-1 text-sm font-medium text-foreground">
              {memberName}
            </p>
            <p className="text-xs text-foreground-subtle">{phone}</p>
          </div>

          {/* Code display */}
          <div
            className={`
              relative rounded-xl border-2 border-dashed p-6 text-center
              ${
                isExpired
                  ? "border-danger/40 bg-danger-bg"
                  : isUrgent
                    ? "border-warning/40 bg-warning-bg"
                    : "border-primary/30 bg-primary/[0.04]"
              }
            `}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground-subtle">
              Login code
            </p>
            <p className="mt-3 select-all font-mono text-4xl font-bold tracking-[0.15em] text-foreground">
              {code}
            </p>
            <div className="mt-3 flex items-center justify-center gap-1.5 text-xs">
              <Clock className="size-3.5 text-foreground-subtle" />
              <span
                className={
                  isExpired
                    ? "font-medium text-danger"
                    : isUrgent
                      ? "font-medium text-warning"
                      : "text-foreground-subtle"
                }
              >
                {isExpired ? "Code expired" : `Expires in ${countdownText}`}
              </span>
            </div>
          </div>

          {/* Primary action: copy */}
          <Button
            type="button"
            onClick={onCopy}
            className="w-full h-12 text-base font-medium"
            size="lg"
          >
            {copied ? (
              <>
                <Check className="mr-2 size-5" />
                Copied to clipboard
              </>
            ) : (
              <>
                <Copy className="mr-2 size-5" />
                Copy code
              </>
            )}
          </Button>

          {/* Next steps */}
          <div className="rounded-md border border-border bg-background-subtle p-3">
            <p className="text-xs text-foreground-muted">
              <span className="font-medium text-foreground">Next step:</span>{" "}
              {memberName} opens AgroSense, taps "Log in with code", enters
              their phone number and this code. They'll then be asked to set a
              password.
            </p>
          </div>

          {/* Manual acknowledgement */}
          {!copiedManually && (
            <button
              type="button"
              onClick={onSelectManual}
              className="w-full text-center text-xs text-foreground-subtle underline-offset-2 hover:text-foreground hover:underline"
            >
              I've written the code down instead
            </button>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="border-t border-border bg-background-subtle px-5 py-3">
          <Button
            type="button"
            variant={canClose ? "default" : "outline"}
            className="h-11 w-full sm:h-10 sm:w-auto"
            onClick={handleClose}
            disabled={!canClose}
            title={
              canClose
                ? "Close and continue"
                : "Copy the code or confirm you've written it down first"
            }
          >
            {canClose ? "Done" : "Copy the code first"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}