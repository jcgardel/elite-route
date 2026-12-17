import "server-only";
import { timingSafeEqual } from "node:crypto";
import { vehicles, type Category } from "./booking";
import { crearSolicitud, type DatosDisponibilidad, type Solicitud } from "./agente-datos";

/**
 * TELEGRAM: donde el equipo (Zuleyma, Itzel y Cezar) contesta al agente.
 *
 * Tres avisos, los tres con botones, para que nadie tenga que escribir:
 * - disponibilidad: qué categorías están libres, antes de dar precios;
 * - humano: un chat que necesita a una persona, y quién lo tomó;
 * - pago: un pago por revisar antes de confirmarle al cliente.
 *
 * Puede ser un grupo y un bot propios (`TELEGRAM_ATENCION_*`); si no se
 * configuran, usa los de las reservas pagadas.
 */
const config = () => ({
  token: process.env.TELEGRAM_ATENCION_BOT_TOKEN || process.env.TELEGRAM_BOT_TOKEN,
  chat: process.env.TELEGRAM_ATENCION_CHAT_ID || process.env.TELEGRAM_CHAT_ID,
});

type Boton = { text: string; callback_data: string };
export type Teclado = Boton[][];

async function api(metodo: string, cuerpo: Record<string, unknown>) {
  const { token } = config();
  if (!token) throw new Error("no hay bot de Telegram configurado");
  const res = await fetch(`https://api.telegram.org/bot${token}/${metodo}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  if (!res.ok) throw new Error(`Telegram ${metodo} ${res.status}: ${await res.text()}`);
}

/** Avisa al grupo. false si no se pudo: quien llama decide qué hacer sin equipo. */
export async function avisarEquipo(texto: string, teclado?: Teclado): Promise<boolean> {
  const { chat } = config();
  try {
    if (!chat) throw new Error("no hay grupo de Telegram configurado");
    await api("sendMessage", {
      chat_id: chat,
      text: texto.slice(0, 4000),
      disable_web_page_preview: true,
      ...(teclado ? { reply_markup: { inline_keyboard: teclado } } : {}),
    });
    return true;
  } catch (error) {
    console.error("Agente WhatsApp: aviso al equipo", error);
    return false;
  }
}

export const editarAviso = (mensaje: number, texto: string, teclado: Teclado = []) =>
  api("editMessageText", {
    chat_id: config().chat,
    message_id: mensaje,
    text: texto.slice(0, 4000),
    disable_web_page_preview: true,
    reply_markup: { inline_keyboard: teclado },
  });

/** El globito que ve quien tocó el botón. */
export const contestarBoton = (id: string, texto = "") =>
  api("answerCallbackQuery", { callback_query_id: id, ...(texto ? { text: texto } : {}) });

/** Sólo Telegram conoce el secreto con el que se registró el webhook. */
export function telegramAutorizado(req: Request) {
  const secreto = process.env.TELEGRAM_ATENCION_SECRETO;
  const recibido = req.headers.get("x-telegram-bot-api-secret-token") || "";
  return Boolean(secreto) && recibido.length === secreto!.length && timingSafeEqual(Buffer.from(recibido), Buffer.from(secreto!));
}
/** Y sólo cuentan los botones tocados dentro del grupo del equipo. */
export const esGrupoDelEquipo = (chatId: number | string | undefined) => Boolean(config().chat) && String(chatId) === config().chat;

// ── Disponibilidad ───────────────────────────────────────────────────────

/** `marcadas` es un bit por categoría: viaja en el botón, no en la base. */
export function tecladoDisponibilidad(id: string, categorias: Category[], marcadas = 0): Teclado {
  const filas: Teclado = [];
  categorias.forEach((c, i) => {
    const boton = {
      text: `${marcadas & (1 << i) ? "✅" : "⬜"} ${vehicles[c].name}`,
      callback_data: `d|${id}|${marcadas}|t${i}`,
    };
    if (i % 2) filas[filas.length - 1].push(boton);
    else filas.push([boton]);
  });
  filas.push([
    { text: "Confirmar las marcadas", callback_data: `d|${id}|${marcadas}|ok` },
    { text: "❌ Ninguna", callback_data: `d|${id}|0|no` },
  ]);
  return filas;
}

export function fechaLarga(fecha: string, hora: string, lang: "es" | "en" = "es") {
  const d = new Date(`${fecha}T12:00:00Z`);
  const dia = new Intl.DateTimeFormat(lang === "es" ? "es-MX" : "en-US", {
    timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(d);
  return `${dia} · ${hora}`;
}

export function textoDisponibilidad(tel: string, d: DatosDisponibilidad) {
  return [
    "🚘 ¿QUÉ CATEGORÍAS ESTÁN LIBRES?",
    "El cliente está esperando. Marquen las libres y confirmen.",
    "",
    `📅 ${fechaLarga(d.serviceDate, d.serviceTime)}`,
    `📍 ${d.origin} → ${d.destination}`,
    `👥 ${d.pasajeros} pasajeros · 🧳 ${d.maletas} maletas`,
    ...(d.flightNumber ? [`✈️ ${d.flightNumber}`] : []),
    `👤 ${d.nombre || "Cliente"} · +${tel}`,
  ].join("\n");
}

export async function pedirDisponibilidad(tel: string, datos: DatosDisponibilidad) {
  const id = await crearSolicitud("disponibilidad", tel, datos);
  return avisarEquipo(textoDisponibilidad(tel, datos), tecladoDisponibilidad(id, datos.categorias));
}

// ── Pase a una persona ───────────────────────────────────────────────────

const botonDevolver = (id: string) => ({ text: "🤖 Devolver al bot", callback_data: `h|${id}|bot` });
export const tecladoHumano = (id: string): Teclado => [[{ text: "🙋 Yo lo atiendo", callback_data: `h|${id}|toma` }], [botonDevolver(id)]];
export const tecladoTomado = (id: string): Teclado => [[botonDevolver(id)]];

export function textoHumano(tel: string, d: Record<string, unknown>) {
  return [
    "🙋 UN CLIENTE NECESITA A UNA PERSONA",
    `👤 ${d.nombre || "Cliente"} · +${tel}`,
    `https://wa.me/${tel}`,
    "",
    `Motivo: ${d.motivo || "—"}`,
    ...(d.resumen ? [`Datos: ${d.resumen}`] : []),
    "",
    "El bot no contesta en este chat hasta que se lo devuelvan.",
  ].join("\n");
}

