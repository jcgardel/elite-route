/**
 * Los límites del servicio por horas, en un solo sitio.
 *
 * POR QUÉ EXISTE ESTE ARCHIVO. Hasta el 1 de octubre de 2026 el "20" de los
 * kilómetros incluidos estaba escrito a mano en nueve archivos: las dos
 * páginas por horas, la de Teotihuacán, la de tarifas, el cotizador, las dos
 * rutas que generan el JSON-LD, la API de checkout y los metadatos de SEO.
 * Subirlo a 25 obligaba a tocarlos todos y a confiar en no olvidarse de uno
 * —y olvidarse de uno significa que la página promete una cosa y el cotizador
 * cobra otra—. Ahora el número vive aquí y lo demás lo importa.
 *
 * SIN `server-only` A PROPÓSITO: el cotizador es un componente de cliente y
 * necesita estos valores para avisar antes de cobrar. Son dos números y una
 * lista de zonas, no el tarifario: no hay nada que proteger.
 */

import type { Category } from "@/lib/vehicles";

/**
 * Kilómetros incluidos por cada hora contratada.
 *
 * Subió de 20 a 25 el 1 de octubre de 2026. El número no es arbitrario: es el
 * techo que deja el servicio por horas cómodo en ciudad sin convertirlo en
 * una puerta trasera para los viajes foráneos.
 *
 * Un día completo urbano de verdad son unos 150 km en diez horas —15 km/h
 * reales, por el tráfico—, así que a 25 nadie se acerca al límite. En cambio,
 * para que un viaje redondo foráneo "cupiera" harían falta 27 km/h a
 * Cuernavaca, 31 a Valle de Bravo, 34 a Puebla, 44 a Querétaro y 49 a San
 * Miguel. Veinticinco se queda justo por debajo del primero.
 *
 * Eso importa porque por horas sale SIEMPRE más barato que el traslado: un
 * San Miguel ida y vuelta en High SUV son $25,016 en traslados contra $12,528
 * en doce horas. La mitad. El límite de kilómetros es lo que lo sostiene.
 */
export const KM_POR_HORA = 25;

/** El día completo. Lo fija también `calculatePrice` para el precio. */
export const HORAS_DIA_COMPLETO = 10;

/** Kilómetros incluidos en un bloque de N horas. */
export function kmIncluidos(horas: number) {
  return horas * KM_POR_HORA;
}

/**
 * DÓNDE APLICA EL SERVICIO POR HORAS: sólo Ciudad de México (desde el 17 oct
 * 2026; antes incluía AIFA y Toluca). **No aplica fuera de la ciudad**: AIFA,
 * Toluca y foráneos son cotización especial. Ver `RADIO_POR_HORAS_KM`.
 *
 * Es una regla de negocio, no una validación técnica: nadie puede impedir que
 * un pasajero le pida al chofer que salga a carretera. Lo que la sostiene en
 * la práctica es `KM_POR_HORA`, que hace que esos viajes no quepan. Por eso
 * las dos cosas viven juntas en este archivo: si alguien sube el kilometraje
 * sin leer esto, abre la puerta que esta regla quiere cerrar.
 */
export const ZONA_POR_HORAS = {
  es: "la Ciudad de México",
  en: "Mexico City",
} as const;

/**
 * DESDE EL 17 OCT 2026 EL SERVICIO POR HORAS ES SÓLO CDMX, decisión del
 * dueño. AIFA, Toluca y cualquier salida de la ciudad son cotización
 * especial.
 *
 * POR QUÉ SE VALIDA POR DISTANCIA. Hasta esa fecha el checkout medía la
 * distancia del origen al mismo origen —0 km— y el tope de `KM_POR_HORA`
 * nunca se aplicaba: cuatro horas de Executive ($2,784) alcanzaban para ir a
 * Cuernavaca, cuyo sencillo cuesta $4,126. Ahora la recogida se mide contra
 * un punto fijo de la ciudad, el Ángel —el mismo que usa `LEGS.aifa`—, y no
 * puede pasar de 40 km, el umbral que `detectZone` usa para "cdmx". AIFA
 * (~54 km) y Toluca (~56 km) quedan fuera solos.
 */
