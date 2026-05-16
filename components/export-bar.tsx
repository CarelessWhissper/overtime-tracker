"use client";

import * as React from "react";
import { CheckCircle2, Download } from "lucide-react";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Props = {
  months: string[]; // YYYY-MM, sorted desc
  currentMonth: string;
  onSubmitted?: () => void;
};

export function ExportBar({ months, currentMonth, onSubmitted }: Props) {
  const [month, setMonth] = React.useState(currentMonth);
  const [busy, setBusy] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  React.useEffect(() => {
    if (!months.includes(month)) setMonth(currentMonth);
  }, [months, currentMonth, month]);

  async function onExport() {
    setBusy(true);
    try {
      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error ?? `Export failed (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `OT_Request_${month}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${month}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Export failed");
    } finally {
      setBusy(false);
    }
  }

  async function onConfirmSubmitted() {
    setSubmitting(true);
    try {
      const res = await fetch("/api/entries/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error ?? `Failed (${res.status})`);
      }
      const data: { count: number } = await res.json();
      if (data.count === 0) {
        toast.message(`No active entries to archive for ${month}`);
      } else {
        toast.success(
          `Archived ${data.count} ${data.count === 1 ? "entry" : "entries"} for ${month}`,
        );
      }
      onSubmitted?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to mark as handed in");
    } finally {
      setSubmitting(false);
      setConfirmOpen(false);
    }
  }

  const prettyMonth = format(parseISO(`${month}-01`), "LLLL yyyy");

  return (
    <div className="flex items-center gap-2">
      <Select value={month} onValueChange={setMonth}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Select month" />
        </SelectTrigger>
        <SelectContent>
          {months.map((m) => (
            <SelectItem key={m} value={m}>
              {format(parseISO(`${m}-01`), "LLLL yyyy")}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button onClick={onExport} disabled={busy || submitting}>
        <Download className="h-4 w-4" />
        {busy ? "Exporting…" : "Export to Excel"}
      </Button>
      <Button
        variant="secondary"
        onClick={() => setConfirmOpen(true)}
        disabled={busy || submitting}
      >
        <CheckCircle2 className="h-4 w-4" />
        Mark as handed in
      </Button>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark {prettyMonth} as handed in?</AlertDialogTitle>
            <AlertDialogDescription>
              All entries in {prettyMonth} will be archived and removed from the main
              view. The data stays in the database — toggle "Show archived periods"
              below the table if you need to view them later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onConfirmSubmitted} disabled={submitting}>
              {submitting ? "Archiving…" : "Mark as handed in"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
