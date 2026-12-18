// lib/dashboard/format.ts
//
// One place for number formatting. Always an explicit locale, so server and
// client produce identical strings.

const integer = new Intl.NumberFormat("en-KE");

const kes = new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency: "KES",
  currencyDisplay: "code", // "KES 23,750", matching the backend's own text
  maximumFractionDigits: 0,
});

export const formatInt = (value: number): string => integer.format(value);

export const formatKes = (value: number): string => kes.format(value);

export const formatPct = (value: number, digits = 1): string =>
  `${value.toFixed(digits)}%`;

const sign = (value: number): string => (value > 0 ? "+" : value < 0 ? "−" : "");

export const formatSignedPct = (value: number, digits = 1): string =>
  `${sign(value)}${Math.abs(value).toFixed(digits)}%`;

export const formatSignedInt = (value: number): string =>
  `${sign(value)}${integer.format(Math.abs(value))}`;

export const plural = (count: number, one: string, many = `${one}s`): string =>
  `${formatInt(count)} ${count === 1 ? one : many}`;