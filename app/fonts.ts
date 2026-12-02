import { Barlow, Barlow_Condensed, Cormorant_Garamond, Manrope } from "next/font/google";

/**
 * Las tres tipografías del sitio, en un solo sitio.
 *
 * Viven fuera del layout porque la página de 404 global no pasa por ningún
 * layout —no puede: no sabe en qué idioma está— y aun así tiene que pintar
 * con la misma letra que el resto. Next deduplica la descarga: declararlas
 * dos veces con la misma configuración no baja nada dos veces.
 */

// Auto-hospedadas por Next: evitan la petición a fonts.googleapis.com, que
// bloqueaba el render al venir de un @import dentro del CSS.
export const barlow = Barlow({
  subsets: ["latin"],
  // 500 salió el 23 sep 2026: lo usaban dos elementos del cotizador (que
  // ahora van en 600) y una regla de /tarifas que no casaba con nada. Un
  // archivo woff2 menos, ~15 KB, sin cambio visible.
  weight: ["300", "400", "600", "700"],
  variable: "--font-barlow",
  display: "swap",
  // SIN PRECARGA desde el 2 dic 2026. Sus cuatro pesos (≈85 KB) se pedían en
  // el <head> con prioridad alta y, por HTTP/2, compartían ancho de banda con
  // la foto de portada, que es el LCP en el teléfono: con 4G lenta real la
  // foto terminaba a los 5.4 s. Sin precarga, el texto pinta primero con la
  // fuente de respaldo que Next ajusta a las métricas de Barlow (sin saltos) y
  // cambia al llegar la fuente.
  preload: false,
});

// Sin preload: es la fuente de etiquetas pequeñas, no de lo primero que se
// lee. Precargar las nueve variantes hacía competir 157 KB de tipografía con
// la imagen del hero en los primeros milisegundos.
export const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-barlow-condensed",
  display: "swap",
  preload: false,
});

// 600 no se usa en ninguna hoja de estilos del proyecto.
export const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400"],
  variable: "--font-cormorant",
  display: "swap",
});

// Sans serif de interfaz del rediseño oscuro (menús, campos, botones,
// precios). Los títulos siguen en Cormorant. Variable: un archivo, 400–800.
export const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

/** Las variables CSS juntas, para el className del <html>. */
export const fontVars = `${barlow.variable} ${barlowCondensed.variable} ${cormorant.variable} ${manrope.variable}`;
