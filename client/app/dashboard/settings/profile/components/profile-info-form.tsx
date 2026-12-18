"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUpdateMyProfile } from "@/lib/hooks/settings/use-profile-mutations";
import type { MyProfile } from "@/lib/hooks/settings/use-my-profile";
import { PhoneChangeDialog } from "./phone-change-dialog";

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "sw", label: "Kiswahili" },
];

const formSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  preferredLanguage: z.string().min(2).max(10),
});

type FormValues = z.infer<typeof formSchema>;

interface ProfileInfoFormProps {
  profile: MyProfile;
}

export function ProfileInfoForm({ profile }: ProfileInfoFormProps) {
  const updateProfile = useUpdateMyProfile();
  const [phoneDialogOpen, setPhoneDialogOpen] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: profile.fullName,
      preferredLanguage: profile.preferredLanguage ?? "en",
    },
    mode: "onChange",
  });

  // Reset form when profile changes (e.g. after refresh)
  useEffect(() => {
    form.reset({
      fullName: profile.fullName,
      preferredLanguage: profile.preferredLanguage ?? "en",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.id, profile.fullName, profile.preferredLanguage]);

  const isDirty = form.formState.isDirty;

  const handleSubmit = form.handleSubmit((values) => {
    updateProfile.mutate(values, {
      onSuccess: () => {
        form.reset(values);
      },
    });
  });

  return (
    <Form {...form}>
      <form onSubmit={handleSubmit}>
        <div className="rounded-lg border bg-card p-6">
          <h2 className="text-sm font-semibold">Personal information</h2>

          <div className="mt-4 space-y-4">
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Full name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-2">
              <label className="text-xs font-medium">Email</label>
              <Input value={profile.email ?? ""} disabled />
              <p className="text-[11px] text-muted-foreground">
                Email changes require verification — contact support.
              </p>
            </div>

            {/* Phone — always shown, editable via SMS verification */}
            <div className="space-y-2">
              <label className="text-xs font-medium">Phone number</label>
              <div className="flex gap-2">
                <Input
                  value={profile.phoneNumber ?? ""}
                  placeholder={profile.phoneNumber ? undefined : "Not set"}
                  disabled
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPhoneDialogOpen(true)}
                  className="shrink-0"
                >
                  {profile.phoneNumber ? "Change" : "Add"}
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Changing your phone requires SMS verification.
              </p>
            </div>

            <FormField
              control={form.control}
              name="preferredLanguage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Preferred language</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {LANGUAGES.map((l) => (
                        <SelectItem key={l.value} value={l.value}>
                          {l.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="mt-6 flex justify-end">
            <Button type="submit" disabled={!isDirty || updateProfile.isPending}>
              {updateProfile.isPending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>
      </form>

      <PhoneChangeDialog
        open={phoneDialogOpen}
        onOpenChange={setPhoneDialogOpen}
        currentPhone={profile.phoneNumber}
      />
    </Form>
  );
}