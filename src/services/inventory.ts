import type { ActivityLog, Database, Equipment, EquipmentStatus, Loan, LoanRequest, Return, User } from "@/types";

export function activeLoans(db: Database) {
  const closed = new Set(db.returns.map(item => item.loanId));
  return db.loans.filter(loan => !closed.has(loan.id));
}
export const isLate = (loan: Loan, now: number) => Date.parse(loan.due) < now;
export function inventory(db: Database, now: number) {
  const active = new Map(activeLoans(db).map(loan => [loan.equipmentId, loan]));
  const approved = new Map(db.requests.filter(request => request.status === "Aprobada").sort((a, b) => b.start.localeCompare(a.start)).map(request => [request.equipmentId, request]));
  return db.equipment.map(equipment => {
    const loan = active.get(equipment.id);
    const reservation = approved.get(equipment.id);
    const status: EquipmentStatus = loan ? (isLate(loan, now) ? "Atrasado" : "Prestado") :
      equipment.condition !== "Operativo" ? equipment.condition : reservation ? "Reservado" : "Disponible";
    return { ...equipment, status, loan, reservation };
  });
}
export type EquipmentRow = ReturnType<typeof inventory>[number];

export function visibleTo(user: User, ownerId?: string) {
  return user.role !== "Solicitante" || user.id === ownerId;
}

export type Command =
  | { type: "request"; data: Pick<LoanRequest, "equipmentId" | "userId" | "start" | "due" | "reason"> }
  | { type: "review"; id: string; status: "Aprobada" | "Rechazada" | "Cancelada"; notes: string }
  | { type: "deliver"; id: string; deliveredAt: string; notes: string }
  | { type: "return"; data: Omit<Return, "id"> }
  | { type: "equipment"; data: Omit<Equipment, "id">; id?: string }
  | { type: "user"; data: Omit<User, "id">; id?: string }
  | { type: "read" };

