"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChartNoAxesColumnIncreasing, CheckCheck, ChevronDown, Clock3, FileText, House, Laptop, Layers3, LogOut, Menu, PanelLeftClose, PanelLeftOpen, RotateCcw, Search, Undo2, Users, X } from "lucide-react";
import { usePrototype } from "@/context/prototype";
import { includesText, initials, relativeDate } from "@/lib/format";
import { visibleTo } from "@/services/inventory";
import { Brand, SideCurves } from "./branding";
import { Confirm, Empty } from "@/components/ui/primitives";
import type { UserRole } from "@/types";

const menu = [
  { path: "/inicio", label: "Inicio", icon: House },
  { path: "/equipos", label: "Equipos", icon: Laptop },
  { path: "/solicitudes", label: "Solicitudes", icon: FileText },
  { path: "/prestamos", label: "Préstamos", icon: Layers3 },
  { path: "/devoluciones", label: "Devoluciones", icon: Undo2, staff: true },
  { path: "/historial", label: "Historial", icon: Clock3, staff: true },
  { path: "/usuarios", label: "Usuarios", icon: Users, admin: true },
  { path: "/reportes", label: "Reportes", icon: ChartNoAxesColumnIncreasing, admin: true },
];
function permitted(item: typeof menu[number], role: UserRole) {
  return item.admin ? role === "Administrador" : !item.staff || role !== "Solicitante";
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const { db, now, user, run, signOut, reset } = usePrototype();
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [popup, setPopup] = useState<"profile" | "alerts" | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const active = menu.find(item => item.path === pathname);

  useEffect(() => {
    if (!user) router.replace("/login");
    else if (active && !permitted(active, user.role)) router.replace("/inicio");
  }, [active, router, user]);
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (!header.current?.contains(event.target as Node)) {
        setPopup(null);
        setSearchOpen(false);
      }
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPopup(null);
        setSearchOpen(false);
        setMobile(false);
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, []);

  if (!user || (active && !permitted(active, user.role))) return <div className="app-loading">Abriendo plataforma…</div>;

  const activity = new Map(db.activity.filter(log => visibleTo(user, log.userId)).map(log => [log.id, log]));
  const notifications = db.notifications.filter(item => activity.has(item.activityId));
  const unread = notifications.filter(item => !item.readBy.includes(user.id)).length;
  const results = query.trim() ? [
    ...db.equipment.filter(item => (user.role !== "Solicitante" || item.condition !== "Inactivo") && includesText(query, item.name, item.code, item.category))
      .map(item => ({ name: item.name, subtitle: `${item.code} · Equipo`, path: "/equipos", query: item.code, icon: Laptop })).slice(0, 4),
    ...db.requests.filter(item => visibleTo(user, item.userId) && includesText(query, item.id, item.reason, db.equipment.find(eq => eq.id === item.equipmentId)?.name))
      .map(item => ({ name: item.id, subtitle: `${item.status} · Solicitud`, path: "/solicitudes", query: item.id, icon: FileText })).slice(0, 3),
    ...(user.role === "Administrador" ? db.users.filter(item => includesText(query, item.name, item.email))
      .map(item => ({ name: item.name, subtitle: `${item.role} · Usuario`, path: "/usuarios", query: item.email, icon: Users })).slice(0, 3) : []),
  ] : [];
  function dismiss() { setMobile(false); setPopup(null); setSearchOpen(false); setQuery(""); }

  return <div className={`shell ${collapsed ? "is-collapsed" : ""} ${mobile ? "mobile-open" : ""}`}>
    {mobile && <button className="mobile-overlay" aria-label="Cerrar navegación" onClick={() => setMobile(false)} />}
    <aside className="sidebar" id="navegacion-principal">
      <Link href="/inicio" className="brand-link" aria-label="UTP · Inicio" onClick={dismiss}><Brand dark /></Link>
      <button className="mobile-close icon-btn" onClick={() => setMobile(false)} aria-label="Cerrar menú"><X size={20} /></button>
      <nav aria-label="Navegación principal">
        {menu.filter(item => permitted(item, user.role)).map(({ icon: Icon, path, label }) => <Link href={path} key={path}
          className={pathname === path ? "side-link selected" : "side-link"} aria-current={pathname === path ? "page" : undefined} title={label} onClick={dismiss}>
          <Icon size={19} strokeWidth={1.8} /><span>{label}</span></Link>)}
      </nav>
      <SideCurves />
      <button className="collapse-btn" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expandir menú" : "Contraer menú"}>
        {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}<span>Contraer menú</span>
      </button>
    </aside>
    <div className="shell-content">
      <header className="topbar" ref={header}>
        <button className="icon-btn mobile-menu" aria-label="Abrir menú" aria-expanded={mobile} aria-controls="navegacion-principal" onClick={() => setMobile(!mobile)}><Menu size={23} /></button>
        <div className="header-title"><strong>Gestión de Préstamos Tecnológicos</strong><span>Universidad Tecnológica de Panamá – Centro Regional de Panamá Oeste</span></div>
        <div className="header-tools">
          <div className="global-search">
            <form className="search-control" role="search" onSubmit={event => {
              event.preventDefault();
              const first = results[0];
              if (first) { router.push(`${first.path}?q=${encodeURIComponent(first.query)}`); dismiss(); }
            }}>
              <Search size={17} /><input aria-label="Buscador global" placeholder="Buscar equipos, solicitudes o usuarios…" value={query}
                onFocus={() => { setPopup(null); setSearchOpen(true); }} onChange={event => { setQuery(event.target.value); setSearchOpen(true); }} />
            </form>
            {searchOpen && query.trim() && <div className="popover search-results">
              {results.length ? results.map(({ name, subtitle, path, query, icon: Icon }) => <Link href={`${path}?q=${encodeURIComponent(query)}`} key={path + query} onClick={dismiss}>
                <Icon size={17} /><span><b>{name}</b><small>{subtitle}</small></span>
              </Link>) : <Empty>Sin resultados para esta búsqueda.</Empty>}
            </div>}
          </div>
          <div className="top-popover">
            <button className="icon-btn bell-btn" aria-label={unread ? `Notificaciones, ${unread} sin leer` : "Notificaciones"}
              aria-expanded={popup === "alerts"} onClick={() => { setSearchOpen(false); setPopup(popup === "alerts" ? null : "alerts"); }}>
              <Bell size={20} />{unread > 0 && <span>{unread > 99 ? "99+" : unread}</span>}
            </button>
            {popup === "alerts" && <div className="popover alerts-popover">
              <div className="popover-heading"><b>Notificaciones</b><button className="icon-btn" title="Marcar todas como leídas" aria-label="Marcar todas como leídas" disabled={!unread} onClick={() => run({ type: "read" })}><CheckCheck size={18} /></button></div>
              {notifications.length === 0 && <Empty>No tienes notificaciones.</Empty>}
              {notifications.slice(0, 12).map(item => {
                const log = activity.get(item.activityId)!;
                return <div className="notification" key={item.id}><i data-unread={!item.readBy.includes(user.id)} /><div><b>{log.kind}</b><small>{log.detail}</small><small>{relativeDate(log.at, now)}</small></div></div>;
              })}
            </div>}
          </div>
          <div className="top-popover profile">
            <button className="profile-btn" aria-label="Menú del perfil" aria-expanded={popup === "profile"}
              onClick={() => { setSearchOpen(false); setPopup(popup === "profile" ? null : "profile"); }}>
              <span className="avatar">{initials(user.name)}</span><span className="profile-copy"><b>{user.name}</b><small>{user.role}</small></span><ChevronDown size={15} />
            </button>
            {popup === "profile" && <div className="popover profile-popover">
              <div className="popover-heading"><div><b>{user.name}</b><small>{user.email}</small></div></div>
              {user.role === "Administrador" && <button type="button" onClick={() => { setPopup(null); setConfirm(true); }}><RotateCcw size={17} /> Restablecer datos</button>}
              <button type="button" onClick={() => { dismiss(); signOut(); router.push("/login"); }}><LogOut size={17} /> Cerrar sesión</button>
            </div>}
          </div>
        </div>
      </header>
      <main className="main-content" id="contenido">{children}</main>
    </div>
    {confirm && <Confirm title="Restablecer datos de demostración" text="Se reemplazarán los cambios de este navegador por los datos iniciales." action="Restablecer datos" danger onClose={() => setConfirm(false)} onConfirm={async () => {
      if (await reset()) { setConfirm(false); router.push("/inicio"); }
    }} />}
  </div>;
}

