export function parseHHmm(s: string): { h: number; m: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (!m) return null;
  const h = Number(m[1]);
  const mm = Number(m[2]);
  if (h < 0 || h > 23 || mm < 0 || mm > 59) return null;
  return { h, m: mm };
}

export function minutesBetween(start: string, end: string): number | null {
  const a = parseHHmm(start);
  const b = parseHHmm(end);
  if (!a || !b) return null;
  const sMin = a.h * 60 + a.m;
  const eMin = b.h * 60 + b.m;
  if (eMin <= sMin) return null;
  return eMin - sMin;
}

export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h}:${String(m).padStart(2, "0")}`;
}
