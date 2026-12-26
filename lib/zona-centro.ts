import "server-only";

import { BRECHA_MINIMA_AEROPUERTO, calculatePrice, type AirportCode, type Category } from "./booking";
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
 * traslado sencillo que vaya o venga de Valle de Bravo por menos de $4,000.
 * Hoy sólo muerde en Sedan Lite. Como los demás mínimos, es tarifa base: temporada,
 * evento y urgencia van encima. Recoger en terminal guarda su 5 % de brecha.
 * El viaje redondo no lo usa: ya sale por encima.
 */
const MINIMO_VALLE_DE_BRAVO = 4000;

/** Se lee de la dirección que resuelve Google, igual que `enZonaCentro`. */
export function enValleDeBravo(direccion: string): boolean {
  const a = direccion.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const cps = a.match(/\b\d{5}\b/g);
  if (cps) return cps.some((cp) => /^512[0-4]\d$/.test(cp));
  return /(valle de bravo|avandaro)/.test(a) && !/(ciudad de mexico|mexico city|cdmx)/.test(a);
}

export function conMinimoValle(precio: number, desdeAeropuerto = false): number {
  const minimo = desdeAeropuerto
    ? Math.ceil((MINIMO_VALLE_DE_BRAVO * BRECHA_MINIMA_AEROPUERTO) / 50) * 50
    : MINIMO_VALLE_DE_BRAVO;
  return Math.max(precio, minimo);
}

/** `calculatePrice` de un traslado, con la tarifa fija de la zona o el mínimo de Valle si aplican. */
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
  return enValleDeBravo(r.origen) || enValleDeBravo(r.destino) ? conMinimoValle(precio, desdeAeropuerto) : precio;
}
