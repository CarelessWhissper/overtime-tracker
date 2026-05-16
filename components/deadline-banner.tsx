"use client";

import * as React from "react";
import { AlertTriangle, CalendarClock, X } from "lucide-react";
import { format } from "date-fns";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formatMinutes } from "@/lib/time";
import type { OtEntry } from "@/lib/api";

type Props = {
  deadlineDay: number;
  entries: OtEntry[];
};

// Show the banner from this many days BEFORE the deadline through this many days AFTER it.
const DAYS_BEFORE_WINDOW = 5;
const DAYS_AFTER_WINDOW = 2;

const dismissKey = (monthKey: string) => `ot-tracker:deadline-dismissed:${monthKey}`;

function startOfDay(d: Date) {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
}

function dayDiff(from: Date, to: Date) {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86_400_000);
}

export function DeadlineBanner({ deadlineDay, entries }: Props) {
  const [dismissed, setDismissed] = React.useState<boolean | null>(null);

  const today = React.useMemo(() => new Date(), []);
  const monthKey = format(today, "yyyy-MM");
  const deadline = new Date(today.getFullYear(), today.getMonth(), deadlineDay);
  const daysLeft = dayDiff(today, deadline);

  React.useEffect(() => {
    try {
      setDismissed(localStorage.getItem(dismissKey(monthKey)) === "1");
    } catch {
      setDismissed(false);
    }
  }, [monthKey]);

  if (dismissed === null) return null; // wait for localStorage hydration to avoid SSR flash

  const inWindow = daysLeft >= -DAYS_AFTER_WINDOW && daysLeft <= DAYS_BEFORE_WINDOW;
  if (!inWindow || dismissed) return null;

  const monthTotal = entries
    .filter((e) => e.date.startsWith(monthKey))
    .reduce((sum, e) => sum + e.hoursMinutes, 0);
  const monthCount = entries.filter((e) => e.date.startsWith(monthKey)).length;

  const isUrgent = daysLeft <= 1; // today, tomorrow, or past
  const variant = isUrgent ? "destructive" : "warning";

  let title: string;
  let when: string;
  if (daysLeft > 1) {
    title = `OT deadline coming up — ${format(deadline, "EEEE d MMM")}`;
    when = `${daysLeft} days left to submit ${format(today, "LLLL yyyy")} overtime`;
  } else if (daysLeft === 1) {
    title = `OT deadline tomorrow — ${format(deadline, "EEEE d MMM")}`;
    when = `1 day left to submit ${format(today, "LLLL yyyy")} overtime`;
  } else if (daysLeft === 0) {
    title = `OT deadline is today — ${format(deadline, "EEEE d MMM")}`;
    when = `Submit ${format(today, "LLLL yyyy")} overtime today`;
  } else {
    const past = -daysLeft;
    title = `OT deadline was ${past} day${past === 1 ? "" : "s"} ago`;
    when = `Submit ${format(today, "LLLL yyyy")} overtime as soon as possible`;
  }

  function handleDismiss() {
    try {
      localStorage.setItem(dismissKey(monthKey), "1");
    } catch {
      // ignore
    }
    setDismissed(true);
  }

  const Icon = isUrgent ? AlertTriangle : CalendarClock;

  return (
    <Alert variant={variant} className="pr-12">
      <Icon className="h-4 w-4" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        {when}.{" "}
        {monthCount === 0
          ? "Nothing logged yet for this month."
          : `Logged so far: ${monthCount} ${monthCount === 1 ? "entry" : "entries"} · ${formatMinutes(monthTotal)} hrs. Use Export to Excel above to generate the form.`}
      </AlertDescription>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Dismiss for this month"
        onClick={handleDismiss}
        className="absolute right-2 top-2 h-7 w-7 text-current hover:bg-black/5"
      >
        <X className="h-4 w-4" />
      </Button>
    </Alert>
  );
}
