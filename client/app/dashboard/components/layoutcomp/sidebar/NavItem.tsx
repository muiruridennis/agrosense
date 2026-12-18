"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type NavTone = "flock" | "health" | "production" | "market" | "finance";

const TONE_STYLES: Record<
  NavTone,
  { icon: string; active: string; dot: string }
> = {
  flock: {
    icon: "text-flock-foreground",
    active: "text-flock-foreground",
    dot: "bg-flock-foreground",
  },
  health: {
    icon: "text-health-foreground",
    active: "text-health-foreground",
    dot: "bg-health-foreground",
  },
  production: {
    icon: "text-production-foreground",
    active: "text-production-foreground",
    dot: "bg-production-foreground",
  },
  market: {
    icon: "text-market-foreground",
    active: "text-market-foreground",
    dot: "bg-market-foreground",
  },
  finance: {
    icon: "text-finance-foreground",
    active: "text-finance-foreground",
    dot: "bg-finance-foreground",
  },
};

interface NavItemProps {
  href: string;
  label: string;
  icon: React.ElementType;
  exact?: boolean;
  badge?: number | null;
  tone?: NavTone;
  isChild?: boolean;
  collapsed: boolean;
  onClick?: () => void;
}

export function NavItem({
  href,
  label,
  icon: Icon,
  exact = false,
  badge,
  tone,
  isChild = false,
  collapsed,
  onClick,
}: NavItemProps) {
  const pathname = usePathname();
  const isActive = exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
  const toneStyle = tone ? TONE_STYLES[tone] : null;

  // ── Collapsed sidebar ─────────────────────────────────────────────
  if (collapsed) {
    return (
      <Link
        href={href}
        onClick={onClick}
        aria-current={isActive ? "page" : undefined}
        title={label}
        className={cn(
          "group relative mx-auto flex h-10 w-10 items-center justify-center rounded-lg",
          "transition-colors duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
          isActive
            ? "bg-foreground/[0.06] text-foreground"
            : "text-foreground-muted hover:bg-foreground/[0.04] hover:text-foreground",
        )}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute bottom-1 left-1/2 h-0.5 w-4 -translate-x-1/2 rounded-full bg-primary"
          />
        )}
        <Icon
          className={cn(
            "h-4 w-4 transition-transform duration-150 group-hover:scale-[1.05]",
            !isActive && toneStyle?.icon,
          )}
          strokeWidth={isActive ? 2.2 : 1.8}
        />

        {/* Tooltip */}
        <span
          className={cn(
            "pointer-events-none absolute left-full z-50 ml-3",
            "whitespace-nowrap rounded-md border border-border bg-popover px-2.5 py-1.5",
            "text-xs font-medium text-popover-foreground shadow-lg",
            "translate-x-1 opacity-0 transition-all duration-150",
            "group-hover:translate-x-0 group-hover:opacity-100",
          )}
        >
          {label}
        </span>
      </Link>
    );
  }

  // ── Child item (indented, dot bullet) ─────────────────────────────
  if (isChild) {
    return (
      <Link
        href={href}
        onClick={onClick}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "group relative flex h-8 w-full items-center gap-2.5 rounded-md pl-8 pr-2.5",
          "text-[13px] transition-colors duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
          isActive
            ? "bg-foreground/[0.06] font-medium text-foreground"
            : "text-foreground-muted hover:bg-foreground/[0.03] hover:text-foreground",
        )}
      >
        {/* Active rail */}
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute left-3 top-1/2 h-3.5 w-0.5 -translate-y-1/2 rounded-full bg-primary"
          />
        )}

        {/* Bullet */}
        <span
          aria-hidden="true"
          className={cn(
            "shrink-0 rounded-full transition-all duration-150",
            isActive
              ? "h-1.5 w-1.5 bg-primary"
              : "h-1 w-1 bg-foreground-subtle/50 group-hover:bg-foreground-subtle",
          )}
        />

        <span className="min-w-0 flex-1 truncate">{label}</span>

        {badge != null && badge > 0 && (
          <Badge
            variant="destructive"
            className="h-5 min-w-5 rounded-full px-1.5 text-[10px]"
          >
            {badge > 99 ? "99+" : badge}
          </Badge>
        )}
      </Link>
    );
  }

  // ── Standard item ─────────────────────────────────────────────────
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "group relative flex h-9 w-full items-center gap-3 rounded-md px-2.5",
        "text-[13.5px] font-medium transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
        isActive
          ? "bg-foreground/[0.06] text-foreground"
          : "text-foreground-muted hover:bg-foreground/[0.03] hover:text-foreground",
      )}
    >
      {isActive && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary"
        />
      )}

      <span
        className={cn(
          "relative flex h-4 w-4 shrink-0 items-center justify-center",
          isActive && toneStyle?.active,
        )}
      >
        <Icon
          className={cn(
            "h-4 w-4 transition-transform duration-150 group-hover:scale-[1.05]",
            !isActive && toneStyle?.icon,
          )}
          strokeWidth={isActive ? 2.2 : 1.8}
        />
      </span>

      <span className="min-w-0 flex-1 truncate">{label}</span>

      {badge != null && badge > 0 && (
        <Badge
          variant="destructive"
          className="h-5 min-w-5 rounded-full px-1.5 text-[10px]"
        >
          {badge > 99 ? "99+" : badge}
        </Badge>
      )}
    </Link>
  );
}