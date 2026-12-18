// app/dashboard/components/owner/parts/GreetingSection.tsx
"use client";

import { Moon, Sunrise, Sun, Sunset, Calendar, CloudSun } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface Greeting {
  text: string;
  Icon: LucideIcon;
  iconClass: string;
}

function getGreeting(): Greeting {
  const hour = new Date().getHours();
  if (hour < 12)
    return { text: "Good Morning", Icon: Sunrise, iconClass: "text-amber-500" };
  if (hour < 17)
    return { text: "Good Afternoon", Icon: Sun, iconClass: "text-yellow-500" };
  if (hour < 21)
    return { text: "Good Evening", Icon: Sunset, iconClass: "text-orange-500" };
  return { text: "Good Night", Icon: Moon, iconClass: "text-indigo-400" };
}
const { text, Icon, iconClass } = getGreeting();

function getFormattedDate() {
  return new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function GreetingSection({ userName }: { userName: string }) {
  const greeting = getGreeting();

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight text-foreground">
          {text}, {userName}!
          <Icon className={`h-7 w-7 ${iconClass}`} />
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Here's what's happening on your farm today.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-3 rounded-2xl border border-border/50 bg-card px-4 py-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
            <CloudSun className="h-5 w-5 text-amber-500" />
          </div>
          <div>
            <p className="text-lg font-semibold leading-tight text-foreground">
              24°C
            </p>
            <p className="text-xs leading-tight text-muted-foreground">
              Partly Cloudy
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-border/50 bg-card px-4 py-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <Calendar className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight text-foreground">
              {greeting.text}
            </p>
            <p className="text-xs leading-tight text-muted-foreground">
              {getFormattedDate()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
