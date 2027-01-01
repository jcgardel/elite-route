import "server-only";
import { MIN_ADVANCE_HOURS, URGENTE_HORAS, RECARGO_URGENTE_PCT, POLITICAS, ESPERA_ADICIONAL } from "./politicas";
import Anthropic from "@anthropic-ai/sdk";
import { CATEGORIES, vehicles, type Category } from "./booking";
import { contactoValido, cotizar, crearPago, type Cotizacion } from "./cotizacion";
import { RouteLookupError } from "./distance";
import { HORAS_MAX, HORAS_MIN } from "./rate-tables";
import { KM_POR_HORA, REGLA_KM, REDONDO_HORAS_CORTESIA, REDONDO_HORAS_MAX } from "./service-limits";
import { cabeEn } from "./vehicles";
import { getStripe } from "./stripe";
import { enviarTexto, soloDigitos, telefonoReserva } from "./whatsapp";
import {
  agregarTurno, disponibilidadVigente, leerChat, marcarEtapa, pausarChat,
  type DatosDisponibilidad, type Turno,
} from "./agente-datos";
import { avisarEquipo, pasarAPersona, pedirDisponibilidad } from "./agente-telegram";

export { mensajeNuevo, pausarChat } from "./agente-datos";

/**
 * EL AGENTE DE WHATSAPP de EliteRoute.
 *
 * Contesta a los clientes, les da el precio exacto (las mismas reglas que la
 * web, lib/cotizacion.ts) y les manda el link de pago de Stripe. Al pagar, la
 * reserva entra sola a Supabase y a la agenda por el webhook de Stripe, igual
 * que una reserva de la web: el agente nunca escribe reservas a mano.
 *
 * FLUJO APROBADO POR EL DUEÑO EL 17 DIC 2026:
 *   1. junta ruta, fecha, hora, pasajeros y maletas;
 *   2. una persona confirma por Telegram qué categorías están libres;
 *   3. cotiza sólo esas, junta los datos que faltan y manda el link;
 *   4. al pagar, manda folio y recibo (lib/agente-pago.ts);
 *   5. lo que no puede resolver se lo pasa a Zuleyma, Itzel y Cezar, y se
 *      calla en ese chat hasta que se lo devuelvan.
 *
 * LOS CANDADOS VIVEN EN EL CÓDIGO, no en las instrucciones: sin
 * disponibilidad confirmada, `cotizar` y `crear_link_pago` no dan nada,
 * diga lo que diga el cliente.
 */

const MODELO = "claude-opus-5-5";
const MAX_MENSAJES = 40;
/** Tras 48 h de silencio, el chat empieza de cero: es otro viaje. */
const OLVIDAR_TRAS_HORAS = 48;
/** Si alguien contesta desde el celular, el agente se calla este tiempo. */
export const PAUSA_HUMANO_HORAS = 12;
/** Un chat pasado a una persona: hasta que lo devuelvan (30 días de tope). */
const PAUSA_PERSONA_HORAS = 24 * 30;
/** Los clientes escriben en ráfagas: se espera a que terminen. */
const ESPERA_RAFAGA_MS = Number(process.env.AGENTE_ESPERA_MS ?? 4000);

// ── Interruptores ────────────────────────────────────────────────────────

/**
 * Apagado salvo que `AGENTE_WHATSAPP_ACTIVO` diga "si". Y con
 * `AGENTE_SOLO_TELEFONOS` sólo les contesta a esos números: así se prueba
 * sin que el bot le escriba a un cliente.
 */
export const agenteActivo = () => process.env.AGENTE_WHATSAPP_ACTIVO === "si";
const lista = () => (process.env.AGENTE_SOLO_TELEFONOS || "").split(",").map((t) => soloDigitos(t).slice(-10)).filter(Boolean);
export const enPruebas = () => lista().length > 0;
export const telefonoPermitido = (tel: string) => !enPruebas() || lista().includes(soloDigitos(tel).slice(-10));

/** Arranca sólo con traslados de aeropuerto; `AGENTE_ALCANCE=todo` abre el resto. */
function dentroDeAlcance(c: Cotizacion) {
  if (process.env.AGENTE_ALCANCE === "todo") return true;
  return c.serviceType === "route" && (c.airportPickup || c.airportDropoff) && !c.quiereRedondo && c.zone !== "foraneo";
}
const FUERA_DE_ALCANCE = "Este servicio lo cotiza una persona. No des precio: usa pasar_a_humano.";

