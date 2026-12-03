import type { ActivityLog, Database, Equipment, EquipmentCategory, Loan, LoanRequest, User } from "@/types";
import { dayKey } from "@/lib/format";

export const demoAccounts: User[] = [
  { id: "juan", name: "Juan González", email: "admin@demo.example", role: "Administrador", kind: "Administrativo", active: true },
  { id: "elena", name: "Elena Castillo", email: "encargado@demo.example", role: "Encargado", kind: "Administrativo", active: true },
  { id: "maria", name: "María Pérez", email: "solicitante@demo.example", role: "Solicitante", kind: "Estudiante", active: true },
  { id: "carlos", name: "Carlos Rodríguez", email: "carlos@demo.example", role: "Solicitante", kind: "Docente", active: true },
  { id: "ana", name: "Ana Torres", email: "ana@demo.example", role: "Solicitante", kind: "Docente", active: true },
  { id: "luis", name: "Luis Martínez", email: "luis@demo.example", role: "Solicitante", kind: "Estudiante", active: true },
  { id: "sofia", name: "Sofía Medina", email: "sofia@demo.example", role: "Solicitante", kind: "Estudiante", active: true },
];

const models: [string, string, EquipmentCategory, number][] = [
  ["Laptop HP ProBook 440", "LT-0012", "Computadora portátil", 0],
  ["Laptop Dell Latitude 5420", "LT-0013", "Computadora portátil", 1],
  ["Proyector Epson X49", "PR-0007", "Proyector", 2],
  ["Proyector BenQ MS560", "PR-0008", "Proyector", 3],
  ["Cable HDMI (2 m)", "CB-0031", "Cable HDMI", 4],
  ["Adaptador USB-C a HDMI", "AD-0010", "Adaptador", 5],
  ["Micrófono USB", "MC-0004", "Micrófono", 6],
  ["Micrófono inalámbrico", "MC-0005", "Micrófono", 7],
  ["Extensión eléctrica (5 m)", "EX-0010", "Extensión eléctrica", 8],
  ["Regleta de 6 tomas", "RG-0004", "Regleta", 8],
  ["Bocinas de escritorio", "BC-0007", "Bocina", 9],
  ["Teclado USB", "TC-0003", "Teclado", 10],
  ["Ratón óptico", "RT-0006", "Ratón", 10],
  ["Cargador universal para laptop", "CG-0004", "Cargador", 11],
];

export const thumbnailByCategory = Object.fromEntries(
  [...models].reverse().map(([, , category, thumbnail]) => [category, thumbnail]),
) as Record<EquipmentCategory, number>;

