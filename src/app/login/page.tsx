"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, GraduationCap, ShieldCheck, Wrench } from "lucide-react";
import { toast } from "sonner";
import { usePrototype } from "@/context/prototype";
import { demoAccounts } from "@/data/demo";
import { Brand, SideCurves, TechArt } from "@/components/layout/branding";

const icons = [ShieldCheck, Wrench, GraduationCap];

export default function LoginPage() {
  const { db, signIn } = usePrototype();
  const router = useRouter();
  const [account, setAccount] = useState("");
  const defaults = demoAccounts.slice(0, 3).map(demo => db.users.find(user => user.id === demo.id)).filter(user => user !== undefined);
  const others = db.users.filter(user => user.active && !defaults.some(item => item.id === user.id));

  function enter() {
    if (!db.users.some(user => user.id === account && user.active)) { toast.error("Selecciona una cuenta de demostración activa."); return; }
    signIn(account);
    toast.success("Sesión de demostración iniciada.");
    router.push("/inicio");
  }

  return <main className="login-page">
    <section className="login-brand"><Brand dark /><div><h1>Gestión de Préstamos Tecnológicos</h1><p>Centro Regional de Panamá Oeste</p></div><SideCurves /></section>
    <section className="login-main"><TechArt /><div className="login-inner">
      <h2>Iniciar sesión</h2><p>Selecciona una cuenta para acceder al prototipo académico.</p>
      <form onSubmit={event => { event.preventDefault(); enter(); }} className="login-form">
        {defaults.map((demo, index) => {
          const Icon = icons[index];
          return <label className="demo-option" key={demo.id} data-selected={account === demo.id}>
            <span className="icon-tile"><Icon size={22} /></span><span><b>{demo.role}</b><small>{demo.name}{demo.active ? "" : " · Cuenta inactiva"}</small></span>
            <input type="radio" name="demo" checked={account === demo.id} disabled={!demo.active} onChange={() => setAccount(demo.id)} />
          </label>;
        })}
        {others.length > 0 && <label className="field"><span>Otra cuenta de demostración</span><select value={others.some(user => user.id === account) ? account : ""} onChange={event => setAccount(event.target.value)}>
          <option value="">Seleccionar cuenta</option>{others.map(user => <option key={user.id} value={user.id}>{user.name} · {user.role}</option>)}</select></label>}
        <button className="btn primary" type="submit" disabled={!account}>Ingresar a la plataforma <ArrowRight size={18} /></button>
      </form><p className="simulation-note">Acceso simulado con datos ficticios.</p>
    </div></section>
  </main>;
}

