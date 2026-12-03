"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { createDemo } from "@/data/demo";
import { execute, type Command } from "@/services/inventory";
import type { Database } from "@/types";

const dataKey = "utp-inventory-v1";
const sessionKey = "utp-demo-session-v1";
const guest = "signed-out";
const initialUser = "juan";
function loadDatabase() {
  try {
    const raw = localStorage.getItem(dataKey);
    if (raw) {
      const data = JSON.parse(raw) as Database;
      if (data.version === 1 && Array.isArray(data.equipment) && Array.isArray(data.users) &&
          Array.isArray(data.requests) && Array.isArray(data.loans) && Array.isArray(data.returns) &&
          Array.isArray(data.activity) && Array.isArray(data.notifications)) return data;
    }
  } catch { /* The demo can start from a fresh copy. */ }
  return createDemo();
}
function loadAccount() {
  try { return localStorage.getItem(sessionKey) ?? initialUser; }
  catch { return initialUser; }
}
async function withDatabaseLock<T>(change: () => T): Promise<T> {
  return navigator.locks ? navigator.locks.request(dataKey, change) : change();
}

const Prototype = createContext<{
  db: Database;
  now: number;
  userId: string;
  signIn: (account: string) => void;
  signOut: () => void;
  run: (command: Command, success?: string) => Promise<boolean>;
  reset: () => Promise<boolean>;
} | null>(null);

export function PrototypeProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Database | null>(null);
  const [userId, setUserId] = useState(guest);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const data = loadDatabase();
    setDb(data);
    setNow(Date.now());
    setUserId(loadAccount());
    try {
      if (!localStorage.getItem(dataKey)) localStorage.setItem(dataKey, JSON.stringify(data));
    } catch { /* Storage is optional for viewing. */ }
    function sync(event: StorageEvent) {
      if (event.key === dataKey) setDb(loadDatabase());
      if (event.key === sessionKey) setUserId(loadAccount());
    }
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    window.addEventListener("storage", sync);
    return () => { clearInterval(timer); window.removeEventListener("storage", sync); };
  }, []);
  if (!db) return <div className="app-loading"><span className="loader" /> Cargando plataforma…</div>;

  function save(data: Database) {
    localStorage.setItem(dataKey, JSON.stringify(data));
    setDb(data);
    setNow(Date.now());
  }
  function signIn(account: string) {
    try { localStorage.setItem(sessionKey, account); } catch { /* Session can remain in memory. */ }
    setUserId(account);
  }
  async function run(command: Command, success?: string) {
    try {
      await withDatabaseLock(() => {
        if (loadAccount() !== userId) throw new Error("La sesión cambió. Vuelve a intentar la operación.");
        save(execute(loadDatabase(), userId, command));
      });
      if (success) toast.success(success);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar el cambio.");
      return false;
    }
  }
  async function reset() {
    try {
      await withDatabaseLock(() => {
        if (!loadDatabase().users.some(person => person.id === loadAccount() && person.active && person.role === "Administrador")) {
          throw new Error("Solo un administrador puede restablecer la demostración.");
        }
        save(createDemo());
        signIn(initialUser);
      });
      toast.success("Datos de demostración restablecidos.");
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "El navegador no permitió guardar los datos.");
      return false;
    }
  }
  return <Prototype.Provider value={{ db, now, userId, signIn, signOut: () => signIn(guest), run, reset }}>{children}</Prototype.Provider>;
}

export function usePrototype() {
  const prototype = useContext(Prototype);
  if (!prototype) throw new Error("El proveedor del prototipo no está disponible.");
  return { ...prototype, user: prototype.db.users.find(item => item.id === prototype.userId && item.active) };
}

