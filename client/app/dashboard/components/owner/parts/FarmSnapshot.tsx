// app/dashboard/components/owner/parts/FarmSnapshot.tsx
"use client";

import Image from "next/image";
import { Home, Plus, Thermometer, Droplets } from "lucide-react";
import { cn } from "@/lib/utils";

interface House {
  id: string;
  name: string;
  image: string;
  status: "healthy" | "watch";
  birds: number;
  type: string;
  age: string;
  temperature: number;
  humidity: number;
}

const HOUSES: House[] = [
  {
    id: "house-1",
    name: "House 1",
    image: "/placeholder-house-1.jpg",
    status: "healthy",
    birds: 1200,
    type: "Layer",
    age: "34 weeks",
    temperature: 25,
    humidity: 62,
  },
  {
    id: "house-2",
    name: "House 2",
    image: "/images/placeholder-house-2.jpg",
    status: "watch",
    birds: 1100,
    type: "Layer",
    age: "32 weeks",
    temperature: 32,
    humidity: 67,
  },
  {
    id: "house-3",
    name: "House 3",
    image: "/images/placeholder-house-3.jpg",
    status: "healthy",
    birds: 1560,
    type: "Broiler",
    age: "18 days",
    temperature: 27,
    humidity: 58,
  },
];

export function FarmSnapshot() {
  return (
    <div className="rounded-2xl border border-border/50 bg-card p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
          <Home className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Farm Snapshot
          </h3>
          <p className="text-xs text-muted-foreground">
            Live overview of your poultry operation
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {HOUSES.map((house) => (
          <div
            key={house.id}
            className="group overflow-hidden rounded-xl border border-border/50 bg-background transition-all duration-300 hover:-translate-y-0.5 hover:border-border hover:shadow-md"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-muted">
              <Image
                src={house.image}
                alt={house.name}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-105"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              />
              <div className="absolute right-2 top-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium backdrop-blur-sm",
                    house.status === "healthy"
                      ? "bg-emerald-500/90 text-white"
                      : "bg-amber-500/90 text-white",
                  )}
                >
                  <span className="h-1 w-1 rounded-full bg-white" />
                  {house.status === "healthy" ? "Healthy" : "Watch"}
                </span>
              </div>
            </div>

            <div className="p-3">
              <p className="text-sm font-semibold text-foreground">
                {house.name}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {house.birds.toLocaleString()} birds
              </p>
              <p className="text-[10px] text-muted-foreground/70">
                {house.type} · {house.age}
              </p>

              <div className="mt-3 flex items-center gap-3 border-t border-border/30 pt-3">
                <div className="flex items-center gap-1">
                  <Thermometer
                    className={cn(
                      "h-3 w-3",
                      house.temperature > 28
                        ? "text-rose-500"
                        : "text-muted-foreground",
                    )}
                  />
                  <span
                    className={cn(
                      "text-[10px] font-medium",
                      house.temperature > 28
                        ? "text-rose-500"
                        : "text-foreground",
                    )}
                  >
                    {house.temperature}°C
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Droplets className="h-3 w-3 text-muted-foreground" />
                  <span className="text-[10px] font-medium text-foreground">
                    {house.humidity}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}

        <button
          type="button"
          className="group flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border/60 bg-background p-6 transition-all duration-300 hover:border-primary/40 hover:bg-primary/[0.02]"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
            <Plus className="h-5 w-5" />
          </div>
          <p className="text-xs font-medium text-foreground">Add House</p>
          <p className="text-[10px] text-muted-foreground">
            Manage another house
          </p>
        </button>
      </div>
    </div>
  );
}