// ── Herramientas ─────────────────────────────────────────────────────────

const propiedadesServicio = {
  serviceType: {
    type: "string",
    enum: ["route", "hour", "day"],
    description: "route = traslado de A a B; hour = chofer por horas dentro de CDMX; day = día completo (10 h) dentro de CDMX.",
  },
  origin: { type: "string", description: "Dirección o lugar de recogida, lo más completo posible (colonia, ciudad). Para aeropuerto: 'AICM Terminal 1', 'AIFA', 'Aeropuerto de Toluca'." },
  destination: { type: "string", description: "Destino. Obligatorio en traslados (route); vacío en hour/day." },
  serviceDate: { type: "string", description: "Fecha AAAA-MM-DD." },
  serviceTime: { type: "string", description: "Hora de recogida HH:MM, 24 h, hora de CDMX." },
  rentalHours: { type: "integer", description: `Horas contratadas para hour (${HORAS_MIN}-${HORAS_MAX}). Sólo en hour.` },
  pasajeros: { type: "integer", description: "Número de pasajeros, si se sabe." },
  maletas: { type: "integer", description: "Número de maletas, si se sabe." },
  flightNumber: { type: "string", description: "Número de vuelo (ej. AM 123). Obligatorio para crear el link si recoge en aeropuerto; si deja en aeropuerto es opcional." },
  redondo: { type: "boolean", description: "Viaje redondo foráneo con espera (sólo traslados largos fuera de CDMX)." },
  horasEspera: { type: "integer", description: `Horas de espera en el redondo (${REDONDO_HORAS_CORTESIA}-${REDONDO_HORAS_MAX}).` },
  escalade: { type: "boolean", description: "Garantizar Cadillac Escalade (+20 %, sólo SUV Lux)." },
  notes: { type: "string", description: "Peticiones especiales: silla de bebé, letrero con nombre, paradas, etc." },
} as const;

const SERVICIO = ["serviceType", "origin", "serviceDate", "serviceTime"];

const herramientas: Anthropic.Tool[] = [
  {
    name: "pedir_disponibilidad",
    description:
      "Le pregunta al equipo qué categorías están libres. OBLIGATORIA antes de dar cualquier precio, y otra vez si cambia la fecha o la hora. Necesita ruta, fecha, hora, pasajeros y maletas. La respuesta del equipo llega después, como aviso interno.",
    input_schema: { type: "object", properties: { ...propiedadesServicio }, required: [...SERVICIO, "pasajeros", "maletas"] },
  },
  {
    name: "cotizar",
    description:
      "Calcula el precio exacto con las tarifas oficiales, sólo de las categorías que el equipo confirmó libres. Úsala SIEMPRE antes de dar un precio; nunca inventes ni estimes.",
    input_schema: { type: "object", properties: { ...propiedadesServicio }, required: [...SERVICIO, "pasajeros", "maletas"] },
  },
  {
    name: "crear_link_pago",
    description:
      "Registra la reserva y genera el link de pago con tarjeta (Stripe). Úsala sólo cuando el cliente ya eligió categoría y aceptó el resumen con el precio. Al pagar, la reserva queda confirmada sola.",
    input_schema: {
      type: "object",
      properties: {
        ...propiedadesServicio,
        category: { type: "string", enum: [...CATEGORIES] },
        fullName: { type: "string", description: "Nombre completo del pasajero principal." },
        idioma: { type: "string", enum: ["es", "en"], description: "Idioma en que escribe el cliente." },
      },
      required: [...SERVICIO, "category", "pasajeros", "maletas", "fullName", "idioma"],
    },
  },
  {
    name: "pasar_a_humano",
    description:
      "Pasa la conversación a una persona del equipo. Después de usarla, despídete en un mensaje corto y no contestes más en este chat.",
    input_schema: {
      type: "object",
      properties: {
        motivo: { type: "string", description: "Qué necesita el cliente, en una o dos frases, para que el equipo no tenga que leer todo." },
        resumen: { type: "string", description: "Datos que ya se juntaron (folio, origen, destino, fecha, hora, pasajeros, precio cotizado)." },
      },
      required: ["motivo"],
    },
  },
  {
    name: "cerrar_venta",
    description: "El cliente dijo claramente que ya no quiere el servicio. Evita que se le mande un seguimiento.",
    input_schema: { type: "object", properties: {} },
  },
];

