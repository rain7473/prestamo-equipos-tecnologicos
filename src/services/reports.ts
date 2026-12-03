import { dayKey, formatDateTime, inDateRange } from "@/lib/format";
import type { Database } from "@/types";
import { activeLoans, inventory, isLate } from "./inventory";

const monthLabel = new Intl.DateTimeFormat("es-PA", { month: "short", year: "2-digit", timeZone: "UTC" });
function counts(items: string[]) {
  const totals = new Map<string, number>();
  for (const item of items) totals.set(item, (totals.get(item) || 0) + 1);
  return [...totals].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}
function byMonth(dates: string[]) {
  const totals = new Map<string, number>();
  for (const date of dates) {
    const key = dayKey(date).slice(0, 7);
    totals.set(key, (totals.get(key) || 0) + 1);
  }
  return [...totals].sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => ({
    name: monthLabel.format(new Date(`${key}-01T12:00:00Z`)), value,
  }));
}

export function prepareReports(db: Database, now: number, from: string, to: string) {
  const equipment = new Map(db.equipment.map(item => [item.id, item]));
  const names = new Map(db.users.map(item => [item.id, item.name]));
  const loans = db.loans.filter(item => inDateRange(item.deliveredAt, from, to));
  const requests = db.requests.filter(item => inDateRange(item.createdAt, from, to));
  const decisions = db.requests.filter(item => item.reviewedAt && inDateRange(item.reviewedAt, from, to) &&
    ["Aprobada", "Rechazada", "Entregada"].includes(item.status));
  const returns = db.returns.filter(item => inDateRange(item.returnedAt, from, to));
  const loanById = new Map(db.loans.map(item => [item.id, item]));
  const active = new Set(activeLoans(db).filter(item => isLate(item, now)).map(item => item.id));
  const late = db.loans.filter(item => inDateRange(item.due, from, to) &&
    (active.has(item.id) || db.returns.some(entry => entry.loanId === item.id && entry.returnedAt > item.due)));
  const csv = [
    ["Tipo", "Código de registro", "Equipo", "Categoría", "Responsable", "Fecha (Panamá)", "Estado", "Observaciones"],
    ...loans.map(item => ["Préstamo", item.id, equipment.get(item.equipmentId)?.code || "", equipment.get(item.equipmentId)?.category || "",
      names.get(item.userId) || "", formatDateTime(item.deliveredAt), active.has(item.id) ? "Atrasado" : db.returns.some(entry => entry.loanId === item.id) ? "Devuelto" : "Prestado", item.notes]),
    ...requests.map(item => ["Solicitud", item.id, equipment.get(item.equipmentId)?.code || "", equipment.get(item.equipmentId)?.category || "",
      names.get(item.userId) || "", formatDateTime(item.createdAt), item.status, item.reason]),
    ...returns.map(item => {
      const loan = loanById.get(item.loanId);
      return ["Devolución", item.id, equipment.get(loan?.equipmentId || "")?.code || "", equipment.get(loan?.equipmentId || "")?.category || "",
        names.get(loan?.userId || "") || "", formatDateTime(item.returnedAt), item.condition, item.notes];
    }),
  ];
  return {
    monthly: byMonth(loans.map(item => item.deliveredAt)),
    popular: counts(requests.map(item => equipment.get(item.equipmentId)?.name || "Equipo")).slice(0, 6),
    statuses: counts(inventory(db, now).map(item => item.status)),
    decisions: counts(decisions.map(item => item.status === "Rechazada" ? "Rechazadas" : "Aprobadas")),
    late: byMonth(late.map(item => item.due)),
    categories: counts(loans.map(item => equipment.get(item.equipmentId)?.category || "Sin categoría")),
    csv,
  };
}

export function makeCsv(rows: string[][]) {
  return "\uFEFF" + rows.map(row => row.map(cell => {
    const sanitized = /^[\s]*[=+\-@]|^[\t\r\n]/.test(cell) ? "'" + cell : cell;
    return '"' + sanitized.replaceAll('"', '""') + '"';
  }).join(",")).join("\r\n");
}

