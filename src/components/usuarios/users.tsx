"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Ellipsis, Plus, Users } from "lucide-react";
import { usePrototype } from "@/context/prototype";
import { includesText } from "@/lib/format";
import { userRoles, type User } from "@/types";
import { Badge, Confirm, DetailList, Modal, Pager } from "@/components/ui/primitives";
import { ModulePanel, ModuleTable, PageHeading, PersonCell, SearchField } from "@/components/ui/module";
import { UserForm } from "@/components/forms/operations";

export function UsersPage() {
  const query = useSearchParams().get("q") || "";
  return <UsersList key={query} initialQuery={query} />;
}
function UsersList({ initialQuery }: { initialQuery: string }) {
  const { db, user, run } = usePrototype();
  const [query, setQuery] = useState(initialQuery);
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<User | null>(null);
  const [mode, setMode] = useState<"view" | "edit" | "toggle" | "new">("view");
  const rows = db.users.filter(user => (!role || user.role === role) && (!status || user.active === (status === "Activo")) && includesText(query, user.name, user.email, user.kind));
  const effective = selected && db.users.find(item => item.id === selected.id);
  const pageSize = 12;
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)));
  function close() { setSelected(null); setMode("view"); }
  return <>
    <PageHeading title="Usuarios" subtitle="Administra las cuentas, los roles y el estado de acceso.">
      <button className="btn primary" onClick={() => setMode("new")}><Plus size={18} /> Registrar usuario</button>
    </PageHeading>
    <ModulePanel icon={Users} title="Cuentas de usuario" count={rows.length}>
      <div className="filters">
        <SearchField label="Buscar usuario o correo" value={query} onChange={value => { setQuery(value); setPage(1); }} />
        <select aria-label="Filtrar por rol" value={role} onChange={event => { setRole(event.target.value); setPage(1); }}>
          <option value="">Todos los roles</option>{userRoles.map(value => <option key={value}>{value}</option>)}</select>
        <select aria-label="Filtrar por estado" value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}>
          <option value="">Todos los estados</option><option>Activo</option><option>Inactivo</option></select>
      </div>
      <ModuleTable headings={["Usuario", "Rol", "Tipo de usuario", "Estado", ""]} empty={rows.length ? undefined : "No se encontraron usuarios."}>
        {rows.slice((current - 1) * pageSize, current * pageSize).map(item => <tr key={item.id}>
          <td><button className="movement-cell" onClick={() => setSelected(item)}><PersonCell name={item.name} subtitle={item.email} /></button></td>
          <td><Badge>{item.role}</Badge></td><td>{item.kind}</td><td><Badge>{item.active ? "Activo" : "Inactivo"}</Badge></td>
          <td><button className="icon-btn" aria-label={`Ver cuenta de ${item.name}`} onClick={() => setSelected(item)}><Ellipsis size={19} /></button></td>
        </tr>)}
      </ModuleTable>
      <Pager page={current} pageSize={pageSize} total={rows.length} onChange={setPage} />
    </ModulePanel>
    {(mode === "new" || (mode === "edit" && effective)) && <UserForm item={effective || undefined} onClose={close} />}
    {effective && mode === "view" && <Modal title={effective.name} subtitle={effective.email} onClose={close}>
      <DetailList entries={[["Rol", effective.role], ["Tipo de usuario", effective.kind], ["Estado", <Badge key="status">{effective.active ? "Activo" : "Inactivo"}</Badge>]]} />
      <div className="form-actions wrap">
        {effective.id !== user?.id && <button className="btn secondary" onClick={() => setMode("toggle")}>{effective.active ? "Desactivar cuenta" : "Activar cuenta"}</button>}
        <button className="btn primary" onClick={() => setMode("edit")}>Editar usuario</button>
      </div>
    </Modal>}
    {effective && mode === "toggle" && <Confirm title={effective.active ? "Desactivar cuenta" : "Activar cuenta"}
      text={effective.active ? `${effective.name} dejará de tener acceso a la plataforma.` : `${effective.name} podrá ingresar a la plataforma.`}
      action={effective.active ? "Desactivar" : "Activar"} danger={effective.active} onClose={close} onConfirm={async () => {
        const { id, ...data } = effective;
        if (await run({ type: "user", id, data: { ...data, active: !data.active } }, "Estado de la cuenta actualizado.")) close();
      }} />}
  </>;
}

