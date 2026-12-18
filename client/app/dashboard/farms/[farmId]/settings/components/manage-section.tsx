"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Users,
  Bell,
  ChevronRight,
  Landmark,
} from "lucide-react";
import { useRouter } from "next/navigation";

interface ManageSectionProps {
  farmId: string;
}

export function ManageSection({ farmId }: ManageSectionProps) {
  const router = useRouter();

  const items = [
    {
      icon: Users,
      title: "Members",
      description: "Invite, manage roles, and remove farm members",
      action: "Manage",
      onClick: () => router.push(`/dashboard/farms/${farmId}/team`),
    },
    {
      icon: Bell,
      title: "Notifications",
      description: "Per-farm notification overrides",
      action: "Configure",
      onClick: () => router.push(`/dashboard/settings/notifications`),
    },
    {
      icon: Landmark,
      title: "Billing",
      description: "Plan, invoices, payment methods",
      action: "Coming soon",
      onClick: undefined,
      disabled: true,
    },
  ];

  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b bg-muted/30 px-4 py-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Manage
        </h2>
      </div>
      <div className="divide-y">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              type="button"
              onClick={item.onClick}
              disabled={item.disabled}
              className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
                <Icon className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{item.title}</p>
                <p className="text-xs text-muted-foreground">
                  {item.description}
                </p>
              </div>
              <Button variant="ghost" size="sm" tabIndex={-1} disabled={item.disabled}>
                {item.action}
                <ChevronRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </button>
          );
        })}
      </div>
    </Card>
  );
}