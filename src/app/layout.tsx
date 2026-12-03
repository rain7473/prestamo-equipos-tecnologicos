import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { PrototypeProvider } from "@/context/prototype";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: { default: "Gestión de Préstamos Tecnológicos | UTP", template: "%s | Préstamos UTP" },
  description: "Plataforma de préstamos de equipos del Centro Regional de Panamá Oeste.",
  icons: { icon: "/images/logo-utp.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body><PrototypeProvider>{children}</PrototypeProvider><Toaster richColors position="bottom-right" /></body></html>;
}

