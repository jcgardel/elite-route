import "server-only";
import { enPuebla, enSanMiguelDeAllende, enValleDeBravo } from "@/lib/service-limits";

import { BRECHA_MINIMA_AEROPUERTO, calculatePrice, precioHoraExtraRedondo, precioRedondo, type AirportCode, type Category } from "./booking";
import { REDONDO_HORAS_CORTESIA, REDONDO_HORAS_MAX } from "./service-limits";
import { LEGS } from "./distances";

/**
 * TARIFA FIJA AICM ↔ CENTRO / ROMA / CONDESA / JUÁREZ / REFORMA EN SUV LUX.
 * Decisión del dueño, 2 dic 2026: se cobra el precio publicado de la zona
 * ($2,300 desde el AICM, $2,100 hacia él desde el 13 dic 2026) y no el de los km de cada dirección.
 * Las demás categorías siguen por distancia.
 *
 * La zona se lee de la dirección que RESUELVE Google en el servidor, por
 * código postal: lo que escribe el cliente no puede meterlo en la zona.
 * Reforma es el tramo de las colonias Juárez y Cuauhtémoc; Lomas no entra.
 */
const CP_ZONA = /^(060\d\d|06100|06140|06170|06500|06600|06700|06760)$/;
/** Sólo si Google no da código postal (colonias escritas sin calle). */
const NOMBRES =
  /(centro historico|roma norte|roma nte|roma sur|condesa|hipodromo|\bjuarez, cuauhtemoc|zona rosa|plaza de la constitucion)/;
/** El AICM queda a menos de esto de toda la zona; más lejos es otro aeropuerto. */
const KM_MAX = 22;

export function enZonaCentro(direccion: string): boolean {
  const a = direccion.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const cps = a.match(/\b\d{5}\b/g);
  if (cps) return cps.some((cp) => CP_ZONA.test(cp));
  return NOMBRES.test(a) && /(ciudad de mexico|mexico city|cdmx)/.test(a);
}

/**
 * MÍNIMO A VALLE DE BRAVO, con IVA. Decisión del dueño, 25 dic 2026: ningún
 * traslado sencillo que vaya o venga de Valle de Bravo por menos de $3,950.
 * Hoy sólo muerde en Sedan Lite. Como los demás mínimos, es tarifa base: temporada,
 * evento y urgencia van encima. Recoger en terminal guarda su 5 % de brecha.
 * El viaje redondo no lo usa: ya sale por encima.
 */
const MINIMO_VALLE_DE_BRAVO = 3950;

export function conMinimoValle(precio: number, desdeAeropuerto = false): number {
  const minimo = desdeAeropuerto
    ? Math.ceil((MINIMO_VALLE_DE_BRAVO * BRECHA_MINIMA_AEROPUERTO) / 50) * 50
    : MINIMO_VALLE_DE_BRAVO;
  return Math.max(precio, minimo);
}

/**
 * MÍNIMOS A SAN MIGUEL DE ALLENDE, con IVA. Decisión del dueño, 31 dic 2026:
 * ningún traslado sencillo que vaya o venga por menos de $6,800 en Sedan Lite
 * ni de $17,800 en SUV Lux. Executive y SUV Urban no cambian. Recoger en
 * terminal suma 5 % en Sedan Lite y $200 en SUV Lux.
 */
const MINIMO_SAN_MIGUEL_LITE = 6800;
const MINIMO_SAN_MIGUEL_LUX = 17800;

export function conMinimoSanMiguel(precio: number, category: Category, desdeAeropuerto = false): number {
  if (category === "suv") return Math.max(precio, MINIMO_SAN_MIGUEL_LUX + (desdeAeropuerto ? 200 : 0));
  if (category !== "sedan") return precio;
  const minimo = desdeAeropuerto
    ? Math.ceil((MINIMO_SAN_MIGUEL_LITE * BRECHA_MINIMA_AEROPUERTO) / 50) * 50
    : MINIMO_SAN_MIGUEL_LITE;
  return Math.max(precio, minimo);
}

/**
 * MÍNIMO CDMX ↔ PUEBLA EN SEDAN LITE, con IVA. Decisión del dueño, 2 ene 2027:
 * ningún traslado sencillo por menos de $3,750. Las demás categorías no cambian
 * y el redondo tampoco. Recoger en terminal suma 5 %.
 */
