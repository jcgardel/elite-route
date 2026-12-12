"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { telDeChofer } from "@/lib/choferes";
import { COOKIE_EQUIPO, asignarChofer, asignarUnidad, guardarVuelo as guardarVueloRpc, reservasEquipo, subirImagenChofer } from "@/lib/reservas";
import { avisarChofer } from "@/lib/aviso-chofer";
import { asegurarSesion, cerrarSesion, claveEquipo, guardarSesion, pedirCodigo, verificarCodigo } from "@/lib/sesion-equipo";

const TIPOS = ["image/jpeg", "image/png", "image/webp"];

/**
 * Sube la imagen ya hecha del servicio (la que dice abajo "Pago al chofer").
 * El navegador la reduce antes de mandarla; base64 vacío la quita.
 */
export async function guardarImagenChofer(folio: string, tipo: string, base64: string): Promise<boolean> {
  await asegurarSesion();
  const clave = await claveEquipo();
  if (!clave || !folio) return false;
  if (base64 && (!TIPOS.includes(tipo) || base64.length > 4 * 1024 * 1024)) return false;
  return subirImagenChofer(clave, folio, tipo, base64);
}

export async function guardarChofer(formData: FormData) {
  const lang = String(formData.get("lang") || "es");
  const folio = String(formData.get("folio") || "");
  await asegurarSesion();
  const clave = await claveEquipo();
  const elegido = String(formData.get("chofer") || "");
  // "Otro chofer…" del selector: el nombre viene escrito a mano.
  const chofer = elegido === "__otro" ? String(formData.get("chofer_otro") || "").trim() : elegido;
  // Sin teléfono escrito, se toma el del directorio.
  const tel = String(formData.get("tel") || "").trim() || telDeChofer(chofer);
  if (clave && folio && (await asignarChofer(clave, folio, chofer, tel)) && chofer && tel) {
    // Aviso por WhatsApp al chofer. Si falla, la asignación ya quedó.
    try {
      const servicio = (await reservasEquipo(clave))?.find((r) => r.folio === folio);
      if (servicio) await avisarChofer(chofer, tel, servicio);
    } catch (error) {
      console.error("Aviso al chofer por WhatsApp:", error);
    }
  }
  redirect(`/${lang}/equipo#${folio}`);
}

/** Cambia la unidad del servicio (selector de /equipo); vacío la quita. */
export async function guardarUnidad(formData: FormData) {
  const lang = String(formData.get("lang") || "es");
  const folio = String(formData.get("folio") || "");
  const vehiculo = String(formData.get("vehiculo") || "") || null;
  await asegurarSesion();
  const clave = await claveEquipo();
  if (clave && folio) await asignarUnidad(clave, folio, vehiculo);
  redirect(`/${lang}/equipo#${folio}`);
}

/** Número de vuelo de una recogida en aeropuerto que llegó sin él. */
export async function guardarVuelo(formData: FormData) {
  const lang = String(formData.get("lang") || "es");
  const folio = String(formData.get("folio") || "");
  const vuelo = String(formData.get("vuelo") || "");
  await asegurarSesion();
  const clave = await claveEquipo();
  const ok = !!clave && !!folio && (await guardarVueloRpc(clave, folio, vuelo));
  redirect(`/${lang}/equipo${ok ? "" : `?vuelo=${encodeURIComponent(folio)}`}#${folio}`);
}

export async function entrar(formData: FormData) {
  const clave = String(formData.get("clave") || "").trim().toLowerCase();
  const lang = String(formData.get("lang") || "es");
  if (!(await reservasEquipo(clave))) redirect(`/${lang}/equipo?error=1`);

  (await cookies()).set({
    name: COOKIE_EQUIPO,
    value: clave,
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
  redirect(`/${lang}/equipo`);
}

/** Paso 1 del acceso con correo: manda el código. Sólo a correos dados de alta. */
export async function enviarCodigo(formData: FormData) {
  const lang = String(formData.get("lang") || "es");
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const ok = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && (await pedirCodigo(email));
  redirect(`/${lang}/equipo?${ok ? "paso=codigo&" : "error=correo&"}email=${encodeURIComponent(email)}`);
}

/** Paso 2: valida el código y guarda la sesión (30 días). */
export async function entrarConCodigo(formData: FormData) {
  const lang = String(formData.get("lang") || "es");
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const tokens = await verificarCodigo(email, String(formData.get("codigo") || ""));
  if (!tokens) redirect(`/${lang}/equipo?paso=codigo&error=codigo&email=${encodeURIComponent(email)}`);
  await guardarSesion(tokens);
  redirect(`/${lang}/equipo`);
}

export async function salir(formData: FormData) {
  (await cookies()).delete(COOKIE_EQUIPO);
  await cerrarSesion();
  redirect(`/${String(formData.get("lang") || "es")}/equipo`);
}
