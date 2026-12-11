import type Stripe from "stripe";

/**
 * SEÑALES DE FRAUDE EN UN PAGO YA COBRADO (11 dic 2026).
 *
 * Origen: ER-0265. Tarjeta robada de EE. UU. (titular "Antia Taylor") pagó un
 * SUV Lux a nombre de otro pasajero con un correo desechable; el servicio se
 * hizo y el contracargo por fraude se perdió. Esto no bloquea nada: marca la
 * reserva para que el equipo la revise ANTES de mandar la unidad.
 */

/** Dominios de correo desechable. Mantener igual que la lista de Radar. */
export const DOMINIOS_DESECHABLES = [
  "grokbot.com",
  "mail.grokbot.com",
  "mailinator.com",
  "guerrillamail.com",
  "sharklasers.com",
  "10minutemail.com",
  "temp-mail.org",
  "tempmail.com",
  "yopmail.com",
  "trashmail.com",
  "getnada.com",
  "maildrop.cc",
  "dispostable.com",
  "throwawaymail.com",
  "fakeinbox.com",
  "emailondeck.com",
  "burnermail.io",
  "mailnesia.com",
] as const;

export function esCorreoDesechable(email: string | null | undefined): boolean {
  const dominio = String(email || "").toLowerCase().split("@")[1] || "";
  return DOMINIOS_DESECHABLES.some((d) => dominio === d || dominio.endsWith(`.${d}`));
}

function palabras(nombre: string | null | undefined): string[] {
  return String(nombre || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((p) => p.length >= 3);
}

/** true si el titular y el pasajero no comparten ni un nombre/apellido. */
export function titularDistinto(titular: string | null | undefined, pasajero: string | null | undefined): boolean {
  const a = palabras(titular);
  const b = new Set(palabras(pasajero));
  if (!a.length || !b.size) return false;
  return !a.some((p) => b.has(p));
}

/** Lista de alertas legibles para el equipo; vacía si no hay nada raro. */
export function alertasDePago(session: Stripe.Checkout.Session): string[] {
  const m = session.metadata || {};
  const titular = session.customer_details?.name;
  const alertas: string[] = [];
  if (titularDistinto(titular, m.fullName)) alertas.push(`titular de la tarjeta (${titular}) distinto al pasajero`);
  if (esCorreoDesechable(session.customer_details?.email)) alertas.push("correo desechable");
  return alertas;
}

/** Prefijo para las notas del portal y el aviso al equipo. */
export function textoAlerta(alertas: string[]): string {
  return alertas.length ? `⚠️ REVISAR PAGO antes de asignar: ${alertas.join(" · ")}` : "";
}
