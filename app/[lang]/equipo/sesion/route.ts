import { redirect } from "next/navigation";
import { renovarSesion } from "@/lib/sesion-equipo";

/**
 * Renueva la sesión de /equipo cuando el token de acceso (1 h) ya venció.
 * La página no puede escribir cookies; por eso pasa por aquí y regresa.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  await renovarSesion();
  redirect(`/${lang}/equipo`);
}
