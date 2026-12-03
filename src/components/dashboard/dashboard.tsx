"use client";

import { useState } from "react";
import Link from "next/link";
import { Activity, CalendarDays, ChevronLeft, ChevronRight, CircleCheck, CircleX, ClipboardList, Clock3, FileText, Laptop, Layers3, Plus, TriangleAlert, Wrench, type LucideIcon } from "lucide-react";
import { usePrototype } from "@/context/prototype";
import { dayKey, formatDateTime, formatLongDate, relativeDate } from "@/lib/format";
import { activeLoans, inventory, isLate, visibleTo } from "@/services/inventory";
import type { Movement } from "@/types";
import { TechArt } from "@/components/layout/branding";
import { EquipmentTable } from "@/components/equipos/equipment";
import { RequestForm } from "@/components/forms/operations";
import { Badge, DetailList, Empty, Modal } from "@/components/ui/primitives";

export const movementStyle: Record<Movement, { icon: LucideIcon; color: string }> = {
  "Nueva solicitud": { icon: FileText, color: "purple" },
  "Solicitud aprobada": { icon: CircleCheck, color: "green" },
  "Solicitud rechazada": { icon: CircleX, color: "red" },
  "Solicitud cancelada": { icon: CircleX, color: "gray" },
  "Préstamo registrado": { icon: Layers3, color: "blue" },
  "Devolución registrada": { icon: CircleCheck, color: "green" },
  "Recordatorio de devolución": { icon: TriangleAlert, color: "amber" },
  "Actualización de inventario": { icon: Wrench, color: "purple" },
  "Actualización de usuario": { icon: CircleCheck, color: "blue" },
};

export function Dashboard() {
  const { db, now, user } = usePrototype();
  const [requesting, setRequesting] = useState(false);
  if (!user) return null;
  const rows = inventory(db, now).filter(item => item.status !== "Inactivo");
  const loans = activeLoans(db).filter(loan => visibleTo(user, loan.userId));
  const requests = db.requests.filter(request => visibleTo(user, request.userId));
  const stats = [
    { label: "Equipos disponibles", count: rows.filter(item => item.status === "Disponible").length, icon: Laptop, color: "green", href: "/equipos?estado=Disponible" },
    { label: "Equipos prestados", count: loans.length, icon: Layers3, color: "blue", href: "/prestamos" },
    { label: "Solicitudes pendientes", count: requests.filter(item => item.status === "Pendiente").length, icon: ClipboardList, color: "purple", href: "/solicitudes?estado=Pendiente" },
    { label: "Devoluciones atrasadas", count: loans.filter(item => isLate(item, now)).length, icon: TriangleAlert, color: "red", href: "/prestamos?estado=Atrasado" },
  ];
  return <>
    <section className="welcome">
      <TechArt />
      <div className="welcome-copy"><div className="welcome-date"><CalendarDays size={15} /> <span>{formatLongDate(now)}</span></div>
        <h1>¡Bienvenido, {user.name.split(" ")[0]}!</h1><p>Centro Regional de Panamá Oeste</p>
      </div>
      <button className="btn primary hero-action" onClick={() => setRequesting(true)}><Plus size={19} /> Nueva solicitud</button>
    </section>
    <section className="stats-grid" aria-label="Indicadores del inventario">
      {stats.map(({ label, count, icon: Icon, color, href }) => <Link href={href} className={`stat tone-${color}`} key={label}>
        <span className="icon-tile"><Icon size={23} strokeWidth={1.75} /></span>
        <div><span className="stat-label">{label}</span><strong>{count}</strong></div>
      </Link>)}
    </section>
    <div className="dashboard-grid">
      <section className="panel dash-equipment">
        <div className="panel-head"><span className="icon-tile"><Laptop size={22} /></span>
          <div><h2>Equipos</h2><p>Inventario y estado actual de los equipos</p></div>
          <Link href="/equipos" className="btn secondary small push">Ver todos <ChevronRight size={16} /></Link>
        </div>
        <EquipmentTable rows={rows.slice(0, 8)} preview />
        <div className="table-note">Mostrando {Math.min(8, rows.length)} de {rows.length} equipos</div>
      </section>
      <div className="dashboard-aside"><Calendar /><RecentActivity /></div>
    </div>
    {requesting && <RequestForm onClose={() => setRequesting(false)} />}
  </>;
}

type CalendarEntry = { id: string; at: string; label: string; item: string; person: string; status: string };
const monthName = new Intl.DateTimeFormat("es-PA", { month: "long", year: "numeric", timeZone: "UTC" });
const dateFor = (value: string) => new Date(`${value}T12:00:00Z`);
const utcKey = (date: Date) => date.toISOString().slice(0, 10);

