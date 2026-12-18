// app/dashboard/farms/[farmId]/components/Sparkline.tsx
"use client";

import { cn } from "@/lib/utils";

interface Props {
  data: number[];
  tone?: "success" | "warning" | "danger" | "neutral";
  width?: number;
  height?: number;
  filled?: boolean;
}

const STROKE: Record<NonNullable<Props["tone"]>, string> = {
  success: "stroke-success",
  warning: "stroke-warning",
  danger: "stroke-danger",
  neutral: "stroke-foreground-subtle",
};

const FILL: Record<NonNullable<Props["tone"]>, string> = {
  success: "fill-success/10",
  warning: "fill-warning/10",
  danger: "fill-danger/10",
  neutral: "fill-foreground-subtle/10",
};

export function Sparkline({
  data,
  tone = "neutral",
  width = 120,
  height = 28,
  filled = true,
}: Props) {
  if (data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pad = 2;

  const x = (i: number) => (i / (data.length - 1)) * (width - pad * 2) + pad;
  const y = (v: number) =>
    height - pad - ((v - min) / range) * (height - pad * 2);

  const line = data
    .map((v, i) => `${i === 0 ? "M" : "L"} ${x(i).toFixed(2)} ${y(v).toFixed(2)}`)
    .join(" ");

  const area = `${line} L ${x(data.length - 1).toFixed(2)} ${height} L ${x(0).toFixed(2)} ${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      preserveAspectRatio="none"
      className="overflow-visible"
      aria-hidden
    >
      {filled && <path d={area} className={cn(FILL[tone], "stroke-none")} />}
      <path
        d={line}
        fill="none"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={STROKE[tone]}
      />
    </svg>
  );
}