export const CENTRO_CDMX = "Ángel de la Independencia, Paseo de la Reforma, Ciudad de México";
export const RADIO_POR_HORAS_KM = 40;

export function dentroDeZonaPorHoras(kmAlCentro: number) {
  return kmAlCentro <= RADIO_POR_HORAS_KM;
}

/**
 * Las tablas publicadas usan la tarifa base (calculatePrice sin fecha). El
 * checkout aplica precioConEvento según la fecha —temporada o evento—, así
 * que en esas fechas lo cobrado sube. Esta nota acompaña a cada tabla para
 * que el precio publicado no se lea como definitivo (auditoría 16 nov 2026).
 */
export const NOTA_TEMPORADA = {
  es: "Tarifas base. En fechas de alta demanda (temporada o eventos) puede aplicar un ajuste: el cotizador te muestra el precio final de tu fecha antes de pagar.",
  en: "Base rates. On high-demand dates (season or events) an adjustment may apply: the quote form shows the final price for your date before you pay.",
} as const;

/**
 * HORA ADICIONAL DEL SERVICIO POR HORAS, con IVA (auditoría tarifaria del
 * 4 dic 2026, aprobada por el dueño). Es lo que cuesta ampliar la
 * disposición sobre la marcha —por tiempo o porque el recorrido necesita
 * más kilómetros, ver `REGLA_KM`— y se cobra con liga de pago al cierre.
 * Va un poco arriba de la hora del bloque: el bloque se planea, la hora
 * adicional no.
 */
export const HORA_ADICIONAL_CON_IVA: Record<Category, number> = {
  sedan: 480,
  executive: 700,
  minivan: 680,
  suv: 1250,
};

const mxn = (n: number) => `$${n.toLocaleString("en-US")}`;

/**
 * PASARSE DE KILÓMETROS (2 dic 2026, el dueño): no hay tarifa por km extra.
 * Se ajusta la disposición: el cliente amplía las horas contratadas.
 */
export const REGLA_KM = {
  es: `No hay tarifa por kilómetro extra: si tu recorrido necesita más, se amplía la disposición (cada hora adicional incluye ${KM_POR_HORA} km). Hora adicional: Sedan Lite ${mxn(HORA_ADICIONAL_CON_IVA.sedan)}, Executive ${mxn(HORA_ADICIONAL_CON_IVA.executive)}, SUV Urban ${mxn(HORA_ADICIONAL_CON_IVA.minivan)} y SUV Lux ${mxn(HORA_ADICIONAL_CON_IVA.suv)}, IVA incluido.`,
  en: `There is no extra-kilometre rate: if your route needs more, the booking is extended (each additional hour includes ${KM_POR_HORA} km). Additional hour: Sedan Lite ${mxn(HORA_ADICIONAL_CON_IVA.sedan)}, Executive ${mxn(HORA_ADICIONAL_CON_IVA.executive)}, SUV Urban ${mxn(HORA_ADICIONAL_CON_IVA.minivan)} and SUV Lux ${mxn(HORA_ADICIONAL_CON_IVA.suv)} MXN, VAT included.`,
} as const;

/**
 * REDONDEO COMERCIAL del precio que ve el cliente, con IVA (auditoría
 * tarifaria del 4 dic 2026, aprobada por el dueño).
 *
 * - Hasta $100 por encima de un millar, se baja a "…950" si eso cuesta 5 %
 *   o menos: $2,050 → $1,950, $5,000 → $4,950, $10,050 → $9,950.
 * - Si no, al múltiplo de $50 más cercano ($2,073 → $2,050); un millar
 *   exacto baja $50. Debajo de $1,000, a $10 ($936 → $940, $996 → $990).
 * - Nunca termina en 99, y nunca baja más de 5 %.
 *
 * Vive aquí, y no en el tarifario, porque el cotizador del navegador aplica
 * los mismos recargos (evento, Escalade, urgencia) y tiene que redondear
 * igual que el cobro. La regla no revela ninguna tarifa.
 */
