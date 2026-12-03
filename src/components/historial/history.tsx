"use client";

import { useState } from "react";
import { Clock3, Ellipsis } from "lucide-react";
import { usePrototype } from "@/context/prototype";
import { formatDateTime, inDateRange, includesText } from "@/lib/format";
import { movementStyle } from "@/components/dashboard/dashboard";
import { Badge, DetailList, Modal, Pager } from "@/components/ui/primitives";
import { DateFilters, ModulePanel, ModuleTable, PageHeading, SearchField } from "@/components/ui/module";

export function HistoryPage() {
  const { db } = usePrototype();
  const [query, setQuery] = useState("");
  const [person, setPerson] = useState("");
  const [status, setStatus] = useState("");
  const [kind, setKind] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState("");
  const equipment = new Map(db.equipment.map(item => [item.id, item]));
  const users = new Map(db.users.map(item => [item.id, item]));
  const statuses = [...new Set(db.activity.flatMap(item => item.status ? [item.status] : []))].sort();
  const rows = db.activity.filter(item => {
    const eq = equipment.get(item.equipmentId || "");
    return (!person || item.userId === person || item.actorId === person) && (!status || item.status === status) && (!kind || item.kind === kind) &&
      inDateRange(item.at, from, to) && includesText(query, eq?.name, eq?.code);
  });
  const detail = db.activity.find(item => item.id === selected);
  const pageSize = 12;
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)));
  return <>
    <PageHeading title="Historial" subtitle="Consulta el registro de movimientos del sistema." />
    <ModulePanel icon={Clock3} title="Movimientos" count={rows.length}>
      <div className="filters history-filters">
        <SearchField label="Buscar equipo o código" value={query} onChange={value => { setQuery(value); setPage(1); }} />
        <select aria-label="Filtrar por usuario" value={person} onChange={event => { setPerson(event.target.value); setPage(1); }}><option value="">Todos los usuarios</option>
          {db.users.map(user => <option key={user.id} value={user.id}>{user.name}</option>)}</select>
        <select aria-label="Filtrar por estado" value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}><option value="">Todos los estados</option>
          {statuses.map(value => <option key={value}>{value}</option>)}</select>
        <select aria-label="Filtrar por tipo de movimiento" value={kind} onChange={event => { setKind(event.target.value); setPage(1); }}><option value="">Todos los movimientos</option>
          {Object.keys(movementStyle).map(value => <option key={value}>{value}</option>)}</select>
        <DateFilters from={from} to={to} setFrom={value => { setFrom(value); setPage(1); }} setTo={value => { setTo(value); setPage(1); }} />
      </div>
      <ModuleTable headings={["Movimiento", "Equipo", "Usuario", "Fecha y hora", "Estado", ""]} empty={rows.length ? undefined : "No hay movimientos que coincidan con los filtros."}>
        {rows.slice((current - 1) * pageSize, current * pageSize).map(item => {
          const { icon: Icon, color } = movementStyle[item.kind];
          const eq = equipment.get(item.equipmentId || "");
          return <tr key={item.id}>
            <td><button className="stack-cell movement-cell" onClick={() => setSelected(item.id)}><span className={`timeline-icon tone-${color}`}><Icon size={16} /></span><strong>{item.kind}</strong></button></td>
            <td>{eq ? <div className="stack-cell"><div><strong>{eq.name}</strong><small>{eq.code}</small></div></div> : "—"}</td>
            <td>{users.get(item.userId || item.actorId)?.name}</td><td>{formatDateTime(item.at)}</td><td>{item.status ? <Badge>{item.status}</Badge> : "—"}</td>
            <td><button className="icon-btn" aria-label={`Ver movimiento ${item.kind}`} onClick={() => setSelected(item.id)}><Ellipsis size={19} /></button></td>
          </tr>;
        })}
      </ModuleTable>
      <Pager page={current} pageSize={pageSize} total={rows.length} onChange={setPage} />
    </ModulePanel>
    {detail && <Modal title={detail.kind} subtitle={formatDateTime(detail.at)} onClose={() => setSelected("")}>
      <DetailList entries={[["Equipo", equipment.get(detail.equipmentId || "")?.name], ["Usuario", users.get(detail.userId || "")?.name],
        ["Registrado por", users.get(detail.actorId)?.name], ["Estado", detail.status && <Badge>{detail.status}</Badge>], ["Detalle", detail.detail]]} />
    </Modal>}
  </>;
}

