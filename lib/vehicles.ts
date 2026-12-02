/**
 * Lo que el navegador SÍ puede saber: cómo se llama cada vehículo, a cuánta
 * gente lleva y cómo se etiqueta un servicio.
 *
 * Existe por una fuga concreta. `lib/booking.ts` guarda el tarifario —el
 * costo por kilómetro de cada categoría, la tarifa por hora, el mínimo y los
 * descuentos por tramo—, y lo importaban cuatro componentes marcados con
 * "use client". Todo lo que un componente de cliente importa se empaqueta y
 * se descarga en el navegador de cada visitante, así que el tarifario
 * completo viajaba en texto plano dentro del JavaScript del sitio: bastaba
 * abrir las herramientas de desarrollo y buscarlo. Es información interna del
 * negocio.
 *
 * Ahora el tarifario vive sólo en el servidor y aquí se queda lo que la
 * interfaz necesita para pintar: nombres, capacidades y etiquetas. Nada de
 * esto permite reconstruir un precio.
 *
 * La regla para mantenerlo así: si un dato sirve para CALCULAR un precio, va
 * en booking.ts; si sólo sirve para MOSTRARLO, va aquí. Los precios ya
 * calculados no son secretos —están publicados en /tarifas— y pueden cruzar
 * al cliente sin problema; lo que no puede cruzar es la fórmula.
 */

export type Category = "sedan" | "executive" | "minivan" | "suv";
export type Zone = "cdmx" | "semi_foraneo" | "foraneo";
export type ServiceType = "route" | "hour" | "day";

/**
 * El orden INTERNO, de menor a mayor. Lo usan el tarifario, las tablas de
 * precios y la API: no se toca para cambiar cómo se presenta la flota.
 */
export const CATEGORIES: readonly Category[] = ["sedan", "executive", "minivan", "suv"];

/**
 * El orden en que se PRESENTA la flota al cliente: primero las dos
 * categorías ejecutivas, después las alternativas. Decisión del dueño, 17 oct
 * 2026. Es sólo presentación —tarjetas, selectores y galerías—; precios,
 * identificadores y lógica siguen colgando de `CATEGORIES`.
 */
export const DISPLAY_ORDER: readonly Category[] = ["executive", "suv", "minivan", "sedan"];

/**
 * El orden DENTRO DEL COTIZADOR (selector del paso 1 y tarjetas con precio
 * del paso 2): la más económica primero. Decisión del dueño, 1 dic 2026.
 * Quien llega por un "desde $780" —que sale del Sedan Lite— veía como primer
 * precio el de Executive, y en noviembre el 43 % se iba en ese paso. Flota,
 * portada y B2B siguen con DISPLAY_ORDER.
 */
export const QUOTE_ORDER: readonly Category[] = ["sedan", "executive", "suv", "minivan"];

/** Las dos que se destacan en portada y flota. */
export const FEATURED: readonly Category[] = ["executive", "suv"];

/**
 * Nombre, capacidad y flota de cada categoría. Se escriben una sola vez: la
 * página corporativa los tenía en español ("Sedán", "Ejecutivo") mientras el
 * cotizador los tenía en inglés, y un cliente que comparaba las dos veía dos
 * catálogos distintos.
 */
/**
 * CUÁNTA GENTE Y CUÁNTAS MALETAS CABEN DE VERDAD. Los números son la fuente
 * y el texto se arma con ellos, no al revés: hasta el 19 oct 2026 la
 * capacidad existía sólo como cadena ("1-3 pasajeros · 2 maletas"), así que
 * el cotizador no podía comprobar nada y alguien podía reservar un Sedan
 * Lite para cinco personas. El chofer se enteraba en la puerta.
 *
 * `maxConEquipaje` es el matiz de SUV Urban y SUV Lux: caben seis personas,
 * pero no seis personas CON todas sus maletas. Es lo que ya decía `noteEs`,
 * ahora en un número que se puede comprobar.
 */
export const CAPACIDAD: Record<Category, { pax: number; maletas: number; maxConEquipaje?: number }> = {
  sedan: { pax: 3, maletas: 2 }, // 2 dic 2026: el dueño la regresó a 3 (4 desde el 25 nov).
  executive: { pax: 3, maletas: 3 },
  minivan: { pax: 6, maletas: 4, maxConEquipaje: 4 },
  suv: { pax: 6, maletas: 6, maxConEquipaje: 4 },
};

