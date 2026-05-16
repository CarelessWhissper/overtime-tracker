"use client";

import * as React from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/date-picker";
import { TagCombobox } from "@/components/tag-combobox";
import { minutesBetween, formatMinutes } from "@/lib/time";
import type { OtEntry } from "@/lib/api";

type Props = {
  knownTags: string[];
  initial?: OtEntry | null;
  onSaved: (entry: OtEntry) => void;
  onCancel?: () => void;
  embedded?: boolean;
};

export function EntryForm({ knownTags, initial, onSaved, onCancel, embedded }: Props) {
  const today = React.useMemo(() => format(new Date(), "yyyy-MM-dd"), []);
  const [date, setDate] = React.useState(initial?.date ?? today);
  const [startTime, setStartTime] = React.useState(initial?.startTime ?? "09:00");
  const [endTime, setEndTime] = React.useState(initial?.endTime ?? "14:00");
  const [description, setDescription] = React.useState(initial?.description ?? "");
  const [projectTag, setProjectTag] = React.useState(initial?.projectTag ?? "");
  const [saving, setSaving] = React.useState(false);

  const minutes = minutesBetween(startTime, endTime);
  const hoursLabel = minutes === null ? "—" : formatMinutes(minutes);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!description.trim()) {
      toast.error("Description is required");
      return;
    }
    if (minutes === null) {
      toast.error("End time must be after start time");
      return;
    }
    setSaving(true);
    try {
      const url = initial ? `/api/entries/${initial.id}` : "/api/entries";
      const method = initial ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          startTime,
          endTime,
          description: description.trim(),
          projectTag: projectTag.trim() || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.formErrors?.[0] ?? "Failed to save");
      }
      const saved: OtEntry = await res.json();
      toast.success(initial ? "Entry updated" : "Entry added");
      if (!initial) {
        setDescription("");
        setProjectTag("");
      }
      onSaved(saved);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  const formEl = (
    <form onSubmit={submit} className="grid grid-cols-1 gap-3 md:grid-cols-12">
      <div className="md:col-span-3">
        <Label htmlFor="date">Date</Label>
        <DatePicker id="date" value={date} onChange={setDate} />
      </div>
      <div className="md:col-span-2">
        <Label htmlFor="start">Start</Label>
        <Input
          id="start"
          type="time"
          value={startTime}
          onChange={(e) => setStartTime(e.target.value)}
          required
        />
      </div>
      <div className="md:col-span-2">
        <Label htmlFor="end">End</Label>
        <Input
          id="end"
          type="time"
          value={endTime}
          onChange={(e) => setEndTime(e.target.value)}
          required
        />
      </div>
      <div className="md:col-span-2">
        <Label>Hours</Label>
        <div className="flex h-10 items-center rounded-md border border-input bg-muted/40 px-3 text-sm tabular-nums">
          {hoursLabel}
        </div>
      </div>
      <div className="md:col-span-3">
        <Label htmlFor="tag">Project tag</Label>
        <TagCombobox
          id="tag"
          value={projectTag}
          onChange={setProjectTag}
          options={knownTags}
        />
      </div>
      <div className="md:col-span-12">
        <Label htmlFor="desc">Description</Label>
        <Textarea
          id="desc"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>
      <div className="flex gap-2 md:col-span-12">
        <Button type="submit" disabled={saving || minutes === null}>
          {saving ? "Saving…" : initial ? "Save changes" : "Add entry"}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );

  if (embedded) return formEl;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">{initial ? "Edit entry" : "Add entry"}</CardTitle>
      </CardHeader>
      <CardContent>{formEl}</CardContent>
    </Card>
  );
}
