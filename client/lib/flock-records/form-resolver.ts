// lib/flock-records/form-resolver.ts
//
// react-hook-form resolver around validateRecordForm. A hand-written resolver
// (instead of zod) because the rules are cross-field (deaths + culls vs the
// flock size, egg sessions, weigh-in modes) over string inputs, and this
// keeps the rules in plain TypeScript that can be tested without a schema
// library or its version quirks.

import { get, set } from "react-hook-form";
import type { FieldErrors, Resolver } from "react-hook-form";
import {
  validateRecordForm,
  type RecordFormContext,
  type RecordFormValues,
} from "./form";

export function createRecordResolver(
  ctx: RecordFormContext,
): Resolver<RecordFormValues> {
  return (values) => {
    const issues = validateRecordForm(values, ctx);
    if (issues.length === 0) return { values, errors: {} };

    const errors: Record<string, unknown> = {};
    for (const issue of issues) {
      // First message per field wins.
      if (!get(errors, issue.path)) {
        set(errors, issue.path, { type: "validate", message: issue.message });
      }
    }
    return { values: {}, errors: errors as FieldErrors<RecordFormValues> };
  };
}