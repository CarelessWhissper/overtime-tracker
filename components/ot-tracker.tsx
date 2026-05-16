"use client";

import * as React from "react";
import { format } from "date-fns";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { EntryForm } from "./entry-form";
import { EntriesTable } from "./entries-table";
import { ExportBar } from "./export-bar";
import { DeadlineBanner } from "./deadline-banner";
import type { OtEntry } from "@/lib/api";

export function OtTracker({
  initialEntries,
  deadlineDay,
}: {
  initialEntries: OtEntry[];
  deadlineDay: number;
}) {
  const [entries, setEntries] = React.useState<OtEntry[]>(initialEntries);
  const [includeArchived, setIncludeArchived] = React.useState(false);

  const knownTags = React.useMemo(() => {
    const set = new Set<string>();
    for (const e of entries) if (e.projectTag) set.add(e.projectTag);
    return Array.from(set).sort();
  }, [entries]);

  const activeMonthsWithData = React.useMemo(() => {
    const set = new Set<string>();
    for (const e of entries) if (e.submittedAt === null) set.add(e.date.slice(0, 7));
    return Array.from(set).sort().reverse();
  }, [entries]);

  const currentMonth = format(new Date(), "yyyy-MM");
  const monthsForSelect = React.useMemo(() => {
    const set = new Set<string>([currentMonth, ...activeMonthsWithData]);
    return Array.from(set).sort().reverse();
  }, [activeMonthsWithData, currentMonth]);

  const refresh = React.useCallback(
    async (opts?: { includeArchived?: boolean }) => {
      const includeFlag = opts?.includeArchived ?? includeArchived;
      const url = includeFlag ? "/api/entries?includeArchived=1" : "/api/entries";
      const res = await fetch(url, { cache: "no-store" });
      if (res.ok) setEntries(await res.json());
    },
    [includeArchived],
  );

  const handleToggleArchived = React.useCallback(
    async (next: boolean) => {
      setIncludeArchived(next);
      await refresh({ includeArchived: next });
    },
    [refresh],
  );

  const router = useRouter();
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="container mx-auto max-w-6xl space-y-6 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Overtime tracker</h1>
          <p className="text-sm text-muted-foreground">
            Log overtime sessions and export them to the OT request template.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportBar
            months={monthsForSelect}
            currentMonth={currentMonth}
            onSubmitted={() => refresh()}
          />
          <Button variant="ghost" size="icon" onClick={logout} aria-label="Sign out">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <DeadlineBanner deadlineDay={deadlineDay} entries={entries} />

      <EntryForm
        knownTags={knownTags}
        onSaved={(saved) => setEntries((prev) => [saved, ...prev])}
      />

      <EntriesTable
        entries={entries}
        knownTags={knownTags}
        onChanged={() => refresh()}
        includeArchived={includeArchived}
        onToggleArchived={handleToggleArchived}
      />
    </div>
  );
}
