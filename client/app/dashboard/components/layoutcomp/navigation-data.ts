// app/dashboard/components/layout/navigation-data.ts
import {
  LayoutDashboard,
  House,
  Egg,
  ClipboardList,
  Package,
  Stethoscope,
  Syringe,
  TrendingUp,
  FileBarChart,
  AlertTriangle,
  Users,
  Bell,
  Settings,
  HelpCircle,
  Lightbulb,
  Receipt,
  CreditCard,
  BarChart3,
  Gauge,
  Shield,
  Pill,
  ShieldAlert,
  User,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { NavTone } from "./sidebar/NavItem";

export type NavigationItem = {
  label: string;
  href: string;
  icon: React.ElementType;
  exact?: boolean;
  badge?: number | null;
  tone?: NavTone;
  isChild?: boolean;
  farmScoped?: boolean;
};

export type NavigationSection = {
  label: string;
  divider?: boolean;
  items: NavigationItem[];
};

export const NAVIGATION: NavigationSection[] = [
  {
    label: "Overview",
    divider: true,
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        exact: true,
      },
    ],
  },
  {
    label: "Farm",
    divider: true,
    items: [
      {
        label: "Farms",
        href: "/dashboard/farms",
        icon: House,
        exact: true,
      },
      {
        label: "Houses",
        href: "/houses",
        icon: House,
        isChild: true,
        farmScoped: true,
      },
      {
        label: "Flocks",
        href: "/flocks",
        icon: Egg,
        tone: "flock",
        isChild: true,
        farmScoped: true,
      },
      {
        label: "Farm settings",
        href: "/settings",
        icon: Settings,
        isChild: true,
        farmScoped: true,
      },
    ],
  },
  {
    label: "Daily Work",
    divider: true,
    items: [
      {
        label: "Daily Records",
        href: "/records",
        icon: ClipboardList,
        farmScoped: true,
      },
    ],
  },
  {
    label: "Health",
    divider: true,
    items: [
      {
        label: "Overview",
        href: "/health",
        icon: Stethoscope,
        exact: true,
        farmScoped: true,
      },
      {
        label: "Alerts",
        href: "/health/alerts",
        icon: AlertTriangle,
        isChild: true,
        farmScoped: true,
      },
      {
        label: "Incidents",
        href: "/health/incidents",
        icon: ShieldAlert,
        isChild: true,
        farmScoped: true,
      },
      {
        label: "Treatments",
        href: "/health/treatments",
        icon: Pill,
        isChild: true,
        farmScoped: true,
      },
      {
        label: "Vaccinations",
        href: "/vaccinations",
        icon: Syringe,
        isChild: true,
        farmScoped: true,
      },
    ],
  },
  {
    label: "Stock",
    divider: true,
    items: [
      {
        label: "Inventory",
        href: "/inventory",
        icon: Package,
        farmScoped: true,
      },
      {
        label: "Usage",
        href: "/inventory/usage",
        icon: FileBarChart,
        isChild: true,
        farmScoped: true,
      },
    ],
  },
  {
    label: "Sales",
    divider: true,
    items: [
      {
        label: "Sales",
        href: "/sales",
        icon: ShoppingBag,
        tone: "market",
        farmScoped: true,
      },
    ],
  },
  {
    label: "Money",
    divider: true,
    items: [
      {
        label: "Finance",
        href: "/finance",
        icon: Gauge,
        exact: true,
        farmScoped: true,
      },
      {
        label: "Costs",
        href: "/finance/costs",
        icon: Receipt,
        isChild: true,
        farmScoped: true,
      },
      {
        label: "Revenue",
        href: "/finance/revenue",
        icon: TrendingUp,
        isChild: true,
        farmScoped: true,
      },
      {
        label: "Payments",
        href: "/finance/payments",
        icon: CreditCard,
        isChild: true,
        farmScoped: true,
      },
      {
        label: "Financial Reports",
        href: "/finance/reports",
        icon: BarChart3,
        isChild: true,
        farmScoped: true,
      },
    ],
  },
  {
    label: "Dispatch",
    divider: true,
    items: [
      {
        label: "Dispatch",
        href: "/dispatch",
        icon: Truck,
        farmScoped: true,
      },
    ],
  },
  {
    label: "Analysis",
    divider: true,
    items: [
      {
        label: "Insights",
        href: "/insights",
        icon: Lightbulb,
        exact: true,
        farmScoped: true,
      },
      {
        label: "Alerts",
        href: "/alerts",
        icon: AlertTriangle,
        isChild: true,
        farmScoped: true,
      },
    ],
  },
  {
    label: "Team",
    divider: true,
    items: [
      {
        label: "Team",
        href: "/team",
        icon: Users,
        exact: true,
        farmScoped: true,
      },
    ],
  },
  {
    label: "Settings",
    divider: true,
    items: [
      {
        label: "Profile",
        href: "/dashboard/settings/profile",
        icon: User,
      },
      {
        label: "Notifications",
        href: "/dashboard/settings/notifications",
        icon: Bell,
      },
    ],
  },
];

export const SYSTEM_NAVIGATION: NavigationItem[] = [
  { label: "Notifications", href: "/dashboard/notifications", icon: Bell },
  {
    label: "Ownership offers",
    href: "/dashboard/ownership-offers",
    icon: Shield,
  },
  { label: "Help Center", href: "/dashboard/help", icon: HelpCircle },
];

export function resolveNavHref(
  item: NavigationItem,
  farmId: string | null,
): string | null {
  if (item.farmScoped) {
    if (!farmId) return null;
    return `/dashboard/farms/${farmId}${item.href}`;
  }
  return item.href;
}
