/**
 * Resuelve las tablas de precios en el servidor, para que la interfaz reciba
 * números en lugar de la fórmula que los produce.
 *
 * Cada función de aquí la llama una página de servidor y pasa el resultado
 * como prop al componente que pinta la tabla. Así el componente sigue siendo
 * de cliente —necesita estado, autocompletado, pestañas— sin tener que
 * importar el tarifario.
 */
import "server-only";

import { calculatePrice, precioHoraExtraRedondo, precioRedondo } from "./booking";
import {
  B2B_HORAS,
  B2B_SECTIONS,
  DURACIONES,
  HORAS_MAX,
  HORAS_MIN,
  RUTAS_DESDE,
  RUTAS_HACIA,
  RUTAS_REDONDO,
  type PaquetesTours,
  type PrecioPaquete,
  type PrecioPorCategoria,
  type TablasB2b,
  type TablasCotizador,
  type TablasQuote,
  type TablasTarifas,
} from "./rate-tables";
import { CATEGORIES, type Category } from "./vehicles";
import { precioRedondoForaneo } from "./zona-centro";
import { LEGS, B2B_LEGS, aeropuertoDeLeg, type LegKey } from "./distances";
import type { AirportCode } from "./vehicles";
import { REDONDO_HORAS_CORTESIA } from "./service-limits";

function porCategoria(fn: (cat: Category) => number): PrecioPorCategoria {
  return Object.fromEntries(CATEGORIES.map((c) => [c, fn(c)])) as PrecioPorCategoria;
}

const ruta = (km: number, min: number, airport: boolean, aeropuerto: AirportCode = "MEX") =>
  porCategoria((c) => calculatePrice(km, min, c, "route", 0, airport, false, aeropuerto));

/** El trayecto HACIA la terminal, que desde el 12 oct 2026 lleva su alza. */
const haciaAeropuerto = (km: number, min: number, aeropuerto: AirportCode = "MEX") =>
  porCategoria((c) => calculatePrice(km, min, c, "route", 0, false, true, aeropuerto));

// El redondo de la tabla se publica con las horas de cortesía incluidas y sin
// recargo de aeropuerto: /tarifas lista destinos, no puntos de recogida.
const redondo = (km: number, min: number) =>
  porCategoria((c) => precioRedondo(km, min, c, REDONDO_HORAS_CORTESIA, false));

const bloque = (h: number) =>
  porCategoria((c) => calculatePrice(0, 0, c, h === 10 ? "day" : "hour", h));

/**
 * PAQUETES DESDE de los tours (25 nov 2026, decidido por el dueño), en Sedan
 * Lite y SUV Urban, cada uno con el precio propio de su destino:
 * - Teotihuacán: cotización de 6 horas + $800 de gastos foráneos.
 * - Xochimilco: 6 horas por horas (dentro de la CDMX, sin gastos foráneos).
 * - Valle de Bravo y Tepoztlán: el viaje redondo publicado en /tarifas.
 */
export const PAQUETE_HORAS = 6;
export const GASTOS_FORANEOS_TEOTIHUACAN = 800;

const paquete = (fn: (c: "sedan" | "minivan") => number): PrecioPaquete => ({ sedan: fn("sedan"), minivan: fn("minivan") });

export function paquetesTours(): PaquetesTours {
  const seis = bloque(PAQUETE_HORAS);
  const red = (k: "vallebravo" | "tepoztlan") => redondo(LEGS[k].km, LEGS[k].min);
  return {
    teotihuacan: paquete((c) => seis[c] + GASTOS_FORANEOS_TEOTIHUACAN),
    xochimilco: paquete((c) => seis[c]),
    vallebravo: paquete((c) => red("vallebravo")[c]),
    tepoztlan: paquete((c) => red("tepoztlan")[c]),
  };
}

/** Las tres tablas de /tarifas y /rates. */
export function tablasTarifas(): TablasTarifas {
  return {
    // La salida desde aeropuerto lleva el recargo de estacionamiento y
    // espera; el trayecto hacia el aeropuerto no.
    desde: Object.fromEntries(RUTAS_DESDE.map((r) => [r.key, ruta(LEGS[r.key].km, LEGS[r.key].min, true, aeropuertoDeLeg(r.key))])),
    hacia: Object.fromEntries(
      RUTAS_HACIA.map((r) => [r.key, haciaAeropuerto(LEGS[r.key].km, LEGS[r.key].min, aeropuertoDeLeg(r.key))]),
    ),
    horas: Object.fromEntries(DURACIONES.map((h) => [h, bloque(h)])),
    redondo: Object.fromEntries(
      RUTAS_REDONDO.map((r) => [
        r.key,
        porCategoria((c) =>
          precioRedondoForaneo(LEGS[r.key].km, LEGS[r.key].min, c, REDONDO_HORAS_CORTESIA, false, r.key === "sanmiguel", r.key === "puebla"),
        ),
      ]),
    ),
    redondoHoraExtra: porCategoria(precioHoraExtraRedondo),
  };
}

