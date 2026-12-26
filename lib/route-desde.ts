import "server-only";

import { calculatePrice } from "./booking";
import { conMinimoValle } from "./zona-centro";
import { LEGS, aeropuertoDeLeg } from "./distances";
import { ROUTES, type RouteKey } from "./routes";
import { recortarDescripcion, tituloSinSufijoSiSobra } from "./meta-text";

/**
 * El "desde" que se anuncia por ruta en títulos de Google y en la portada:
 * Sedan Lite, la categoría de entrada (decisión del dueño, 30 nov 2026).
 *
 * En las rutas de aeropuerto es la SALIDA desde la terminal —la dirección
 * que dice el título, "AICM a Polanco"—, con el mismo cálculo que la
 * columna "Desde AICM" de la tabla de la página. En las foráneas, su
 * precio único. Así el número del título siempre está en la tabla.
 */
export function precioDesdeLite(key: RouteKey): number {
  const leg = LEGS[key];
  if (ROUTES[key].precioUnico === true) {
    const p = calculatePrice(leg.km, leg.min, "sedan", "route", 3, false, false, aeropuertoDeLeg(key));
    return key === "vallebravo" ? conMinimoValle(p) : p;
  }
  return calculatePrice(leg.km, leg.min, "sedan", "route", 3, true, false, aeropuertoDeLeg(key));
}

export function mxn(n: number) {
  return "$" + n.toLocaleString("es-MX");
}

/** "Traslado AICM a Polanco | Precio Fijo con IVA" → "Traslado AICM a Polanco desde $812 | IVA incluido". */
export function tituloConDesde(lang: "es" | "en", key: RouteKey): string {
  const base = ROUTES[key][lang].metaTitle.split(" | ")[0];
  const p = mxn(precioDesdeLite(key));
  // " | IVA incluido" se cae cuando no cabe (5 rutas pasaban de 64 caracteres).
  return lang === "es" ? tituloSinSufijoSiSobra(`${base} desde ${p}`, " | IVA incluido") : `${base} from ${p} MXN`;
}

export function descripcionConDesde(lang: "es" | "en", key: RouteKey): string {
  const p = mxn(precioDesdeLite(key));
  const pre = lang === "es" ? `Sedan Lite desde ${p} con IVA. ` : `Sedan Lite from ${p} MXN with VAT. `;
  return recortarDescripcion(pre + ROUTES[key][lang].metaDescription.replace("Precio fijo con IVA incluido", "Precio fijo").replace("Precio fijo con IVA y", "Precio fijo con").replace("Precio fijo con IVA", "Precio fijo").replace("Fixed price, VAT included", "Fixed price").replace("Fixed price with VAT and tolls", "Fixed price with tolls"));
}
