export const equipmentCategories = ["Computadora portátil", "Proyector", "Cable HDMI", "Adaptador", "Extensión eléctrica", "Regleta", "Bocina", "Micrófono", "Teclado", "Ratón", "Cargador"] as const;
export type EquipmentCategory = typeof equipmentCategories[number];
export const userRoles = ["Administrador", "Encargado", "Solicitante"] as const;
export type UserRole = typeof userRoles[number];
export type UserKind = "Estudiante" | "Docente" | "Administrativo";
export type EquipmentStatus = "Disponible" | "Prestado" | "Reservado" | "Mantenimiento" | "Atrasado" | "Inactivo";
export const requestStatuses = ["Pendiente", "Aprobada", "Rechazada", "Cancelada", "Entregada"] as const;
export type RequestStatus = typeof requestStatuses[number];
export type Movement = "Nueva solicitud" | "Solicitud aprobada" | "Solicitud rechazada" | "Solicitud cancelada" | "Préstamo registrado" | "Devolución registrada" | "Recordatorio de devolución" | "Actualización de inventario" | "Actualización de usuario";

export interface Equipment {
  id: string;
  name: string;
  code: string;
  category: EquipmentCategory;
  condition: "Operativo" | "Mantenimiento" | "Inactivo";
  notes: string;
  thumbnail?: number;
}
export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  kind: UserKind;
  active: boolean;
}
export interface LoanRequest {
  id: string;
  equipmentId: string;
  userId: string;
  start: string;
  due: string;
  reason: string;
  status: RequestStatus;
  createdAt: string;
  reviewedAt?: string;
  notes?: string;
}
export interface Loan {
  id: string;
  requestId: string;
  equipmentId: string;
  userId: string;
  deliveredAt: string;
  due: string;
  notes: string;
}
export interface Return {
  id: string;
  loanId: string;
  returnedAt: string;
  condition: "Buen estado" | "Con daños";
  notes: string;
}
export interface ActivityLog {
  id: string;
  kind: Movement;
  equipmentId?: string;
  userId?: string;
  actorId: string;
  at: string;
  detail: string;
  status?: string;
}
export interface Notification {
  id: string;
  activityId: string;
  readBy: string[];
}
export interface Database {
  version: 1;
  equipment: Equipment[];
  users: User[];
  requests: LoanRequest[];
  loans: Loan[];
  returns: Return[];
  activity: ActivityLog[];
  notifications: Notification[];
}