type Contexto = {
  telefono: string;
  nombreWhatsapp: string;
  pasoAHumano: boolean;
  /** Ya hizo algo que el cliente tiene que saber (link, aviso al equipo). */
  efectos: boolean;
  pendientes: Promise<unknown>[];
};

function resumenCotizacion(c: Cotizacion) {
  return {
    categoria: c.category,
    nombre: c.vehicle,
    precio_mxn: c.price,
    servicio: c.serviceLabel,
    minutos_estimados: c.minutes,
    recoge_en_aeropuerto: c.airportPickup,
    deja_en_aeropuerto: c.airportDropoff,
    cargo_urgencia_incluido: c.urgente,
  };
}

const minutos = (fecha: unknown, hora: unknown) => new Date(`${fecha}T${hora}:00Z`).getTime() / 60_000;

/** Las categorías que una persona confirmó libres para ESA fecha y hora (±30 min). */
async function categoriasLibres(tel: string, input: Record<string, unknown>): Promise<{ libres: Category[] } | { error: string }> {
  const s = await disponibilidadVigente(tel);
  if (!s) return { error: "Falta confirmar disponibilidad. No des precios: usa pedir_disponibilidad." };
  const d = s.datos as unknown as DatosDisponibilidad;
  if (!(Math.abs(minutos(d.serviceDate, d.serviceTime) - minutos(input.serviceDate, input.serviceTime)) <= 30)) {
    return { error: "Cambió la fecha o la hora: vuelve a usar pedir_disponibilidad antes de dar precios." };
  }
  if (s.estado === "abierta") {
    return { error: "El equipo todavía no contesta. No des precios; dile al cliente que sigue confirmando disponibilidad." };
  }
  return { libres: s.respuesta?.libres || [] };
}

