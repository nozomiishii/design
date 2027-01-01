const DATE_KEY_FORMATTER = new Intl.DateTimeFormat("sv-SE");
const DATE_DIVIDER_FORMATTER = new Intl.DateTimeFormat("ja-JP", {
  day: "numeric",
  month: "long",
  weekday: "short",
});
const TIME_FORMATTER = new Intl.DateTimeFormat("ja-JP", {
  hour: "2-digit",
  hour12: false,
  minute: "2-digit",
});

export function dateKeyOf(iso: string): string {
  return formatIfValid(iso, DATE_KEY_FORMATTER);
}

export function formatDateDivider(iso: string): string {
  return formatIfValid(iso, DATE_DIVIDER_FORMATTER);
}

export function formatTimeOnly(iso: string): string {
  return formatIfValid(iso, TIME_FORMATTER);
}

function formatIfValid(iso: string, formatter: Intl.DateTimeFormat): string {
  const date = new Date(iso);

  return Number.isNaN(date.getTime()) ? "" : formatter.format(date);
}
