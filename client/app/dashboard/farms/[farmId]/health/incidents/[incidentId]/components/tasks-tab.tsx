"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CheckCircle2,
  Circle,
  Plus,
  XCircle,
  Calendar,
  User,
} from "lucide-react";
import type { IncidentTask, TaskStatus } from "@/types/health";

interface TasksTabProps {
  tasks: IncidentTask[];
  isClosed: boolean;
  onCreateTask: (data: {
    title: string;
    description?: string;
    dueDate?: string;
    assignedToId?: string;
  }) => void;
  onUpdateTask: (taskId: string, patch: { status?: TaskStatus }) => void;
  isCreating: boolean;
  isUpdating: boolean;
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

export function TasksTab({
  tasks,
  isClosed,
  onCreateTask,
  onUpdateTask,
  isCreating,
  isUpdating,
}: TasksTabProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");

  const reset = () => {
    setTitle("");
    setDescription("");
    setDueDate("");
  };

  const handleSubmit = () => {
    if (title.trim().length < 3) return;
    onCreateTask({
      title: title.trim(),
      description: description.trim() || undefined,
      dueDate: dueDate || undefined,
    });
    setOpen(false);
    reset();
  };

  const sorted = [...tasks].sort((a, b) => {
    // Open tasks first, then done, then cancelled
    const order: Record<TaskStatus, number> = {
      open: 0,
      done: 1,
      cancelled: 2,
    };
    return order[a.status] - order[b.status];
  });

  return (
    <div className="space-y-4">
      {!isClosed && (
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          <Plus className="mr-1.5 h-4 w-4" />
          Add task
        </Button>
      )}

      {sorted.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No tasks yet. Add one to track something that needs doing.
        </p>
      ) : (
        <ul className="space-y-2">
          {sorted.map((task) => {
            const isDone = task.status === "done";
            const isCancelled = task.status === "cancelled";
            return (
              <li
                key={task.id}
                className={`flex items-start gap-3 rounded-lg border p-3 ${
                  isDone || isCancelled ? "opacity-60" : ""
                }`}
              >
                <button
                  type="button"
                  disabled={isDone || isCancelled || isUpdating || isClosed}
                  onClick={() =>
                    onUpdateTask(task.id, {
                      status: isDone ? "open" : "done",
                    })
                  }
                  className="mt-0.5 shrink-0 rounded-full transition-colors hover:bg-muted"
                  title={isDone ? "Mark as open" : "Mark as done"}
                >
                  {isDone ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  ) : isCancelled ? (
                    <XCircle className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <Circle className="h-5 w-5 text-muted-foreground" />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-medium leading-tight ${
                      isDone || isCancelled ? "line-through" : ""
                    }`}
                  >
                    {task.title}
                  </p>
                  {task.description && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {task.description}
                    </p>
                  )}
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    {task.dueDate && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(task.dueDate)}
                      </span>
                    )}
                    {task.assignedToId && (
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        Assigned
                      </span>
                    )}
                  </div>
                </div>

                {!isClosed && !isDone && !isCancelled && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      onUpdateTask(task.id, { status: "cancelled" })
                    }
                    disabled={isUpdating}
                    className="text-xs text-muted-foreground"
                  >
                    Cancel
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New task</DialogTitle>
            <DialogDescription>
              A task is something that needs doing — follow up with a vet, clean
              the drinkers, separate sick birds.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="task-title" className="text-xs">
                Title
              </Label>
              <Input
                id="task-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Call Dr. Otieno"
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-description" className="text-xs">
                Description (optional)
              </Label>
              <Textarea
                id="task-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="resize-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-due" className="text-xs">
                Due date (optional)
              </Label>
              <Input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={title.trim().length < 3 || isCreating}
            >
              {isCreating ? "Adding…" : "Add task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}