import "server-only";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./reservas";
import type { Category } from "./booking";

/**
 * LO QUE EL AGENTE DE WHATSAPP GUARDA EN SUPABASE: el chat y las solicitudes
 * al equipo. Todo pasa por funciones wa_* con RESERVAS_TOKEN
 * (scripts/sql/2026-12-17-agente-whatsapp-flujo.sql).
 */

export type Turno = { role: "user" | "assistant"; content: string; at: string; id?: string };
export type Etapa = "cotizado" | "link" | null;
export type Chat = {
  mensajes: Turno[];
  pausado_hasta: string | null;
  nombre: string | null;
  etapa: Etapa;
  sesion_pago: string | null;
};

export type DatosDisponibilidad = {
  serviceDate: string;
  serviceTime: string;
  origin: string;
  destination: string;
  pasajeros: number;
  maletas: number;
  flightNumber?: string;
  nombre?: string;
  categorias: Category[];
};
export type Solicitud = {
  id: string;
  tipo: "disponibilidad" | "humano" | "pago";
  telefono: string;
  datos: Record<string, unknown>;
  estado: string;
  respuesta: { libres?: Category[] } | null;
  quien: string | null;
};

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const token = process.env.RESERVAS_TOKEN;
  if (!token) throw new Error("falta RESERVAS_TOKEN");
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_token: token, ...args }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Supabase ${fn} ${res.status}: ${await res.text()}`);
  const txt = await res.text();
  return (txt ? JSON.parse(txt) : null) as T;
}

/** false si ya se había atendido (reintento de Meta o de Stripe). */
export const mensajeNuevo = (id: string) => rpc<boolean>("wa_mensaje_nuevo", { p_wamid: id });
export const leerChat = (tel: string) => rpc<Chat>("wa_chat_leer", { p_tel: tel });
export const agregarTurno = (tel: string, nombre: string, turno: Omit<Turno, "at">) =>
  rpc<null>("wa_chat_agregar", { p_tel: tel, p_nombre: nombre, p_turno: { ...turno, at: new Date().toISOString() } });
/** 0 horas = devolver el chat al bot. */
export const pausarChat = (tel: string, horas: number) => rpc<null>("wa_chat_pausar", { p_tel: tel, p_horas: horas });
export const marcarEtapa = (tel: string, etapa: Etapa, sesion: string | null = null) =>
  rpc<null>("wa_chat_etapa", { p_tel: tel, p_etapa: etapa || "", p_sesion: sesion || "" });

export const crearSolicitud = (tipo: Solicitud["tipo"], tel: string, datos: Record<string, unknown>) =>
  rpc<string>("wa_solicitud_crear", { p_tipo: tipo, p_tel: tel, p_datos: datos });
export const leerSolicitud = (id: string) => rpc<Solicitud | null>("wa_solicitud_leer", { p_id: id });
/** null si alguien más ya la había contestado. */
export const moverSolicitud = (id: string, de: string[], a: string, quien: string, respuesta: Solicitud["respuesta"] = null) =>
  rpc<Solicitud | null>("wa_solicitud_mover", { p_id: id, p_de: de, p_a: a, p_respuesta: respuesta, p_quien: quien });
export const disponibilidadVigente = (tel: string) => rpc<Solicitud | null>("wa_disponibilidad", { p_tel: tel });

type Pendiente = { telefono: string; nombre: string | null; etapa: Etapa };
export const revisionPendiente = () =>
  rpc<{ seguimiento: Pendiente[]; sin_respuesta: Pendiente[]; atrasada: Solicitud[] }>("wa_revision", {});
