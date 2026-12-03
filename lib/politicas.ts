/**
 * LAS POLÍTICAS OPERATIVAS, en un solo lugar.
 *
 * Hasta el 1 de diciembre de 2026 cada número de aquí estaba escrito a mano
 * en cinco o seis textos distintos —términos, FAQ de tarifas, cotizador,
 * página corporativa, chofer por horas—. Coincidían, pero sólo porque alguien
 * se acordó de cambiarlos todos a la vez. Los textos que importan para una
 * reclamación (términos y condiciones antes de pagar) ahora leen de aquí; los
 * demás llevan una referencia a este archivo.
 *
 * Sin `server-only`: son reglas públicas, no tarifario.
 *
 * Si cambia una política:
 *   1. se cambia aquí;
 *   2. se busca el número viejo en app/ y lib/ (`grep -rn "60 min"`, etc.)
 *      por si quedó en alguna FAQ redactada a mano;
 *   3. se actualiza `LEGAL.actualizado` / `LEGAL.updated` en lib/legal.ts.
 */
import { MIN_ADVANCE_HOURS, URGENTE_HORAS, RECARGO_URGENTE } from "./booking-form";

export { MIN_ADVANCE_HOURS, URGENTE_HORAS };

/** Cargo de urgencia en porcentaje (20), derivado del factor de cobro. */
export const RECARGO_URGENTE_PCT = Math.round((RECARGO_URGENTE - 1) * 100);

/** Minutos de cortesía en aeropuerto, contados desde el aterrizaje REAL. */
export const ESPERA_AEROPUERTO_MIN = 60;

/** Minutos de cortesía en cualquier otro punto, desde la hora acordada. */
export const ESPERA_OTROS_MIN = 30;

/** Con más de estas horas de anticipación, la cancelación tiene reembolso. */
export const CANCELACION_HORAS = 24;

/** Lo que se retiene al cancelar a tiempo, en porcentaje. */
export const CANCELACION_RETENCION_PCT = 15;

const horasEspera = ESPERA_AEROPUERTO_MIN / 60;
/** La misma cortesía de aeropuerto dicha en horas, para titulares. */
export const ESPERA_AEROPUERTO_TXT = {
  es: horasEspera === 1 ? "1 hora" : `${ESPERA_AEROPUERTO_MIN} minutos`,
  en: horasEspera === 1 ? "1 hour" : `${ESPERA_AEROPUERTO_MIN} minutes`,
} as const;

/**
 * LA ESPERA ADICIONAL, una sola redacción para términos, FAQ, cotizador y
 * agente. No hay tarifa publicada por minuto: se acuerda antes de cobrar.
 */
export const ESPERA_ADICIONAL = {
  es: "Si pides más espera que la incluida, se acuerda contigo y se cobra aparte; te avisamos antes de cobrar.",
  en: "If you ask for more waiting than is included, it is agreed with you and charged separately; we tell you before charging.",
} as const;

export const POLITICAS = {
  es: {
    espera: `Espera incluida: ${ESPERA_AEROPUERTO_MIN} min en aeropuerto desde el aterrizaje real; ${ESPERA_OTROS_MIN} min en cualquier otro punto.`,
    cancelacion: `Cancelación: con más de ${CANCELACION_HORAS} h te reembolsamos lo pagado menos ${CANCELACION_RETENCION_PCT}%; con menos de ${CANCELACION_HORAS} h o si no te presentas, no hay reembolso.`,
    noShow: `Se considera no presentado ${ESPERA_AEROPUERTO_MIN} minutos después del aterrizaje real en aeropuerto y ${ESPERA_OTROS_MIN} minutos después de la hora acordada en cualquier otro punto.`,
    anticipacion: `Mínimo ${MIN_ADVANCE_HOURS} horas de anticipación; con menos de ${URGENTE_HORAS} horas aplica un cargo de urgencia del ${RECARGO_URGENTE_PCT}%.`,
    /**
     * Cómo funciona la confirmación DE VERDAD (lib/booking-status.ts y
     * lib/agenda.ts): el cotizador sólo vende horarios con unidad libre, así
     * que el pago aceptado es la confirmación. La excepción —una falla de
     * última hora— se resuelve con reembolso completo.
     */
    confirmacion:
      "La reserva queda confirmada al completarse el pago: el cotizador sólo ofrece fechas y horarios con unidad disponible, y el correo de pago es tu comprobante.",
    excepcion:
      "Si por una causa excepcional no pudiéramos prestar el servicio —por ejemplo, una falla mecánica de última hora sin unidad de reemplazo—, te avisamos de inmediato y reembolsamos el importe completo.",
  },
  en: {
    espera: `Waiting included: ${ESPERA_AEROPUERTO_MIN} min at the airport from actual landing; ${ESPERA_OTROS_MIN} min anywhere else.`,
    cancelacion: `Cancellation: more than ${CANCELACION_HORAS} h ahead, we refund what you paid minus ${CANCELACION_RETENCION_PCT}%; within ${CANCELACION_HORAS} h or in case of no-show, no refund.`,
    noShow: `A no-show is ${ESPERA_AEROPUERTO_MIN} minutes after the actual landing time at airports and ${ESPERA_OTROS_MIN} minutes after the agreed time anywhere else.`,
    anticipacion: `At least ${MIN_ADVANCE_HOURS} hours' notice; under ${URGENTE_HORAS} hours a ${RECARGO_URGENTE_PCT}% urgent-service fee applies.`,
    confirmacion:
      "Your booking is confirmed as soon as the payment goes through: the quote form only offers dates and times with a vehicle available, and the payment email is your confirmation.",
    excepcion:
      "If, for an exceptional reason, we could not provide the service — for example, a last-minute mechanical failure with no replacement vehicle — we tell you right away and refund the full amount.",
  },
} as const;
