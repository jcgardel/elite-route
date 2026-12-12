/** Ayudas de unidades (autos) por servicio; sin dependencias de servidor: también las usa el navegador. */

/** La unidad es de la categoría del servicio ("SUV Lux" entra en "Por definir (SUV Lux / SUV Urban)"). */
export function deLaCategoria(categoriaUnidad: string, categoriaServicio: string) {
  return !!categoriaUnidad && categoriaServicio.toLowerCase().includes(categoriaUnidad.toLowerCase());
}

/** "Tesla Model 3 · Rojo · 07G339". */
export function textoUnidad(u: { auto?: string | null; color?: string | null; placa?: string | null }) {
  return [u.auto, u.color, u.placa].filter(Boolean).join(" · ");
}

/** Misma placa aunque una lleve guiones ("RDZ-836-E" = "RDZ836E"). */
export function mismaPlaca(a: string | null | undefined, b: string | null | undefined) {
  const n = (x: string | null | undefined) => (x || "").replace(/[^0-9a-z]/gi, "").toUpperCase();
  return !!n(a) && n(a) === n(b);
}
