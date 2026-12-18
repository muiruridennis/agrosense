"use client";

import { useEffect, useState } from "react";
import { usePathname, useParams } from "next/navigation";
import { Sidebar } from "./sidebar";
import { TopBar } from "./topbar";
import {
  NAVIGATION,
  SYSTEM_NAVIGATION,
  resolveNavHref,
  type NavigationItem,
} from "./navigation-data";

export const SHELL_LAYOUT = {
  sidebar: {
    widthExpanded: 240,
    widthCollapsed: 68,
    transitionMs: 220,
  },
  topbar: {
    height: 64,
  },
} as const;

function usePageTitle() {
  const pathname = usePathname();
  const params = useParams<{ farmId?: string }>();
  const farmId = params?.farmId ?? null;

  const allItems: NavigationItem[] = [
    ...NAVIGATION.flatMap((s) => s.items),
    ...SYSTEM_NAVIGATION,
  ];

  const match = allItems
    .map((item) => ({ item, href: resolveNavHref(item, farmId) }))
    .filter(
      (e): e is { item: NavigationItem; href: string } => e.href !== null,
    )
    .sort((a, b) => b.href.length - a.href.length)
    .find(({ item, href }) =>
      item.exact
        ? pathname === href
        : pathname === href || pathname.startsWith(`${href}/`),
    );

  return match?.item.label ?? "Dashboard";
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const pathname = usePathname();
  const pageTitle = usePageTitle();

  useEffect(() => {
    const saved = window.localStorage.getItem("sidebar-collapsed");
    if (saved !== null) setCollapsed(saved === "true");
    setMounted(true);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [mobileOpen]);

  const handleToggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    window.localStorage.setItem("sidebar-collapsed", String(next));
  };

  if (!mounted) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      <Sidebar
        collapsed={collapsed}
        onToggle={handleToggle}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        navigation={NAVIGATION}
        systemItems={SYSTEM_NAVIGATION}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar
          onMenuClick={() => setMobileOpen(true)}
          pageTitle={pageTitle}
        />
        <main className="min-h-0 flex-1 overflow-y-auto bg-background">
          <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}