/*
 * Formats a session's time. Used at build time (in UTC) and again in the
 * browser (in the visitor's timezone) by components/program/when.astro, so
 * both read the same way.
 *
 * show:
 *   "full"     the date and the time range; when.astro adds the timezone
 *   "datetime" the date and the time range, with no timezone
 *   "time"     the time range alone
 *   "start"    the start time alone
 *   "date"     the date alone
 *   "dates"    the date, or the first and last dates when the range crosses
 *              midnight; the end is exclusive, so a range ending at midnight
 *              stays on one date
 *
 * When a range ends on a later date than it starts, "full" and "datetime"
 * print the end date too, so an overnight session does not read as if it ended
 * before it began.
 */
export type TimeShow = "full" | "datetime" | "time" | "start" | "date" | "dates";

export function formatTimeRange(
  start: string,
  end: string | undefined,
  options: { locale: string; timeZone?: string; show?: TimeShow },
): string {
  const { locale, timeZone, show = "full" } = options;
  const dateFormat = new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const timeFormat = new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  });

  const startDate = dateFormat.format(new Date(start));
  if (show === "date") return startDate;
  if (show === "dates") {
    if (!end) return startDate;
    const lastDate = dateFormat.format(new Date(new Date(end).getTime() - 1));
    return lastDate === startDate ? startDate : `${startDate} – ${lastDate}`;
  }
  const startTime = timeFormat.format(new Date(start));
  if (show === "start") return startTime;
  if (!end) return show === "time" ? startTime : `${startDate}, ${startTime}`;

  const endTime = timeFormat.format(new Date(end));
  if (show === "time") return `${startTime}–${endTime}`;

  const endDate = dateFormat.format(new Date(end));
  if (endDate !== startDate) {
    return `${startDate}, ${startTime} – ${endDate}, ${endTime}`;
  }
  return `${startDate}, ${startTime}–${endTime}`;
}
