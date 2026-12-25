const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

/** `new Date('2026-01-31')` is UTC midnight; a date without a time means a local day here. */
export function parseDate(value: string): Date {
  return new Date(DATE_ONLY.test(value) ? `${value}T00:00:00` : value);
}

/** Local calendar date as yyyy-MM-dd, the format `<input type="date">` expects. */
export function toDateInput(value: string | Date): string {
  const date = typeof value === 'string' ? parseDate(value) : value;
  if (Number.isNaN(date.getTime())) return '';
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function todayIso(): string {
  return toDateInput(new Date());
}

/** Whole calendar days since `value`; 0 for missing, invalid or future dates. */
export function daysAgo(value: string | null | undefined): number {
  if (!value) return 0;
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return 0;
  const now = new Date();
  const days = (utcDay(now) - utcDay(date)) / DAY_MS;
  return Math.max(0, days);
}

function utcDay(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

export function dayColor(value: string): string {
  const days = daysAgo(value);
  if (days > 30) return 'var(--g-red)';
  if (days > 14) return 'var(--g-yellow)';
  return 'var(--muted)';
}