/**
 * El precio más bajo y el más alto que /tarifas y /rates llegan a enseñar.
 *
 * Sale de `tablasTarifas()`, que es el mismo objeto que pinta las tablas, y
 * no de una lista escrita a mano: un `AggregateOffer` que no coincide con lo
 * que se ve en la página es motivo de acción manual de Google, y la única
 * forma de que no se desalineen nunca es que los dos salgan de aquí.
 *
 * `redondoHoraExtra` queda fuera a propósito: es el precio de una hora de
 * espera añadida, no el de un servicio que alguien pueda comprar.
 */
export function rangoTarifas(): { low: number; high: number } {
  const t = tablasTarifas();
  const todos = [
    ...Object.values(t.desde),
    ...Object.values(t.hacia),
    ...Object.values(t.horas),
    ...Object.values(t.redondo),
  ].flatMap((porCat) => Object.values(porCat));
  return { low: Math.min(...todos), high: Math.max(...todos) };
}

/**
 * El "desde" de /tarifas separado por SENTIDO (1 dic 2026). El mínimo global
 * de `rangoTarifas()` es un traslado HACIA el aeropuerto; anunciarlo sin
 * decirlo hacía creer que la salida desde la terminal costaba lo mismo, y la
 * salida lleva el cargo de estacionamiento y espera. Los dos números salen de
 * las mismas tablas que se pintan.
 */
export function desdePorSentido(): { haciaAeropuerto: number; desdeAeropuerto: number } {
  const t = tablasTarifas();
  const min = (o: Record<string, PrecioPorCategoria>) =>
    Math.min(...Object.values(o).flatMap((porCat) => Object.values(porCat)));
  return { haciaAeropuerto: min(t.hacia), desdeAeropuerto: min(t.desde) };
}

/** Las tablas de la página corporativa. */
export function tablasB2b(): TablasB2b {
  const rutas: Record<string, PrecioPorCategoria> = {};
  const rutasHacia: Record<string, PrecioPorCategoria> = {};
  for (const s of B2B_SECTIONS) {
    for (const destino of s.zones) {
      const leg = B2B_LEGS[s.code]?.[destino];
      if (!leg) continue;
      const codigo = s.code as AirportCode;
      rutas[`${s.code}:${destino}`] = ruta(leg.km, leg.min, true, codigo);
      rutasHacia[`${s.code}:${destino}`] = haciaAeropuerto(leg.km, leg.min, codigo);
    }
  }
  // La tarifa por hora se deriva del bloque de dos horas, no del de una.
  // El mínimo de cada categoría es mayor que su tarifa horaria, así que el
  // bloque de una hora cuesta el mínimo y no la hora: enseñarlo como
  // "tarifa / hora" daba el número de otra categoría. Dividir las dos horas
  // entre dos garantiza además que la columna cuadre con las de la derecha.
  const minimo = bloque(HORAS_MIN);
  return {
    rutas,
    rutasHacia,
    horas: Object.fromEntries(B2B_HORAS.map((h) => [h, bloque(h)])),
    tarifaHora: porCategoria((c) => Math.round(minimo[c] / HORAS_MIN)),
  };
}

/**
 * Lo que el cotizador de la portada puede mostrar sin conocer todavía una
 * ruta: el precio por horas y el de día completo, que no dependen de la
 * distancia. El precio de un traslado sí depende de la ruta, así que ese
 * llega con la respuesta de /api/maps.
 */
export function tablasCotizador(): TablasCotizador {
  const horas: Record<number, PrecioPorCategoria> = {};
  for (let h = HORAS_MIN; h <= HORAS_MAX; h++) horas[h] = bloque(h);
  return { horas, dia: bloque(10) };
}

/**
 * El mínimo de cada categoría, que el cotizador corporativo enseña como
 * referencia mientras el renglón todavía no tiene ruta. Sale del mismo
 * `calculatePrice` con distancia cero: sin kilómetros ni minutos, la cuenta
 * cae en el mínimo de la categoría.
 */
export function tablasQuote(): TablasQuote {
  return { minimo: ruta(0, 0, false), minimoAeropuerto: ruta(0, 0, true) };
}
