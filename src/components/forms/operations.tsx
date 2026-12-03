"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { usePrototype } from "@/context/prototype";
import { activeLoans, inventory } from "@/services/inventory";
import { deliverySchema, equipmentSchema, requestSchema, returnSchema, reviewSchema, userSchema } from "@/schemas/forms";
import { formatDateTime, fromCampusTime, inputDateTime } from "@/lib/format";
import { equipmentCategories, userRoles, type Equipment, type LoanRequest, type User } from "@/types";
import { Empty, Field, FormActions, Modal } from "@/components/ui/primitives";

export function RequestForm({ onClose, equipmentId }: { onClose: () => void; equipmentId?: string }) {
  const { db, user, now, run } = usePrototype();
  const available = inventory(db, now).filter(item => item.status === "Disponible");
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof requestSchema>>({
    resolver: zodResolver(requestSchema),
    defaultValues: { equipmentId: equipmentId || "", userId: user?.id || "", start: inputDateTime(now + 3_600_000), due: inputDateTime(now + 7_200_000), reason: "" },
  });
  return <Modal title="Nueva solicitud" subtitle="Reserva un equipo para una actividad académica." onClose={onClose}>
    {!available.length ? <Empty>No hay equipos disponibles.</Empty> : <form className="modal-form" noValidate onSubmit={handleSubmit(async data => {
      if (await run({ type: "request", data: { ...data, start: fromCampusTime(data.start), due: fromCampusTime(data.due) } }, "Solicitud registrada.")) onClose();
    })}>
      <Field label="Equipo disponible" error={errors.equipmentId?.message}><select {...register("equipmentId")}><option value="">Selecciona un equipo</option>
        {available.map(item => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}
      </select></Field>
      {user?.role === "Solicitante" ? <Field label="Solicitante"><input readOnly value={user.name} /><input type="hidden" {...register("userId")} /></Field> :
        <Field label="Solicitante" error={errors.userId?.message}><select {...register("userId")}><option value="">Selecciona una persona</option>
          {db.users.filter(item => item.active).map(item => <option key={item.id} value={item.id}>{item.name} · {item.kind}</option>)}
        </select></Field>}
      <div className="form-row">
        <Field label="Fecha y hora de préstamo" error={errors.start?.message}><input type="datetime-local" min={inputDateTime(now)} {...register("start")} /></Field>
        <Field label="Fecha y hora de devolución" error={errors.due?.message}><input type="datetime-local" min={inputDateTime(now)} {...register("due")} /></Field>
      </div>
      <p className="form-hint">Horarios en la zona de Panamá.</p>
      <Field label="Motivo" error={errors.reason?.message}><textarea placeholder="Describe cómo se utilizará el equipo" rows={3} {...register("reason")} /></Field>
      <FormActions onClose={onClose} submit="Enviar solicitud" />
    </form>}
  </Modal>;
}

export function ReviewForm({ request, status, onClose }: { request: LoanRequest; status: "Aprobada" | "Rechazada" | "Cancelada"; onClose: () => void }) {
  const { run } = usePrototype();
  const { register, handleSubmit, setError, formState: { errors } } = useForm<z.infer<typeof reviewSchema>>({
    resolver: zodResolver(reviewSchema), defaultValues: { notes: "" },
  });
  const action = status === "Aprobada" ? "Aprobar" : status === "Rechazada" ? "Rechazar" : "Cancelar";
  return <Modal title={`${action} solicitud`} subtitle={request.id} onClose={onClose}>
    <form className="modal-form" noValidate onSubmit={handleSubmit(async data => {
      if (status === "Rechazada" && data.notes.length < 5) { setError("notes", { message: "Indica el motivo del rechazo." }); return; }
      if (await run({ type: "review", id: request.id, status, notes: data.notes }, `Solicitud ${status.toLowerCase()}.`)) onClose();
    })}>
      <Field label={status === "Rechazada" ? "Motivo del rechazo" : "Observaciones (opcional)"} error={errors.notes?.message}><textarea rows={3} {...register("notes")} /></Field>
      <FormActions onClose={onClose} submit={`${action} solicitud`} />
    </form>
  </Modal>;
}

export function DeliveryForm({ onClose, requestId }: { onClose: () => void; requestId?: string }) {
  const { db, now, run } = usePrototype();
  const approved = db.requests.filter(item => item.status === "Aprobada" && Date.parse(item.due) > now);
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof deliverySchema>>({
    resolver: zodResolver(deliverySchema),
    defaultValues: { id: requestId || "", deliveredAt: inputDateTime(now), notes: "" },
  });
  return <Modal title="Registrar entrega" subtitle="Confirma la entrega para activar el préstamo." onClose={onClose}>
    {!approved.length ? <Empty>No hay solicitudes aprobadas para entregar.</Empty> : <form className="modal-form" noValidate onSubmit={handleSubmit(async data => {
      if (await run({ type: "deliver", ...data, deliveredAt: fromCampusTime(data.deliveredAt) }, "Entrega registrada.")) onClose();
    })}>
      <Field label="Solicitud aprobada" error={errors.id?.message}><select {...register("id")}><option value="">Selecciona una solicitud</option>
        {approved.map(item => <option key={item.id} value={item.id}>{item.id} · {db.equipment.find(eq => eq.id === item.equipmentId)?.name} · {db.users.find(user => user.id === item.userId)?.name}</option>)}
      </select></Field>
      <Field label="Fecha y hora de entrega" error={errors.deliveredAt?.message}><input type="datetime-local" {...register("deliveredAt")} /></Field>
      <Field label="Observaciones" error={errors.notes?.message}><textarea rows={3} placeholder="Accesorios e información de entrega" {...register("notes")} /></Field>
      <FormActions onClose={onClose} submit="Confirmar entrega" />
    </form>}
  </Modal>;
}

export function ReturnForm({ onClose, loanId }: { onClose: () => void; loanId?: string }) {
  const { db, now, run } = usePrototype();
  const loans = activeLoans(db);
  const [confirmation, setConfirmation] = useState<z.infer<typeof returnSchema> | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof returnSchema>>({
    resolver: zodResolver(returnSchema),
    defaultValues: { loanId: loanId || "", returnedAt: inputDateTime(now), condition: "Buen estado", notes: "" },
  });
  return <Modal title={confirmation ? "Confirmar devolución" : "Registrar devolución"}
    subtitle={confirmation ? confirmation.loanId : "Verifica las condiciones del equipo antes de guardar."} onClose={onClose}>
    {confirmation ? <>
      <p className="confirm-text">{confirmation.condition === "Con daños" ? "El equipo pasará a mantenimiento y se cancelarán sus reservas pendientes de entrega." : "El equipo regresará al inventario operativo."}</p>
      <div className="form-actions"><button className="btn secondary" onClick={() => setConfirmation(null)}>Volver</button><button className="btn primary" onClick={async () => {
        if (await run({ type: "return", data: { ...confirmation, returnedAt: fromCampusTime(confirmation.returnedAt) } }, "Devolución registrada.")) onClose();
        else setConfirmation(null);
      }}>Confirmar devolución</button></div>
    </> : (!loans.length ? <Empty>No hay préstamos activos.</Empty> : <form className="modal-form" noValidate onSubmit={handleSubmit(setConfirmation)}>
      <Field label="Préstamo activo" error={errors.loanId?.message}><select {...register("loanId")}><option value="">Selecciona un préstamo</option>
        {loans.map(item => <option value={item.id} key={item.id}>{item.id} · {db.equipment.find(eq => eq.id === item.equipmentId)?.name} · {db.users.find(user => user.id === item.userId)?.name}</option>)}</select></Field>
      <div className="form-row">
        <Field label="Fecha y hora de devolución" error={errors.returnedAt?.message}><input type="datetime-local" {...register("returnedAt")} /></Field>
        <Field label="Condición del equipo"><select {...register("condition")}><option>Buen estado</option><option>Con daños</option></select></Field>
      </div>
      <Field label="Observaciones" error={errors.notes?.message}><textarea rows={3} placeholder="Accesorios recibidos o daños observados" {...register("notes")} /></Field>
      <FormActions onClose={onClose} submit="Revisar devolución" />
    </form>)}
  </Modal>;
}

export function EquipmentForm({ item, onClose }: { item?: Equipment; onClose: () => void }) {
  const { run } = usePrototype();
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof equipmentSchema>>({
    resolver: zodResolver(equipmentSchema), defaultValues: item || { name: "", code: "", category: equipmentCategories[0], condition: "Operativo", notes: "" },
  });
  return <Modal title={item ? "Editar equipo" : "Registrar equipo"} subtitle={item?.code} onClose={onClose}>
    <form className="modal-form" noValidate onSubmit={handleSubmit(async data => {
      if (await run({ type: "equipment", data: { ...data, thumbnail: item?.category === data.category ? item.thumbnail : undefined }, id: item?.id }, item ? "Equipo actualizado." : "Equipo registrado.")) onClose();
    })}>
      <div className="form-row">
        <Field label="Nombre del equipo" error={errors.name?.message}><input {...register("name")} /></Field>
        <Field label="Código" error={errors.code?.message}><input {...register("code")} /></Field>
      </div>
      <div className="form-row">
        <Field label="Categoría"><select {...register("category")}>{equipmentCategories.map(value => <option key={value}>{value}</option>)}</select></Field>
        <Field label="Condición operativa"><select {...register("condition")}>{["Operativo", "Mantenimiento", "Inactivo"].map(value => <option key={value}>{value}</option>)}</select></Field>
      </div>
      <Field label="Observaciones" error={errors.notes?.message}><textarea rows={3} {...register("notes")} /></Field>
      <FormActions onClose={onClose} submit={item ? "Guardar cambios" : "Registrar equipo"} />
    </form>
  </Modal>;
}

export function UserForm({ item, onClose }: { item?: User; onClose: () => void }) {
  const { run } = usePrototype();
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof userSchema>>({
    resolver: zodResolver(userSchema), defaultValues: item || { name: "", email: "", role: "Solicitante", kind: "Estudiante", active: true },
  });
  return <Modal title={item ? "Editar usuario" : "Registrar usuario"} onClose={onClose}>
    <form className="modal-form" noValidate onSubmit={handleSubmit(async data => {
      if (await run({ type: "user", data, id: item?.id }, item ? "Cuenta actualizada." : "Cuenta registrada.")) onClose();
    })}>
      <Field label="Nombre completo" error={errors.name?.message}><input {...register("name")} /></Field>
      <Field label="Correo electrónico" error={errors.email?.message}><input type="email" {...register("email")} /></Field>
      <div className="form-row"><Field label="Rol"><select {...register("role")}>{userRoles.map(value => <option key={value}>{value}</option>)}</select></Field>
        <Field label="Tipo de usuario"><select {...register("kind")}>{["Estudiante", "Docente", "Administrativo"].map(value => <option key={value}>{value}</option>)}</select></Field></div>
      <label className="checkbox"><input type="checkbox" {...register("active")} /> Cuenta activa</label>
      <FormActions onClose={onClose} submit={item ? "Guardar cambios" : "Registrar usuario"} />
    </form>
  </Modal>;
}

