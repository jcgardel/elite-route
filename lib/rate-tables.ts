/**
 * Los kilómetros y las duraciones que publican las tablas de precios.
 *
 * Vivían dentro de los componentes que las pintan, y eso obligaba a esos
 * componentes a calcular el precio ellos mismos —y por tanto a importar el
 * tarifario y arrastrarlo al navegador—. Ahora la definición vive aquí, la
 * comparten el componente y su página, y el precio lo calcula el servidor.
 *
 * Nada de este archivo es información interna: una distancia y una duración
 * son datos del mapa, y las horas de un bloque ya están publicadas. Puede
 * cruzar al navegador sin problema.
 */
import type { Category } from "./vehicles";

/**
 * Este archivo SÍ cruza al navegador: lo importan cuatro componentes de
 * cliente. Por eso desde el 23 sep 2026 no contiene distancias: sólo las
 * claves de cada fila y las etiquetas. Los kilómetros viven en
 * lib/distances.ts, que es server-only, porque publicarlos junto al precio
 * entrega la tarifa por kilómetro.
 */

/** Salidas desde aeropuerto que publica /tarifas, en orden. */
export const RUTAS_DESDE = [
  { key: "centro" },
  { key: "polanco" },
  { key: "santafe" },
  { key: "satelite" },
  { key: "aifa" },
  { key: "toluca" },
] as const;

/** Trayectos hacia el aeropuerto, sin el recargo de espera. */
export const RUTAS_HACIA = [
  { key: "centro" },
  { key: "santafe" },
  { key: "polanco" },
  { key: "aifa" },
  { key: "toluca" },
] as const;

/** Los bloques por hora de /tarifas. El 10 es el día completo. */
export const DURACIONES = [3, 4, 5, 6, 8, 10] as const;

/**
 * Las cinco rutas foráneas que publican su viaje redondo, de la más corta a
 * la más larga. Son los cinco destinos con tarifa publicada, y los cinco
 * pasan de sobra el mínimo con el que `admiteRedondo` decide si el cotizador
 * ofrece el redondo: la tabla no puede publicar un precio que el cotizador
 * luego no venda. El cotizador acepta además destinos que no están aquí —si
 * cumplen la regla—, porque no todo el mundo va a uno de estos cinco.
 */
export const RUTAS_REDONDO = [
  { key: "tepoztlan" },
  { key: "cuernavaca" },
  { key: "puebla" },
  { key: "vallebravo" },
  { key: "queretaro" },
  { key: "sanmiguel" },
] as const;

/**
 * Las secciones de la página corporativa: qué aeropuertos se publican y qué
 * zonas tiene cada uno. Las distancias están en lib/distances.ts.
 */
export const B2B_SECTIONS: ReadonlyArray<{
  airport: string;
  /** Nombre en inglés, sólo donde difiere (Toluca). */
  airportEn?: string;
  code: string;
  zones: ReadonlyArray<"polanco" | "santafe" | "centro" | "sur">;
}> = [
  { airport: "AICM · Benito Juárez", code: "MEX", zones: ["polanco", "santafe", "centro", "sur"] },
  { airport: "AIFA · Felipe Ángeles", code: "NLU", zones: ["polanco", "santafe", "centro"] },
  { airport: "Aeropuerto Toluca", airportEn: "Toluca Airport", code: "TLC", zones: ["polanco", "santafe", "centro"] },
];

/**
 * Los bloques por hora que ofrece la página corporativa.
 *
 * Sin el 1: el servicio mínimo es de dos horas, así que un bloque de una
 * hora es un precio que nadie puede comprar. Además engañaba —el mínimo de
 * cada categoría es mayor que su tarifa horaria, así que "una hora" costaba
 * el mínimo—. La tarifa por hora va aparte, en `tarifaHora`.
 */
export const B2B_HORAS = [3, 4, 8] as const;

/**
 * El rango de horas que deja elegir el cotizador de la portada. El precio de
 * cada combinación se calcula en el servidor y baja ya resuelto, así que el
 * rango tiene que ser finito y conocido de antemano.
 */
/** Mínimo del servicio por horas: subió de 2 a 3 el 17 oct 2026 (decisión del dueño). */
export const HORAS_MIN = 3;
export const HORAS_MAX = 24;

/** Precios ya calculados que el servidor entrega a la interfaz. */
export type PrecioPorCategoria = Record<Category, number>;

/** "Paquetes desde" de las tarjetas de tours: Sedan Lite y SUV Urban. */
export type PrecioPaquete = { sedan: number; minivan: number };
export type PaquetesTours = Record<"teotihuacan" | "xochimilco" | "vallebravo" | "tepoztlan", PrecioPaquete>;

/** Las tablas que necesita /tarifas, con el precio ya resuelto. */
export type TablasTarifas = {
  desde: Record<string, PrecioPorCategoria>;
  hacia: Record<string, PrecioPorCategoria>;
  horas: Record<number, PrecioPorCategoria>;
  /** El viaje redondo foráneo con las horas de cortesía incluidas. */
  redondo: Record<string, PrecioPorCategoria>;
  /** Lo que suma cada hora de espera por encima de las de cortesía. */
  redondoHoraExtra: PrecioPorCategoria;
};

/** Las tablas que necesita la página corporativa. */
export type TablasB2b = {
  /** Salida DESDE el aeropuerto. Indexado por `${code}:${destino}`, p. ej.
   *  "MEX:polanco". Lleva el recargo de terminal. */
  rutas: Record<string, PrecioPorCategoria>;
  /** El mismo trayecto HACIA el aeropuerto, con la misma indexación. Lleva el
   *  alza de ida y no el recargo. Ver `ALZA_HACIA_AEROPUERTO`. */
  rutasHacia: Record<string, PrecioPorCategoria>;
  /** Lo que cuesta cada bloque completo: 2, 4 y 8 horas. */
  horas: Record<number, PrecioPorCategoria>;
  /** Lo que cuesta una hora dentro de un bloque, con IVA. */
  tarifaHora: PrecioPorCategoria;
};

/** Lo que necesita el cotizador de la portada antes de conocer una ruta. */
export type TablasCotizador = {
  /** Indexado por número de horas, de HORAS_MIN a HORAS_MAX. */
  horas: Record<number, PrecioPorCategoria>;
  dia: PrecioPorCategoria;
};

/** Lo que necesita el cotizador corporativo mientras no hay ruta: el mínimo
 *  de cada categoría, con y sin recargo de aeropuerto. */
export type TablasQuote = {
  minimo: PrecioPorCategoria;
  minimoAeropuerto: PrecioPorCategoria;
};

/**
 * El viaje redondo de una ruta foránea, ya resuelto en el servidor.
 *
 * `base` es lo que cuesta con las horas de cortesía incluidas; `horaExtra`,
 * lo que suma cada hora por encima. Van las cuatro categorías de una vez,
 * igual que los precios del traslado: así cambiar de vehículo o mover el
 * selector de horas no dispara otra petición ni obliga al navegador a
 * conocer la fórmula.
 *
 * `null` cuando la ruta no es foránea y el redondo no se ofrece.
 */
export type TablasRedondo = {
  base: PrecioPorCategoria;
  horaExtra: PrecioPorCategoria;
};
