"use client";

import { useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { CalendarIcon, Search, X, ChevronLeft, ChevronRight, Send, CheckCircle2, Flag, FileEdit,Download } from "lucide-react";
import { exportRecordsToCSV } from "@/utils/export-records";
import { toast } from "sonner";

// Scope & Hooks
import { useScope } from "@/lib/hooks/useScope";
import { useFlocks } from "@/lib/hooks/useFlocks"; 
import { useFarmRecords } from "@/lib/hooks/useFarmRecords"; 
import { useSubmitRecord, useReviewRecord, useDeleteFlockRecord } from "@/lib/hooks/usePoultry";

// Reused Components
import { FlockRecordsTable } from "@/app/dashboard/farms/[farmId]/flocks/components/records/FlockRecordsTable";
import { RecordForm } from "@/app/dashboard/farms/[farmId]/flocks/components/RecordForm";
import { ReviewPanel } from "@/app/dashboard/farms/[farmId]/flocks/components/records/ReviewPanel";
import { DeleteRecordDialog } from "@/app/dashboard/farms/[farmId]/flocks/components/DeleteRecordDialog";

// UI Components
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FarmRecordDetailPanel } from "./components/farm-record-detail-panel";

export default function FarmRecordsPage() {
  const { farmId } = useScope();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // ── URL State ──────────────────────────────────────────────────────────
  const status = searchParams.get("status") || "all";
  const flockId = searchParams.get("flockId") || "all";
  const houseId = searchParams.get("houseId") || "all";
  const search = searchParams.get("search") || "";
  const page = Number(searchParams.get("page") || "1");
  const limit = 10;

  // ── Local State (Modals & Selection) ───────────────────────────────────
  const [viewRecord, setViewRecord] = useState<any | null>(null);
  const [editingRecord, setEditingRecord] = useState<any | null>(null);
  const [reviewRecord, setReviewRecord] = useState<any | null>(null);
  const [deleteRecord, setDeleteRecord] = useState<any | null>(null);

  // ── Data Fetching ──────────────────────────────────────────────────────
  const { data: recordsData, isLoading } = useFarmRecords(farmId ?? "", { 
    status: status === "all" ? undefined : (status as any), 
    flockId: flockId === "all" ? undefined : flockId,
    houseId: houseId === "all" ? undefined : houseId,
    page,
    limit,
  });
  
  const { data: flocks } = useFlocks();

  // ── Mutations ──────────────────────────────────────────────────────────
  // Pass the record's flockId to the mutations since they require it in the URL
  const submitMutation = useSubmitRecord(farmId ?? "", viewRecord?.flockId ?? "");
  const reviewMutation = useReviewRecord(farmId ?? "", reviewRecord?.flockId ?? "");
  const deleteMutation = useDeleteFlockRecord(farmId ?? "", deleteRecord?.flockId ?? "");

  // ── Helpers ────────────────────────────────────────────────────────────
  function patchQuery(patch: Record<string, string | number | undefined>) {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(patch).forEach(([k, v]) => {
      if (v === undefined || v === "" || v === "all") next.delete(k);
      else next.set(k, String(v));
    });
    // Reset to page 1 on filter changes, but not on page changes
    if (!("page" in patch)) next.delete("page");
    router.replace(`${pathname}?${next.toString()}`);
  }

  const clearFilters = () => {
    router.replace(pathname);
  };

  const handleReviewConfirm = (status: "approved" | "flagged", note?: string) => {
    if (!reviewRecord) return;
    reviewMutation.mutate(
      { recordId: reviewRecord.id, data: { status, reviewNote: note } },
      { onSuccess: () => { setReviewRecord(null); toast.success(`Record ${status}`); } }
    );
  };

  const handleDeleteConfirm = () => {
    if (!deleteRecord) return;
    deleteMutation.mutate(deleteRecord.id, {
      onSuccess: () => setDeleteRecord(null)
    });
  };
    const handleExport = () => {
    // We export the `filteredRecords` so it respects the search, status, flock, and house filters
    const dateStr = new Date().toISOString().split("T")[0];
    const filename = `farm-records-export-${dateStr}.csv`;
    exportRecordsToCSV(filteredRecords, filename);
    toast.success("CSV exported successfully");
  };

  // ── Client-side Search Filtering ───────────────────────────────────────
  const filteredRecords = recordsData?.data?.filter((r: any) => {
    if (!search) return true;
    const lowerSearch = search.toLowerCase();
    return (
      r.flock?.name?.toLowerCase().includes(lowerSearch) ||
      r.flock?.house?.name?.toLowerCase().includes(lowerSearch) ||
      r.submittedBy?.fullName?.toLowerCase().includes(lowerSearch)
    );
  }) || [];

  const hasActiveFilters = status !== "all" || flockId !== "all" || houseId !== "all" || search !== "";

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-background">
      {/* ── Main Content Area ────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-6 lg:p-8">
        
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Farm Records</h1>
            <p className="text-muted-foreground mt-1">View and manage daily records across all flocks.</p>
          </div>
        </div>

        {/* Stat Cards */}
        {recordsData?.statusCounts && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <StatCard 
              title="Submitted" 
              count={recordsData.statusCounts.submitted} 
              icon={Send} 
              color="blue" 
              onClick={() => patchQuery({ status: "submitted" })} 
              active={status === "submitted"} 
            />
            <StatCard 
              title="Approved" 
              count={recordsData.statusCounts.approved} 
              icon={CheckCircle2} 
              color="green" 
              onClick={() => patchQuery({ status: "approved" })} 
              active={status === "approved"} 
            />
            <StatCard 
              title="Flagged" 
              count={recordsData.statusCounts.flagged} 
              icon={Flag} 
              color="rose" 
              onClick={() => patchQuery({ status: "flagged" })} 
              active={status === "flagged"} 
            />
            <StatCard 
              title="Draft" 
              count={recordsData.statusCounts.draft} 
              icon={FileEdit} 
              color="slate" 
              onClick={() => patchQuery({ status: "draft" })} 
              active={status === "draft"} 
            />
          </div>
        )}

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <Button variant="outline" size="sm" className="gap-2 text-muted-foreground font-normal bg-card">
            <CalendarIcon className="w-4 h-4" /> 
            <span>Date Range</span>
          </Button>

          <Select value={flockId} onValueChange={(v) => patchQuery({ flockId: v })}>
            <SelectTrigger className="w-[160px] h-9 bg-card">
              <SelectValue placeholder="All flocks" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All flocks</SelectItem>
              {flocks?.map(f => (
                <SelectItem key={f.id} value={f.id}>{(f as any).displayName || f.name || f.id}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={houseId} onValueChange={(v) => patchQuery({ houseId: v })}>
            <SelectTrigger className="w-[150px] h-9 bg-card">
              <SelectValue placeholder="All houses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All houses</SelectItem>
              {/* Assuming house data is available from the flocks or a separate hook */}
              {Array.from(new Set(flocks?.map((f: any) => f.houseId).filter(Boolean))).map(id => (
                <SelectItem key={id as string} value={id as string}>{id}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={status} onValueChange={(v) => patchQuery({ status: v })}>
            <SelectTrigger className="w-[150px] h-9 bg-card">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="submitted">Submitted</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="flagged">Flagged</SelectItem>
            </SelectContent>
          </Select>

          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search by flock, house, or user..." 
              className="pl-9 h-9 bg-card" 
              value={search}
              onChange={(e) => patchQuery({ search: e.target.value })}
            />
          </div>

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground">
              <X className="w-4 h-4 mr-1" /> Clear
            </Button>
          )}
          {/* Export Button */}
          <div className="ml-auto">
            <Button 
              variant="default" 
              size="sm" 
              onClick={handleExport}
              disabled={filteredRecords.length === 0}
              className="gap-2 bg-[#0f766e] hover:bg-[#0f766e]/90 text-white"
            >
              <Download className="w-4 h-4" /> Export CSV
            </Button>
          </div>
        </div>

        {/* Table & Pagination */}
        {isLoading ? (
          <Skeleton className="h-[400px] w-full rounded-xl" />
        ) : filteredRecords.length > 0 ? (
          <div className="space-y-4">
            <FlockRecordsTable
              flock={{ type: "mixed" } as any} // Dummy type to render all columns
              records={filteredRecords as any}
              onView={setViewRecord}
              onEdit={setEditingRecord}
              onDelete={setDeleteRecord}
              onSubmit={(r) => submitMutation.mutate(r.id)}
              onReview={setReviewRecord}
            />
            
            {/* Pagination */}
            {recordsData?.meta && recordsData.meta.totalPages > 1 && (
              <div className="flex items-center justify-between border-t pt-4 text-sm text-muted-foreground">
                <span>
                  Showing {((recordsData.meta.page - 1) * recordsData.meta.limit) + 1}–{Math.min(recordsData.meta.page * recordsData.meta.limit, recordsData.meta.total)} of {recordsData.meta.total} records
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="w-8 h-8"
                    onClick={() => patchQuery({ page: Math.max(1, page - 1) })}
                    disabled={page <= 1}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  
                  <span className="text-xs mx-2">
                    Page {recordsData.meta.page} of {recordsData.meta.totalPages}
                  </span>

                  <Button
                    variant="outline"
                    size="icon"
                    className="w-8 h-8"
                    onClick={() => patchQuery({ page: Math.min(recordsData.meta.totalPages, page + 1) })}
                    disabled={page >= recordsData.meta.totalPages}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed p-12 text-center text-muted-foreground">
            No records found for this selection.
          </div>
        )}
      </div>

      {/* ── Right Detail Panel ───────────────────────────────────────────── */}
      {viewRecord && (
        <FarmRecordDetailPanel
          record={viewRecord}
          onClose={() => setViewRecord(null)}
          onReview={setReviewRecord}
          onEdit={setEditingRecord}
          onSubmit={(r) => submitMutation.mutate(r.id)}
          onDelete={setDeleteRecord}
        />
      )}

      {/* ── Reused Modals ────────────────────────────────────────────────── */}
      <RecordForm
        open={!!editingRecord}
        onOpenChange={(open) => !open && setEditingRecord(null)}
        farmId={farmId ?? ""}
        flockId={editingRecord?.flockId ?? ""}
        flockType={editingRecord?.flockType ?? "layers"}
        editingRecord={editingRecord}
        onSuccess={() => setEditingRecord(null)}
      />

      {reviewRecord && (
        <ReviewPanel
          open={!!reviewRecord}
          onOpenChange={() => setReviewRecord(null)}
          record={reviewRecord}
          onReview={handleReviewConfirm}
          isPending={reviewMutation.isPending}
        />
      )}

      <DeleteRecordDialog
        open={!!deleteRecord}
        onOpenChange={(open) => !open && setDeleteRecord(null)}
        record={deleteRecord}
        onDeleteConfirm={handleDeleteConfirm}
        isPending={deleteMutation.isPending}
      />
    </div>
  );
}

// ── Helper Component ─────────────────────────────────────────────────────

function StatCard({ title, count, icon: Icon, color, onClick, active }: any) {
  const colors = {
    blue: "text-blue-600 bg-blue-50 dark:bg-blue-950/30",
    green: "text-green-600 bg-green-50 dark:bg-green-950/30",
    rose: "text-rose-600 bg-rose-50 dark:bg-rose-950/30",
    slate: "text-slate-600 bg-slate-50 dark:bg-slate-900/30",
  };
  
  return (
    <Card 
      className={`p-4 cursor-pointer hover:border-primary/50 transition-colors ${active ? 'ring-2 ring-primary ring-offset-2' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-md ${colors[color as keyof typeof colors]}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold">{count}</p>
        </div>
      </div>
    </Card>
  );
}