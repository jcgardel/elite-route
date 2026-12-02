/**
 * Largo de títulos y descripciones para el resultado de Google.
 *
 * AUDITORÍA DEL 1 DE DICIEMBRE DE 2026: 36 de las 68 páginas tenían una meta
 * descripción de 165 a 223 caracteres. Google corta alrededor de 155-160 (en
 * píxeles, no en letras), así que el final de la frase —muchas veces "monitoreo
 * de vuelo y espera incluida", lo que distingue el servicio— nunca se veía. El
 * "desde $X en Sedan Lite" que se antepone en las rutas (#86) empujó todas las
 * descripciones de ruta por encima del límite.
 *
 * La regla: se conservan FRASES COMPLETAS mientras quepan. Sólo si así quedan
 * menos de DESC_MIN caracteres se corta en el último espacio y se añade "…". Nunca se
 * corta a media palabra.
 */
export const DESC_MAX = 160;
/** Menos que esto con frases completas es tirar demasiado texto. */
export const DESC_MIN = 110;
export const TITLE_MAX = 60;

export function recortarDescripcion(texto: string, max = DESC_MAX): string {
  const limpio = texto.replace(/\s+/g, " ").trim();
  if (limpio.length <= max) return limpio;
  // Antes de perder el final —que es donde va lo que distingue el servicio—
  // se quitan frases intermedias, nunca las dos primeras (precio y destino).
  const partes = limpio.match(/[^.!?]+[.!?]+(\s|$)/g)?.map((x) => x.trim()) ?? [];
  for (let i = partes.length - 2; i > 1; i--) {
    const sin = partes.filter((_, j) => j !== i).join(" ");
    if (sin.length <= max && sin.length >= DESC_MIN) return sin;
  }
  // Frases: termina en . ! ? seguido de espacio. "$1,151" o "p. ej." no
  // aparecen en estas descripciones con punto y espacio a media frase.
  const frases = limpio.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [limpio];
  let out = "";
  for (const f of frases) {
    const siguiente = (out + f).trim();
    if (siguiente.length > max) break;
    out = siguiente + " ";
  }
  out = out.trim();
  // Con frases completas a veces sólo cabe la primera ("From $1,171 MXN in
  // Sedan Lite, VAT included.", 44 caracteres) y se tira el resto de la
  // descripción. Por debajo de DESC_MIN se prefiere cortar por palabra.
  if (out.length >= DESC_MIN) return out;
  const corte = limpio.slice(0, max - 1);
  return corte.slice(0, corte.lastIndexOf(" ")).replace(/[,;:]$/, "") + "…";
}

/**
 * Para títulos con un sufijo prescindible (" | IVA incluido"): se quita sólo
 * si el título completo se pasa del límite.
 */
export function tituloSinSufijoSiSobra(base: string, sufijo: string, max = TITLE_MAX): string {
  const completo = base + sufijo;
  return completo.length > max ? base : completo;
}