function requireRule(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
const nextId = (prefix: string, length: number) => `${prefix}-${String(length + 1).padStart(3, "0")}`;
const overlaps = (start: string, due: string, otherStart: string, otherDue: string) =>
  Date.parse(start) < Date.parse(otherDue) && Date.parse(otherStart) < Date.parse(due);

export function execute(current: Database, actorId: string, command: Command, now = Date.now()) {
  const actor = current.users.find(user => user.id === actorId && user.active);
  requireRule(actor, "Selecciona una cuenta activa.");
  const db = structuredClone(current);
  const staff = actor.role !== "Solicitante";
  const at = new Date(now).toISOString();
  function log(data: Omit<ActivityLog, "id" | "actorId" | "at">) {
    const id = crypto.randomUUID();
    db.activity.unshift({ ...data, id, actorId, at });
    db.notifications.unshift({ id: crypto.randomUUID(), activityId: id, readBy: [actorId] });
  }
  switch (command.type) {
    case "request": {
      const { data } = command;
      const user = db.users.find(person => person.id === data.userId && person.active);
      const item = inventory(db, now).find(equipment => equipment.id === data.equipmentId);
      requireRule(user && (staff || user.id === actorId), "Selecciona una cuenta autorizada.");
      requireRule(item?.status === "Disponible", "El equipo ya no está disponible.");
      requireRule(Date.parse(data.start) >= now - 60_000 && Date.parse(data.due) > Date.parse(data.start), "Selecciona un período válido a partir de hoy.");
      requireRule(data.reason.trim().length >= 8, "Describe el motivo de la solicitud.");
      const id = nextId("SOL", db.requests.length);
      db.requests.unshift({ ...data, id, status: "Pendiente", createdAt: at });
      log({ kind: "Nueva solicitud", equipmentId: item.id, userId: user.id, status: "Pendiente", detail: `${id} · ${data.reason}` });
      break;
    }
    case "review": {
      const request = db.requests.find(item => item.id === command.id);
      const cancel = command.status === "Cancelada";
      requireRule(request && (request.status === "Pendiente" || (cancel && request.status === "Aprobada")), "La solicitud ya fue procesada.");
      requireRule(staff || (cancel && request.userId === actorId), "Tu rol no permite esta operación.");
      if (command.status === "Aprobada") {
        const equipment = db.equipment.find(item => item.id === request.equipmentId);
        requireRule(equipment?.condition === "Operativo", "El equipo está fuera de servicio.");
        requireRule(Date.parse(request.due) > now && db.users.some(person => person.id === request.userId && person.active), "El período venció o el solicitante está inactivo.");
        const booking = db.requests.some(item => item.id !== request.id && item.equipmentId === equipment.id && item.status === "Aprobada" &&
          overlaps(request.start, request.due, item.start, item.due));
        const loan = activeLoans(db).find(item => item.equipmentId === equipment.id);
        requireRule(!booking && (!loan || (!isLate(loan, now) && !overlaps(request.start, request.due, loan.deliveredAt, loan.due))),
          "El equipo ya tiene una reserva o préstamo incompatible con ese período.");
      }
      if (command.status === "Rechazada") requireRule(command.notes.trim().length >= 5, "Indica el motivo del rechazo.");
      request.status = command.status;
      request.reviewedAt = at;
      request.notes = command.notes;
      const kind = command.status === "Aprobada" ? "Solicitud aprobada" : cancel ? "Solicitud cancelada" : "Solicitud rechazada";
      log({ kind, equipmentId: request.equipmentId, userId: request.userId, status: request.status, detail: `${request.id} · ${command.notes || kind}` });
      break;
    }
    case "deliver": {
      requireRule(staff, "Tu rol no permite registrar entregas.");
      const request = db.requests.find(item => item.id === command.id && item.status === "Aprobada");
      requireRule(request, "Selecciona una solicitud aprobada.");
      requireRule(db.equipment.some(item => item.id === request.equipmentId && item.condition === "Operativo") &&
        !activeLoans(db).some(item => item.equipmentId === request.equipmentId), "El equipo está fuera de servicio o todavía está prestado.");
      const delivered = Date.parse(command.deliveredAt);
      requireRule(delivered <= now && delivered < Date.parse(request.due) && Date.parse(request.due) > now, "La entrega debe ocurrir antes del vencimiento y hasta la hora actual.");
      requireRule(!db.requests.some(item => item.id !== request.id && item.equipmentId === request.equipmentId && item.status === "Aprobada" &&
        overlaps(command.deliveredAt, request.due, item.start, item.due)), "La entrega se cruza con otra reserva.");
      const id = nextId("PRE", db.loans.length);
      request.status = "Entregada";
      db.loans.unshift({ id, requestId: request.id, equipmentId: request.equipmentId, userId: request.userId, due: request.due, deliveredAt: command.deliveredAt, notes: command.notes });
      log({ kind: "Préstamo registrado", equipmentId: request.equipmentId, userId: request.userId, status: "Prestado", detail: `${id} · ${command.notes || "Entrega confirmada."}` });
      break;
    }
    case "return": {
      requireRule(staff, "Tu rol no permite registrar devoluciones.");
      const { data } = command;
      const loan = activeLoans(db).find(item => item.id === data.loanId);
      requireRule(loan, "El préstamo ya fue cerrado.");
      const item = db.equipment.find(equipment => equipment.id === loan.equipmentId);
      requireRule(item, "No se encontró el equipo.");
      const returned = Date.parse(data.returnedAt);
      requireRule(returned >= Date.parse(loan.deliveredAt) && returned <= now, "La devolución debe estar entre la entrega y la hora actual.");
      if (data.condition === "Con daños") requireRule(data.notes.trim().length >= 5, "Describe los daños observados.");
      const id = nextId("DEV", db.returns.length);
      db.returns.unshift({ ...data, id });
      item.condition = data.condition === "Con daños" ? "Mantenimiento" : "Operativo";
      log({ kind: "Devolución registrada", equipmentId: loan.equipmentId, userId: loan.userId, status: data.condition, detail: `${id} · ${loan.id} · ${data.notes || data.condition}` });
      if (data.condition === "Con daños") {
        for (const request of db.requests.filter(entry => entry.equipmentId === item.id && entry.status === "Aprobada")) {
          request.status = "Cancelada";
          request.reviewedAt = at;
          request.notes = "Equipo enviado a mantenimiento tras una devolución con daños.";
          log({ kind: "Solicitud cancelada", equipmentId: item.id, userId: request.userId, status: "Cancelada", detail: `${request.id} · ${request.notes}` });
        }
      }
      break;
    }
    case "equipment": {
      requireRule(staff, "Tu rol no permite modificar el inventario.");
      requireRule(!db.equipment.some(item => item.id !== command.id && item.code.toUpperCase() === command.data.code.toUpperCase()), "Ya existe un equipo con este código.");
      const existing = db.equipment.find(item => item.id === command.id);
      requireRule(!command.id || existing, "No se encontró el equipo.");
      if (existing && command.data.condition !== "Operativo") {
        requireRule(!activeLoans(db).some(loan => loan.equipmentId === existing.id) &&
          !db.requests.some(item => item.equipmentId === existing.id && item.status === "Aprobada"),
          "Cierra el préstamo o cancela la reserva antes de cambiar la condición.");
      }
      const id = existing?.id || crypto.randomUUID();
      if (existing) Object.assign(existing, command.data);
      else db.equipment.unshift({ ...command.data, id });
      const status = inventory(db, now).find(item => item.id === id)?.status;
      log({ kind: "Actualización de inventario", equipmentId: id, status, detail: `${command.data.code} · ${existing ? "Datos actualizados" : "Equipo registrado"}` });
      break;
    }
    case "user": {
      requireRule(actor.role === "Administrador", "Solo un administrador puede gestionar cuentas.");
      requireRule(!db.users.some(item => item.id !== command.id && item.email.toLowerCase() === command.data.email.toLowerCase()), "Este correo ya está registrado.");
      const existing = db.users.find(item => item.id === command.id);
      requireRule(!command.id || existing, "No se encontró la cuenta.");
      requireRule(command.id !== actorId || (command.data.active && command.data.role === "Administrador"), "Tu cuenta debe conservar el acceso de administrador.");
      const id = existing?.id || crypto.randomUUID();
      if (existing) Object.assign(existing, command.data);
      else db.users.unshift({ ...command.data, id });
      log({ kind: "Actualización de usuario", userId: id, status: command.data.active ? "Activo" : "Inactivo", detail: `${command.data.name} · ${command.data.role}` });
      break;
    }
    case "read": {
      const visible = new Set(db.activity.filter(log => visibleTo(actor, log.userId)).map(log => log.id));
      for (const item of db.notifications) {
        if (visible.has(item.activityId) && !item.readBy.includes(actorId)) item.readBy.push(actorId);
      }
      break;
    }
  }
  return db;
}

