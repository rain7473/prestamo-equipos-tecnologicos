import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <DashboardShell><Suspense fallback={<div className="app-loading">Cargando módulo…</div>}>{children}</Suspense></DashboardShell>;
}

