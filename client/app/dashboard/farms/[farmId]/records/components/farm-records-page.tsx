"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { CalendarIcon, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { useScope } from "@/lib/hooks/useScope"; // <-- Scope handled here
import { useFarmRecords } from "@/lib/hooks/useFarmRecords";
import { StatCards } from "./stat-cards";
import { StatusPill } from "./status-pill";
import { RecordDetailPanel } from "./record-detail-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { RecordStatus } from "@/types/flock-records";

export function FarmRecordsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  // 1. Get scope in the page
  const { farmId } = useScope();

  const status = (searchParams.get("status") as RecordStatus | "all") || "all";
  const page = Number(searchParams.get("page") || "1");

  // 2. Pass it to the hook explicitly (just like Inventory)
  const { data, isLoading } = useFarmRecords(farmId ?? "", { status, page, limit: 10 });
  
  const [selectedId, setSelectedId] = useState<string | null>(null);
  
  const records = data?.data || [];
  const selectedRecord = records.find(r => r.id === selectedId) || records[0];

  useEffect(() => {
    if (records.length > 0 && !selectedId) {
      setSelectedId(records[0].id);
    }
  }, [records, selectedId]);

  function patchQuery(patch: Record<string, string | number | undefined>) {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(patch).forEach(([k, v]) => {
      if (v === undefined || v === "" || v === "all") next.delete(k);
      else next.set(k, String(v));
    });
    router.replace(`${pathname}?${next.toString()}`);
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-6 lg:p-8">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="flex items-center text-sm text-muted-foreground mb-1">
              <span>Dashboard</span>
              <ChevronRight className="w-4 h-4 mx-1" />
              <span className="text-foreground font-medium">Farm Records</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Farm Records</h1>
            <p className="text-muted-foreground mt-1">View and manage daily records from all flocks in your farm.</p>
          </div>
        </div>

        {/* Stat Cards */}
        {data && (
          <StatCards 
            counts={data.statusCounts} 
            onFilter={(status) => patchQuery({ status, page: 1 })} 
          />
        )}

        {/* Table Container */}
        <div className="border rounded-lg bg-card overflow-hidden mt-6">
          <div className="flex flex-wrap items-center gap-3 p-3 border-b bg-muted/20">
            <Button variant="outline" size="sm" className="gap-2 text-muted-foreground font-normal bg-card">
              <CalendarIcon className="w-4 h-4" /> Oct 1, 2026 – Oct 8, 2026
            </Button>
            <Button variant="outline" size="sm" className="text-muted-foreground font-normal bg-card">All flocks</Button>
            <Button variant="outline" size="sm" className="text-muted-foreground font-normal bg-card">All houses</Button>
            <Button variant="outline" size="sm" className="text-muted-foreground font-normal bg-card">All statuses</Button>
            
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search by flock, house, or user..." className="pl-9 h-9 bg-card border-muted" />
            </div>
          </div>

          <table className="w-full text-sm text-left">
            <thead className="bg-muted/30 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Flock</th>
                <th className="px-4 py-3 font-medium">House</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Submitted by</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {records.map((record) => (
                <tr 
                  key={record.id} 
                  onClick={() => setSelectedId(record.id)}
                  className={`cursor-pointer transition-colors ${selectedId === record.id ? 'bg-primary/5' : 'hover:bg-muted/30'}`}
                >
                  <td className="px-4 py-3">
                    <p className="font-medium">{new Date(record.recordDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
                    <p className="text-xs text-muted-foreground">{new Date(record.createdAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{record.flock.displayName || record.flock.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{record.flock.type}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{record.flock.house.name}</p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill status={record.status} />
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{record.submittedBy?.fullName || record.createdBy?.fullName || "-"}</p>
                    <p className="text-xs text-muted-foreground">Worker</p>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="sm" className="text-muted-foreground">View</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {/* Pagination Footer */}
          {data && data.meta.totalPages > 0 && (
            <div className="flex items-center justify-between p-4 border-t text-sm text-muted-foreground">
              <span>
                Showing {((data.meta.page - 1) * data.meta.limit) + 1}–{Math.min(data.meta.page * data.meta.limit, data.meta.total)} of {data.meta.total} records
              </span>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" className="w-8 h-8" onClick={() => patchQuery({ page: Math.max(1, data.meta.page - 1) })} disabled={data.meta.page === 1}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                {Array.from({ length: data.meta.totalPages }).map((_, i) => (
                   <Button key={i} variant={data.meta.page === i + 1 ? "default" : "ghost"} size="sm" className="w-8 h-8 p-0" onClick={() => patchQuery({ page: i + 1 })}>
                     {i + 1}
                   </Button>
                ))}
                <Button variant="outline" size="icon" className="w-8 h-8" onClick={() => patchQuery({ page: Math.min(data.meta.totalPages, data.meta.page + 1) })} disabled={data.meta.page === data.meta.totalPages}>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel */}
      {selectedRecord && (
        <RecordDetailPanel 
          record={selectedRecord} 
          onClose={() => setSelectedId(null)} 
        />
      )}
    </div>
  );
}