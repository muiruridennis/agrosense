// app/dashboard/components/layout/sidebar/SidebarNav.tsx
"use client";

import { Lightbulb } from "lucide-react";

import { useScope } from "@/lib/hooks/useScope";
import { cn } from "@/lib/utils";
import { SectionLabel } from "./SectionLabel";
import { NavItem, NavTone } from "./NavItem";
import { resolveNavHref } from "../navigation-data";

interface NavigationItem {
  label: string;
  href: string;
  icon: React.ElementType;
  exact?: boolean;
  badge?: number | null;
  tone?: NavTone;
  isChild?: boolean;
  farmScoped?: boolean;
}

interface NavigationSection {
  label: string;
  divider?: boolean;
  items: NavigationItem[];
}

interface SidebarNavProps {
  sections: NavigationSection[];
  systemItems: NavigationItem[];
  collapsed: boolean;
  onMobileClose: () => void;
}

export function SidebarNav({
  sections,
  systemItems,
  collapsed,
  onMobileClose,
}: SidebarNavProps) {
  const { farmId } = useScope();

  // How many nav items are farm-scoped but hidden because no farm is selected?
  // Used to decide whether the "Available on a farm" hint is worth showing.
  const hiddenFarmScopedCount = farmId
    ? 0
    : sections.reduce(
        (count, section) =>
          count +
          section.items.filter(
            (item) => item.farmScoped && !resolveNavHref(item, farmId),
          ).length,
        0,
      );

  return (
    <nav
      aria-label="Main navigation"
      className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-2 pb-3"
    >
      {sections.map((section) => {
        // Resolve each item's href and drop items that can't be rendered
        // (farm-scoped items when no farm is selected).
        const visibleItems = section.items
          .map((item) => {
            const resolved = resolveNavHref(item, farmId);
            return resolved ? { item, href: resolved } : null;
          })
          .filter(
            (entry): entry is { item: NavigationItem; href: string } =>
              entry !== null,
          );

        if (visibleItems.length === 0) return null;

        return (
          <div key={section.label}>
            <SectionLabel
              label={section.label}
              collapsed={collapsed}
              divider={section.divider}
            />
            <div className="space-y-0.5">
              {visibleItems.map(({ item, href }) => (
                <NavItem
                  key={`${section.label}:${item.label}:${href}`}
                  {...item}
                  href={href}
                  collapsed={collapsed}
                  onClick={onMobileClose}
                />
              ))}
            </div>
          </div>
        );
      })}

      {/* Portfolio-scope hint: farm modules exist, they just need a farm. */}
      {hiddenFarmScopedCount > 0 && (
        <div className="mt-4">
          {!collapsed ? (
            <div className="rounded-md bg-muted/50 px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/70">
                <Lightbulb className="h-3 w-3" aria-hidden />
                Available on a farm
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                Select a farm in the top bar to access records, health, stock,
                money, and team.
              </p>
            </div>
          ) : (
            <div
              className={cn(
                "mx-auto flex h-8 w-8 items-center justify-center rounded-md",
                "bg-muted/50 text-muted-foreground",
              )}
              title="Select a farm to access farm modules"
              aria-label="Select a farm to access farm modules"
            >
              <Lightbulb className="h-3.5 w-3.5" aria-hidden />
            </div>
          )}
        </div>
      )}

      <div className="mt-2 border-t border-border pt-2">
        <SectionLabel label="System" collapsed={collapsed} />
        <div className="space-y-0.5">
          {systemItems.map((item) => {
            const resolved = resolveNavHref(item, farmId);
            if (!resolved) return null;
            return (
              <NavItem
                key={`system:${item.label}:${resolved}`}
                {...item}
                href={resolved}
                collapsed={collapsed}
                onClick={onMobileClose}
              />
            );
          })}
        </div>
      </div>
    </nav>
  );
}