export function redondeoComercial(precio: number): number {
  if (!(precio > 0)) return precio;
  // Debajo de $1,000, a $10 con tope en $990: redondear $996 a $1,000 lo
  // pasaría del umbral, y bajarlo a $950 sería un descuento innecesario.
  if (precio < 1000) return Math.min(Math.round(precio / 10) * 10, 990);
  const millar = Math.floor(precio / 1000) * 1000;
  if (precio > millar && precio <= millar + 100 && (precio - (millar - 50)) / precio <= 0.05) return millar - 50;
  const r = Math.round(precio / 50) * 50;
  // Un millar exacto baja a "…950"; el de $1,000 a $990, que es lo que ya
  // dan los precios de justo debajo (si no, uno más caro cobraría menos).
  if (r % 1000 !== 0) return r;
  const bajo = r === 1000 ? 990 : r - 50;
  return precio - bajo <= precio * 0.05 ? bajo : r;
}

/** La leyenda que la página tiene que hacer notar. */
export const LEYENDA_POR_HORAS = {
  es: "El servicio por horas aplica sólo dentro de la Ciudad de México. Si necesitas salir de la CDMX (AIFA, Toluca o foráneos), solicita una cotización especial.",
  en: "Hourly service applies only within Mexico City. If you need to leave the city (AIFA, Toluca or out of town), ask us for a special quote.",
} as const;

/**
 * EL VIAJE REDONDO FORÁNEO. Lo que el cliente necesita saber, y por eso vive
 * en este archivo y no en el tarifario: son dos hechos que se le dicen con
 * todas sus letras en el cotizador, no coeficientes que haya que proteger.
 *
 * Qué es: ir, pasar el día y volver con el mismo chofer, que espera. Se
 * ofrece en rutas de más de 70 km cuyo destino no sea un aeropuerto. Las dos
 * condiciones hacen falta y ninguna sobra: ver `admiteRedondo` más abajo, que
 * explica con números medidos por qué el kilometraje solo no alcanza.
 *
 * Las dos cifras las fijó el dueño el 2 de octubre de 2026, y la segunda no
 * es decorativa. La hora extra se cobra a la mitad de la tarifa por hora, y
 * sobre una base de 1.5× el traslado sencillo eso acaba superando el precio
 * de dos traslados sueltos si se acumulan suficientes horas. Se midieron las
 * veinte combinaciones de ruta y categoría: con tope de 8 sólo cruzan tres,
 * todas en Cuernavaca y sólo al llegar a la hora 8, por $15, $178 y $191. Sin
 * tope, a 12 horas el peor caso se iba a $1,757 por encima. El tope es lo que
 * mantiene honesta la oferta.
 */
export const REDONDO_HORAS_CORTESIA = 2;
export const REDONDO_HORAS_MAX = 8;

