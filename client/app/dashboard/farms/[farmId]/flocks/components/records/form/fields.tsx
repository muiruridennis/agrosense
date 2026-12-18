// app/dashboard/farms/[farmId]/flocks/components/records/form/fields.tsx
"use client";

import { useId } from "react";
import { Minus, Plus } from "lucide-react";
import {
  useController,
  useFormContext,
  type Path,
} from "react-hook-form";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  parseWhole,
  sanitizeDecimal,
  sanitizeWhole,
  type RecordFormValues,
} from "@/lib/flock-records/form";

export type FieldName = Path<RecordFormValues>;

/* ── Layout ─────────────────────────────────────────────────────────── */

interface SectionCardProps {
  id: string;
  title: string;
  description?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}

export function SectionCard({
  id,
  title,
  description,
  aside,
  children,
}: SectionCardProps) {
  return (
    <section
      id={id}
      className="scroll-mt-24 rounded-2xl border border-border bg-card"
    >
      <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold text-foreground">{title}</h2>
          {description && (
            <p className="mt-0.5 text-[11.5px] text-foreground-subtle">
              {description}
            </p>
          )}
        </div>
        {aside}
      </header>
      <div className="space-y-4 p-4">{children}</div>
    </section>
  );
}

interface FieldShellProps {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

export function FieldShell({
  id,
  label,
  required,
  hint,
  error,
  className,
  children,
}: FieldShellProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label
        htmlFor={id}
        className="block text-[12px] font-medium text-foreground"
      >
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-[11px] text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[11px] text-foreground-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Select the whole value on focus so typing replaces a prefilled "0". */
const selectAll = (e: React.FocusEvent<HTMLInputElement>) =>
  e.currentTarget.select();

function useTextField(name: FieldName) {
  const { control } = useFormContext<RecordFormValues>();
  const { field, fieldState } = useController({ name, control });
  return {
    field,
    value: typeof field.value === "string" ? field.value : "",
    error: fieldState.error?.message,
  };
}

/* ── Whole-number input with − / + (mortality, culls, sick) ──────────── */

interface CountFieldProps {
  name: FieldName;
  label: string;
  hint?: string;
  className?: string;
}

export function CountField({ name, label, hint, className }: CountFieldProps) {
  const id = useId();
  const { field, value, error } = useTextField(name);

  const current = parseWhole(value);
  const base = current === null || Number.isNaN(current) ? 0 : current;
  const step = (delta: number) =>
    field.onChange(String(Math.max(0, base + delta)));

  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-10 w-10 shrink-0"
          aria-label={`Decrease ${label.toLowerCase()}`}
          disabled={base <= 0}
          onClick={() => step(-1)}
        >
          <Minus className="h-4 w-4" />
        </Button>
        <Input
          id={id}
          ref={field.ref}
          name={field.name}
          value={value}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          placeholder="0"
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={cn(
            "h-10 text-center text-[15px] font-semibold tabular-nums",
            error && "border-destructive/60",
          )}
          onFocus={selectAll}
          onBlur={field.onBlur}
          onChange={(e) => field.onChange(sanitizeWhole(e.target.value))}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-10 w-10 shrink-0"
          aria-label={`Increase ${label.toLowerCase()}`}
          onClick={() => step(1)}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
    </FieldShell>
  );
}

/* ── Plain whole number (egg trays / loose / count) ──────────────────── */

interface WholeFieldProps {
  name: FieldName;
  label: string;
  placeholder?: string;
  className?: string;
}

export function WholeField({
  name,
  label,
  placeholder = "0",
  className,
}: WholeFieldProps) {
  const id = useId();
  const { field, value, error } = useTextField(name);

  return (
    <FieldShell id={id} label={label} error={error} className={className}>
      <Input
        id={id}
        ref={field.ref}
        name={field.name}
        value={value}
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn("h-10 tabular-nums", error && "border-destructive/60")}
        onFocus={selectAll}
        onBlur={field.onBlur}
        onChange={(e) => field.onChange(sanitizeWhole(e.target.value))}
      />
    </FieldShell>
  );
}

/* ── Decimal input with a unit suffix ────────────────────────────────── */

interface DecimalFieldProps {
  name: FieldName;
  label: string;
  unit?: string;
  placeholder?: string;
  required?: boolean;
  hint?: string;
  allowNegative?: boolean;
  className?: string;
}

export function DecimalField({
  name,
  label,
  unit,
  placeholder = "0",
  required,
  hint,
  allowNegative,
  className,
}: DecimalFieldProps) {
  const id = useId();
  const { field, value, error } = useTextField(name);

  return (
    <FieldShell
      id={id}
      label={label}
      required={required}
      hint={hint}
      error={error}
      className={className}
    >
      <div className="relative">
        <Input
          id={id}
          ref={field.ref}
          name={field.name}
          value={value}
          inputMode="decimal"
          autoComplete="off"
          placeholder={placeholder}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={cn(
            "h-10 tabular-nums",
            unit && "pr-10",
            error && "border-destructive/60",
          )}
          onFocus={selectAll}
          onBlur={field.onBlur}
          onChange={(e) =>
            field.onChange(sanitizeDecimal(e.target.value, allowNegative))
          }
        />
        {unit && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] text-foreground-subtle">
            {unit}
          </span>
        )}
      </div>
    </FieldShell>
  );
}

/* ── Free text ───────────────────────────────────────────────────────── */

interface TextFieldProps {
  name: FieldName;
  label: string;
  placeholder?: string;
  maxLength?: number;
  /** id of a <datalist> offering suggestions */
  list?: string;
  required?: boolean;
  hint?: string;
  className?: string;
}

export function TextField({
  name,
  label,
  placeholder,
  maxLength,
  list,
  required,
  hint,
  className,
}: TextFieldProps) {
  const id = useId();
  const { field, value, error } = useTextField(name);

  return (
    <FieldShell
      id={id}
      label={label}
      required={required}
      hint={hint}
      error={error}
      className={className}
    >
      <Input
        id={id}
        ref={field.ref}
        name={field.name}
        value={value}
        list={list}
        maxLength={maxLength}
        autoComplete="off"
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={cn("h-10", error && "border-destructive/60")}
        onBlur={field.onBlur}
        onChange={(e) => field.onChange(e.target.value)}
      />
    </FieldShell>
  );
}

interface NoteFieldProps {
  name: FieldName;
  label: string;
  placeholder?: string;
  maxLength: number;
  rows?: number;
  className?: string;
}

export function NoteField({
  name,
  label,
  placeholder,
  maxLength,
  rows = 3,
  className,
}: NoteFieldProps) {
  const id = useId();
  const { field, value, error } = useTextField(name);

  return (
    <FieldShell id={id} label={label} error={error} className={className}>
      <Textarea
        id={id}
        ref={field.ref}
        name={field.name}
        value={value}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn("resize-none", error && "border-destructive/60")}
        onBlur={field.onBlur}
        onChange={(e) => field.onChange(e.target.value)}
      />
    </FieldShell>
  );
}

/* ── Segmented control (egg entry mode, weigh-in mode) ───────────────── */

interface SegmentedProps<T extends string> {
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
  label: string;
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: SegmentedProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-md px-3 py-1.5 text-[11.5px] font-medium transition-colors",
            o.value === value
              ? "bg-card text-foreground shadow-sm"
              : "text-foreground-subtle hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}