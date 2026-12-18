"use client";

import { useEffect } from "react";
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
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
// import { useUpdateFarmSettings } from "@/lib/hooks/settings/use-farm-settings-mutations";
import type { FarmSettings } from "@/lib/hooks/settings/use-farm-settings";
import { useUpdateFarmSettings } from "@/lib/hooks/settings/use-farm-settings-mutations";

const formSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(150, "Name must be at most 150 characters"),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be at most 2000 characters")
    .optional()
    .or(z.literal("")),
  region: z
    .string()
    .trim()
    .min(1, "Region is required")
    .max(100, "Region must be at most 100 characters"),
  subRegion: z
    .string()
    .trim()
    .max(100, "Sub-region must be at most 100 characters")
    .optional()
    .or(z.literal("")),
  areaHectares: z
    .union([
      z.coerce.number().min(0, "Must be 0 or greater"),
      z.literal(""),
    ])
    .optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface FarmInfoFormProps {
  farm: FarmSettings;
  isOwner: boolean;
}

export function FarmInfoForm({ farm, isOwner }: FarmInfoFormProps) {
  const update = useUpdateFarmSettings();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: farm.name,
      description: farm.description ?? "",
      region: farm.region,
      subRegion: farm.subRegion ?? "",
      areaHectares: farm.areaHectares ?? "",
    },
    mode: "onChange",
  });

  // Reset form when farm changes
  useEffect(() => {
    form.reset({
      name: farm.name,
      description: farm.description ?? "",
      region: farm.region,
      subRegion: farm.subRegion ?? "",
      areaHectares: farm.areaHectares ?? "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [farm.id, farm.name, farm.description, farm.region, farm.subRegion, farm.areaHectares]);

  const isDirty = form.formState.isDirty;

  const handleSubmit = form.handleSubmit((values) => {
    update.mutate(
      {
        name: values.name,
        description: values.description || undefined,
        region: values.region,
        subRegion: values.subRegion || undefined,
        areaHectares:
          typeof values.areaHectares === "number"
            ? values.areaHectares
            : undefined,
      },
      {
        onSuccess: () => form.reset(values),
      },
    );
  });

  return (
    <Form {...form}>
      <form onSubmit={handleSubmit}>
        <div className="rounded-lg border bg-card p-6">
          <h2 className="text-sm font-semibold">Farm information</h2>

          <div className="mt-4 space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Farm name</FormLabel>
                  <FormControl>
                    <Input disabled={!isOwner} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Description</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      className="resize-none"
                      disabled={!isOwner}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="region"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Region</FormLabel>
                    <FormControl>
                      <Input disabled={!isOwner} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="subRegion"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">
                      Sub-region (optional)
                    </FormLabel>
                    <FormControl>
                      <Input disabled={!isOwner} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="areaHectares"
              render={({ field }) => (
                <FormItem className="max-w-[200px]">
                  <FormLabel className="text-xs">
                    Area (hectares, optional)
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      step="0.1"
                      disabled={!isOwner}
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {isOwner && (
            <div className="mt-6 flex justify-end">
              <Button
                type="submit"
                disabled={!isDirty || update.isPending}
              >
                {update.isPending ? "Saving…" : "Save changes"}
              </Button>
            </div>
          )}
        </div>
      </form>
    </Form>
  );
}