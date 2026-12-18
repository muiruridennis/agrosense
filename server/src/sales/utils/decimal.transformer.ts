import type { ValueTransformer } from 'typeorm';

/**
 * numeric columns come back from Postgres as strings; this turns them into
 * numbers. Same behaviour as Finance's decimalTransformer, copied so Sales
 * does not import Finance. Worth moving both to common/utils later.
 */
export const decimalTransformer: ValueTransformer = {
  to: (value?: number | null) => value,
  from: (value?: string | null) =>
    value === null || value === undefined ? value : parseFloat(value),
};
