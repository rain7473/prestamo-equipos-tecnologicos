"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarDays, Ellipsis, Laptop, Plus, Search } from "lucide-react";
import { usePrototype } from "@/context/prototype";
import { formatDate, formatDateTime, includesText } from "@/lib/format";
import { inventory, visibleTo, type EquipmentRow } from "@/services/inventory";
import { equipmentCategories } from "@/types";
import { Badge, Confirm, DetailList, Empty, EquipmentImage, Modal, Pager } from "@/components/ui/primitives";
import { EquipmentForm, RequestForm } from "@/components/forms/operations";

export function EquipmentTable({ rows, preview = false }: { rows: EquipmentRow[]; preview?: boolean }) {
  const { db, now, user, run } = usePrototype();
  const [selected, setSelected] = useState("");
  const [mode, setMode] = useState<"details" | "edit" | "request" | "toggle">("details");
  const item = inventory(db, now).find(row => row.id === selected);
  const history = item && user ? db.loans.filter(loan => loan.equipmentId === item.id && visibleTo(user, loan.userId)).sort((a, b) => b.deliveredAt.localeCompare(a.deliveredAt)) : [];
  const staff = user?.role !== "Solicitante";
  function close() { setSelected(""); setMode("details"); }
  if (!rows.length) return <Empty>No se encontraron equipos.</Empty>;
  return <>
    <div className={`table-scroll ${preview ? "preview-table" : ""}`}><table className="data-table inventory-table">
      <thead><tr><th>Equipo</th><th>Código</th><th>Categoría</th><th>Estado</th><th>Responsable</th><th>Fecha de devolución</th><th><span className="sr-only">Acciones</span></th></tr></thead>
      <tbody>{rows.map(row => {
        const current = row.loan || row.reservation;
        const person = user && current && visibleTo(user, current.userId) ? db.users.find(person => person.id === current.userId) : undefined;
        return <tr key={row.id}>
          <td><button className="equipment-name" onClick={() => setSelected(row.id)}><EquipmentImage item={row} /><span>{row.name}</span></button></td>
          <td className="code">{row.code}</td><td>{row.category}</td><td><Badge>{row.status}</Badge></td>
          <td>{person?.name || "—"}</td><td>{current && person ? <span className="date-cell"><CalendarDays size={14} />{formatDate(current.due)}</span> : "—"}</td>
          <td><button className="icon-btn row-actions" aria-label={`Acciones de ${row.name} ${row.code}`} onClick={() => setSelected(row.id)}><Ellipsis size={19} /></button></td>
        </tr>;
      })}</tbody>
    </table></div>
    {item && mode === "details" && <Modal title={item.name} subtitle={`${item.code} · ${item.category}`} onClose={close}>
      <DetailList entries={[["Estado", <Badge key="status">{item.status}</Badge>], ["Condición operativa", item.condition], ["Observaciones", item.notes]]} />
      <section className="detail-section"><h3>Historial de préstamos</h3>
        {!history.length ? <p>Sin registros para este equipo.</p> : <ul>{history.map(loan => {
          const returned = db.returns.find(entry => entry.loanId === loan.id);
          return <li key={loan.id}><b>{loan.id} · {db.users.find(person => person.id === loan.userId)?.name}</b>
            <span>{formatDateTime(loan.deliveredAt)} · {returned ? `Devuelto el ${formatDateTime(returned.returnedAt)}` : `Vence el ${formatDateTime(loan.due)}`}</span></li>;
        })}</ul>}
      </section>
      <div className="form-actions wrap">
        {staff && <><button className="btn secondary" onClick={() => setMode("edit")}>Editar equipo</button>
          <button className="btn secondary" onClick={() => setMode("toggle")}>{item.condition === "Inactivo" ? "Reactivar equipo" : "Desactivar equipo"}</button></>}
        {item.status === "Disponible" && <button className="btn primary" onClick={() => setMode("request")}>Solicitar equipo</button>}
      </div>
    </Modal>}
    {item && mode === "edit" && <EquipmentForm item={item} onClose={close} />}
    {item && mode === "request" && <RequestForm equipmentId={item.id} onClose={close} />}
    {item && mode === "toggle" && <Confirm title={item.condition === "Inactivo" ? "Reactivar equipo" : "Desactivar equipo"}
      text={item.condition === "Inactivo" ? "El equipo volverá al inventario operativo." : "El equipo dejará de aparecer entre las unidades disponibles."}
      action={item.condition === "Inactivo" ? "Reactivar" : "Desactivar"} danger={item.condition !== "Inactivo"} onClose={close}
      onConfirm={async () => {
        const { id, name, code, category, thumbnail, notes, condition } = item;
        if (await run({ type: "equipment", id, data: { name, code, category, thumbnail, notes, condition: condition === "Inactivo" ? "Operativo" : "Inactivo" } }, "Estado del equipo actualizado.")) close();
      }} />}
  </>;
}

export function EquipmentPage() {
  const filters = useSearchParams();
  const q = filters.get("q") || "";
  const state = filters.get("estado") || "";
  return <EquipmentList key={q + "/" + state} initialQuery={q} initialStatus={state} />;
}

function EquipmentList({ initialQuery, initialStatus }: { initialQuery: string; initialStatus: string }) {
  const { db, now, user } = usePrototype();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const rows = inventory(db, now).filter(item => (user?.role !== "Solicitante" || item.status !== "Inactivo") &&
    (!category || category === item.category) && (!status || (status === "En préstamo" ? !!item.loan : status === item.status)) &&
    includesText(query, item.name, item.code, item.category));
  const pageSize = 12;
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)));
  return <>
    <div className="page-heading"><div><h1>Equipos</h1><p>Inventario y estado de los equipos tecnológicos.</p></div>
      {user?.role !== "Solicitante" && <button className="btn primary" onClick={() => setCreating(true)}><Plus size={18} /> Registrar equipo</button>}</div>
    <section className="panel module-panel">
      <div className="panel-head"><span className="icon-tile"><Laptop size={20} /></span><div><h2>Inventario de equipos</h2><p>{rows.length} {rows.length === 1 ? "unidad" : "unidades"}</p></div></div>
      <div className="filters">
        <label className="search-control"><Search size={17} /><input aria-label="Buscar equipo" value={query} placeholder="Buscar por nombre o código" onChange={event => { setQuery(event.target.value); setPage(1); }} /></label>
        <select aria-label="Filtrar por categoría" value={category} onChange={event => { setCategory(event.target.value); setPage(1); }}>
          <option value="">Todas las categorías</option>{equipmentCategories.map(value => <option key={value}>{value}</option>)}</select>
        <select aria-label="Filtrar por estado" value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}>
          <option value="">Todos los estados</option>{["Disponible", "En préstamo", "Prestado", "Reservado", "Mantenimiento", "Atrasado", ...(user?.role !== "Solicitante" ? ["Inactivo"] : [])].map(value => <option key={value}>{value}</option>)}</select>
      </div>
      <EquipmentTable rows={rows.slice((current - 1) * pageSize, current * pageSize)} />
      <Pager page={current} pageSize={pageSize} total={rows.length} onChange={setPage} />
    </section>
    {creating && <EquipmentForm onClose={() => setCreating(false)} />}
  </>;
}

