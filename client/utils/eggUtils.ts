// lib/eggUtils.ts
export const EGGS_PER_TRAY = 30;

export interface TrayBreakdown {
  trays: number;
  loose: number;
  total: number;
  formatted: string; // "1 tray + 10 eggs"
  shortFormatted: string; // "1t + 10"
}

export function toTrays(totalEggs: number): TrayBreakdown {
  const trays = Math.floor(totalEggs / EGGS_PER_TRAY);
  const loose = totalEggs % EGGS_PER_TRAY;

  let formatted = "";
  if (trays === 0) {
    formatted = `${loose} eggs`;
  } else if (loose === 0) {
    formatted = `${trays} ${trays === 1 ? "tray" : "trays"}`;
  } else {
    formatted = `${trays} ${trays === 1 ? "tray" : "trays"} + ${loose} eggs`;
  }

  const shortFormatted = loose === 0 ? `${trays}t` : `${trays}t + ${loose}`;

  return { trays, loose, total: totalEggs, formatted, shortFormatted };
}
