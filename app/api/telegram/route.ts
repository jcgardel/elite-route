import { NextResponse, after } from "next/server";
import { esGrupoDelEquipo, telegramAutorizado } from "@/lib/agente-telegram";
import { procesarBoton } from "@/lib/agente-botones";

/**
 * Botones de Telegram del agente de WhatsApp. Contesta 200 de inmediato y
 * trabaja después: tras confirmar disponibilidad, el agente tarda unos
 * segundos en cotizar, y Telegram repite el aviso si no se le contesta.
 */
export const maxDuration = 60;

type Actualizacion = {
  callback_query?: {
    id: string;
    data?: string;
    from?: { first_name?: string; username?: string };
    message?: { message_id: number; text?: string; chat?: { id: number } };
  };
};

export async function POST(req: Request) {
  if (!telegramAutorizado(req)) return new NextResponse(null, { status: 401 });
  const q = ((await req.json().catch(() => null)) as Actualizacion | null)?.callback_query;
  if (q?.data && q.message && esGrupoDelEquipo(q.message.chat?.id)) {
    const boton = {
      id: q.id,
      data: q.data,
      quien: q.from?.first_name || q.from?.username || "alguien del equipo",
      mensaje: q.message.message_id,
      texto: q.message.text || "",
    };
    after(() => procesarBoton(boton).catch((error) => console.error("Agente WhatsApp: botón de Telegram", error)));
  }
  return new NextResponse(null, { status: 200 });
}