const MINIMO_PUEBLA_LITE = 3750;
/** Redondo en Sedan Lite: sube en la misma proporción que el sencillo ($4,900 → $5,650). */
const REDONDO_PUEBLA_LITE = 5650;
/** Sólo foráneos: un traslado local dentro de Puebla no lleva este mínimo. */
const KM_FORANEO_PUEBLA = 90;

export function conMinimoPuebla(precio: number, category: Category, desdeAeropuerto = false): number {
  if (category !== "sedan") return precio;
  const minimo = desdeAeropuerto
    ? Math.ceil((MINIMO_PUEBLA_LITE * BRECHA_MINIMA_AEROPUERTO) / 50) * 50
    : MINIMO_PUEBLA_LITE;
  return Math.max(precio, minimo);
}

/**
 * REDONDO A SAN MIGUEL (decisión del dueño, 31 dic 2026): 1.7 veces el
 * sencillo mínimo en Sedan Lite y 1.45 en SUV Lux. Las horas extra van encima.
 */
const FACTOR_REDONDO_SAN_MIGUEL: Partial<Record<Category, number>> = { sedan: 1.7, suv: 1.45 };

export function precioRedondoForaneo(
  km: number,
  minutes: number,
  category: Category,
  horasEspera: number,
  airport: boolean,
  aSanMiguel: boolean,
  aPuebla = false,
): number {
  let precio = precioRedondo(km, minutes, category, horasEspera, airport);
  if (aPuebla && category === "sedan" && km > KM_FORANEO_PUEBLA) {
    const horas = Math.min(Math.max(horasEspera, REDONDO_HORAS_CORTESIA), REDONDO_HORAS_MAX);
    const recargo = airport ? conMinimoPuebla(0, category, true) - MINIMO_PUEBLA_LITE : 0;
    precio = Math.max(precio, REDONDO_PUEBLA_LITE + recargo +
      (horas - REDONDO_HORAS_CORTESIA) * precioHoraExtraRedondo(category));
  }
  const factor = FACTOR_REDONDO_SAN_MIGUEL[category];
  if (!aSanMiguel || !factor) return precio;
  const horas = Math.min(Math.max(horasEspera, REDONDO_HORAS_CORTESIA), REDONDO_HORAS_MAX);
  const sencillo = conMinimoSanMiguel(0, category);
  // Recoger en terminal suma lo mismo que en el sencillo, una sola vez.
  const recargo = airport ? conMinimoSanMiguel(0, category, true) - sencillo : 0;
  const minimo =
    Math.round(sencillo * factor) + recargo +
    (horas - REDONDO_HORAS_CORTESIA) * precioHoraExtraRedondo(category);
  return Math.max(precio, minimo);
}

/** El mínimo que le toque a una ruta publicada, si tiene alguno. */
export function conMinimoRuta(key: string, precio: number, category: Category, desdeAeropuerto = false): number {
  if (key === "vallebravo") return conMinimoValle(precio, desdeAeropuerto);
  if (key === "puebla") return conMinimoPuebla(precio, category, desdeAeropuerto);
  if (key === "sanmiguel") return conMinimoSanMiguel(precio, category, desdeAeropuerto);
  return precio;
}

/** `calculatePrice` de un traslado, con la tarifa fija de la zona o los mínimos foráneos si aplican. */
export function precioTraslado(
  r: { km: number; minutes: number; origen: string; destino: string },
  category: Category,
  desdeAeropuerto: boolean,
  haciaAeropuerto: boolean,
  aeropuerto: AirportCode,
): number {
  const fija =
    category === "suv" && aeropuerto === "MEX" && (desdeAeropuerto || haciaAeropuerto) &&
    r.km <= KM_MAX && enZonaCentro(desdeAeropuerto ? r.destino : r.origen);
  const { km, min } = fija ? LEGS.centro : { km: r.km, min: r.minutes };
  const precio = calculatePrice(km, min, category, "route", 0, desdeAeropuerto, haciaAeropuerto, aeropuerto);
  if (enValleDeBravo(r.origen) || enValleDeBravo(r.destino)) return conMinimoValle(precio, desdeAeropuerto);
  if (enSanMiguelDeAllende(r.origen) || enSanMiguelDeAllende(r.destino))
    return conMinimoSanMiguel(precio, category, desdeAeropuerto);
  if (r.km > KM_FORANEO_PUEBLA && (enPuebla(r.origen) || enPuebla(r.destino)))
    return conMinimoPuebla(precio, category, desdeAeropuerto);
  return precio;
}

export { enValleDeBravo };