export function createDemo(now = Date.now()): Database {
  const minutesAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString();
  const day = (offset: number, hour = "15:00") => {
    const date = new Date(`${dayKey(now)}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + offset);
    return new Date(`${date.toISOString().slice(0, 10)}T${hour}:00-05:00`).toISOString();
  };
  const equipment: Equipment[] = [...models, ...Array.from({ length: 168 }, (_, index) => {
    const [name, code, category, thumbnail] = models[index % models.length];
    return [name, `${code.split("-")[0]}-${String(index + 101).padStart(4, "0")}`, category, thumbnail] as typeof models[number];
  })].map(([name, code, category, thumbnail], index) => ({
    id: `eq-${index}`, name, code, category, thumbnail,
    condition: index === 181 ? "Mantenimiento" : "Operativo",
    notes: index === 181 ? "Pendiente de revisión técnica." : "Equipo del inventario del Centro Regional de Panamá Oeste.",
  }));
  const users = demoAccounts.map(user => ({ ...user }));
  const db: Database = { version: 1, equipment, users, requests: [], loans: [], returns: [], activity: [], notifications: [] };
  const people = users.slice(2);
  const activeIds = [1, 2, 5, 6, ...Array.from({ length: 34 }, (_, i) => 14 + i)];
  function addLoan(equipmentIndex: number, userId: string, deliveredAt: string, due: string) {
    const suffix = db.loans.length + 1;
    const request: LoanRequest = { id: `SOL-${String(suffix).padStart(3, "0")}`, userId, equipmentId: equipment[equipmentIndex].id,
      start: deliveredAt, due, reason: "Apoyo a actividades académicas.", status: "Entregada", createdAt: deliveredAt, reviewedAt: deliveredAt };
    const loan: Loan = { id: `PRE-${String(suffix).padStart(3, "0")}`, requestId: request.id, userId, equipmentId: request.equipmentId, deliveredAt, due, notes: "Entrega verificada." };
    db.requests.push(request);
    db.loans.push(loan);
    return loan;
  }
  activeIds.forEach((id, index) => addLoan(id, people[index % people.length].id, day(-12 - index % 5, "09:00"), day(index >= 33 ? -1 - index % 3 : index < 4 ? (index + 1) : index % 12 + 1)));
  for (let index = 1; index <= 18; index++) {
    const loan = addLoan(index % 10, people[index % people.length].id, day(-6 * index - 2, "09:00"), day(-6 * index, "16:00"));
    db.returns.push({ id: `DEV-${String(index).padStart(3, "0")}`, loanId: loan.id, returnedAt: day(-6 * index + (index % 4 === 0 ? 1 : 0), "15:30"), condition: "Buen estado", notes: "Accesorios completos." });
  }
  const newestReturn = addLoan(3, "ana", day(-4, "09:00"), day(0, "17:00"));
  db.returns.push({ id: "DEV-019", loanId: newestReturn.id, returnedAt: minutesAgo(15), condition: "Buen estado", notes: "Equipo en buen estado y con accesorios completos." });
  for (let index = 0; index < 16; index++) {
    const status = index < 12 ? "Pendiente" : index < 14 ? "Rechazada" : index === 14 ? "Cancelada" : "Aprobada";
    const suffix = db.requests.length + 1;
    db.requests.push({ id: `SOL-${String(suffix).padStart(3, "0")}`, userId: people[index % people.length].id, equipmentId: equipment[60 + index].id,
      start: day(index % 7 + 1, "09:00"), due: day(index % 7 + 1, "16:00"), reason: "Presentación y trabajo en el aula.",
      status, createdAt: minutesAgo(index === 0 ? 42 : 145 + index * 135), reviewedAt: status === "Pendiente" ? undefined : minutesAgo(120 + index * 80),
      notes: status === "Rechazada" ? "La unidad solicitada no estará disponible para esta actividad." : undefined });
  }
  const entries: Omit<ActivityLog, "id" | "at" | "actorId">[] = [
    { kind: "Devolución registrada", equipmentId: "eq-3", userId: "ana", status: "Buen estado", detail: `DEV-019 · ${newestReturn.id} · Equipo en buen estado y con accesorios completos.` },
    { kind: "Nueva solicitud", equipmentId: "eq-60", userId: "maria", status: "Pendiente", detail: "Solicitud para presentación y trabajo en el aula." },
    { kind: "Solicitud aprobada", equipmentId: "eq-75", userId: "maria", status: "Aprobada", detail: "Equipo reservado para el período solicitado." },
    { kind: "Recordatorio de devolución", equipmentId: "eq-5", userId: "ana", status: "Prestado", detail: "Revisa la fecha límite de devolución." },
    { kind: "Préstamo registrado", equipmentId: "eq-1", userId: "maria", status: "Prestado", detail: "Equipo entregado con su cargador." },
    { kind: "Solicitud rechazada", equipmentId: "eq-72", userId: "ana", status: "Rechazada", detail: "La unidad no estará disponible." },
    { kind: "Actualización de inventario", equipmentId: "eq-181", status: "Mantenimiento", detail: "Equipo enviado a revisión técnica." },
  ];
  db.activity = entries.map((entry, index) => ({ ...entry, id: `actividad-${index}`, actorId: index === 1 ? "maria" : "elena", at: minutesAgo([15, 42, 65, 120, 240, 360, 1490][index]) }));
  db.notifications = db.activity.slice(0, 3).map(log => ({ id: `aviso-${log.id}`, activityId: log.id, readBy: [] }));
  return db;
}

