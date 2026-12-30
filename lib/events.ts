export type EventRecord = {
  id: string;
  owner: string;
  title: string;
  type: string | null;
  description: string | null;
  starts_at: string;
  ends_at: string;
  timezone: string;
  duration_minutes: number | null;
  location_name: string | null;
  location_url: string | null;
  image_url: string | null;
  badge_text: string | null;
  speaker_name: string | null;
  speaker_description: string | null;
  attendee_count: number;
  recurrence: "none" | "weekly" | "monthly" | "yearly";
  recurrence_interval: number;
  recurrence_until: string | null;
  delete_at: string | null;
  published: boolean;
  created_at: string;
  updated_at: string;
};

export type UpcomingEvent = EventRecord & {
  next_start: string;
  next_end: string;
};

export const EVENT_TIMEZONES = [
  "UTC",
  "Europe/Tirane",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Los_Angeles",
] as const;

export const DEFAULT_DELETE_AFTER_DAYS = 30;

export function addCalendarDays(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return next.toISOString().slice(0, 10);
}

export function defaultDeleteDateFromInstant(iso: string, timeZone: string) {
  return addCalendarDays(
    isoToZonedParts(iso, timeZone).date,
    DEFAULT_DELETE_AFTER_DAYS,
  );
}

export function formatEventWhen(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function isoToZonedParts(iso: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));

  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );

  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  };
}

export function zonedLocalToIso(localDateTime: string, timeZone: string) {
  const [datePart, timePart] = localDateTime.split("T");
  if (!datePart || !timePart) {
    throw new Error("Invalid local date time");
  }
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute] = timePart.split(":").map(Number);
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute);

  const offsetMinutes = (instant: number) => {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(instant));

    const values = Object.fromEntries(
      parts
        .filter((part) => part.type !== "literal")
        .map((part) => [part.type, part.value]),
    );

    const asUtc = Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute),
      Number(values.second),
    );

    return (asUtc - instant) / 60000;
  };

  const firstPass = utcGuess - offsetMinutes(utcGuess) * 60000;
  const secondPass = utcGuess - offsetMinutes(firstPass) * 60000;
  return new Date(secondPass).toISOString();
}
