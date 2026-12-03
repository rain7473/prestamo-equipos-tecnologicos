"use client";

import { useState } from "react";
import { Ellipsis, Plus, Undo2 } from "lucide-react";
import { usePrototype } from "@/context/prototype";
import { formatDateTime, includesText } from "@/lib/format";
import { Badge, DetailList, Modal, Pager } from "@/components/ui/primitives";
import { EquipmentCell, ModulePanel, ModuleTable, PageHeading, SearchField } from "@/components/ui/module";
import { ReturnForm } from "@/components/forms/operations";

export function ReturnsPage() {
  const { db } = usePrototype();
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [condition, setCondition] = useState("");
  const [selected, setSelected] = useState("");
  const [page, setPage] = useState(1);
  const loans = new Map(db.loans.map(item => [item.id, item]));
  const equipment = new Map(db.equipment.map(item => [item.id, item]));
  const users = new Map(db.users.map(item => [item.id, item]));
  const rows = db.returns.filter(item => {
    const loan = loans.get(item.loanId);
    return (!condition || item.condition === condition) && includesText(query, item.id, item.loanId, equipment.get(loan?.equipmentId || "")?.name, users.get(loan?.userId || "")?.name);
  }).sort((a, b) => b.returnedAt.localeCompare(a.returnedAt));
  const item = db.returns.find(entry => entry.id === selected);
  const loan = item && loans.get(item.loanId);
  const pageSize = 10;
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)));
  return <>
    <PageHeading title="Devoluciones" subtitle="Registra equipos recibidos y documenta sus condiciones.">
      <button className="btn primary" onClick={() => setCreating(true)}><Plus size={18} /> Registrar devolución</button>
    </PageHeading>
    <ModulePanel icon={Undo2} title="Devoluciones registradas" count={rows.length}>
      <div className="filters"><SearchField label="Buscar devolución" value={query} onChange={value => { setQuery(value); setPage(1); }} />
        <select aria-label="Filtrar por condición" value={condition} onChange={event => { setCondition(event.target.value); setPage(1); }}>
          <option value="">Todas las condiciones</option><option>Buen estado</option><option>Con daños</option></select>
      </div>
      <ModuleTable headings={["Devolución", "Préstamo", "Equipo", "Responsable", "Fecha y hora", "Condición", ""]} empty={rows.length ? undefined : "No se encontraron devoluciones."}>
        {rows.slice((current - 1) * pageSize, current * pageSize).map(entry => {
          const linked = loans.get(entry.loanId);
          return <tr key={entry.id}><td><button className="text-action" onClick={() => setSelected(entry.id)}>{entry.id}</button></td><td className="code">{entry.loanId}</td>
            <td><EquipmentCell id={linked?.equipmentId || ""} /></td><td>{users.get(linked?.userId || "")?.name}</td><td>{formatDateTime(entry.returnedAt)}</td><td><Badge>{entry.condition}</Badge></td>
            <td><button className="icon-btn" aria-label={`Ver devolución ${entry.id}`} onClick={() => setSelected(entry.id)}><Ellipsis size={19} /></button></td></tr>;
        })}
      </ModuleTable>
      <Pager page={current} pageSize={pageSize} total={rows.length} onChange={setPage} />
    </ModulePanel>
    {creating && <ReturnForm onClose={() => setCreating(false)} />}
    {item && <Modal title={`Devolución ${item.id}`} subtitle={item.loanId} onClose={() => setSelected("")}>
      <DetailList entries={[["Equipo", equipment.get(loan?.equipmentId || "")?.name], ["Responsable", users.get(loan?.userId || "")?.name],
        ["Fecha y hora", formatDateTime(item.returnedAt)], ["Condición", <Badge key="condition">{item.condition}</Badge>], ["Observaciones", item.notes]]} />
    </Modal>}
  </>;
}