/**
 * DESDE CUÁNTOS KILÓMETROS SE OFRECE EL VIAJE REDONDO.
 *
 * Bajó de 90 a 70 el 3 de octubre de 2026, y el 90 desapareció por una razón
 * medida, no por gusto. La primera versión preguntaba a `detectZone`, que
 * separa "foraneo" a partir de 90 km. Pero esa frontera mira los kilómetros
 * ENTRE EL PUNTO DE RECOGIDA Y EL DESTINO, y eso hace que el mismo destino se
 * comporte distinto según dónde se hospede el cliente. Medido en producción
 * contra la API real:
 *
 *     Tepoztlán   75.7 km desde el sur · 83.0 centro · 90.6 Polanco
 *     Cuernavaca  79.7 km desde el sur · 87.1 centro · 94.7 Polanco
 *
 * Con 90, un cliente en Coyoacán no podía reservar un redondo a Cuernavaca.
 *
 * Y NO SE PUEDE ARREGLAR SÓLO BAJANDO EL NÚMERO. El foráneo legítimo más corto
 * son 75.7 km (Tepoztlán desde el sur) y el aeropuerto más lejano que NO debe
 * venderse como redondo son los 80 km del AICM a Toluca. Se solapan: ningún
 * umbral separa esos dos casos. Por eso la condición lleva ahora una segunda
 * parte, que es la que de verdad excluye Toluca y el AIFA —que sean
 * aeropuertos— y deja al número sólo el trabajo de descartar un traslado corto.
 *
 * Lo que se acepta a cambio: un traslado larguísimo dentro de la ciudad podría
 * ofrecer redondo. No hace daño —es 1.5× con dos horas de espera, mejor trato
 * que dos traslados sueltos— y es mucho más raro que el caso que esto arregla.
 */
export const REDONDO_KM_MINIMO = 70;

/**
 * Si una ruta admite viaje redondo.
 *
 * `destinoEsAeropuerto` lo calcula quien llama, porque cada sitio tiene una
 * señal distinta: el servidor mira el texto de la dirección con
 * `isAirportAddress`, y la interfaz sabe además lo que Google confirmó como
 * terminal. Las dos se suman con OR y nunca se restan, igual que el recargo de
 * aeropuerto: marcar de más sólo QUITA el redondo, así que mentir aquí no
 * abarata nada.
 */
export function admiteRedondo(km: number, destinoEsAeropuerto: boolean) {
  return km > REDONDO_KM_MINIMO && !destinoEsAeropuerto;
}

/**
 * FECHAS BLOQUEADAS POR CATEGORÍA. Días en que una categoría no se vende en
 * línea, decisión del dueño. Se compara contra la fecha de inicio del
 * servicio (AAAA-MM-DD, hora de CDMX). Se valida en el cotizador y en
 * /api/checkout, que es el que de verdad impide el cobro.
 *
 * 20 oct 2026: SUV Lux bloqueada el fin de semana del GP de México
 * (30 oct – 1 nov 2026); esos servicios se cotizan aparte.
 * 26 oct 2026: se agrega el jueves 29 oct.
 * 20 nov 2026: se agrega el domingo 22 nov (partido NFL, flota SUV Lux llena).
 */
export const FECHAS_BLOQUEADAS: Partial<Record<Category, readonly string[]>> = {
  suv: ["2026-10-29", "2026-10-30", "2026-10-31", "2026-11-01", "2026-11-22"],
};

export function categoriaBloqueada(cat: Category, fecha: string) {
  return FECHAS_BLOQUEADAS[cat]?.includes(fecha) ?? false;
}

/**
 * FECHAS ESPECIALES DE SUV LUX, decisión del dueño el 1 dic 2026. Él valida
 * la lista cada mes. En estas fechas, y SÓLO en SUV Lux:
 *
 * - Desde el 7 dic 2026 SÍ se bloquean horarios, como cualquier otro día:
 *   sólo hay dos unidades y ya no se vende una tercera contando con terceros.
 * - Por horas, mínimo HORAS_MIN_ESPECIAL_SUV horas, para que valga la pena
 *   si hay que pagarle a un tercero.
 * - Traslados +25 % sobre la tarifa normal, en toda la ciudad: sencillos y,
 *   desde el 1 dic 2026 también, viaje redondo. El por horas no lleva
 *   recargo (ya lleva el mínimo).
 *
 * Cuenta también la madrugada del día siguiente (recogida antes de las
 * 05:00), que es cuando sale la gente de un concierto.
 *
 * Diciembre 2026: conciertos de Bruno Mars (Estadio GNP).
 */
