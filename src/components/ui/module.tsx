"use client";

import { Search, type LucideIcon } from "lucide-react";
import { usePrototype } from "@/context/prototype";
import { initials } from "@/lib/format";
import type { ReactNode } from "react";
import { Empty, EquipmentImage } from "./primitives";

export function PageHeading({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{subtitle}</p></div>{children}</div>;
}
export function ModulePanel({ icon: Icon, title, count, children }: { icon: LucideIcon; title: string; count?: number; children: ReactNode }) {
  return <section className="panel module-panel"><div className="panel-head"><span className="icon-tile"><Icon size={20} /></span>
    <div><h2>{title}</h2>{count !== undefined && <p>{count} {count === 1 ? "registro" : "registros"}</p>}</div>
  </div>{children}</section>;
}
export function SearchField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="search-control"><Search size={17} /><input aria-label={label} placeholder={label} value={value} onChange={event => onChange(event.target.value)} /></label>;
}
export function DateFilters({ from, to, setFrom, setTo }: { from: string; to: string; setFrom: (date: string) => void; setTo: (date: string) => void }) {
  return <>
    <label className="inline-date">Desde <input type="date" value={from} max={to || undefined} onChange={event => setFrom(event.target.value)} /></label>
    <label className="inline-date">Hasta <input type="date" value={to} min={from || undefined} onChange={event => setTo(event.target.value)} /></label>
  </>;
}
export function ModuleTable({ headings, children, empty }: { headings: string[]; children: ReactNode; empty?: string }) {
  if (empty) return <Empty>{empty}</Empty>;
  return <div className="table-scroll"><table className="data-table module-table"><thead><tr>{headings.map((item, index) => <th key={index}>{item || <span className="sr-only">Acciones</span>}</th>)}</tr></thead>
    <tbody>{children}</tbody></table></div>;
}
export function EquipmentCell({ id }: { id: string }) {
  const { db } = usePrototype();
  const item = db.equipment.find(equipment => equipment.id === id);
  return item ? <div className="stack-cell"><EquipmentImage item={item} /><div><strong>{item.name}</strong><small>{item.code}</small></div></div> : <>—</>;
}
export function PersonCell({ name, subtitle }: { name: string; subtitle: string }) {
  return <div className="stack-cell"><span className="avatar">{initials(name)}</span><div><strong>{name}</strong><small>{subtitle}</small></div></div>;
}

