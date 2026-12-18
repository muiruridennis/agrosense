"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { SidebarBrand } from "./SidebarBrand";
import { SidebarNav } from "./SidebarNav";
import { CollapseToggle } from "./CollapseToggle";
import { UserProfile } from "../user-profile/UserProfile";
import { SHELL_LAYOUT } from "../dashboard-shell";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
  navigation: { label: string; items: any[] }[];
  systemItems: any[];
}

export function Sidebar({
  collapsed,
  onToggle,
  mobileOpen,
  onMobileClose,
  navigation,
  systemItems,
}: SidebarProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className={cn(
            "fixed inset-0 z-40 lg:hidden",
            "bg-foreground/20 backdrop-blur-[2px]",
            "animate-fade-in",
          )}
          onClick={onMobileClose}
        />
      )}

      <aside
        style={{
          width: collapsed
            ? SHELL_LAYOUT.sidebar.widthCollapsed
            : SHELL_LAYOUT.sidebar.widthExpanded,
          transitionDuration: `${SHELL_LAYOUT.sidebar.transitionMs}ms`,
        }}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col",
          "border-r border-border",
          "bg-background-elevated",
          "transition-[width,transform] ease-out",
          "lg:relative lg:z-auto lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          "max-lg:!w-[280px]",
        )}
      >
        <SidebarBrand collapsed={collapsed} onMobileClose={onMobileClose} />
        <SidebarNav
          sections={navigation}
          systemItems={systemItems}
          collapsed={collapsed}
          onMobileClose={onMobileClose}
        />
        <UserProfile collapsed={collapsed} onMobileClose={onMobileClose} />
        <CollapseToggle collapsed={collapsed} onToggle={onToggle} />
      </aside>
    </>
  );
}
