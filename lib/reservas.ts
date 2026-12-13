import type Stripe from "stripe";
import { getStripe } from "./stripe";
import { alertasDePago, textoAlerta } from "./riesgo-pago";

/**
 * REGISTRO CENTRAL DE RESERVAS (Supabase, tabla `reservations`).
 *
 * El 24 de octubre de 2026 se perdió un servicio pagado (Puebla › AICM)
 * porque la reserva sólo existía en Stripe y en un aviso, y nunca llegó a la
 * lista de servicios. Desde entonces cada pago se guarda aquí, con folio, y
 * todo lo demás (lista de choferes, PDF, panel) sale de esta tabla.
 *
 * Se escribe a través de dos funciones de Postgres (`registrar_reserva_stripe`
 * y `cancelar_reserva_stripe`) protegidas con `RESERVAS_TOKEN`. La URL y la
 * llave publicable de Supabase son públicas por diseño; el token es lo único
 * secreto. Si falta, no se rompe nada: se registra el aviso en el log.
 */
export const SUPABASE_URL = "https://eznfourayhypefweazyq.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_jN6hYX5vvk3qI24hzBfkUg_bP_PZAad";

type Resultado = { guardado: boolean; folio?: string | null; motivo?: string };

async function rpc(fn: string, args: Record<string, unknown>): Promise<Resultado> {
  const token = process.env.RESERVAS_TOKEN;
  if (!token) return { guardado: false, motivo: "falta RESERVAS_TOKEN" };

  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_token: token, ...args }),
  });

  if (!res.ok) throw new Error(`Supabase ${fn} ${res.status}: ${await res.text()}`);
  return { guardado: true, folio: (await res.json()) as string | null };
}

/** "High SUV" ya no existe para clientes: se llama SUV Lux. */
function unidad(m: Stripe.Metadata) {
  const v = String(m.vehicle || m.category || "");
  return /high\s*suv/i.test(v) ? "SUV Lux" : v;
}

/**
 * Los links de pago de Stripe no pasan su metadata a la sesión. Las
 * cotizaciones hechas fuera de la web llevan ahí su folio, así que se lee
 * del link para confirmar ese mismo registro en vez de crear otro.
 */
async function metadataDelLink(session: Stripe.Checkout.Session): Promise<Stripe.Metadata> {
  const link = session.payment_link;
  if (!link) return {};
  if (typeof link !== "string") return link.metadata || {};
  try {
    return (await getStripe().paymentLinks.retrieve(link)).metadata || {};
  } catch {
    return {};
  }
}

/**
 * `pendiente`: la cotización se guarda al generar el link, antes de pagar,
 * para poder darle seguimiento. El pago actualiza ese mismo registro.
 */
export async function registrarReserva(
  session: Stripe.Checkout.Session,
  { pendiente = false }: { pendiente?: boolean } = {},
): Promise<Resultado> {
  const m: Stripe.Metadata = { ...(await metadataDelLink(session)), ...(session.metadata || {}) };
  const pagado = pendiente ? 0 : (session.amount_total ?? 0) / 100;
  const precio = Number(m.priceMxn) || pagado;
  const fecha = m.serviceDate && m.serviceTime ? `${m.serviceDate} ${m.serviceTime}` : "";

  // Si pagó menos que el precio, es anticipo: el resto vence 24 h antes.
  const saldo = Math.max(0, Math.round((precio - pagado) * 100) / 100);
  const anticipo = !pendiente && saldo > 1;
  const vence =
    anticipo && fecha
      ? new Date(new Date(`${m.serviceDate}T${m.serviceTime}:00-06:00`).getTime() - 24 * 3600 * 1000).toISOString()
      : "";

  const paymentIntent =
    typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id || "";

  return rpc("registrar_reserva_stripe", {
    p: {
      folio: m.folio || "",
      name: m.fullName || session.customer_details?.name || "",
      phone: m.phone || session.customer_details?.phone || "",
      email: session.customer_details?.email || "",
      origin: m.origin || "",
      destination: m.destination || "",
      category: unidad(m),
      km: m.km || "",
      minutes: m.minutes || "",
      zone: m.zone || "",
      service_datetime: fecha,
      final_price: String(precio),
      service_type: ["route", "hour", "day"].includes(String(m.serviceType)) ? m.serviceType : "",
      rental_hours: m.rentalHours || "",
      source: session.payment_link ? "payment_link" : "web",
      status: pendiente ? "pendiente_pago" : anticipo ? "anticipo_pagado" : "confirmada",
      flight_number: m.flightNumber || "",
      passengers: m.pasajeros || "",
      notes: [pendiente ? "" : textoAlerta(alertasDePago(session)), m.notes || ""].filter(Boolean).join(" · "),
      amount_paid: String(pagado),
      currency: session.currency || "mxn",
      stripe_session_id: session.id,
      stripe_payment_intent: paymentIntent,
      balance_due: String(anticipo ? saldo : 0),
      balance_due_by: vence,
    },
  });
}