export const FECHAS_ESPECIALES_SUV: readonly string[] = [
  "2026-12-03", "2026-12-04", "2026-12-07", "2026-12-08", "2026-12-11",
];
export const RECARGO_ESPECIAL_SUV = 0.25;
export const HORAS_MIN_ESPECIAL_SUV = 10;

/** Si la fecha (y la hora, para la madrugada) cae en fecha especial de SUV Lux. */
export function esFechaEspecialSuv(fecha: string, hora?: string) {
  if (FECHAS_ESPECIALES_SUV.includes(fecha)) return true;
  if (!hora || hora >= "05:00") return false;
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return FECHAS_ESPECIALES_SUV.includes(d.toISOString().slice(0, 10));
}

/**
 * El +25 % de SUV Lux en fecha especial. Sólo traslados (`traslado`: sencillo
 * o redondo; no por horas ni por día). Se aplica en el cotizador y en el cobro.
 */
export function precioEspecialSuv(precio: number, cat: Category, fecha: string, traslado: boolean, hora?: string) {
  if (cat !== "suv" || !traslado || !esFechaEspecialSuv(fecha, hora)) return precio;
  return redondeoComercial(precio * (1 + RECARGO_ESPECIAL_SUV));
}

/**
 * TARIFA DE EVENTO, decisión del dueño el 26 oct 2026 por el GP de México
 * (29 oct – 1 nov 2026). Multiplica el precio final con IVA según la fecha
 * de inicio del servicio: Sedan Lite +100 %, Executive y SUV Urban +80 %
 * (SUV Lux está bloqueada esos días). Por horas, mínimo de 8 horas.
 * Se aplica en el cotizador y en /api/checkout, que es el que cobra.
 */
/*
 * 10 nov 2026: partido de la NFL en el Estadio Banorte, sábado 22 nov 2026.
 * +20 % en todas las categorías, encima de la tarifa del día (incluida la
 * hora de temporada); el mínimo por horas no cambia.
 */
/*
 * 24 nov 2026: conciertos de Bruno Mars en el Estadio GNP Seguros (3, 4, 7,
 * 8 y 11 dic 2026, 21:00). +25 % en todas las categorías, pero SÓLO si la
 * recogida es en el GNP o sus alrededores (`origenes`); el resto de la ciudad
 * paga normal. Como la salida del concierto cae pasada la medianoche, también
 * aplica a recogidas del día siguiente antes de las 05:00 (`madrugada`).
 */
const ZONA_GNP = [
  "gnp", "foro sol", "autodromo", "hermanos rodriguez", "palacio de los deportes",
  "granjas mexico", "ciudad deportiva", "magdalena mixhuca", "magdalena mixiuhca",
  "velodromo", "08400", "15860",
];

export const TARIFAS_EVENTO: ReadonlyArray<{
  fechas: readonly string[];
  factor: Partial<Record<Category, number>>;
  horasMin?: number;
  /** En el GP el evento sustituye a la hora de temporada en vez de sumarse. */
  reemplazaTemporada?: boolean;
  /** Si existe, el evento sólo aplica cuando la recogida contiene alguno de estos textos. */
  origenes?: readonly string[];
  /** También aplica al día siguiente con recogida antes de las 05:00. */
  madrugada?: boolean;
}> = [
  {
    fechas: ["2026-10-29", "2026-10-30", "2026-10-31", "2026-11-01"],
    factor: { sedan: 2, executive: 1.8, minivan: 1.8 },
    horasMin: 8,
    reemplazaTemporada: true,
  },
  {
    fechas: ["2026-11-22"],
    factor: { sedan: 1.2, executive: 1.2, minivan: 1.2, suv: 1.2 },
  },
  // 1 dic 2026: SUV Lux sale de aquí; en estas fechas va por la regla de
  // FECHAS_ESPECIALES_SUV (+25 % en toda la ciudad), para no cobrarlo doble.
  {
    fechas: ["2026-12-03", "2026-12-04", "2026-12-07", "2026-12-08", "2026-12-11"],
    factor: { sedan: 1.25, executive: 1.25, minivan: 1.25 },
    origenes: ZONA_GNP,
    madrugada: true,
  },
  // 18 dic 2026: Navidad y Año Nuevo, +20 % en todas las categorías y en toda
  // la ciudad. Cuenta también la madrugada siguiente (antes de las 05:00).
  {
    fechas: ["2026-12-25", "2026-12-31"],
    factor: { sedan: 1.2, executive: 1.2, minivan: 1.2, suv: 1.2 },
    madrugada: true,
  },
  // 26 dic 2026: tarifa dinámica del dom 27 dic, decisión del dueño. Sólo hay
  // tres SUV Urban y ese día quedan casi todas tomadas: +10 % encima de la
  // temporada de fin de año, por fecha del servicio y en toda la ciudad.
  {
    fechas: ["2026-12-27"],
    factor: { minivan: 1.1 },
  },
];

