"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, CircleHelp, X } from "lucide-react";
import { thumbnailByCategory } from "@/data/demo";
import type { Equipment } from "@/types";

const badgeColors: Record<string, string> = {
  Disponible: "green", Prestado: "blue", Reservado: "amber", Mantenimiento: "gray", Atrasado: "red", Inactivo: "gray",
  Pendiente: "amber", Aprobada: "green", Rechazada: "red", Cancelada: "gray", Entregada: "blue", Devuelto: "green",
  Activo: "green", Administrador: "purple", Encargado: "blue", Solicitante: "gray", "Buen estado": "green", "Con daños": "red",
};

export function Badge({ children }: { children: string }) {
  return <span className={`badge badge-${badgeColors[children] || "gray"}`}><i />{children}</span>;
}

export function EquipmentImage({ item }: { item: Equipment }) {
  const key = item.thumbnail ?? thumbnailByCategory[item.category];
  return <span className="equipment-thumb" aria-hidden="true">
    {/* Category illustrations are a single local sprite sheet. */}
    <span style={{ backgroundPosition: `${(key % 4) * 100 / 3}% ${Math.floor(key / 4) * 50}%` }} />
  </span>;
}

export function Empty({ children = "No hay registros para mostrar." }: { children?: ReactNode }) {
  return <div className="empty"><CircleHelp size={24} /><p>{children}</p></div>;
}

export function Modal({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);
  return <dialog ref={dialog} className="modal" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="modal-content">
      <div className="modal-header"><div><h2 id={titleId}>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        <button type="button" className="icon-btn" aria-label="Cerrar ventana" onClick={onClose}><X size={19} /></button>
      </div>
      {children}
    </div>
  </dialog>;
}

export function Confirm({ title, text, action, danger, onClose, onConfirm }: { title: string; text: string; action: string; danger?: boolean; onClose: () => void; onConfirm: () => void }) {
  return <Modal title={title} onClose={onClose}>
    <p className="confirm-text">{text}</p>
    <div className="form-actions"><button className="btn secondary" onClick={onClose}>Volver</button>
      <button className={`btn ${danger ? "danger" : "primary"}`} onClick={onConfirm}>{action}</button></div>
  </Modal>;
}

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{error && <small role="alert">{error}</small>}</label>;
}

export function FormActions({ onClose, submit = "Guardar cambios" }: { onClose: () => void; submit?: string }) {
  return <div className="form-actions">
    <button type="button" className="btn secondary" onClick={onClose}>Cancelar</button>
    <button type="submit" className="btn primary">{submit}</button>
  </div>;
}

export function DetailList({ entries }: { entries: [string, ReactNode][] }) {
  return <dl className="detail-list">{entries.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}</dl>;
}

export function Pager({ page, pageSize, total, onChange }: { page: number; pageSize: number; total: number; onChange: (n: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return <div className="pager">
    <span>{total ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} de ${total} registros` : "0 registros"}</span>
    <div><button className="icon-btn" aria-label="Página anterior" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft size={18} /></button>
      <span>{page} / {pages}</span><button className="icon-btn" aria-label="Página siguiente" disabled={page >= pages} onClick={() => onChange(page + 1)}><ChevronRight size={18} /></button></div>
  </div>;
}

