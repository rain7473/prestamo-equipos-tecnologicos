"use client";

import { useState } from "react";
import { ChartNoAxesColumnIncreasing, Download } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { usePrototype } from "@/context/prototype";
import { dayKey } from "@/lib/format";
import { makeCsv, prepareReports } from "@/services/reports";
import { DateFilters, PageHeading } from "@/components/ui/module";
import { Empty } from "@/components/ui/primitives";

type Series = { name: string; value: number }[];
const shades = ["#702283", "#4384bd", "#287e63", "#c28613", "#8c72a6", "#b84d66", "#738097"];

function Plot({ title, subtitle, data, kind = "bar", color = "#702283" }: { title: string; subtitle?: string; data: Series; kind?: "bar" | "horizontal" | "pie"; color?: string }) {
  const horizontal = kind === "horizontal";
  return <section className="panel report-panel"><div className="panel-head"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div></div>
    {data.length === 0 ? <Empty>Sin datos para este período.</Empty> : <>
      <div className="plot" role="img" aria-label={`${title}. ${data.map(point => `${point.name}: ${point.value}`).join(", ")}`}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          {kind === "pie" ? <PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius="48%" outerRadius="80%" paddingAngle={2}>
            {data.map((item, index) => <Cell key={item.name} fill={shades[index % shades.length]} />)}
          </Pie><Tooltip /></PieChart> : <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 10, right: 18, bottom: 4, left: 2 }}>
            <CartesianGrid stroke="#eeedf2" vertical={horizontal} horizontal={!horizontal} />
            {horizontal ? <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} /> : <XAxis dataKey="name" tick={{ fontSize: 12 }} />}
            {horizontal ? <YAxis type="category" dataKey="name" width={116} tick={{ fontSize: 11 }} interval={0} tickFormatter={(value: string) => value.length > 19 ? value.slice(0, 18) + "…" : value} /> :
              <YAxis width={36} allowDecimals={false} tick={{ fontSize: 12 }} />}
            <Tooltip cursor={{ fill: "#f6f0f8" }} /><Bar dataKey="value" name="Registros" fill={color} radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} maxBarSize={46} />
          </BarChart>}
        </ResponsiveContainer>
      </div>
      {kind === "pie" && <ul className="chart-legend">{data.map((point, index) => <li key={point.name}><i style={{ background: shades[index % shades.length] }} />{point.name} <b>{point.value}</b></li>)}</ul>}
    </>}
  </section>;
}
export function ReportsPage() {
  const { db, now } = usePrototype();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const records = prepareReports(db, now, from, to);
  function download() {
    const url = URL.createObjectURL(new Blob([makeCsv(records.csv)], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `prestamos-utp-${dayKey(now)}.csv`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("CSV exportado.");
  }
  return <>
    <PageHeading title="Reportes" subtitle="Actividad de préstamos, solicitudes e inventario.">
      <button className="btn primary" disabled={records.csv.length <= 1} onClick={download}><Download size={18} /> Exportar CSV</button>
    </PageHeading>
    <section className="panel report-filters"><span className="icon-tile"><ChartNoAxesColumnIncreasing size={20} /></span>
      <DateFilters from={from} to={to} setFrom={setFrom} setTo={setTo} />
      {(from || to) && <button className="text-action" onClick={() => { setFrom(""); setTo(""); }}>Quitar filtro</button>}
    </section>
    <div className="reports-grid">
      <Plot title="Préstamos por mes" data={records.monthly} />
      <Plot title="Equipos más solicitados" data={records.popular} kind="horizontal" />
      <Plot title="Equipos por estado" subtitle="Estado actual del inventario" data={records.statuses} kind="pie" />
      <Plot title="Solicitudes aprobadas y rechazadas" data={records.decisions} kind="pie" />
      <Plot title="Devoluciones atrasadas" subtitle="Pendientes y devueltas fuera de plazo, por mes de vencimiento" data={records.late} color="#ba4e60" />
      <Plot title="Préstamos por categoría" data={records.categories} kind="horizontal" color="#5377ba" />
    </div>
  </>;
}