function Calendar() {
  const { db, user, now } = usePrototype();
  const today = dayKey(now);
  const [selected, setSelected] = useState(today);
  const [month, setMonth] = useState(() => dateFor(`${today.slice(0, 7)}-01`));
  const [detail, setDetail] = useState<CalendarEntry | null>(null);
  if (!user) return null;
  const events = new Map<string, CalendarEntry[]>();
  function add(id: string, at: string, label: string, equipmentId: string, userId: string, status: string) {
    const key = dayKey(at);
    const event = { id, at, label, status, item: db.equipment.find(item => item.id === equipmentId)?.name || "Equipo", person: db.users.find(person => person.id === userId)?.name || "—" };
    events.set(key, [...(events.get(key) || []), event]);
  }
  for (const request of db.requests.filter(item => item.status === "Aprobada" && visibleTo(user, item.userId))) {
    add(request.id, request.start, "Préstamo programado", request.equipmentId, request.userId, "Reservado");
    add(request.id, request.due, "Devolución programada", request.equipmentId, request.userId, "Reservado");
  }
  for (const loan of activeLoans(db).filter(item => visibleTo(user, item.userId))) add(loan.id, loan.due, "Devolución pendiente", loan.equipmentId, loan.userId, isLate(loan, now) ? "Atrasado" : "Prestado");
  const monthStart = (month.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
  const days = Array.from({ length: Math.ceil((monthStart + length) / 7) * 7 }, (_, index) => {
    const date = new Date(month);
    date.setUTCDate(index - monthStart + 1);
    return date;
  });
  const selectedEvents = (events.get(selected) || []).sort((a, b) => a.at.localeCompare(b.at));
  function change(delta: number) {
    const next = new Date(month);
    next.setUTCMonth(month.getUTCMonth() + delta);
    setMonth(next);
    setSelected(utcKey(next));
  }
  return <section className="panel calendar-panel">
    <div className="panel-head compact"><span className="icon-tile"><CalendarDays size={20} /></span><h2>Calendario de préstamos</h2></div>
    <div className="calendar-body">
      <div className="calendar-nav">
        <button className="icon-btn" aria-label="Mes anterior" onClick={() => change(-1)}><ChevronLeft size={18} /></button>
        <strong>{monthName.format(month)}</strong>
        <button className="icon-btn" aria-label="Mes siguiente" onClick={() => change(1)}><ChevronRight size={18} /></button>
      </div>
      <div className="calendar-grid">
        {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map(day => <span className="weekday" key={day}>{day}</span>)}
        {days.map(date => {
          const key = utcKey(date);
          const has = events.has(key);
          return <button type="button" key={key} data-outside={date.getUTCMonth() !== month.getUTCMonth()} data-today={key === today}
            aria-pressed={key === selected} aria-label={`${formatLongDate(date)}${has ? ", con eventos" : ""}`}
            onClick={() => { setSelected(key); if (date.getUTCMonth() !== month.getUTCMonth()) setMonth(dateFor(`${key.slice(0, 7)}-01`)); }}>
            {date.getUTCDate()}{has && <i />}
          </button>;
        })}
      </div>
      <div className="calendar-events">
        {selectedEvents.length ? selectedEvents.map(event => <button key={event.id + event.label} onClick={() => setDetail(event)} className="calendar-event">
          <span className="event-dot" /><span><b>{event.label}</b><small>{event.item}</small></span><ChevronRight size={15} />
        </button>) : <p><span className="event-dot" /> Sin eventos para esta fecha</p>}
      </div>
    </div>
    {detail && <Modal title={detail.label} subtitle={detail.id} onClose={() => setDetail(null)}>
      <DetailList entries={[["Equipo", detail.item], ["Responsable", detail.person], ["Fecha y hora", formatDateTime(detail.at)], ["Estado", <Badge key="badge">{detail.status}</Badge>]]} />
    </Modal>}
  </section>;
}

function RecentActivity() {
  const { db, now, user } = usePrototype();
  const [expanded, setExpanded] = useState(false);
  if (!user) return null;
  const activity = db.activity.filter(item => visibleTo(user, item.userId));
  return <section className="panel recent-panel">
    <div className="panel-head compact"><span className="icon-tile"><Activity size={20} /></span><h2>Actividad reciente</h2>
      {user.role !== "Solicitante" ? <Link href="/historial" className="text-action push">Ver historial</Link> :
        activity.length > 4 && <button className="text-action push" onClick={() => setExpanded(!expanded)}>{expanded ? "Ver menos" : "Ver más"}</button>}
    </div>
    {activity.length ? <ol className="timeline">{activity.slice(0, expanded ? 20 : 4).map(item => {
      const { icon: Icon, color } = movementStyle[item.kind];
      const equipment = db.equipment.find(eq => eq.id === item.equipmentId);
      return <li key={item.id}><span className={`timeline-icon tone-${color}`}><Icon size={16} /></span>
        <div><b>{item.kind}</b><p>{equipment ? `${equipment.name} · ${equipment.code}` : item.detail}</p></div>
        <time dateTime={item.at}>{relativeDate(item.at, now)}</time>
      </li>;
    })}</ol> : <Empty>Tu actividad aparecerá aquí.</Empty>}
  </section>;
}

