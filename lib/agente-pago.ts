import "server-only";
import type Stripe from "stripe";
import { agregarTurno, crearSolicitud, marcarEtapa, mensajeNuevo } from "./agente-datos";
import { avisarEquipo, fechaLarga, tecladoPago, textoPago } from "./agente-telegram";
import { ESPERA_AEROPUERTO_MIN, ESPERA_OTROS_MIN } from "./politicas";
import { alertasDePago } from "./riesgo-pago";
import { getStripe } from "./stripe";
import { enviarTexto } from "./whatsapp";

/**
 * EL WHATSAPP DE "PAGO RECIBIDO", sólo para ventas cerradas por el agente
 * (metadata `canal: whatsapp`). El correo de confirmación, el portal y los
 * avisos al equipo ya los manda el webhook de Stripe: aquí no se repiten.
 */

async function recibo(session: Stripe.Checkout.Session) {
  const id = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  if (!id) return "";
  try {
    const pi = await getStripe().paymentIntents.retrieve(id, { expand: ["latest_charge"] });
    const cargo = pi.latest_charge;
    return (typeof cargo === "object" && cargo?.receipt_url) || "";
  } catch (error) {
    console.error("Agente WhatsApp: recibo de Stripe", error);
    return "";
  }
}

export function mensajePagoRecibido(m: Stripe.Metadata, folio: string, urlRecibo: string) {
  const en = m.lang === "en";
  const t = en
    ? { hola: "Hi", gracias: "thank you for your payment. Your EliteRoute booking is confirmed.", folio: "Booking", fecha: "Date and time", de: "Pickup", a: "Destination", unidad: "Vehicle", vuelo: "Flight", recibo: "Your payment receipt", espera: "Waiting time included", min: "minutes", despues: "We will send you your chauffeur and vehicle details one day before the service, or on the same day if you booked at shorter notice.", firma: "EliteRoute Team", escalade: "guaranteed" }
    : { hola: "Hola", gracias: "muchas gracias por su pago. Su reserva con EliteRoute está confirmada.", folio: "Folio", fecha: "Fecha y hora", de: "Recogida", a: "Destino", unidad: "Unidad", vuelo: "Vuelo", recibo: "Su recibo de pago", espera: "Espera incluida", min: "minutos", despues: "Un día antes del servicio le enviaremos los datos del chofer y de la unidad, o el mismo día si reservó con menos anticipación.", firma: "Equipo EliteRoute", escalade: "garantizada" };
  const unidad = `${m.vehicle || ""}${m.escalade === "true" ? ` · Cadillac Escalade ${t.escalade}` : ""}`;
  return [
    `${t.hola} ${m.fullName || ""}, ${t.gracias}`,
    "",
    ...(folio ? [`${t.folio}: *${folio}*`] : []),
    `${t.fecha}: ${fechaLarga(m.serviceDate, m.serviceTime, en ? "en" : "es")}`,
    `${t.de}: ${m.origin}`,
    `${t.a}: ${m.destination}`,
    `${t.unidad}: ${unidad}`,
    ...(m.flightNumber ? [`${t.vuelo}: ${m.flightNumber}`] : []),
    `${t.espera}: ${m.airportPickup === "true" ? ESPERA_AEROPUERTO_MIN : ESPERA_OTROS_MIN} ${t.min}`,
    ...(urlRecibo ? ["", `${t.recibo}:`, urlRecibo] : []),
    "",
    t.despues,
    "",
    t.firma,
    "We move your level.",
  ].join("\n");
}

/** Manda el mensaje; si WhatsApp lo rechaza, el equipo se entera y lo manda a mano. */
export async function enviarPagoRecibido(tel: string, texto: string, folio: string) {
  try {
    await enviarTexto(tel, texto);
  } catch (error) {
    console.error("Agente WhatsApp: pago recibido", error);
    await avisarEquipo(`⚠️ ${folio || "Reserva"} pagada, pero no salió el WhatsApp de confirmación. Mándenlo a mano:\nhttps://wa.me/${tel}`);
    return;
  }
  await agregarTurno(tel, "", { role: "assistant", content: texto });
}

export async function avisarPagoPorWhatsapp(session: Stripe.Checkout.Session, folioRegistrado: string | null | undefined) {
  const m = session.metadata || {};
  if (m.canal !== "whatsapp" || !m.waId) return;
  // Stripe reintenta el webhook: el cliente recibe UN mensaje.
  if (!(await mensajeNuevo(`pago:${session.id}`))) return;

  const folio = folioRegistrado || "";
  await marcarEtapa(m.waId, null);
  const texto = mensajePagoRecibido(m, folio, await recibo(session));

  const alertas = alertasDePago(session);
  if (!alertas.length) return enviarPagoRecibido(m.waId, texto, folio);

  const datos = { folio, nombre: m.fullName, alertas: alertas.join(" · "), texto };
  const id = await crearSolicitud("pago", m.waId, datos);
  await avisarEquipo(textoPago(m.waId, datos), tecladoPago(id));
}