/** Cookie con la clave del equipo para /equipo. */
export const COOKIE_EQUIPO = "er_equipo";

/** Una fila de la vista del equipo: sin precios ni montos, a propósito. */
export type ServicioEquipo = {
  folio: string;
  servicio: string | null;
  cliente: string | null;
  telefono: string | null;
  vuelo: string | null;
  origen: string;
  destino: string;
  unidad: string;
  tipo: string | null;
  pasajeros: number | null;
  notas: string | null;
  estado: string;
  chofer: string | null;
  chofer_tel: string | null;
  /** "Pago al chofer $X" de las notas: el único monto que ve el equipo, para el mensaje al chofer. */
  pago_chofer?: string | null;
  /** Ya se subió la imagen del servicio para el chofer (la que dice abajo "Pago al chofer"). */
  imagen_chofer?: boolean;
  /** Lo que marcó el chofer en /chofer: en_camino, en_sitio, a_bordo o terminado. */
  estado_chofer?: string | null;
  estado_chofer_at?: string | null;
  /** Unidad (auto) con la que se hace el servicio; al asignar chofer se pone su habitual. */
  vehiculo_id?: string | null;
  auto?: string | null;
  auto_color?: string | null;
  placa?: string | null;
};

/** Una unidad de la flota (tabla `vehicles`), para el selector de /equipo. */
export type Vehiculo = {
  id: string;
  placa: string;
  auto: string;
  color: string | null;
  categoria: string;
  chofer: string | null;
};

/** Unidades activas para /equipo. [] si la clave no sirve. */
export async function vehiculosEquipo(clave: string): Promise<Vehiculo[]> {
  if (!clave) return [];
  const res = await rpcEquipo("vehiculos_equipo", { p_clave: clave });
  if (!res.ok) return [];
  return (await res.json()) as Vehiculo[];
}

/** Choferes activos (nombre y WhatsApp) para el selector de /equipo. [] si la clave no sirve. */
export async function choferesEquipo(clave: string): Promise<{ nombre: string; tel: string }[]> {
  if (!clave) return [];
  const res = await rpcEquipo("choferes_equipo", { p_clave: clave });
  if (!res.ok) return [];
  return (await res.json()) as { nombre: string; tel: string }[];
}

/** Un cambio hecho en /equipo y quién lo hizo. */
export type CambioEquipo = { folio: string; accion: string; detalle: string | null; quien: string; cuando: string };

/** Cambios recientes (lo más nuevo primero). [] si no hay acceso. */
export async function bitacoraEquipo(clave: string): Promise<CambioEquipo[]> {
  if (!clave) return [];
  const res = await rpcEquipo("bitacora_equipo", { p_clave: clave });
  if (!res.ok) return [];
  return (await res.json()) as CambioEquipo[];
}

/** Nombre del miembro con sesión de correo, o null. */
export async function sesionEquipo(): Promise<string | null> {
  const res = await rpcEquipo("sesion_equipo", {});
  if (!res.ok) return null;
  return (await res.json()) as string | null;
}

/** Captura el número de vuelo desde /equipo. false si no es válido. */
export async function guardarVuelo(clave: string, folio: string, vuelo: string): Promise<boolean> {
  const res = await rpcEquipo("guardar_vuelo", { p_clave: clave, p_folio: folio, p_vuelo: vuelo });
  return res.ok && (await res.json()) === true;
}

