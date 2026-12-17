import { NextResponse, after } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { revisionPendiente } from "@/lib/agente-datos";
import { avisarEquipo, recordarSolicitud } from "@/lib/agente-telegram";
import { agenteActivo, continuarChat } from "@/lib/agente-whatsapp";

/**
 * Cada 5 minutos, desde pg_cron en Supabase: el seguimiento único a quien no
 * contestó una cotización o no pagó, y el recordatorio al equipo cuando una
 * pregunta lleva 10 minutos sin respuesta. Las reglas están en `wa_revision`.
 */
export const maxDuration = 60;

function autorizado(req: Request) {
  const token = process.env.AGENTE_CRON_TOKEN;
  const recibido = req.headers.get("authorization") || "";
  const esperado = `Bearer ${token}`;
  return Boolean(token) && recibido.length === esperado.length && timingSafeEqual(Buffer.from(recibido), Buffer.from(esperado));
}

export async function POST(req: Request) {
  if (!autorizado(req)) return new NextResponse(null, { status: 401 });
  if (!agenteActivo()) return NextResponse.json({ activo: false });

  after(async () => {
    const { seguimiento, sin_respuesta, atrasada } = await revisionPendiente();
    await Promise.allSettled([
      ...atrasada.map(recordarSolicitud),
      ...sin_respuesta.map((c) =>
        avisarEquipo(
          `😶 No respondió al seguimiento (${c.etapa === "link" ? "tiene link sin pagar" : "cotizado"})\n👤 ${c.nombre || "Cliente"} · +${c.telefono}\nhttps://wa.me/${c.telefono}`,
        ),
      ),
      ...seguimiento.map((c) =>
        continuarChat(
          c.telefono,
          c.etapa === "link"
            ? "El cliente recibió el link y no ha pagado. Mándale UN recordatorio breve y cordial con el mismo link, y pregunta si tiene alguna duda o problema con el pago. Sin presionar, sin descuentos y sin anticipos."
            : "El cliente no contestó la cotización. Mándale UN seguimiento breve y cordial y pregunta si quiere reservar o tiene alguna duda. Sin presionar, sin descuentos y sin anticipos.",
        ),
      ),
    ]);
  });
  return NextResponse.json({ activo: true });
}
