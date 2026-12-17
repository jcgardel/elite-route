import "server-only";
import { leerSolicitud, moverSolicitud, pausarChat, type DatosDisponibilidad, type Solicitud } from "./agente-datos";
import { contestarBoton, editarAviso, tecladoDisponibilidad, tecladoTomado } from "./agente-telegram";
import { enviarPagoRecibido } from "./agente-pago";
import { continuarChat } from "./agente-whatsapp";
import { vehicles } from "./booking";

/**
 * LO QUE PASA CUANDO ALGUIEN DEL EQUIPO TOCA UN BOTÓN en Telegram.
 *
 * El primero que contesta gana: `moverSolicitud` cambia el estado una sola
 * vez, y a los demás se les dice quién se adelantó.
 */
export type BotonTocado = { id: string; data: string; quien: string; mensaje: number; texto: string };

const yaContestada = (s: Solicitud | null) =>
  s?.estado === "reemplazada" ? "El cliente cambió la fecha: hay una pregunta más nueva." : s?.quien ? `Ya contestó ${s.quien}.` : "Ya no está vigente.";

/** El "⏰ SIGUE SIN RESPUESTA" de un recordatorio sobra cuando ya contestaron. */
const limpio = (t: string) => t.replace(/^⏰[^\n]*\n+/, "");

export async function procesarBoton(b: BotonTocado) {
  const [tipo, id, ...resto] = b.data.split("|");

  if (tipo === "d") {
    const marcadas = Number(resto[0]) || 0;
    const accion = resto[1] || "";
    const s = await leerSolicitud(id);
    if (!s || s.estado !== "abierta") return contestarBoton(b.id, yaContestada(s));
    const { categorias } = s.datos as unknown as DatosDisponibilidad;

    if (accion.startsWith("t")) {
      await contestarBoton(b.id);
      return editarAviso(b.mensaje, b.texto, tecladoDisponibilidad(id, categorias, marcadas ^ (1 << Number(accion.slice(1)))));
    }
    if (accion === "ok" && !marcadas) return contestarBoton(b.id, "Marquen al menos una, o toquen Ninguna.");

    const libres = accion === "ok" ? categorias.filter((_, i) => marcadas & (1 << i)) : [];
    const movida = await moverSolicitud(id, ["abierta"], "resuelta", b.quien, { libres });
    if (!movida) return contestarBoton(b.id, yaContestada(await leerSolicitud(id)));
    await contestarBoton(b.id, "Listo, el bot sigue con el cliente.");

    if (libres.length) {
      const nombres = libres.map((c) => vehicles[c].name).join(", ");
      await editarAviso(b.mensaje, `${limpio(b.texto)}\n\n✅ Libres: ${nombres} · confirmó ${b.quien}`);
      return continuarChat(s.telefono, `El equipo confirmó disponibilidad. Categorías libres: ${nombres}. Usa cotizar y ofrécele las opciones al cliente.`);
    }
    await editarAviso(b.mensaje, `${limpio(b.texto)}\n\n❌ Sin unidad · confirmó ${b.quien}`);
    return continuarChat(
      s.telefono,
      "No hay ninguna unidad libre para esa fecha y hora. Dile al cliente que ese horario ya está reservado y que en breve una persona del equipo le propone otro horario o fecha. No propongas tú ninguno.",
      { persona: "No hay unidad para lo que pidió. Propónganle otro horario o fecha." },
    );
  }

  if (tipo === "h") {
    if (resto[0] === "toma") {
      const movida = await moverSolicitud(id, ["abierta"], "tomada", b.quien);
      if (!movida) return contestarBoton(b.id, yaContestada(await leerSolicitud(id)));
      await contestarBoton(b.id, "Es tuyo. El bot no contesta hasta que lo devuelvas.");
      return editarAviso(b.mensaje, `${limpio(b.texto)}\n\n👤 Lo atiende ${b.quien}`, tecladoTomado(id));
    }
    const movida = await moverSolicitud(id, ["abierta", "tomada"], "devuelta", b.quien);
    if (!movida) return contestarBoton(b.id, yaContestada(await leerSolicitud(id)));
    await pausarChat(movida.telefono, 0);
    await contestarBoton(b.id, "El bot vuelve a atender este chat.");
    return editarAviso(b.mensaje, `${limpio(b.texto)}\n\n🤖 ${b.quien} lo devolvió al bot`);
  }

  if (tipo === "p") {
    const aprueba = resto[0] === "ok";
    const movida = await moverSolicitud(id, ["abierta"], aprueba ? "aprobado" : "rechazado", b.quien);
    if (!movida) return contestarBoton(b.id, yaContestada(await leerSolicitud(id)));
    await contestarBoton(b.id, aprueba ? "Aprobado." : "No aprobado.");
    await editarAviso(
      b.mensaje,
      `${limpio(b.texto)}\n\n${aprueba ? `✅ Aprobó ${b.quien}` : `⛔ No aprobó ${b.quien}. No asignen unidad: Dirección decide el reembolso.`}`,
    );
    if (aprueba) await enviarPagoRecibido(movida.telefono, String(movida.datos.texto || ""), String(movida.datos.folio || ""));
    return;
  }

  return contestarBoton(b.id);
}
