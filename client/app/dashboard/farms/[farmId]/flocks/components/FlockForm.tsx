// app/dashboard/farms/[farmId]/poultry/components/FlockForm.tsx
"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Bird, Calendar, FileText, Users } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";

import {
  useCreateFlock,
  useUpdateFlock,
} from "../../../../../../lib/hooks/usePoultry";

import type { Flock } from "../types";
import {
  flockSchema,
  type FlockFormData,
} from "../schemas/flock-schema";

type FlockFormProps = {
  open: boolean;
  farmId: string;
  houseId: string;
  houseName: string;
  editingFlock?: Flock | null;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
};

const defaultValues: FlockFormData = {
  breed: "",
  type: "broilers",
  initialCount: 0,
  placementDate: new Date().toISOString().split("T")[0],
  ageAtPlacementWeeks: 0,
  productionStartWeek: undefined,
  notes: "",
};

export function FlockForm({
  open,
  farmId,
  houseId,
  houseName,
  editingFlock,
  onOpenChange,
  onSuccess,
}: FlockFormProps) {
  const isEditing = Boolean(editingFlock);

  const createFlock = useCreateFlock(farmId, houseId);
  const updateFlock = useUpdateFlock(farmId, editingFlock?.id || "");

  const isPending = isEditing
    ? updateFlock.isPending
    : createFlock.isPending;

  const form = useForm<FlockFormData>({
    resolver: zodResolver(flockSchema),
    defaultValues,
    mode: "onBlur",
  });

  const flockType = form.watch("type");

  /* ── Populate form when editing ────────────────────────── */
  useEffect(() => {
    if (!open) return;

    if (!editingFlock) {
      form.reset(defaultValues);
      return;
    }

    form.reset({
      breed: editingFlock.breed ?? "",
      type:
        (editingFlock.type as FlockFormData["type"]) ?? "broilers",
      initialCount: editingFlock.initialCount ?? 0,
      placementDate: editingFlock.placementDate
        ? new Date(editingFlock.placementDate).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0],
      ageAtPlacementWeeks: editingFlock.ageAtPlacementWeeks ?? 0,
      productionStartWeek: editingFlock.productionStartWeek ?? undefined,
      notes: editingFlock.notes ?? "",
    });
  }, [open, editingFlock, form]);

  /* ── Clear productionStartWeek when type changes away
        from layers ────────────────────────────────────────── */
  useEffect(() => {
    if (flockType !== "layers") {
      form.setValue("productionStartWeek", undefined);
    }
  }, [flockType, form]);

  const onSubmit = async (data: FlockFormData) => {
    if (isEditing && editingFlock) {
      await updateFlock.mutateAsync(data);
    } else {
      await createFlock.mutateAsync(data);
    }
    form.reset(defaultValues);
    onOpenChange(false);
    onSuccess?.();
  };

  const handleDialogChange = (nextOpen: boolean) => {
    if (!nextOpen && !isPending) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Flock" : "Add New Flock"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? `Update the information for the flock in ${houseName}.`
              : `Add a new flock to ${houseName}.`}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-6"
          >
            {/* ── Flock information ──────────────────────── */}
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Flock Information
                </h3>
                <p className="text-sm text-muted-foreground">
                  Enter the basic information about this flock.
                </p>
              </div>

              {/* Breed */}
              <FormField
                control={form.control}
                name="breed"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Bird className="h-4 w-4 text-muted-foreground" />
                      Breed
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Kenbro, Kuroiler, Cobb 500"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Type */}
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Flock Type</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={isPending}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select flock type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="broilers">Broilers</SelectItem>
                        <SelectItem value="layers">Layers</SelectItem>
                        <SelectItem value="kienyeji">Kienyeji</SelectItem>
                        <SelectItem value="unknown">Unknown</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Initial count */}
              <FormField
                control={form.control}
                name="initialCount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      Initial Bird Count
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        step={1}
                        placeholder="e.g. 500"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Enter the number of birds placed into the house.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* ── Placement information ──────────────────── */}
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Placement Information
                </h3>
                <p className="text-sm text-muted-foreground">
                  Record when the flock was placed and its age at placement.
                </p>
              </div>

              {/* Placement date */}
              <FormField
                control={form.control}
                name="placementDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      Placement Date
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Age at placement */}
              <FormField
                control={form.control}
                name="ageAtPlacementWeeks"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Age at Placement</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type="number"
                          min={0}
                          step={0.1}
                          placeholder="e.g. 0"
                          disabled={isPending}
                          className="pr-16"
                          {...field}
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                          weeks
                        </span>
                      </div>
                    </FormControl>
                    <FormDescription>
                      For day-old chicks, enter 0.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Production start week — only for layers */}
              {flockType === "layers" && (
                <FormField
                  control={form.control}
                  name="productionStartWeek"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Production Start Week</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type="number"
                            min={1}
                            step={1}
                            placeholder="e.g. 18"
                            disabled={isPending}
                            className="pr-16"
                            {...field}
                          />
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                            weeks
                          </span>
                        </div>
                      </FormControl>
                      <FormDescription>
                        Expected age when the layers begin egg production.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            {/* ── Notes ──────────────────────────────────── */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    Notes
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      rows={4}
                      placeholder="Add any additional information about this flock..."
                      disabled={isPending}
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* ── Actions ────────────────────────────────── */}
            <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending
                  ? isEditing
                    ? "Updating..."
                    : "Creating..."
                  : isEditing
                    ? "Update Flock"
                    : "Create Flock"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}