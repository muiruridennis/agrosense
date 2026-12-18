"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Lock, Phone, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "./components/auth-shell";
import { CodeInput } from "./components/code-input";
import { useLoginWithCode } from "@/lib/hooks/useAuth";

export default function LoginWithCodePage() {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const mutation = useLoginWithCode();

  const phoneError =
    submitted && !phone.trim()
      ? "Phone number is required"
      : submitted && !/^\+?[0-9\s\-()]+$/.test(phone.trim())
        ? "Enter a valid phone number"
        : null;

  const codeError =
    submitted && code.replace(/[^A-Z0-9]/g, "").length !== 6
      ? "The code is 6 characters"
      : null;

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (phoneError || codeError) return;
    if (!phone.trim() || code.replace(/[^A-Z0-9]/g, "").length !== 6) return;
    mutation.mutate({ phone: phone.trim(), code });
  };

  return (
    <AuthShell
      title="Log in with your code"
      description="Enter the code your farm manager gave you."
      subtitle="You've been invited to a farm on AgroSense"
      footer={
        <>
          <p className="text-sm text-muted-foreground">
            Already have a password?{" "}
            <Link
              href="/login"
              className="font-medium text-primary hover:underline"
            >
              Sign in normally
            </Link>
          </p>
          <div className="flex items-center gap-2 text-xs text-muted-foreground/60">
            <Shield className="h-3.5 w-3.5" />
            <span>Your data is encrypted and secure</span>
          </div>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {/* Phone */}
        <div className="space-y-1.5">
          <Label htmlFor="phone" className="text-sm font-medium">
            Phone Number
          </Label>
          <div className="relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/60">
              <Phone className="h-4 w-4" />
            </div>
            <Input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0722 000 000"
              autoComplete="tel"
              className="pl-9 h-11"
              disabled={mutation.isPending}
              autoFocus
            />
          </div>
          {phoneError && (
            <p className="text-sm text-destructive">{phoneError}</p>
          )}
        </div>

        {/* Code */}
        <div className="space-y-1.5">
          <Label htmlFor="code" className="text-sm font-medium">
            Login Code
          </Label>
          <div className="relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/60">
              <Lock className="h-4 w-4" />
            </div>
            <CodeInput
              id="code"
              value={code}
              onChange={setCode}
              disabled={mutation.isPending}
              className="pl-9"
            />
          </div>
          {codeError && (
            <p className="text-sm text-destructive">{codeError}</p>
          )}
          <p className="text-xs text-muted-foreground">
            The 6-character code from your SMS — with or without the hyphen.
          </p>
        </div>

        {/* Submit */}
        <Button
          type="submit"
          className="w-full h-11 bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-all"
          disabled={mutation.isPending}
        >
          {mutation.isPending ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
              Logging in...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              Log In
              <ArrowRight className="h-4 w-4" />
            </span>
          )}
        </Button>
      </form>

      {/* Helper */}
      <div className="mt-5 rounded-lg border border-border/50 bg-muted/50 p-3">
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Need help?</span>{" "}
          Contact the person who invited you — they can send you a new code.
        </p>
      </div>
    </AuthShell>
  );
}