"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Ellipsis, FileText, Plus } from "lucide-react";
import { usePrototype } from "@/context/prototype";
import { formatDateTime, includesText } from "@/lib/format";
import { visibleTo } from "@/services/inventory";
import { requestStatuses } from "@/types";
import { Badge, DetailList, Modal, Pager } from "@/components/ui/primitives";
import { EquipmentCell, ModulePanel, ModuleTable, PageHeading, SearchField } from "@/components/ui/module";
import { DeliveryForm, RequestForm, ReviewForm } from "@/components/forms/operations";

type Action = "details" | "Aprobada" | "Rechazada" | "Cancelada" | "deliver";

export function RequestsPage() {
  const params = useSearchParams();
  const query = params.get("q") || "";
  const status = params.get("estado") || "";
  return <Requests key={query + "/" + status} initialQuery={query} initialStatus={status} />;
}

function Requests({ initialQuery, initialStatus }: { initialQuery: string; initialStatus: string }) {
  const { db, user, now } = usePrototype();
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState(initialStatus);
  const [creating, setCreating] = useState(false);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState("");
  const [action, setAction] = useState<Action>("details");
  if (!user) return null;
  const equipment = new Map(db.equipment.map(item => [item.id, item]));
  const users = new Map(db.users.map(item => [item.id, item]));
  const rows = db.requests.filter(item => visibleTo(user, item.userId) && (!status || status === item.status) &&
    includesText(query, item.id, equipment.get(item.equipmentId)?.name, equipment.get(item.equipmentId)?.code, users.get(item.userId)?.name, item.reason))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const request = db.requests.find(item => item.id === selected);
  const staff = user.role !== "Solicitante";
  const pageSize = 10;
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)));
  function close() { setSelected(""); setAction("details"); }

  return <>
    <PageHeading title="Solicitudes" subtitle="Consulta y da seguimiento a las solicitudes de equipos.">
      <button className="btn primary" onClick={() => setCreating(true)}><Plus size={18} /> Nueva solicitud</button>
    </PageHeading>
    <ModulePanel title={staff ? "Solicitudes de préstamo" : "Mis solicitudes"} icon={FileText} count={rows.length}>
      <div className="filters"><SearchField label="Buscar solicitud" value={query} onChange={value => { setQuery(value); setPage(1); }} />
        <select aria-label="Filtrar por estado" value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}>
          <option value="">Todos los estados</option>{requestStatuses.map(value => <option key={value}>{value}</option>)}</select>
      </div>
      <ModuleTable headings={["Solicitud", "Equipo", "Solicitante", "Fecha de préstamo", "Fecha de devolución", "Estado", ""]} empty={rows.length ? undefined : "No se encontraron solicitudes."}>
        {rows.slice((current - 1) * pageSize, current * pageSize).map(item => <tr key={item.id}>
          <td><button className="text-action" onClick={() => setSelected(item.id)}>{item.id}</button></td><td><EquipmentCell id={item.equipmentId} /></td>
          <td>{users.get(item.userId)?.name}</td><td>{formatDateTime(item.start)}</td><td>{formatDateTime(item.due)}</td><td><Badge>{item.status}</Badge></td>
          <td><button className="icon-btn" aria-label={`Ver solicitud ${item.id}`} onClick={() => setSelected(item.id)}><Ellipsis size={19} /></button></td>
        </tr>)}
      </ModuleTable>
      <Pager page={current} pageSize={pageSize} total={rows.length} onChange={setPage} />
    </ModulePanel>
    {creating && <RequestForm onClose={() => setCreating(false)} />}
    {request && action === "details" && <Modal title={`Solicitud ${request.id}`} onClose={close}>
      <DetailList entries={[
        ["Equipo", equipment.get(request.equipmentId)?.name], ["Solicitante", users.get(request.userId)?.name], ["Estado", <Badge key="status">{request.status}</Badge>],
        ["Préstamo solicitado", formatDateTime(request.start)], ["Devolución prevista", formatDateTime(request.due)], ["Motivo", request.reason], ["Observaciones del encargado", request.notes],
      ]} />
      <div className="form-actions wrap">
        {["Pendiente", "Aprobada"].includes(request.status) && <button className="btn secondary" onClick={() => setAction("Cancelada")}>Cancelar solicitud</button>}
        {staff && request.status === "Pendiente" && <>
          <button className="btn secondary" onClick={() => setAction("Rechazada")}>Rechazar</button>
          <button className="btn primary" onClick={() => setAction("Aprobada")}>Aprobar</button>
        </>}
        {staff && request.status === "Aprobada" && Date.parse(request.due) > now && <button className="btn primary" onClick={() => setAction("deliver")}>Registrar entrega</button>}
      </div>
    </Modal>}
    {request && action === "deliver" && <DeliveryForm requestId={request.id} onClose={close} />}
    {request && (action === "Aprobada" || action === "Rechazada" || action === "Cancelada") && <ReviewForm request={request} status={action} onClose={close} />}
  </>;
}

