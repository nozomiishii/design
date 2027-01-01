const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const;

export function dateKeyOf(iso: string): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return `${String(date.getFullYear())}-${String(date.getMonth())}-${String(date.getDate())}`;
}

export function formatDateDivider(iso: string): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const weekday = WEEKDAYS[date.getDay()] ?? "";

  return `${String(date.getMonth() + 1)}月${String(date.getDate())}日（${weekday}）`;
}

export function formatTimeOnly(iso: string): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${hours}:${minutes}`;
}