/** Cambia (o quita, con null) la unidad de un servicio desde /equipo. */
export async function asignarUnidad(clave: string, folio: string, vehiculo: string | null): Promise<boolean> {
  const res = await rpcEquipo("asignar_unidad", { p_clave: clave, p_folio: folio, p_vehiculo: vehiculo });
  return res.ok && (await res.json()) === true;
}

/** RPC de /equipo: con la sesión del miembro (si entró con correo) para que Postgres sepa quién es. */
async function rpcEquipo(fn: string, args: Record<string, unknown>) {
  const { tokenEquipo } = await import("./sesion-equipo");
  const token = await tokenEquipo();
  return fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${token || SUPABASE_PUBLISHABLE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
  });
}

/** Guarda (o quita, con base64 vacío) la imagen del servicio para el chofer. */
export async function subirImagenChofer(clave: string, folio: string, tipo: string, base64: string): Promise<boolean> {
  const res = await rpcEquipo("subir_imagen_chofer", { p_clave: clave, p_folio: folio, p_tipo: tipo, p_base64: base64 });
  return res.ok && (await res.json()) === true;
}

/** La imagen del servicio para el chofer, o null si no hay o la clave no sirve. */
export async function imagenChofer(clave: string, folio: string): Promise<{ tipo: string; datos: Buffer } | null> {
  if (!clave || !folio) return null;
  const res = await rpcEquipo("imagen_chofer", { p_clave: clave, p_folio: folio });
  if (!res.ok) return null;
  const [fila] = (await res.json()) as { tipo: string; base64: string }[];
  if (!fila) return null;
  // Postgres parte el base64 en renglones de 76 caracteres.
  return { tipo: fila.tipo, datos: Buffer.from(fila.base64.replace(/\s/g, ""), "base64") };
}

/**
 * Servicios próximos para /equipo. La clave la valida Postgres
 * (`reservas_equipo`); con una clave mala devuelve null.
 */
export async function reservasEquipo(clave: string): Promise<ServicioEquipo[] | null> {
  if (!clave) return null;
  const res = await rpcEquipo("reservas_equipo", { p_clave: clave });
  if (!res.ok) return null;
  return (await res.json()) as ServicioEquipo[];
}

/** Un toque del chofer en /chofer (En camino, A bordo, Terminado) con su ubicación. */
export type EventoChofer = {
  folio: string;
  estado: string;
  marcado: string;
  lat: number | null;
  lng: number | null;
  precision_m: number | null;
};

/** Toques de los choferes en servicios recientes, para /equipo. [] si la clave no sirve. */
export async function eventosEquipo(clave: string): Promise<EventoChofer[]> {
  if (!clave) return [];
  const res = await rpcEquipo("eventos_equipo", { p_clave: clave });
  if (!res.ok) return [];
  return (await res.json()) as EventoChofer[];
}

/** Asigna (o quita, con texto vacío) el chofer de un servicio desde /equipo. */
export async function asignarChofer(clave: string, folio: string, chofer: string, tel: string): Promise<boolean> {
  const res = await rpcEquipo("asignar_chofer", { p_clave: clave, p_folio: folio, p_chofer: chofer, p_tel: tel });
  return res.ok;
}

/** Reembolso total en Stripe = reserva cancelada en la tabla. */
export async function cancelarReserva(charge: Stripe.Charge): Promise<Resultado> {
  if (!charge.refunded) return { guardado: false, motivo: "reembolso parcial" };
  const pi = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
  if (!pi) return { guardado: false, motivo: "sin payment_intent" };
  return rpc("cancelar_reserva_stripe", { p_payment_intent: pi });
}

/**
 * Clic en "Reservar por WhatsApp" desde la web. Antes sólo quedaba en
 * analytics: si el cliente abría WhatsApp y no mandaba el mensaje, nadie
 * se enteraba. Va a `solicitudes_whatsapp`, no a `reservations`, porque no
 * es un servicio confirmado y no debe aparecer a los choferes ni en la agenda.
 */
export async function registrarSolicitudWhatsapp(p: Record<string, string>): Promise<Resultado> {
  const token = process.env.RESERVAS_TOKEN;
  if (!token) return { guardado: false, motivo: "falta RESERVAS_TOKEN" };

  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/registrar_solicitud_whatsapp`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_token: token, p }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Supabase registrar_solicitud_whatsapp ${res.status}: ${await res.text()}`);
  return { guardado: true };
}