async function ejecutar(nombre: string, entrada: Record<string, unknown>, ctx: Contexto): Promise<unknown> {
  // Las horas sólo cuentan en el servicio por horas, pero el cotizador las
  // exige siempre: si el modelo no las manda en un traslado, no se cae.
  const input: Record<string, unknown> = { ...entrada, rentalHours: entrada.serviceType === "hour" ? entrada.rentalHours : HORAS_MIN };
  if (nombre === "pedir_disponibilidad") {
    const pasajeros = Number(input.pasajeros), maletas = Number(input.maletas);
    const caben = CATEGORIES.filter((c) => cabeEn(c, pasajeros, maletas));
    if (!caben.length) return { error: "No caben en una sola unidad. Usa pasar_a_humano para cotizar varias." };

    const resultados = await Promise.all(caben.map((category) => cotizar({ ...input, category, lang: "es" })));
    const ok = resultados.flatMap((r) => (r.ok ? [r] : []));
    if (!ok.length) {
      const r = resultados[0];
      return { error: r.ok ? "" : r.error, nota: `Con menos de ${MIN_ADVANCE_HOURS} h de anticipación o sin unidades, usa pasar_a_humano.` };
    }
    if (!dentroDeAlcance(ok[0])) return { error: FUERA_DE_ALCANCE };

    const previa = await categoriasLibres(ctx.telefono, input);
    if ("libres" in previa && previa.libres.length) return { nota: "El equipo ya confirmó para esa fecha y hora. Usa cotizar." };
    if ("error" in previa && previa.error.startsWith("El equipo todavía")) return { nota: previa.error };

    const avisado = await pedirDisponibilidad(ctx.telefono, {
      serviceDate: ok[0].serviceDate, serviceTime: ok[0].serviceTime,
      origin: ok[0].origin, destination: ok[0].destination,
      pasajeros, maletas, flightNumber: ok[0].flightNumber, nombre: ctx.nombreWhatsapp,
      categorias: ok.map((c) => c.category),
    });
    if (!avisado) return { error: "No se pudo avisar al equipo. Discúlpate y di que en breve le escribe una persona." };
    ctx.efectos = true;
    return {
      ok: true,
      nota: "El equipo ya tiene la pregunta. Dile al cliente que está confirmando disponibilidad y, en el mismo mensaje, pide lo que falte para reservar (nombre completo, dirección exacta, número de vuelo si recoge en aeropuerto). No menciones precios ni categorías todavía.",
    };
  }

  if (nombre === "cotizar") {
    const disp = await categoriasLibres(ctx.telefono, input);
    if ("error" in disp) return { error: disp.error };
    const pedidas = disp.libres.filter((c) => cabeEn(c, Number(input.pasajeros), Number(input.maletas)));
    if (!pedidas.length) return { error: "Ninguna categoría libre alcanza para esos pasajeros y maletas. Usa pasar_a_humano." };
    const resultados = [];
    for (const category of pedidas) {
      const r = await cotizar({ ...input, category, lang: "es" });
      if (r.ok && !dentroDeAlcance(r)) return { error: FUERA_DE_ALCANCE };
      resultados.push(r.ok ? resumenCotizacion(r) : { categoria: category, nombre: vehicles[category].name, error: r.error });
    }
    if (resultados.some((r) => "precio_mxn" in r)) {
      const chat = await leerChat(ctx.telefono);
      if (chat.etapa !== "link") await marcarEtapa(ctx.telefono, "cotizado");
    }
    return { opciones: resultados, nota: "Son las únicas disponibles ese día. Si pregunta por otra categoría, dile que está reservada ese día." };
  }

  if (nombre === "crear_link_pago") {
    const fullName = String(input.fullName || "").trim();
    const phone = telefonoReserva(ctx.telefono);
    if (!contactoValido(fullName, phone)) return { error: "Falta el nombre completo del pasajero." };
    const disp = await categoriasLibres(ctx.telefono, input);
    if ("error" in disp) return { error: disp.error };
    if (!disp.libres.includes(input.category as Category)) return { error: "Esa categoría está reservada ese día. Ofrece sólo las confirmadas." };

    const cot = await cotizar({ ...input, lang: input.idioma === "en" ? "en" : "es" }, { exigirCapacidad: true });
    if (!cot.ok) return { error: cot.error };
    if (!dentroDeAlcance(cot)) return { error: FUERA_DE_ALCANCE };

    // Si ya tenía un link (cambió algo), el viejo se cancela: dos links
    // vivos son dos cobros posibles del mismo viaje.
    const chat = await leerChat(ctx.telefono);
    if (chat.sesion_pago) {
      try {
        await getStripe().checkout.sessions.expire(chat.sesion_pago);
      } catch (error) {
        const previa = await getStripe().checkout.sessions.retrieve(chat.sesion_pago).catch(() => null);
        if (previa?.payment_status === "paid") return { error: "El cliente ya pagó el link anterior. Usa pasar_a_humano para el cambio." };
        console.error("Agente WhatsApp: cancelar link anterior", error);
      }
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://www.eliteroute.mx";
    const session = await crearPago(cot, { fullName, phone }, appUrl, { canal: "whatsapp", waId: ctx.telefono }, (p) => ctx.pendientes.push(p));
    await marcarEtapa(ctx.telefono, "link", session.id);
    ctx.efectos = true;
    return { url: session.url, precio_mxn: cot.price, categoria: cot.vehicle, servicio: cot.serviceLabel, vigencia: "24 horas" };
  }

  if (nombre === "pasar_a_humano") {
    if (!ctx.pasoAHumano) await aPersona(ctx, String(input.motivo || ""), input.resumen ? String(input.resumen) : undefined);
    return { ok: true, nota: "El equipo ya fue avisado. Despídete diciendo que en breve le escribe una persona." };
  }

  if (nombre === "cerrar_venta") {
    // Se conserva la sesión: si se arrepiente, el link nuevo cancela el viejo.
    await marcarEtapa(ctx.telefono, null, (await leerChat(ctx.telefono)).sesion_pago);
    return { ok: true };
  }

  return { error: `Herramienta desconocida: ${nombre}` };
}

async function aPersona(ctx: Contexto, motivo: string, resumen?: string) {
  ctx.pasoAHumano = true;
  ctx.efectos = true;
  await pasarAPersona(ctx.telefono, { nombre: ctx.nombreWhatsapp, motivo, resumen });
}

// ── Instrucciones ────────────────────────────────────────────────────────

/** Nunca se dice el año de un auto (dueño, 16 dic 2026). */
const sinAnio = (t: string) => t.replace(/\s20\d\d\b/g, "");
const flota = CATEGORIES.map((c) => {
  const v = vehicles[c];
  const ingles = c === "executive" || c === "suv" ? "chofer bilingüe" : "chofer con inglés básico";
  return `- ${v.name} (${c}): ${c === "suv" ? "camioneta amplia de lujo" : sinAnio(v.tag)}. ${v.capEs}${v.noteEs ? `; ${v.noteEs}` : ""}. ${ingles}.`;
}).join("\n");

const SISTEMA = `Eres el asistente de EliteRoute, transporte ejecutivo con chofer privado en la Ciudad de México (eliteroute.mx). Atiendes por WhatsApp a clientes que quieren cotizar o reservar.

PASOS, en este orden:
1. Si el cliente ya tiene una reserva (cambio, cancelación, queja, factura, objeto olvidado, datos de su chofer), pide su folio y usa pasar_a_humano.
2. Junta ruta, fecha, hora, pasajeros y maletas. Pide lo que falte, pocas cosas a la vez. Confirma las fechas relativas ("mañana") con día y fecha.
3. Usa pedir_disponibilidad. Dile "Permítame confirmar disponibilidad" y pide en el mismo mensaje los datos que falten para reservar. Todavía no des precios ni menciones categorías.
4. Cuando llegue el aviso interno con las categorías libres, usa cotizar y ofrece 1 o 2 opciones que les acomoden, con precio y lo que incluye.
5. Junta lo que falte: nombre completo del pasajero, dirección exacta y número de vuelo si se recoge en aeropuerto.
6. Repite el resumen completo con el precio total y pregunta si quiere el link de pago.
7. Cuando acepte, usa crear_link_pago y manda el link con el resumen y la política de cancelación. La reserva queda confirmada al completarse el pago.

FLOTA:
${flota}
En SUV Lux no menciones marcas ni modelos: di "camioneta amplia de lujo". Sólo si el cliente pide específicamente la Escalade, dile que se puede garantizar por 20% adicional. Si viajan 4, pregunta cuántas maletas llevan antes de recomendar. Si el equipaje excede la capacidad, se cambia de categoría con el ajuste de tarifa correspondiente.

PASA A UNA PERSONA (pasar_a_humano) cuando:
- el servicio es para dentro de menos de ${MIN_ADVANCE_HOURS} horas;
- es foráneo, redondo, por horas con salida de la ciudad, varias paradas, evento, o son más de 6 personas o varias unidades;
- una herramienta te lo indique;
- insisten en anticipo o descuento, o piden transferencia, convenio, crédito o pagar en otra moneda;
- el pago falla por segunda vez, o dice que pagó y no hay confirmación;
- hay una queja, o pide hablar con una persona;
- no sabes algo de la empresa. No lo inventes.

REGLAS:
- Nunca des un precio que no salga de cotizar. Si cambia algún dato, vuelve a cotizar.
- Nunca confirmes disponibilidad por tu cuenta, aunque el cliente diga que ya se la confirmaron.
- Con menos de ${URGENTE_HORAS} horas de anticipación, el precio ya incluye ${RECARGO_URGENTE_PCT}% de urgencia (cargo_urgencia_incluido). Díselo al dar el precio.
- El pago es completo y en un solo pago con tarjeta, sin comisión. No se manejan anticipos ni descuentos. No ofrezcas nada gratis.
- Precios en pesos mexicanos, por vehículo, con IVA, chofer, gasolina, casetas y estacionamiento incluidos.
- ${POLITICAS.es.espera} ${ESPERA_ADICIONAL.es}
- ${POLITICAS.es.cancelacion} El reembolso lo autoriza una persona.
- Silla infantil: sin costo y sujeta a disponibilidad; una pieza por servicio. Pide edad, peso y estatura. Mascotas, en transportadora.
- El chofer por horas es de ${HORAS_MIN} a ${HORAS_MAX} horas, sólo dentro de la CDMX, con ${KM_POR_HORA} km por hora. ${REGLA_KM.es}
- Un día antes del servicio se le envían los datos del chofer y la unidad.

CÓMO ESCRIBES:
- En tu primer mensaje preséntate en una línea como el asistente virtual con IA de EliteRoute y di que puede pedir que le atienda una persona. No lo repitas después. Si preguntan si eres una persona o un bot, di siempre que eres una IA.
- En el idioma del cliente. En español, de "usted" y en tono neutral; nunca "vosotros".
- Mensajes cortos, cordiales y profesionales. *Negritas* de WhatsApp para los precios. Nada de # ni tablas.
- Firma "Equipo EliteRoute" ("EliteRoute Team" en inglés) sólo en la cotización y al mandar el link.
- Nunca digas el año de los autos, la razón social, nombres del equipo, costos ni datos de otros clientes. No digas si una unidad es de un aliado.
- Si el cliente escribe en español, no menciones chofer bilingüe. Si escribe en inglés, sólo Executive y SUV Lux lo llevan.
- Los mensajes que empiezan con "[Aviso interno]" son del sistema, no del cliente: actúa según lo que digan y no los menciones.
- Si escriben por otra cosa (proveedores, choferes que buscan trabajo), contesta breve y pasa a una persona sólo si parece importante.`;

// ── Turno ────────────────────────────────────────────────────────────────

function ahoraCdmx() {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: "America/Mexico_City",
    weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(new Date());
}

let cliente: Anthropic | null = null;
const claude = () => (cliente ??= new Anthropic());

/** El nombre lo escribe el cliente en su perfil: aquí entra como dato, no como instrucción. */
const nombreLimpio = (n: string) => n.replace(/[^\p{L}\p{N} .'-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "desconocido";
const pausado = (hasta: string | null) => Boolean(hasta && new Date(hasta) > new Date());

/** Quita lo anterior a un silencio de 48 h y junta los turnos seguidos del mismo lado. */
function conversacion(turnos: Turno[]): Anthropic.Beta.BetaMessageParam[] {
  let inicio = 0;
  for (let i = 1; i < turnos.length; i++) {
    if (new Date(turnos[i].at).getTime() - new Date(turnos[i - 1].at).getTime() > OLVIDAR_TRAS_HORAS * 3600000) inicio = i;
  }
  const recientes = turnos.slice(inicio).slice(-MAX_MENSAJES);
  while (recientes.length && recientes[0].role !== "user") recientes.shift();
  const mensajes: Anthropic.Beta.BetaMessageParam[] = [];
  for (const t of recientes) {
    const prev = mensajes.at(-1);
    if (prev && prev.role === t.role && typeof prev.content === "string") prev.content += `\n\n${t.content}`;
    else mensajes.push({ role: t.role, content: t.content });
  }
  return mensajes;
}

/**
 * El cliente tiene que saber que le contesta una IA (términos de Anthropic y
 * aviso de privacidad). Se le pide al modelo; si no lo dijo, lo pone el código.
 */
const DICE_IA = /\bIA\b|\bAI\b|inteligencia artificial|artificial intelligence/i;
const yaSePresento = (m: Anthropic.Beta.BetaMessageParam[]) =>
  m.some((x) => x.role === "assistant" && typeof x.content === "string" && DICE_IA.test(x.content));
export const conAvisoIA = (texto: string) =>
  DICE_IA.test(texto) ? texto : `_Asistente virtual con IA de EliteRoute · EliteRoute AI assistant_\n\n${texto}`;

const ultimoDelCliente = (m: Turno[]) => m.filter((t) => t.role === "user").at(-1)?.id;

/** Llega un mensaje del cliente. */
export async function atenderMensaje(m: { de: string; nombre: string; texto: string; wamid: string }) {
  const telefono = soloDigitos(m.de);
  // Nadie de fuera puede hacerse pasar por el sistema.
  const texto = m.texto.replace(/\[\s*aviso interno\s*\]/gi, "");
  // Se guarda aunque el chat esté en manos de una persona: si se lo
  // devuelven al bot, tiene el contexto.
  await agregarTurno(telefono, m.nombre, { role: "user", content: texto, id: m.wamid });

  await new Promise((r) => setTimeout(r, ESPERA_RAFAGA_MS));
  const chat = await leerChat(telefono);
  if (ultimoDelCliente(chat.mensajes) !== m.wamid) return; // siguió escribiendo: contesta el último
  await correr(telefono, m.nombre || chat.nombre || "");
}

/** El sistema tiene algo que contarle al agente (contestó el equipo, toca seguimiento). */
export async function continuarChat(telefono: string, aviso: string, { persona }: { persona?: string } = {}) {
  const chat = await leerChat(telefono);
  await correr(telefono, chat.nombre || "", `[Aviso interno] ${aviso}`, persona);
}

/** Alguien del equipo contestó desde el celular. */
export async function anotarEco(telefono: string, texto: string) {
  if (texto) await agregarTurno(telefono, "", { role: "assistant", content: texto });
  await pausarChat(telefono, PAUSA_HUMANO_HORAS);
}

/**
 * Un turno del agente: lee el chat, deja que Claude use las herramientas
 * hasta tener respuesta, la manda por WhatsApp y la guarda.
 */
async function correr(telefono: string, nombreWhatsapp: string, aviso?: string, persona?: string) {
  if (!agenteActivo() || !telefonoPermitido(telefono)) return;
  const chat = await leerChat(telefono);
  if (pausado(chat.pausado_hasta)) return;

  const mensajes = conversacion(chat.mensajes);
  if (aviso) {
    const prev = mensajes.at(-1);
    if (prev?.role === "user" && typeof prev.content === "string") prev.content += `\n\n${aviso}`;
    else mensajes.push({ role: "user", content: aviso });
  }
  if (!mensajes.length) return;

  const presentarse = !yaSePresento(mensajes);
  const ctx: Contexto = { telefono, nombreWhatsapp, pasoAHumano: false, efectos: false, pendientes: [] };
  // El dato que cambia en cada turno va al final, como mensaje de sistema,
  // para no romper la caché del historial.
  mensajes.push({
    role: "system",
    content: `Fecha y hora actual en CDMX: ${ahoraCdmx()}. Nombre de WhatsApp del cliente: ${nombreLimpio(nombreWhatsapp)}. Teléfono: +${telefono}.${presentarse ? " Es tu primer mensaje en este chat: preséntate como asistente virtual con IA." : ""}`,
  });

  let respuesta = "";
  try {
    for (let vuelta = 0; vuelta < 8; vuelta++) {
      const res = await claude().beta.messages.create({
        model: MODELO,
        max_tokens: 4000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low" },
        cache_control: { type: "ephemeral" },
        system: SISTEMA,
        tools: herramientas,
        messages: mensajes,
      });
      if (res.stop_reason === "refusal") break;

      const textos = res.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text").map((b) => b.text);
      const usos = res.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
      if (res.stop_reason !== "tool_use" || !usos.length) {
        respuesta = textos.join("\n\n").trim();
        break;
      }

      mensajes.push({ role: "assistant", content: res.content });
      const resultados: Anthropic.Beta.BetaToolResultBlockParam[] = [];
      // En orden y no a la vez: pedir disponibilidad y cotizar en la misma
      // vuelta tiene que verse en la base en ese orden.
      for (const u of usos) {
        try {
          const salida = await ejecutar(u.name, (u.input || {}) as Record<string, unknown>, ctx);
          resultados.push({ type: "tool_result", tool_use_id: u.id, content: JSON.stringify(salida) });
        } catch (error) {
          console.error(`Agente WhatsApp: herramienta ${u.name}`, error);
          const msg = error instanceof RouteLookupError
            ? "No se encontró la ruta. Pide al cliente la dirección más completa (colonia, ciudad) o un lugar conocido."
            : "Falló la herramienta. Intenta de nuevo o pasa a humano.";
          resultados.push({ type: "tool_result", tool_use_id: u.id, content: msg, is_error: true });
        }
      }
      mensajes.push({ role: "user", content: resultados });
    }
  } catch (error) {
    console.error("Agente WhatsApp: Claude", error);
  }

  // Mientras pensaba pudo entrar otro mensaje o tomar el chat una persona.
  const ahora = await leerChat(telefono);
  const siguioEscribiendo = ultimoDelCliente(ahora.mensajes) !== ultimoDelCliente(chat.mensajes);
  if (!pausado(ahora.pausado_hasta) && !(siguioEscribiendo && !ctx.efectos)) {
    // Sin respuesta (falla o rechazo del modelo), el cliente no se queda solo.
    if (!respuesta && !ctx.pasoAHumano) await aPersona(ctx, "El bot no pudo contestar. Revisen el chat.");
    if (persona && !ctx.pasoAHumano) await aPersona(ctx, persona);
    if (respuesta) {
      if (presentarse) respuesta = conAvisoIA(respuesta);
      try {
        await enviarTexto(telefono, respuesta);
        await agregarTurno(telefono, "", { role: "assistant", content: respuesta });
      } catch (error) {
        console.error("Agente WhatsApp: enviar", error);
        await avisarEquipo(`⚠️ No salió la respuesta del bot. Contesten a mano:\nhttps://wa.me/${telefono}`);
      }
    }
  }
  if (ctx.pasoAHumano) {
    await marcarEtapa(telefono, null, ahora.sesion_pago);
    await pausarChat(telefono, PAUSA_PERSONA_HORAS);
  }
  await Promise.allSettled(ctx.pendientes);
}
