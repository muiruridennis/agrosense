"use client";

import Link from "next/link";
import { Bird, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useScope } from "@/lib/hooks/useScope";
import { useFarms } from "@/lib/hooks/useFarms";

interface SidebarBrandProps {
  collapsed: boolean;
  onMobileClose: () => void;
}

export function SidebarBrand({ collapsed, onMobileClose }: SidebarBrandProps) {
  const { scope } = useScope();
  const { data: farms } = useFarms();

  const currentFarm =
    scope.type === "farm"
      ? farms?.find((f) => f.id === scope.farmId)
      : null;

  let scopeLabel = "All Farms";
  if (scope.type === "farm" && currentFarm) {
    scopeLabel = currentFarm.name;
  }

  return (
    <div
      className={cn(
        "flex h-16 shrink-0 items-center border-b border-border",
        collapsed ? "justify-center" : "px-4",
      )}
    >
      <Link
        href="/dashboard"
        onClick={onMobileClose}
        className={cn(
          "group flex items-center",
          collapsed ? "justify-center" : "gap-3",
        )}
      >
        <span
          className={cn(
            "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
            "bg-gradient-to-br from-amber-400 to-amber-500",
            "shadow-sm transition-all duration-200",
            "group-hover:-translate-y-0.5 group-hover:shadow-md",
          )}
        >
          <Bird className="h-[18px] w-[18px] text-[#070B14]" strokeWidth={2} />
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-accent ring-2 ring-background-elevated"
          />
        </span>

        {!collapsed && (
          <span className="flex min-w-0 flex-col leading-none">
            <span className="text-[16px] font-bold tracking-[-0.025em] text-foreground">
              Agro<span className="text-primary">Sense</span>
            </span>
            <span className="mt-0.5 max-w-[120px] truncate text-[10px] font-medium text-muted-foreground">
              {scopeLabel}
            </span>
          </span>
        )}
      </Link>

      {!collapsed && (
        <button
          type="button"
          onClick={onMobileClose}
          aria-label="Close navigation"
          className={cn(
            "ml-auto rounded-lg p-2 lg:hidden",
            "text-muted-foreground",
            "hover:bg-muted hover:text-foreground",
            "transition-colors",
          )}
        >
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}