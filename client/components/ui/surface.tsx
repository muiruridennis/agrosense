// components/ui/surface.tsx
import * as React from "react";
import { cn } from "@/lib/utils";

interface SurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Visual variant. Most consumers want "default".
   * - default: standard card with shadow
   * - flat:    same surface, no shadow (good for tiles, secondary panels)
   * - ghost:   transparent, no border (good for grouping without visual weight)
   * - dashed:  dashed border (empty states, drop zones)
   * - inset:   recessed surface for panels inside other surfaces
   */
  variant?: "default" | "flat" | "ghost" | "dashed" | "inset";
  /** Semantic element to render. Defaults to `div`. */
  as?: React.ElementType;
}

const variants = {
  default:
    "rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(9,9,11,0.04)]",
  flat: "rounded-xl border border-border bg-card",
  ghost: "rounded-xl",
  dashed: "rounded-xl border border-dashed border-border bg-card",
  inset: "rounded-lg border border-border/60 bg-background-subtle/60",
} as const;

export const Surface = React.forwardRef<HTMLDivElement, SurfaceProps>(
  ({ className, variant = "default", as: As = "div", ...props }, ref) => {
    return (
      <As ref={ref} className={cn(variants[variant], className)} {...props} />
    );
  },
);

Surface.displayName = "Surface";
