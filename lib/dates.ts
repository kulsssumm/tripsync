// All dates are ISO yyyy-mm-dd strings. Math is done on UTC day numbers so
// time zones and daylight saving never shift a day.

export function toDay(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

export function fromDay(n: number): string {
  return new Date(n * 86400000).toISOString().slice(0, 10);
}

export function addDays(iso: string, n: number): string {
  return fromDay(toDay(iso) + n);
}

export function dow(iso: string): number {
  return new Date(toDay(iso) * 86400000).getUTCDay(); // 0 Sun .. 6 Sat
}

export function isWeekend(iso: string): boolean {
  const d = dow(iso);
  return d === 0 || d === 6;
}

export function fmtDate(
  iso: string,
  opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
): string {
  return new Date(toDay(iso) * 86400000).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
}

export function fmtDay(iso: string): string {
  return fmtDate(iso, { weekday: "short", month: "short", day: "numeric" });
}

export function fmtRange(a: string, b: string): string {
  return `${fmtDate(a)} to ${fmtDate(b)}`;
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return toDay(b) - toDay(a) + 1;
}

export function isIso(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
}