const cap = (c: Category) => `1-${CAPACIDAD[c].pax} passengers · ${CAPACIDAD[c].maletas} bags`;
const capEs = (c: Category) => `1-${CAPACIDAD[c].pax} pasajeros · ${CAPACIDAD[c].maletas} maletas`;

const nota = (c: Category) => `recommended ${CAPACIDAD[c].maxConEquipaje} passengers with full luggage`;
const notaEs = (c: Category) => `recomendado ${CAPACIDAD[c].maxConEquipaje} pasajeros con equipaje completo`;

export const vehicles: Record<
  Category,
  {
    name: string;
    cap: string;
    capEs: string;
    tag: string;
    /**
     * Matiz de capacidad para las categorías donde el máximo de pasajeros y
     * el de maletas no caben a la vez. Opcional: sólo lo lleva quien lo
     * necesita, y se pinta debajo de la capacidad.
     */
    note?: string;
    noteEs?: string;
  }
> = {
  sedan: {
    name: "Sedan Lite",
    cap: cap("sedan"),
    capEs: capEs("sedan"),
    tag: "Nissan · VW",
  },
  executive: {
    name: "Executive",
    cap: cap("executive"),
    capEs: capEs("executive"),
    // Ya no hay Mercedes en la flota (el C200 se sustituyó por un Lexus ES).
    tag: "BMW · Lexus · Tesla",
  },
  minivan: {
    name: "SUV Urban",
    cap: cap("minivan"),
    capEs: capEs("minivan"),
    note: nota("minivan"),
    noteEs: notaEs("minivan"),
    tag: "Captiva",
  },
  suv: {
    name: "SUV Lux",
    cap: cap("suv"),
    capEs: capEs("suv"),
    note: nota("suv"),
    noteEs: notaEs("suv"),
    // 16 nov 2026: dos unidades propias. La Escalade se puede garantizar (+20 %).
    tag: "Suburban High Country · Cadillac Escalade 2027",
  },
};

/** Clasifica por distancia, no por precio: sólo dice en qué zona cae la ruta. */
export function detectZone(km: number): Zone {
  if (km > 90) return "foraneo";
  if (km > 40) return "semi_foraneo";
  return "cdmx";
}

export function zoneLabel(z: Zone) {
  return z === "cdmx" ? "Mexico City" : z === "semi_foraneo" ? "AIFA / Toluca" : "Out-of-town";
}

export function zoneLabelEs(z: Zone) {
  return z === "cdmx" ? "CDMX" : z === "semi_foraneo" ? "AIFA / Toluca" : "Foráneo";
}

export function serviceTypeLabel(serviceType: ServiceType, rentalHours: number) {
  if (serviceType === "hour") return `Hourly ride (${rentalHours} hrs)`;
  if (serviceType === "day") return "Full day (10 hrs)";
  return "Point-to-point transfer";
}

export function serviceTypeLabelEs(serviceType: ServiceType, rentalHours: number) {
  if (serviceType === "hour") return `Por horas (${rentalHours} hrs)`;
  if (serviceType === "day") return "Por día (10 hrs)";
  return "Traslado por ruta";
}

/** Minúsculas y sin acentos, para comparar sin depender de cómo escriba el
 *  nombre Google ("Felipe Ángeles" / "Felipe Angeles") ni el cliente. */
