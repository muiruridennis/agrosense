import { ValueTransformer } from 'typeorm';

/**
 * Postgres returns `numeric` columns as strings. This keeps entity fields as
 * JS numbers. Arithmetic is rounded with the helpers in inventory.utils.ts.
 */
export const decimalTransformer: ValueTransformer = {
  to: (value?: number | null) => value,
  from: (value?: string | null) =>
    value === null || value === undefined ? value : parseFloat(value),
};