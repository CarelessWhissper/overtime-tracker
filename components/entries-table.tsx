"use client";

import * as React from "react";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { EntryForm } from "./entry-form";
import { formatMinutes } from "@/lib/time";
import type { OtEntry } from "@/lib/api";

type Props = {
  entries: OtEntry[];
  knownTags: string[];
  onChanged: () => void;
  includeArchived: boolean;
  onToggleArchived: (next: boolean) => void;
};

type MonthGroup = {
  key: string;
  label: string;
  totalMinutes: number;
  entries: OtEntry[];
  archived: boolean;
};

function groupByMonth(entries: OtEntry[]): MonthGroup[] {
  const map = new Map<string, MonthGroup>();
  for (const e of entries) {
    const key = e.date.slice(0, 7);
    let g = map.get(key);
    if (!g) {
      g = {
        key,
        label: format(parseISO(`${key}-01`), "LLLL yyyy"),
        totalMinutes: 0,
        entries: [],
        archived: false,
      };
      map.set(key, g);
    }
    g.entries.push(e);
    g.totalMinutes += e.hoursMinutes;
    if (e.submittedAt !== null) g.archived = true;
  }
  return Array.from(map.values()).sort((a, b) => (a.key < b.key ? 1 : -1));
}

export function EntriesTable({
  entries,
  knownTags,
  onChanged,
  includeArchived,
  onToggleArchived,
}: Props) {
  const [editing, setEditing] = React.useState<OtEntry | null>(null);
  const [pendingDelete, setPendingDelete] = React.useState<OtEntry | null>(null);
  const [deletingId, setDeletingId] = React.useState<number | null>(null);

  const groups = React.useMemo(() => groupByMonth(entries), [entries]);

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    const id = pendingDelete.id;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/entries/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      toast.success("Entry deleted");
      onChanged();
    } catch {
      toast.error("Failed to delete");
    } finally {
      setDeletingId(null);
      setPendingDelete(null);
    }
  }

  const toggleRow = (
    <div className="flex justify-end">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onToggleArchived(!includeArchived)}
        className="text-muted-foreground"
      >
        <Archive className="h-4 w-4" />
        {includeArchived ? "Hide archived periods" : "Show archived periods"}
      </Button>
    </div>
  );

  if (entries.length === 0) {
    return (
      <div className="space-y-2">
        {toggleRow}
        <div className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">
          {includeArchived
            ? "No entries — active or archived."
            : "No entries yet. Add one above."}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {toggleRow}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[120px]">Date</TableHead>
            <TableHead className="w-[140px]">Time</TableHead>
            <TableHead className="w-[80px]">Hours</TableHead>
            <TableHead className="w-[140px]">Tag</TableHead>
            <TableHead>Description</TableHead>
            <TableHead className="w-[140px] text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {groups.map((g) => (
            <React.Fragment key={g.key}>
              {g.entries
                .slice()
                .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id))
                .map((e) => {
                  const archived = e.submittedAt !== null;
                  return (
                    <TableRow key={e.id} className={archived ? "text-muted-foreground" : ""}>
                      <TableCell className="tabular-nums">
                        {format(parseISO(e.date), "EEE d MMM")}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {e.startTime} – {e.endTime}
                      </TableCell>
                      <TableCell className="tabular-nums">{formatMinutes(e.hoursMinutes)}</TableCell>
                      <TableCell className="text-muted-foreground">{e.projectTag ?? ""}</TableCell>
                      <TableCell className="max-w-[400px]">
                        <span className="line-clamp-2">{e.description}</span>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={archived}
                          onClick={() => setEditing(e)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={archived || deletingId === e.id}
                          onClick={() => setPendingDelete(e)}
                        >
                          Delete
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              <TableRow className="bg-muted/60 font-medium hover:bg-muted/60">
                <TableCell colSpan={2} className="text-muted-foreground">
                  {g.label} subtotal
                  {g.archived ? (
                    <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase tracking-wide">
                      Archived
                    </span>
                  ) : null}
                </TableCell>
                <TableCell className="tabular-nums">{formatMinutes(g.totalMinutes)}</TableCell>
                <TableCell colSpan={3} />
              </TableRow>
            </React.Fragment>
          ))}
        </TableBody>
      </Table>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Edit entry</DialogTitle>
          </DialogHeader>
          {editing ? (
            <EntryForm
              knownTags={knownTags}
              initial={editing}
              embedded
              onCancel={() => setEditing(null)}
              onSaved={() => {
                setEditing(null);
                onChanged();
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(o) => !o && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete ? (
                <>
                  {format(parseISO(pendingDelete.date), "EEE d MMM yyyy")} ·{" "}
                  {pendingDelete.startTime}–{pendingDelete.endTime} ·{" "}
                  {formatMinutes(pendingDelete.hoursMinutes)} hrs
                  <br />
                  <span className="text-foreground">{pendingDelete.description}</span>
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
