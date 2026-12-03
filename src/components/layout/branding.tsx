import { Cog, Laptop, Projector } from "lucide-react";

export function Brand({ dark = false }: { dark?: boolean }) {
  return <div className="brand">
    {/* The source files are the unmodified institutional marks. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={dark ? "/images/logo-utp-blanco.png" : "/images/logo-utp.png"} alt="Logotipo oficial de la UTP" width="66" height="66" />
    <div className="brand-copy"><strong>Universidad Tecnológica<br />de Panamá</strong><span>Centro Regional de Panamá Oeste</span></div>
  </div>;
}

export function SideCurves() {
  return <svg viewBox="0 0 246 190" preserveAspectRatio="none" className="side-curves" aria-hidden="true">
    <path d="M-11 169C66 99 141 211 256 52v146H-11Z" fill="#552064" />
    <path d="M-14 189C85 152 164 208 258 101v100H-14Z" fill="#5f226e" />
    <path d="M-20 178C73 112 167 209 258 72" fill="none" stroke="#F2B705" strokeOpacity=".65" strokeWidth="1.4" />
    <path d="M-20 161C72 75 160 197 261 38" fill="none" stroke="#9C54AB" strokeOpacity=".65" />
    <path d="M-20 150C77 63 151 179 261 27" fill="none" stroke="#9C54AB" strokeOpacity=".35" />
    <circle cx="182" cy="124" r="3" fill="#F2B705" />
  </svg>;
}

export function TechArt() {
  return <div className="tech-art" aria-hidden="true">
    <svg viewBox="0 0 520 160" preserveAspectRatio="none"><path d="M-30 158C125 111 275 148 534 24v153H-30Z" fill="#EEDFF4" />
      <path d="M-35 153C147 96 277 140 544 9" fill="none" stroke="#BD94CB" strokeOpacity=".47" />
      <path d="M-28 165C130 127 286 161 546 48" fill="none" stroke="#D5A019" strokeOpacity=".66" />
      <path d="M65 130v-26h73V81h38m220 21h29v-22h44v-35h27M316 31h18v21h18" fill="none" stroke="#BC97C8" strokeOpacity=".6" />
      <g fill="#C79FCE"><circle cx="65" cy="130" r="3" /><circle cx="176" cy="81" r="2.5" /><circle cx="316" cy="31" r="3" /><circle cx="496" cy="45" r="3" /></g>
      <circle cx="451" cy="80" r="3.2" fill="#DFB542" /><circle cx="232" cy="133" r="2.6" fill="#DFB542" />
    </svg>
    <Laptop className="art-laptop" size={71} strokeWidth={1.1} />
    <Projector className="art-projector" size={41} strokeWidth={1.25} />
    <Cog className="art-cog" size={35} strokeWidth={1.15} />
  </div>;
}

