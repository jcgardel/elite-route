import "server-only";
import { cookies } from "next/headers";
import { COOKIE_EQUIPO, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./reservas";

/**
 * ACCESO INDIVIDUAL A /equipo (12 dic 2026).
 *
 * Cada persona entra con su correo: Supabase Auth le manda un código de 6
 * dígitos (desde business@eliteroute.mx). Sólo entran los correos que están
 * en `privado.miembros_equipo` y tienen usuario creado: nadie se registra solo.
 *
 * La sesión se guarda en dos cookies httpOnly: el token de acceso (1 h) y el
 * de renovación (30 días). Las funciones de Postgres reconocen al miembro por
 * su token y anotan su nombre en la bitácora. La clave compartida sigue
 * funcionando mientras se hace el cambio.
 */
export const COOKIE_ACCESO = "er_eq_at";
export const COOKIE_RENUEVA = "er_eq_rt";
const DIAS_SESION = 30;

type Tokens = { access_token: string; refresh_token: string };

async function auth(ruta: string, cuerpo: Record<string, unknown>) {
  return fetch(`${SUPABASE_URL}/auth/v1/${ruta}`, {
    method: "POST",
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
    cache: "no-store",
  });
}

/** Manda el código al correo. Sólo a usuarios ya creados (no registra a nadie). */
export async function pedirCodigo(email: string): Promise<boolean> {
  const res = await auth("otp", { email: email.trim().toLowerCase(), create_user: false });
  return res.ok;
}

/** Valida el código; devuelve los tokens o null. */
export async function verificarCodigo(email: string, codigo: string): Promise<Tokens | null> {
  const res = await auth("verify", { type: "email", email: email.trim().toLowerCase(), token: codigo.replace(/\D/g, "") });
  if (!res.ok) return null;
  return (await res.json()) as Tokens;
}

async function renovar(refresh: string): Promise<Tokens | null> {
  const res = await auth("token?grant_type=refresh_token", { refresh_token: refresh });
  if (!res.ok) return null;
  return (await res.json()) as Tokens;
}

/** Guarda la sesión (sólo en acciones y rutas: los Server Components no pueden escribir cookies). */
export async function guardarSesion(t: Tokens) {
  const c = await cookies();
  const base = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/", maxAge: DIAS_SESION * 24 * 3600 };
  c.set({ name: COOKIE_ACCESO, value: t.access_token, ...base });
  c.set({ name: COOKIE_RENUEVA, value: t.refresh_token, ...base });
}

export async function cerrarSesion() {
  const c = await cookies();
  c.delete(COOKIE_ACCESO);
  c.delete(COOKIE_RENUEVA);
}

/** Segundos de vida que le quedan al token (lee `exp` sin verificar firma: eso lo hace Supabase). */
function vida(token: string) {
  try {
    const { exp } = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    return Number(exp) - Date.now() / 1000;
  } catch {
    return -1;
  }
}

/** Token de acceso vigente, o "" si no hay sesión o ya venció. */
export async function tokenEquipo(): Promise<string> {
  const at = (await cookies()).get(COOKIE_ACCESO)?.value || "";
  return at && vida(at) > 30 ? at : "";
}

/** Hay sesión pero el token venció y se puede renovar (la página manda a /equipo/sesion). */
export async function sesionPorRenovar(): Promise<boolean> {
  const c = await cookies();
  const at = c.get(COOKIE_ACCESO)?.value || "";
  return !!c.get(COOKIE_RENUEVA)?.value && (!at || vida(at) <= 30);
}

/** Renueva y guarda la sesión. Sólo en acciones y rutas. false si ya no se pudo (hay que entrar de nuevo). */
export async function renovarSesion(): Promise<boolean> {
  const rt = (await cookies()).get(COOKIE_RENUEVA)?.value || "";
  const t = rt ? await renovar(rt) : null;
  if (!t) {
    await cerrarSesion();
    return false;
  }
  await guardarSesion(t);
  return true;
}

/** En acciones: renueva si hace falta antes de llamar a Postgres. */
export async function asegurarSesion() {
  if (await sesionPorRenovar()) await renovarSesion();
}

/**
 * Lo que se manda como p_clave a Postgres: la clave compartida si la hay, o
 * "sesion" si se entra con correo (Postgres reconoce al miembro por su token
 * y no mira la clave). "" = no hay forma de entrar.
 */
export async function claveEquipo(): Promise<string> {
  const legado = (await cookies()).get(COOKIE_EQUIPO)?.value || "";
  if (await tokenEquipo()) return legado || "sesion";
  return legado;
}
