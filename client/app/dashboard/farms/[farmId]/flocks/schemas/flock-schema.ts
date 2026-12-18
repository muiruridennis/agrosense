// app/dashboard/farms/[farmId]/poultry/schemas/flock-schema.ts

import { z } from "zod";

const optionalNumberFromInput = z.preprocess(
  (v) => {
    if (v === "" || v === null || v === undefined) return undefined;
    const n = Number(v);
    return Number.isNaN(n) ? undefined : n;
  },
  z.number().optional(),
);

export const flockSchema = z
  .object({
    breed: z
      .string()
      .trim()
      .min(1, "Breed is required")
      .max(100, "Breed name is too long"),

    type: z.enum(["layers", "broilers", "kienyeji", "unknown"], {
      message: "Please select a flock type",
    }),

    initialCount: z.preprocess(
      (v) => {
        if (v === "" || v === null || v === undefined) return undefined;
        const n = Number(v);
        return Number.isNaN(n) ? undefined : n;
      },
      z
        .number({ message: "Initial count is required" })
        .int("Bird count must be a whole number")
        .min(1, "Initial count must be at least 1")
        .max(1_000_000, "Initial count is too large"),
    ),

    placementDate: z
      .string()
      .min(1, "Placement date is required")
      .refine(
        (value) => !Number.isNaN(new Date(value).getTime()),
        "Please enter a valid placement date",
      ),

    ageAtPlacementWeeks: z.preprocess(
      (v) => {
        if (v === "" || v === null || v === undefined) return 0;
        const n = Number(v);
        return Number.isNaN(n) ? 0 : n;
      },
      z
        .number()
        .min(0, "Age cannot be negative")
        .max(200, "Please enter a valid age"),
    ),

    productionStartWeek: optionalNumberFromInput.refine(
      (v) => v === undefined || (Number.isInteger(v) && v >= 1 && v <= 200),
      "Please enter a valid production start week",
    ),

    notes: z
      .string()
      .trim()
      .max(1000, "Notes cannot exceed 1000 characters")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === "layers" && data.productionStartWeek === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["productionStartWeek"],
        message: "Production start week is required for layers",
      });
    }

    if (data.type !== "layers" && data.productionStartWeek !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["productionStartWeek"],
        message: "Production start week only applies to layers",
      });
    }
  });

export type FlockFormData = z.infer<typeof flockSchema>;