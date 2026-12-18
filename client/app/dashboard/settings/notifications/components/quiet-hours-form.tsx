"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Moon } from "lucide-react";
import { useUpdateNotificationPreferences } from "@/lib/hooks/settings/use-notification-mutations";
import type { QuietHours } from "@/lib/hooks/settings/use-notification-preferences";

const DAYS = [
  { code: "MON", label: "Mon" },
  { code: "TUE", label: "Tue" },
  { code: "WED", label: "Wed" },
  { code: "THU", label: "Thu" },
  { code: "FRI", label: "Fri" },
  { code: "SAT", label: "Sat" },
  { code: "SUN", label: "Sun" },
];

interface QuietHoursFormProps {
  initialQuietHours: QuietHours;
}

export function QuietHoursForm({ initialQuietHours }: QuietHoursFormProps) {
  const update = useUpdateNotificationPreferences();
  const [quietHours, setQuietHours] = useState<QuietHours>(initialQuietHours);

  const save = (next: QuietHours) => {
    setQuietHours(next);
    update.mutate({ quietHours: next });
  };

  const toggleDay = (code: string) => {
    const next = quietHours.days.includes(code)
      ? quietHours.days.filter((d) => d !== code)
      : [...quietHours.days, code];
    // Keep days in canonical order
    const ordered = DAYS.filter((d) => next.includes(d.code)).map((d) => d.code);
    save({ ...quietHours, days: ordered });
  };

  return (
    <Card className="p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
            <Moon className="h-4 w-4 text-muted-foreground" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">Quiet hours</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Pause non-critical notifications during these hours.
            </p>
          </div>
        </div>
        <Switch
          checked={quietHours.enabled}
          onCheckedChange={(enabled) =>
            save({ ...quietHours, enabled })
          }
          disabled={update.isPending}
        />
      </div>

      {quietHours.enabled && (
        <div className="space-y-4 border-t pt-4">
          {/* Time range */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="quiet-start" className="text-xs">
                From
              </Label>
              <Input
                id="quiet-start"
                type="time"
                value={quietHours.start}
                onChange={(e) =>
                  setQuietHours({ ...quietHours, start: e.target.value })
                }
                onBlur={() => save(quietHours)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="quiet-end" className="text-xs">
                To
              </Label>
              <Input
                id="quiet-end"
                type="time"
                value={quietHours.end}
                onChange={(e) =>
                  setQuietHours({ ...quietHours, end: e.target.value })
                }
                onBlur={() => save(quietHours)}
              />
            </div>
          </div>

          {/* Days of week */}
          <div className="space-y-1.5">
            <Label className="text-xs">Days</Label>
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((day) => {
                const active = quietHours.days.includes(day.code);
                return (
                  <button
                    key={day.code}
                    type="button"
                    onClick={() => toggleDay(day.code)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {quietHours.days.length === 0
                ? "No days selected — quiet hours apply every day"
                : quietHours.days.length === 7
                  ? "Every day"
                  : `${quietHours.days.length} days selected`}
            </p>
          </div>

          {/* Override for critical */}
          <div className="flex items-center justify-between gap-3 rounded-md border bg-muted/30 px-3 py-2.5">
            <div>
              <Label
                htmlFor="override-critical"
                className="cursor-pointer text-xs font-medium"
              >
                Critical alerts bypass quiet hours
              </Label>
              <p className="text-[11px] text-muted-foreground">
                Urgent health alerts will still reach you at night.
              </p>
            </div>
            <Switch
              id="override-critical"
              checked={quietHours.overrideForCritical}
              onCheckedChange={(overrideForCritical) =>
                save({ ...quietHours, overrideForCritical })
              }
              disabled={update.isPending}
            />
          </div>
        </div>
      )}
    </Card>
  );
}