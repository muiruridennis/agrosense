"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronsUpDown, Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBuyers, useCreateBuyer, type Buyer } from "@/lib/hooks/useBuyers";

interface BuyerPickerProps {
  value: Buyer | null;
  onChange: (buyer: Buyer | null) => void;
  required?: boolean;
  error?: string;
}

export function BuyerPicker({ value, onChange, required, error }: BuyerPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newLocation, setNewLocation] = useState("");

  const buyersQuery = useBuyers(open ? search : "");
  const createMutation = useCreateBuyer();

  const buyers = buyersQuery.data?.items ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return buyers;
    return buyers.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.phoneNumber.includes(q),
    );
  }, [buyers, search]);

  useEffect(() => {
    if (createMutation.data) {
      onChange(createMutation.data);
      setCreating(false);
      setOpen(false);
      setNewName("");
      setNewPhone("");
      setNewLocation("");
      createMutation.reset();
    }
  }, [createMutation.data, createMutation, onChange]);

  // Closed state — show picked buyer or "no buyer"
  if (value && !open) {
    return (
      <div className="space-y-1.5">
        <Label className="text-xs">
          Buyer{required && <span className="text-destructive"> *</span>}
        </Label>
        <div className="flex items-center justify-between gap-2 rounded-md border border-input bg-card px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{value.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {value.phoneNumber}
              {value.location ? ` · ${value.location}` : ""}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setOpen(true);
              setSearch("");
            }}
          >
            Change
          </Button>
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <Label className="text-xs">
        Buyer{required && <span className="text-destructive"> *</span>}
      </Label>

      {!open && (
        <Button
          type="button"
          variant="outline"
          onClick={() => setOpen(true)}
          className="w-full justify-between font-normal"
        >
          <span className="text-muted-foreground">Select a buyer...</span>
          <ChevronsUpDown className="h-4 w-4 opacity-50" />
        </Button>
      )}

      {open && (
        <div className="rounded-md border border-input bg-card">
          <div className="relative border-b">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 border-0 pl-9 pr-9 focus-visible:ring-0"
              autoFocus
            />
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setSearch("");
              }}
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {!creating && (
            <>
              {buyersQuery.isLoading && (
                <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                  Loading buyers...
                </p>
              )}

              {!buyersQuery.isLoading && filtered.length > 0 && (
                <div className="max-h-[220px] overflow-y-auto">
                  {filtered.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        onChange(b);
                        setOpen(false);
                        setSearch("");
                      }}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-muted/40"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{b.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {b.phoneNumber}
                        </p>
                      </div>
                      {value?.id === b.id && (
                        <Check className="h-4 w-4 text-primary" />
                      )}
                    </button>
                  ))}
                </div>
              )}

              {!buyersQuery.isLoading && filtered.length === 0 && !search.trim() && (
                <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                  No buyers yet. Create one below.
                </p>
              )}

              {!buyersQuery.isLoading && filtered.length === 0 && search.trim() && (
                <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                  No buyer matches "{search}".
                </p>
              )}

              <button
                type="button"
                onClick={() => {
                  setCreating(true);
                  setNewName(search.trim());
                  setNewPhone("");
                  setNewLocation("");
                }}
                className="flex w-full items-center gap-2 border-t border-border px-3 py-2.5 text-left text-sm font-medium text-primary hover:bg-muted/40"
              >
                <Plus className="h-3.5 w-3.5" />
                Create new buyer{search.trim() ? ` "${search.trim()}"` : ""}
              </button>
            </>
          )}

          {creating && (
            <div className="space-y-3 p-3">
              <div className="space-y-1.5">
                <Label htmlFor="new-buyer-name" className="text-xs">
                  Name
                </Label>
                <Input
                  id="new-buyer-name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Kamau Mwangi"
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-buyer-phone" className="text-xs">
                  Phone number
                </Label>
                <Input
                  id="new-buyer-phone"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+254722123456"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-buyer-location" className="text-xs">
                  Location (optional)
                </Label>
                <Input
                  id="new-buyer-location"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder="e.g. Wakulima Market"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCreating(false)}
                  disabled={createMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() =>
                    createMutation.mutate({
                      name: newName,
                      phoneNumber: newPhone,
                      location: newLocation || undefined,
                    })
                  }
                  disabled={
                    !newName.trim() ||
                    !newPhone.trim() ||
                    createMutation.isPending
                  }
                >
                  {createMutation.isPending ? "Creating..." : "Create buyer"}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}