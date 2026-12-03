"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Ellipsis, Layers3, Plus } from "lucide-react";
import { usePrototype } from "@/context/prototype";
import { formatDateTime, includesText } from "@/lib/format";
import { activeLoans, isLate, visibleTo } from "@/services/inventory";
import { Badge, DetailList, Modal, Pager } from "@/components/ui/primitives";
import { EquipmentCell, ModulePanel, ModuleTable, PageHeading, SearchField } from "@/components/ui/module";
import { DeliveryForm, ReturnForm } from "@/components/forms/operations";

export function LoansPage() {
  const params = useSearchParams();
  const status = params.get("estado") || "";
  return <Loans key={status} initialStatus={status} />;
}
function Loans({ initialStatus }: { initialStatus: string }) {
  const { db, user, now } = usePrototype();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState("");
  const [returning, setReturning] = useState("");
  const [delivering, setDelivering] = useState(false);
  if (!user) return null;
  const staff = user.role !== "Solicitante";
  const returns = new Map(db.returns.map(item => [item.loanId, item]));
  const equipment = new Map(db.equipment.map(item => [item.id, item]));
  const users = new Map(db.users.map(item => [item.id, item]));
  const statusOf = (loan: typeof db.loans[number]) => returns.has(loan.id) ? "Devuelto" : isLate(loan, now) ? "Atrasado" : "Prestado";
  const source = status === "Devuelto" ? db.loans : activeLoans(db);
  const rows = source.filter(loan => visibleTo(user, loan.userId) && (!status || statusOf(loan) === status) &&
    includesText(query, loan.id, equipment.get(loan.equipmentId)?.name, equipment.get(loan.equipmentId)?.code, users.get(loan.userId)?.name))
    .sort((a, b) => b.deliveredAt.localeCompare(a.deliveredAt));
  const loan = db.loans.find(item => item.id === selected);
  const returned = loan && returns.get(loan.id);
  const pageSize = 10;
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)));
  return <>
    <PageHeading title="Préstamos" subtitle="Consulta entregas, responsables y fechas límite de devolución.">
      {staff && <button className="btn primary" onClick={() => setDelivering(true)}><Plus size={18} /> Registrar entrega</button>}
    </PageHeading>
    <ModulePanel icon={Layers3} title={status === "Devuelto" ? "Préstamos devueltos" : staff ? "Préstamos activos" : "Mis préstamos activos"} count={rows.length}>
      <div className="filters"><SearchField label="Buscar préstamo" value={query} onChange={value => { setQuery(value); setPage(1); }} />
        <select aria-label="Filtrar por estado" value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}>
          <option value="">Todos los activos</option><option>Prestado</option><option>Atrasado</option><option>Devuelto</option></select>
      </div>
      <ModuleTable headings={["Préstamo", "Equipo", "Responsable", "Entrega", "Fecha límite", "Estado", ""]} empty={rows.length ? undefined : "No se encontraron préstamos."}>
        {rows.slice((current - 1) * pageSize, current * pageSize).map(item => <tr key={item.id}>
          <td><button className="text-action" onClick={() => setSelected(item.id)}>{item.id}</button></td><td><EquipmentCell id={item.equipmentId} /></td><td>{users.get(item.userId)?.name}</td>
          <td>{formatDateTime(item.deliveredAt)}</td><td>{formatDateTime(item.due)}</td><td><Badge>{statusOf(item)}</Badge></td>
          <td><button className="icon-btn" aria-label={`Ver préstamo ${item.id}`} onClick={() => setSelected(item.id)}><Ellipsis size={19} /></button></td>
        </tr>)}
      </ModuleTable>
      <Pager page={current} pageSize={pageSize} total={rows.length} onChange={setPage} />
    </ModulePanel>
    {loan && <Modal title={`Préstamo ${loan.id}`} subtitle={loan.requestId} onClose={() => setSelected("")}>
      <DetailList entries={[
        ["Equipo", equipment.get(loan.equipmentId)?.name], ["Responsable", users.get(loan.userId)?.name], ["Estado", <Badge key="status">{statusOf(loan)}</Badge>],
        ["Entrega", formatDateTime(loan.deliveredAt)], ["Fecha límite", formatDateTime(loan.due)], ["Observaciones de entrega", loan.notes],
        ...(returned ? [["Devolución registrada", formatDateTime(returned.returnedAt)] as [string, string], ["Condición al devolver", returned.condition] as [string, string]] : []),
      ]} />
      {staff && !returned && <div className="form-actions"><button className="btn primary" onClick={() => { setReturning(loan.id); setSelected(""); }}>Registrar devolución</button></div>}
    </Modal>}
    {returning && <ReturnForm loanId={returning} onClose={() => setReturning("")} />}
    {delivering && <DeliveryForm onClose={() => setDelivering(false)} />}
  </>;
}

