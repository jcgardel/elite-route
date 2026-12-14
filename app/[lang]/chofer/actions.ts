"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_CHOFER, ESTADOS, elegirUnidadChofer, marcarEstadoChofer, type Gps } from "@/lib/portal-chofer";

function gpsValido(gps: Gps | null): Gps | null {
  if (!gps) return null;
  const { lat, lng, precision } = gps;
  if (![lat, lng, precision].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng, precision };
}

/**
 * Guarda el estado del servicio con la ubicación del teléfono. El aviso al
 * equipo lo manda Postgres por Telegram ("Status Drivers", trigger
 * notify_telegram_driver_status); ya no se abre WhatsApp. false si el
 * servicio no es suyo o el link ya no sirve.
 */
export async function marcarEstado(folio: string, estado: string, gps: Gps | null): Promise<boolean> {
  const e = ESTADOS.find((x) => x.valor === estado);
  const token = (await cookies()).get(COOKIE_CHOFER)?.value || "";
  return !!e && (await marcarEstadoChofer(token, folio, e.valor, gpsValido(gps)));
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
