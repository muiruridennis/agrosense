"use client";

import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Mail,
  MessageSquare,
  Smartphone,
  Bell,
  MessageCircle,
} from "lucide-react";
import {
  useNotificationPreferences,
  type NotificationChannel,
} from "@/lib/hooks/settings/use-notification-preferences";
import { useUpdateNotificationPreferences } from "@/lib/hooks/settings/use-notification-mutations";
import { toast } from "sonner";

const CHANNELS: Array<{
  key: NotificationChannel;
  label: string;
  description: string;
  icon: typeof Mail;
}> = [
  {
    key: "email",
    label: "Email",
    description: "Alerts and weekly digests to your inbox",
    icon: Mail,
  },
  {
    key: "sms",
    label: "SMS",
    description: "Text messages for urgent alerts",
    icon: MessageSquare,
  },
  {
    key: "push",
    label: "Push notifications",
    description: "Mobile push via the AgroSense app",
    icon: Smartphone,
  },
  {
    key: "inApp",
    label: "In-app",
    description: "Notification bell inside the app",
    icon: Bell,
  },
  {
    key: "whatsapp",
    label: "WhatsApp",
    description: "Coming soon",
    icon: MessageCircle,
  },
];

interface ChannelsFormProps {
  initialChannels: Record<NotificationChannel, boolean>;
}

export function ChannelsForm({ initialChannels }: ChannelsFormProps) {
  const update = useUpdateNotificationPreferences();

  const handleToggle = (channel: NotificationChannel, enabled: boolean) => {
    // WhatsApp is not yet supported
    if (channel === "whatsapp") {
      toast.info("WhatsApp integration is coming soon");
      return;
    }

    update.mutate({ channels: { [channel]: enabled } });
  };

  return (
    <Card className="p-6">
      <div className="mb-1">
        <h2 className="text-sm font-semibold">Channels</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Turn each channel on or off. Changes apply immediately.
        </p>
      </div>

      <div className="mt-4 divide-y">
        {CHANNELS.map((channel) => {
          const Icon = channel.icon;
          const isWhatsApp = channel.key === "whatsapp";
          const enabled = initialChannels[channel.key] ?? false;

          return (
            <div
              key={channel.key}
              className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex min-w-0 items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="min-w-0">
                  <Label
                    htmlFor={`channel-${channel.key}`}
                    className={`text-sm font-medium ${
                      isWhatsApp ? "text-muted-foreground" : "cursor-pointer"
                    }`}
                  >
                    {channel.label}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {channel.description}
                  </p>
                </div>
              </div>
              <Switch
                id={`channel-${channel.key}`}
                checked={enabled}
                onCheckedChange={(checked) =>
                  handleToggle(channel.key, checked)
                }
                disabled={isWhatsApp || update.isPending}
              />
            </div>
          );
        })}
      </div>
    </Card>
  );
}