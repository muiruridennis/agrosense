"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Shield,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { apiClient, ApiError } from "@/lib/api/client";
import { AuthShell } from "../login-with-code/components/auth-shell";

// ── Schema ─────────────────────────────────────────────────────────────
const passwordSchema = z
  .object({
    password: z
      .string()
      .min(8, "At least 8 characters")
      .regex(/[A-Za-z]/, "Include a letter")
      .regex(/[0-9]/, "Include a number"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;

// ── Requirements ───────────────────────────────────────────────────────
const REQUIREMENTS = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "Contains a letter", test: (p: string) => /[A-Za-z]/.test(p) },
  { label: "Contains a number", test: (p: string) => /[0-9]/.test(p) },
];

// ── Component ──────────────────────────────────────────────────────────
export default function SetPasswordPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    mode: "onSubmit",
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const password = watch("password") ?? "";
  const allRequirementsMet = REQUIREMENTS.every((r) => r.test(password));

  const onSubmit = handleSubmit(async (values) => {
    setSubmitted(true);
    setIsSubmitting(true);
    try {
      await apiClient.post("/auth/set-password", {
        password: values.password,
      });
      toast.success("Password set", {
        description: "Taking you to your dashboard...",
      });
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.statusCode === 409) {
          // Password already set — user is already logged in
          router.push("/dashboard");
          return;
        }
        toast.error(err.message);
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  });

  return (
    <AuthShell
      title="Set your password"
      description="Choose a password you'll remember. You'll use it to log in next time."
      subtitle="One more step to access your farm"
      footer={
        <div className="flex items-center gap-2 text-xs text-muted-foreground/60">
          <Shield className="h-3.5 w-3.5" />
          <span>Your password is encrypted and secure</span>
        </div>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {/* New password */}
        <div className="space-y-1.5">
          <Label htmlFor="password" className="text-sm font-medium">
            New Password
          </Label>
          <div className="relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/60">
              <Lock className="h-4 w-4" />
            </div>
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter a password"
              className="pl-9 pr-10 h-11"
              autoComplete="new-password"
              disabled={isSubmitting}
              {...register("password")}
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              tabIndex={-1}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Requirements checklist */}
          <div className="mt-2 space-y-1">
            {REQUIREMENTS.map((req, i) => {
              const met = req.test(password);
              return (
                <div
                  key={i}
                  className="flex items-center gap-2 text-xs"
                >
                  <span
                    className={`flex size-4 items-center justify-center rounded-full transition-colors ${
                      met
                        ? "bg-success-bg text-success"
                        : "bg-muted text-muted-foreground/60"
                    }`}
                  >
                    {met ? (
                      <Check className="size-3" />
                    ) : (
                      <X className="size-3" />
                    )}
                  </span>
                  <span
                    className={
                      met ? "text-muted-foreground" : "text-muted-foreground/70"
                    }
                  >
                    {req.label}
                  </span>
                </div>
              );
            })}
          </div>

          {errors.password && (
            <p className="text-sm text-destructive">{errors.password.message}</p>
          )}
        </div>

        {/* Confirm */}
        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword" className="text-sm font-medium">
            Confirm Password
          </Label>
          <div className="relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/60">
              <Lock className="h-4 w-4" />
            </div>
            <Input
              id="confirmPassword"
              type={showConfirm ? "text" : "password"}
              placeholder="Confirm your password"
              className="pl-9 pr-10 h-11"
              autoComplete="new-password"
              disabled={isSubmitting}
              {...register("confirmPassword")}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              tabIndex={-1}
            >
              {showConfirm ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="text-sm text-destructive">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        {/* Submit */}
        <Button
          type="submit"
          className="w-full h-11 bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-all"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
              Setting password...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              Set Password
              <ArrowRight className="h-4 w-4" />
            </span>
          )}
        </Button>
      </form>

      {/* Helper */}
      <div className="mt-5 rounded-lg border border-border/50 bg-muted/50 p-3">
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Tip:</span> Use a
          password you don't use anywhere else. A mix of letters and numbers is
          easiest to remember.
        </p>
      </div>
    </AuthShell>
  );
}