function normalizar(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function diaAnterior(fecha: string) {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Evento que aplica a la fecha. Los eventos con `origenes` sólo cuentan si se
 * pasa la recogida y coincide; sin recogida (p. ej. horasMinimas) se ignoran.
 */
function eventoDe(fecha: string, origen?: string, hora?: string) {
  const o = origen ? normalizar(origen) : "";
  return TARIFAS_EVENTO.find((e) => {
    if (e.origenes && !(o && e.origenes.some((k) => o.includes(k)))) return false;
    if (e.fechas.includes(fecha)) return true;
    return !!(e.madrugada && hora && hora < "05:00" && e.fechas.includes(diaAnterior(fecha)));
  });
}

export function esFechaEvento(fecha: string, origen?: string, hora?: string) {
  return !!eventoDe(fecha, origen, hora);
}

export function factorEvento(cat: Category, fecha: string, origen?: string, hora?: string) {
  return eventoDe(fecha, origen, hora)?.factor[cat] ?? 1;
}

/**
 * TARIFA POR HORA DE TEMPORADA, con IVA, decisión del dueño el 29 oct 2026:
 * Sedan Lite a $556 la hora en noviembre de 2026 (antes $464). Se compara
 * contra la fecha de inicio del servicio y mueve por horas y por día (10 h).
 * No se suma a la tarifa de evento: en una fecha de evento manda el evento.
 */
export const HORA_TEMPORADA: ReadonlyArray<{
  desde: string; hasta: string; precios: Partial<Record<Category, number>>;
}> = [
  { desde: "2026-11-01", hasta: "2026-11-30", precios: { sedan: 556 } },
];

export function precioHoraTemporada(cat: Category, fecha: string) {
  if (!fecha || eventoDe(fecha)?.reemplazaTemporada) return null;
  const t = HORA_TEMPORADA.find((x) => fecha >= x.desde && fecha <= x.hasta);
  return t?.precios[cat] ?? null;
}

/**
 * TEMPORADA DE FIN DE AÑO, por fecha del servicio, ambos extremos inclusive.
 * Decisión del dueño del 21 dic 2026 (reemplaza la del 19 dic, no se suma):
 * - SUV Lux y Sedan Lite: +15 % en todos sus servicios, hasta el 15 ene 2027.
 * - SUV Urban: +5 % en local y +12 % en foráneos, hasta el 15 ene 2027.
 * - Executive: sin cambio, +10 % sólo en foráneos hasta el 1 ene 2027.
 * Foráneo = traslado de más de 90 km (el mismo corte que `detectZone`).
 * Se multiplica con la tarifa de evento (25 y 31 dic quedan +20 % encima).
 */
const FORANEO_KM = 90;
export const TEMPORADA_FIN_ANO: Record<
  Category, { desde: string; hasta: string; local: number; foraneo: number }
> = {
  suv: { desde: "2026-12-21", hasta: "2027-01-15", local: 1.15, foraneo: 1.15 },
  sedan: { desde: "2026-12-21", hasta: "2027-01-15", local: 1.15, foraneo: 1.15 },
  minivan: { desde: "2026-12-21", hasta: "2027-01-15", local: 1.05, foraneo: 1.12 },
  executive: { desde: "2026-12-19", hasta: "2027-01-01", local: 1, foraneo: 1.1 },
};

export function factorTemporada(cat: Category, fecha: string, km?: number) {
  const t = TEMPORADA_FIN_ANO[cat];
  if (!t || !fecha || fecha < t.desde || fecha > t.hasta) return 1;
  return (km ?? 0) > FORANEO_KM ? t.foraneo : t.local;
}

/**
 * HORARIOS CON RECARGO DE SUV LUX, decisión del dueño el 20 dic 2026. Son
 * ratos en que las dos SUV Lux propias están ocupadas a la vez: en lugar de
 * bloquear la categoría, se vende con recargo (cubre un partner). Cuenta la
 * hora de INICIO del servicio (hora de CDMX), ambos extremos inclusive.
 * Se aplica en el precio (precioConEvento) y abre la agenda en lib/cotizacion
 * y /api/disponibilidad. La opción "Garantizar Escalade" sigue su propio bloqueo.
 */
export const HORARIOS_RECARGO_SUV: ReadonlyArray<{
  fecha: string; desde: string; hasta: string; factor: number;
}> = [
  // Escalade (ER-0620-4, Torre Latino 18:15) y High Country (ER-0723-3, 20:00).
  { fecha: "2026-12-30", desde: "20:00", hasta: "21:30", factor: 1.2 },
];

function horarioRecargoSuv(cat: Category, fecha: string, hora?: string) {
  if (cat !== "suv" || !hora) return undefined;
  const h = hora.slice(0, 5);
  return HORARIOS_RECARGO_SUV.find((v) => v.fecha === fecha && h >= v.desde && h <= v.hasta);
}

/** Si a esa hora SUV Lux se vende con recargo aunque la agenda diga que está llena. */
export function esHorarioRecargoSuv(cat: Category, fecha: string, hora?: string) {
  return !!horarioRecargoSuv(cat, fecha, hora);
}

/**
 * Precio con la tarifa de evento aplicada (si toca), redondeado a pesos.
 * `horas` va sólo en servicios por horas o por día (10 en día completo): con
 * él se aplica la tarifa por hora de temporada si la fecha la tiene.
 * `km` va sólo en traslados: decide si es foráneo para `factorTemporada`.
 */
export function precioConEvento(
  precio: number, cat: Category, fecha: string, horas?: number, origen?: string, horaServicio?: string,
  km?: number,
) {
  const f = factorEvento(cat, fecha, origen, horaServicio) * factorTemporada(cat, fecha, km)
    * (horarioRecargoSuv(cat, fecha, horaServicio)?.factor ?? 1);
  const hora = horas ? precioHoraTemporada(cat, fecha) : null;
  // Los recargos dejan importes sueltos ($3,312): se redondean como el
  // resto del tarifario. Sin evento ni temporada el precio pasa intacto.
  if (hora && horas) return redondeoComercial(horas * hora * f);
  return f === 1 ? Math.round(precio) : redondeoComercial(precio * f);
}

/**
 * GARANTIZAR ESCALADE 2026, decisión del dueño (7 y 16 nov 2026). SUV Lux
 * tiene dos unidades propias —Suburban High Country y Cadillac Escalade— y se
 * vende por categoría; quien quiera la Escalade segura paga +20 % sobre el
 * precio final de SUV Lux (evento y temporada incluidos). Sin categoría
 * aparte: es una opción dentro de SUV Lux. Lo cobra /api/checkout.
 */
export const ESCALADE_PRIMA = 0.2;

export function precioConEscalade(precio: number, cat: Category, escalade: boolean) {
  return escalade && cat === "suv" ? redondeoComercial(precio * (1 + ESCALADE_PRIMA)) : precio;
}

/**
 * Mínimo del servicio por horas por categoría. SUV Lux estuvo en 5 horas
 * del 8 nov al 4 dic 2026; desde la auditoría tarifaria del 4 dic baja a 3,
 * igual que las demás, con su escala propia en `ESCALA_HORAS_SUV_LUX`
 * (lib/booking.ts). Se deja explícito porque SuvLuxPage lo lee.
 */
export const HORAS_MIN_CATEGORIA: Partial<Record<Category, number>> = { suv: 3 };

/**
 * Mínimo por horas por categoría en fechas puntuales, en toda la ciudad (sin
 * importar la recogida). 29 nov 2026: SUV Lux a 8 horas en las fechas de los
 * conciertos de Bruno Mars. 1 dic 2026: SUV Lux a 10 horas en todas sus
 * fechas especiales (ver FECHAS_ESPECIALES_SUV).
 */
export const HORAS_MIN_FECHA: ReadonlyArray<{ fechas: readonly string[]; horas: Partial<Record<Category, number>> }> = [
  { fechas: FECHAS_ESPECIALES_SUV, horas: { suv: HORAS_MIN_ESPECIAL_SUV } },
];

/** Horas mínimas del servicio por horas para esa fecha y categoría. */
export function horasMinimas(fecha: string, normal: number, cat?: Category) {
  const porFecha = cat ? Math.max(0, ...HORAS_MIN_FECHA.filter((r) => r.fechas.includes(fecha)).map((r) => r.horas[cat] ?? 0)) : 0;
  const base = Math.max(normal, (cat && HORAS_MIN_CATEGORIA[cat]) || 0, porFecha);
  return Math.max(base, eventoDe(fecha)?.horasMin ?? 0);
}

/** Se lee de la dirección que resuelve Google, igual que `enZonaCentro`. */
export function enValleDeBravo(direccion: string): boolean {
  const a = direccion.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const cps = a.match(/\b\d{5}\b/g);
  if (cps) return cps.some((cp) => /^512[0-4]\d$/.test(cp));
  return /(valle de bravo|avandaro)/.test(a) && !/(ciudad de mexico|mexico city|cdmx)/.test(a);
}

/** Igual que `enValleDeBravo`: la dirección que resuelve Google. */
export function enSanMiguelDeAllende(direccion: string): boolean {
  const a = direccion.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const cps = a.match(/\b\d{5}\b/g);
  if (cps) return cps.some((cp) => /^377\d\d$/.test(cp));
  return /san miguel de allende/.test(a) && !/(ciudad de mexico|mexico city|cdmx)/.test(a);
}

/** Ciudad de Puebla y zona conurbada (CP 72xxx), de la dirección que resuelve Google. */
export function enPuebla(direccion: string): boolean {
  const a = direccion.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const cps = a.match(/\b\d{5}\b/g);
  if (cps) return cps.some((cp) => /^72\d{3}$/.test(cp));
  return /\bpuebla\b/.test(a) && !/(ciudad de mexico|mexico city|cdmx)/.test(a);
}

/**
 * SÓLO POR WHATSAPP, decisión del dueño el 27 dic 2026: ningún traslado que
 * vaya o venga de Tepoztlán o Valle de Bravo se paga en línea. La web enseña
 * el precio y manda a WhatsApp; /api/checkout es el que impide el cobro.
 */
export function soloPorWhatsapp(origen: string, destino: string): boolean {
  return [origen, destino].some((direccion) => {
    const a = direccion.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    return enValleDeBravo(direccion) || (/tepoztlan/.test(a) && !/(ciudad de mexico|mexico city|cdmx)/.test(a));
  });
}