export async function pasarAPersona(tel: string, datos: { nombre?: string; motivo: string; resumen?: string }) {
  const id = await crearSolicitud("humano", tel, datos);
  return avisarEquipo(textoHumano(tel, datos), tecladoHumano(id));
}

// ── Pago por revisar ─────────────────────────────────────────────────────

export const tecladoPago = (id: string): Teclado => [[
  { text: "✅ Aprobar", callback_data: `p|${id}|ok` },
  { text: "⛔ No aprobar", callback_data: `p|${id}|no` },
]];

export function textoPago(tel: string, d: Record<string, unknown>) {
  return [
    `⚠️ PAGO POR REVISAR · ${d.folio || "sin folio"}`,
    `Motivo: ${d.alertas || "—"}`,
    `👤 ${d.nombre || "Cliente"} · +${tel}`,
    "",
    "No asignen unidad hasta aprobarlo. Al aprobar, el bot le manda al cliente su folio y su recibo.",
  ].join("\n");
}

/** Vuelve a mandar una solicitud que nadie ha contestado. */
export async function recordarSolicitud(s: Solicitud) {
  const aviso = "⏰ SIGUE SIN RESPUESTA\n\n";
  if (s.tipo === "disponibilidad") {
    const d = s.datos as unknown as DatosDisponibilidad;
    return avisarEquipo(aviso + textoDisponibilidad(s.telefono, d), tecladoDisponibilidad(s.id, d.categorias));
  }
  if (s.tipo === "humano") return avisarEquipo(aviso + textoHumano(s.telefono, s.datos), tecladoHumano(s.id));
  return avisarEquipo(aviso + textoPago(s.telefono, s.datos), tecladoPago(s.id));
}
