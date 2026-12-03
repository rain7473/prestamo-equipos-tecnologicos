const zone = "America/Panama";
const shortDate = new Intl.DateTimeFormat("es-PA", { day: "numeric", month: "short", year: "numeric", timeZone: zone });
const longDate = new Intl.DateTimeFormat("es-PA", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: zone });
const clock = new Intl.DateTimeFormat("es-PA", { hour: "numeric", minute: "2-digit", timeZone: zone });
const localInput = new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zone });
export const formatDate = (value: string | number | Date) => shortDate.format(new Date(value));
export const formatLongDate = (value: string | number | Date) => longDate.format(new Date(value));
export const formatDateTime = (value: string) => `${formatDate(value)} · ${clock.format(new Date(value))}`;
export const inputDateTime = (value: string | number | Date) => localInput.format(new Date(value)).replace(" ", "T");
export const dayKey = (value: string | number | Date) => inputDateTime(value).slice(0, 10);
export const fromCampusTime = (value: string) => new Date(`${value}-05:00`).toISOString();
export const initials = (value: string) => value.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
export const normalize = (value: string) => value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
export const includesText = (query: string, ...parts: (string | undefined)[]) => normalize(parts.filter(Boolean).join(" ")).includes(normalize(query.trim()));
export function relativeDate(value: string, now: number) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(value)) / 60_000));
  if (minutes < 1) return "Ahora";
  if (minutes < 60) return `Hace ${minutes} min`;
  if (minutes < 1440) return `Hace ${Math.floor(minutes / 60)} h`;
  if (minutes < 10080) return `Hace ${Math.floor(minutes / 1440)} d`;
  return formatDate(value);
}
export function inDateRange(value: string, from: string, to: string) {
  const date = dayKey(value);
  return (!from || date >= from) && (!to || date <= to);
}

