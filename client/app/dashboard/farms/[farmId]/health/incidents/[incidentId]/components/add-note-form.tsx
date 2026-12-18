"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Stethoscope, Send } from "lucide-react";

interface AddNoteFormProps {
  isClosed: boolean;
  onSubmit: (data: { message: string; vetContacted: boolean }) => void;
  isPending: boolean;
}

export function AddNoteForm({
  isClosed,
  onSubmit,
  isPending,
}: AddNoteFormProps) {
  const [message, setMessage] = useState("");
  const [vetContacted, setVetContacted] = useState(false);

  const canSubmit = message.trim().length >= 1;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({
      message: message.trim(),
      vetContacted,
    });
    setMessage("");
    setVetContacted(false);
  };

  if (isClosed) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        This incident is closed. Reopen it to add notes.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="note-message" className="text-xs">
          Note
        </Label>
        <Textarea
          id="note-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="What happened? What did you observe or decide?"
          rows={4}
          className="resize-none"
        />
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="vet-contacted"
          checked={vetContacted}
          onCheckedChange={(v) => setVetContacted(v === true)}
        />
        <Label
          htmlFor="vet-contacted"
          className="flex cursor-pointer items-center gap-1.5 text-xs"
        >
          <Stethoscope className="h-3.5 w-3.5 text-muted-foreground" />
          I contacted a vet about this
        </Label>
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSubmit} disabled={!canSubmit || isPending}>
          <Send className="mr-1.5 h-3.5 w-3.5" />
          {isPending ? "Adding…" : "Add note"}
        </Button>
      </div>
    </div>
  );
}