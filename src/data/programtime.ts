/*
 * Formats a session's time. Used at build time (in UTC) and again in the
 * browser (in the visitor's timezone) by components/program/when.astro, so
 * both read the same way.
 *
 * show: "full" is the date and the time range, "time" the time range alone,
 * "start" the start time alone, and "date" the date alone.
 */
export type TimeShow = "full" | "time" | "start" | "date";

export function formatTimeRange(
  start: string,
  end: string | undefined,
  options: { locale: string; timeZone?: string; show?: TimeShow },
): string {
  const { locale, timeZone, show = "full" } = options;
  const date = new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(start));
  if (show === "date") return date;
  const time = new Intl.DateTimeFormat(locale, { timeZone, hour: "numeric", minute: "2-digit" });
  let text = time.format(new Date(start));
  if (show === "start") return text;
  if (end) text += `–${time.format(new Date(end))}`;
  return show === "time" ? text : `${date}, ${text}`;
}