function normalizeAddress(address: string): string {
  return address.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/**
 * Palabras que identifican un aeropuerto, sea cual sea: el recargo aplica a
 * cualquier aeropuerto y no sólo a los de la ZMVM.
 *
 * No se incluyen nombres que también son de alcaldía, colonia o avenida
 * ("Benito Juárez" es alcaldía; "Adolfo López Mateos" es una avenida enorme en
 * Naucalpan y Santa Fe): esos aeropuertos ya caen con la palabra "aeropuerto"
 * que Google trae en el nombre del lugar, y matcharlos sueltos cobraba el 25%
 * a direcciones que no son aeropuerto.
 */
const AIRPORT_KEYWORDS = [
  "aeropuerto",
  "aeroporto",
  "airport",
  "aerodromo",
  "airfield",
  "air terminal",
  "terminal aerea",
  "terminal 1",
  "terminal 2",
  "terminal 3",
  "terminal 4",
  "aicm",
  "aifa",
  "felipe angeles",
];

/**
 * Siglas IATA que el cliente escribe dentro de una dirección más larga.
 * Sólo van las que no se confunden con abreviatura de ciudad o estado: MEX,
 * GDL, MTY, QRO, MID, VER, OAX, ACA, TAM, DGO y SLP se quedan fuera a
 * propósito ("Méx.", "Ver.", "Oax." aparecen en direcciones normales). Esas
 * siglas sí cuentan cuando el cliente escribe únicamente el código -> EXACT_IATA.
 */
const AIRPORT_CODES =
  /\b(nlu|tlc|cun|sjd|pvr|tij|hmo|cjs|cuu|bjx|zih|hux|mzt|pbc|trc|zcl|mlm|clq|zlo|czm|ctm|vsa|tgz|cul|lmm|agu|ntr)\b/;

/** Cuando el campo trae sólo el código, no hay ambigüedad posible. */
const EXACT_IATA = new Set([
  "mex", "nlu", "tlc", "gdl", "mty", "cun", "qro", "mid", "ver", "oax", "aca",
  "sjd", "pvr", "tij", "hmo", "cjs", "cuu", "bjx", "zih", "hux", "mzt", "pbc",
  "trc", "zcl", "mlm", "clq", "zlo", "czm", "ctm", "vsa", "tgz", "cul", "lmm",
  "agu", "ntr", "tam", "dgo", "slp",
]);

/**
 * Detecta si un texto de dirección corresponde a un aeropuerto — cualquiera,
 * nacional o extranjero — para aplicarle el recargo de estacionamiento y
 * espera por retraso de vuelo.
 *
 * Vive de este lado porque la interfaz la necesita para avisar en pantalla
 * que la salida es de aeropuerto, y porque decir "esto es un aeropuerto" no
 * revela cuánto cuesta. El recargo que se aplica por serlo sí es del
 * servidor.
 */
export function isAirportAddress(address: string): boolean {
  const a = normalizeAddress(address).trim();
  if (!a) return false;
  if (EXACT_IATA.has(a.replace(/[^a-z]/g, ""))) return true;
  if (AIRPORT_KEYWORDS.some((k) => a.includes(k))) return true;
  return AIRPORT_CODES.test(a);
}

/** Los tres aeropuertos con tarifa propia de SUV Lux (18 oct 2026). */
export type AirportCode = "MEX" | "NLU" | "TLC";

const NLU_KEYWORDS = ["felipe angeles", "aifa", "santa lucia", "zumpango"];
const TLC_KEYWORDS = ["toluca", "totoltepec"];

/**
 * Qué aeropuerto es, a partir del texto del lado que ES aeropuerto. Ante la
 * duda devuelve "MEX": la tabla del AICM nunca cobra menos que la fórmula, así
 * que un AIFA o un Toluca mal identificados quedan al precio de fórmula, no
 * por debajo.
 */
export function airportCodeOf(text: string): AirportCode {
  const a = normalizeAddress(text);
  if (/\bnlu\b/.test(a) || NLU_KEYWORDS.some((k) => a.includes(k))) return "NLU";
  if (/\btlc\b/.test(a) || TLC_KEYWORDS.some((k) => a.includes(k))) return "TLC";
  return "MEX";
}

type PlaceLike =
  | { name?: string | null; formatted_address?: string | null; types?: string[] | null }
  | null
  | undefined;

/**
 * Detección a partir del lugar que devuelve Google Places, que es la vía
 * confiable: el `formatted_address` del AICM es la dirección de la calle
 * ("Av. Capitán Carlos León S/N, Peñón de los Baños...") y no dice
 * "aeropuerto" por ningún lado — por eso escribir "AICM" no aplicaba el
 * recargo aunque "Terminal 1" sí. Aquí se miran también el tipo de lugar que
 * asigna Google ("airport", válido para cualquier aeropuerto del mundo), el
 * nombre del lugar y lo que el cliente escribió.
 */
export function isAirportPlace(place: PlaceLike, typed = ""): boolean {
  if (place?.types?.includes("airport")) return true;
  return [place?.name, place?.formatted_address, typed].some(
    (text) => typeof text === "string" && isAirportAddress(text),
  );
}
