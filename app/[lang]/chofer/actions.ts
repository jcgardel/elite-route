"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  COOKIE_CHOFER,
  ESTADOS,
  WHATSAPP_SEGUIMIENTO,
  elegirUnidadChofer,
  marcarEstadoChofer,
  portalChofer,
  type Gps,
} from "@/lib/portal-chofer";
import { textoUnidad } from "@/lib/unidades";

function unidadTexto(u: { auto: string; color: string | null; placa: string } | undefined) {
  return u ? `Unidad: ${textoUnidad(u)}` : "";
}

function gpsValido(gps: Gps | null): Gps | null {
  if (!gps) return null;
  const { lat, lng, precision } = gps;
  if (![lat, lng, precision].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng, precision };
}

/**
 * Guarda el estado del servicio con la ubicación del teléfono y devuelve el
 * link de WhatsApp con el aviso para Kevin ya escrito; el chofer sólo le da
 * enviar. null si el servicio no es suyo o el link ya no sirve.
 */
export async function marcarEstado(folio: string, estado: string, gps: Gps | null): Promise<string | null> {
  const e = ESTADOS.find((x) => x.valor === estado);
  const token = (await cookies()).get(COOKIE_CHOFER)?.value || "";
  const punto = gpsValido(gps);
  if (!e || !(await marcarEstadoChofer(token, folio, e.valor, punto))) return null;

  const portal = await portalChofer(token);
  const s = portal?.servicios.find((x) => x.folio === folio);
  const texto = [
    `${e.texto} · ${folio}`,
    s?.cliente ? `Cliente: ${s.cliente}` : "",
    portal?.chofer ? `Chofer: ${portal.chofer}` : "",
    unidadTexto(portal?.unidades.find((u) => u.id === s?.vehiculo_id)),
    punto ? `Ubicación: https://maps.google.com/?q=${punto.lat.toFixed(6)},${punto.lng.toFixed(6)}` : "Sin ubicación GPS",
  ]
    .filter(Boolean)
    .join("\n");
  return `https://wa.me/${WHATSAPP_SEGUIMIENTO}?text=${encodeURIComponent(texto)}`;
}

/** "¿Con qué unidad vas?": guarda la unidad del servicio. false si no se pudo. */
export async function elegirUnidad(folio: string, vehiculo: string): Promise<boolean> {
  const token = (await cookies()).get(COOKIE_CHOFER)?.value || "";
  return elegirUnidadChofer(token, folio, vehiculo);
}

export async function salir(formData: FormData) {
  (await cookies()).delete(COOKIE_CHOFER);
  redirect(`/${String(formData.get("lang") || "es")}/chofer`);
}
