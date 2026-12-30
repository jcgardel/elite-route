/**
 * Datos que sostienen las páginas legales.
 *
 * Todo lo que hay aquí es verificable contra el código del sitio: los datos
 * que se piden en el cotizador, los servicios que los procesan y los correos
 * que ya existen. Lo único que no se puede sacar del repositorio es la
 * identidad fiscal.
 *
 * IDENTIDAD DEL RESPONSABLE — decidido por el dueño el 26 de agosto de 2026.
 * La Ley Federal de Protección de Datos Personales en Posesión de los
 * Particulares (art. 16) pide identidad y domicilio del responsable. Se
 * publica el **nombre comercial** y el **domicilio**, y se dejan fuera la
 * razón social y el RFC: son datos personales del dueño y la ley no obliga a
 * exponerlos cuando el responsable ya queda identificado y localizable.
 *
 * Quien quiera ejercer sus derechos ARCO tiene las tres vías que la ley
 * espera: un nombre, un domicilio físico y un correo de contacto.
 *
 * `razonSocial` y `rfc` se quedan vacíos **a propósito**, no por pendiente.
 * Si algún día se llenan, las páginas los pintan solas —el código ya lo
 * contempla— pero es una decisión del dueño, no un olvido.
 */
/**
 * EL número oficial y único (decisión del dueño, 1 dic 2026). Desde el
 * 9 dic 2026 es SÓLO WhatsApp: el sitio no ofrece llamadas (nada de "Llamar"
 * ni enlaces tel:). `telefonoSchema` queda sólo para el JSON-LD. Todo lo demás —enlaces wa.me, tel:, JSON-LD, correos— se deriva
 * de aquí. El +52 55 4130 1651 que aparecía en versiones viejas es el
 * teléfono personal de una conductora (lib/choferes.ts) y no se publica.
 */
const TEL_DIGITOS = "525543582919";
const [PAIS, LADA, T1, T2] = [TEL_DIGITOS.slice(0, 2), TEL_DIGITOS.slice(2, 4), TEL_DIGITOS.slice(4, 8), TEL_DIGITOS.slice(8)];
const TEL_VISIBLE = `+${PAIS} ${LADA} ${T1} ${T2}`;

export const LEGAL = {
  /** Nombre comercial con el que se identifica al responsable. */
  responsable: "ELITE ROUTE MX",
  /** Vacío a propósito: dato personal del dueño. Ver la nota de arriba. */
  razonSocial: "",
  /** Vacío a propósito: dato personal del dueño. Ver la nota de arriba. */
  rfc: "",
  /**
   * Domicilio donde se puede ejercer ARCO.
   *
   * Es el 243, no el 244. Se publicó mal desde el principio y nadie lo notó
   * hasta que se comparó con la ficha de Google el 7 de septiembre de 2026.
   * No es un dato cosmético: la LFPDPPP pide que el responsable quede
   * localizable, y un número de calle equivocado en el aviso de privacidad
   * rompe justo eso.
   */
  domicilio: "Lago Zurich 243, Ampliación Granada, Miguel Hidalgo, 11529, Ciudad de México",

  sitio: "eliteroute.mx",
  correoPrivacidad: "contabilidad@eliteroute.mx",
  correoComercial: "business@eliteroute.mx",
  whatsapp: TEL_VISIBLE,
  whatsappUrl: `https://wa.me/${TEL_DIGITOS}`,
  /** Sólo dígitos, para armar enlaces wa.me con texto. */
  whatsappDigitos: TEL_DIGITOS,
  /** El mismo número de WhatsApp. No se publica como teléfono para llamar
   *  (9 dic 2026); se conserva para el JSON-LD y referencias internas. */
  telefono: TEL_VISIBLE,
  telefonoTel: `+${TEL_DIGITOS}`,
  /** Formato E.164 con guiones, el que usa schema.org en `telephone`. */
  telefonoSchema: `+${PAIS}-${LADA}-${T1}-${T2}`,

  /** Fecha de la última revisión de los textos legales. */
  actualizado: "2 de diciembre de 2026",
  /** La misma fecha para la versión en inglés. */
  updated: "December 2, 2026",
  /** El aviso de privacidad lleva su propia fecha: cambia sin que cambien los términos. */
  privacidadActualizado: "15 de diciembre de 2026",
  privacyUpdated: "December 15, 2026",

  /**
   * Terceros que tratan datos del cliente. Cada uno está en el código:
   * Google Maps en el autocompletado y el cálculo de ruta, Stripe en el
   * cobro, Resend en los correos, Upstash en el límite de peticiones y
   * Vercel en el alojamiento. WhatsApp entra porque la confirmación del
   * traslado se hace por ahí.
   */
  encargados: [
    {
      nombre: "Stripe",
      para: "Procesar el pago con tarjeta. Los datos de la tarjeta se capturan en Stripe y nunca pasan por este sitio.",
      forWhat: "Card payment processing. Card details are captured by Stripe and never pass through this site.",
    },
    {
      nombre: "Google Maps Platform",
      para: "Sugerir direcciones y calcular la distancia y duración de la ruta.",
      forWhat: "Address suggestions and route distance and duration.",
    },
    {
      nombre: "WhatsApp (Meta)",
      para: "Confirmar el traslado y coordinar la recogida.",
      forWhat: "Confirming the transfer and coordinating pickup.",
    },
    {
      nombre: "Resend",
      para: "Enviar el correo de confirmación de la reserva.",
      forWhat: "Sending the booking confirmation email.",
    },
    {
      // Esta entrada AFIRMA que la publicidad está desactivada, y es verdad
      // sólo mientras las dos banderas de app/_components/Analytics.tsx sigan
      // en false. Si algún día se encienden para remarketing, este texto y el
      // párrafo de cookies de las dos páginas de privacidad se cambian en el
      // MISMO commit. README → "Google Ads".
      nombre: "Google Analytics",
      para: "Contar visitas y saber en qué paso del cotizador se queda la gente. Está configurado sólo para medir: las señales de publicidad y la personalización de anuncios están desactivadas, así que estos datos no alimentan audiencias publicitarias.",
      forWhat: "Counting visits and seeing where people stop in the quote form. It is configured for measurement only: Google's advertising signals and ad personalisation are switched off, so this data does not feed advertising audiences.",
    },
    {
      nombre: "Vercel",
      para: "Alojar el sitio y registrar los accesos técnicos.",
      forWhat: "Hosting the site and recording technical access logs.",
    },
    {
      nombre: "Upstash",
      para: "Limitar las peticiones al cotizador para evitar abuso.",
      forWhat: "Rate-limiting quote requests to prevent abuse.",
    },
    {
      nombre: "Cursor",
      para: "Plataforma del asistente automático que lee y contesta los mensajes de WhatsApp.",
      forWhat: "Platform for the automated assistant that reads and answers WhatsApp messages.",
    },
    {
      nombre: "Supabase",
      para: "Guardar las reservas y recibir los mensajes de WhatsApp, que pasa de forma segura al asistente.",
      forWhat: "Storing bookings and receiving WhatsApp messages, which it securely forwards to the assistant.",
    },
  ],
} as const;
