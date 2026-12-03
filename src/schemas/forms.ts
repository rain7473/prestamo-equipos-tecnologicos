import { z } from "zod";
import { equipmentCategories, userRoles } from "@/types";

const campusTime = z.string().refine(value => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(`${value}-05:00`)), "Indica la fecha y la hora.");
const notes = z.string().trim().max(600, "Usa hasta 600 caracteres.");
export const requestSchema = z.object({
  equipmentId: z.string().min(1, "Selecciona un equipo."),
  userId: z.string().min(1, "Selecciona un solicitante."),
  start: campusTime,
  due: campusTime,
  reason: z.string().trim().min(8, "Ingresa al menos 8 caracteres.").max(600),
}).refine(values => values.due > values.start, { path: ["due"], message: "La devolución debe ser posterior al inicio." });
export const reviewSchema = z.object({ notes });
export const deliverySchema = z.object({ id: z.string().min(1, "Selecciona una solicitud."), deliveredAt: campusTime, notes });
export const returnSchema = z.object({
  loanId: z.string().min(1, "Selecciona un préstamo."),
  returnedAt: campusTime,
  condition: z.enum(["Buen estado", "Con daños"]),
  notes,
}).refine(values => values.condition !== "Con daños" || values.notes.length >= 5, { path: ["notes"], message: "Describe los daños observados." });
export const equipmentSchema = z.object({
  name: z.string().trim().min(3, "Ingresa el nombre del equipo.").max(100),
  code: z.string().trim().min(2, "Ingresa el código.").max(24).transform(value => value.toUpperCase()),
  category: z.enum(equipmentCategories),
  condition: z.enum(["Operativo", "Mantenimiento", "Inactivo"]),
  notes,
});
export const userSchema = z.object({
  name: z.string().trim().min(3, "Ingresa el nombre completo.").max(100),
  email: z.email("Ingresa un correo válido.").transform(value => value.toLowerCase()),
  role: z.enum(userRoles),
  kind: z.enum(["Estudiante", "Docente", "Administrativo"]),
  active: z.boolean(),
});

