import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { sendPaidBookingNotification, sendClientConfirmationEmail } from "@/lib/payment-notifications";
import { getStripe } from "@/lib/stripe";
import { enviarConversionGa4 } from "@/lib/analytics-server";
import { apartar, ventanaDeOcupacion } from "@/lib/agenda";
import { registrarReserva, cancelarReserva } from "@/lib/reservas";
import { avisarPagoPorWhatsapp } from "@/lib/agente-pago";

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Webhook no configurado" }, { status: 400 });
  }

  const body = await req.text();
  let event: Stripe.Event;

  try {
    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (error) {
    console.error("Stripe webhook signature error:", error);
    return NextResponse.json({ error: "Firma inválida" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    console.info("Elite Route payment completed:", {
      sessionId: session.id,
      amountTotal: session.amount_total,
      customerEmail: session.customer_details?.email,
      metadata: session.metadata,
    });

    // LA CONVERSIÓN DE GA4 VA APARTE Y NO ENTRA EN `avisado`.
    //
    // Es medición, no aviso: si GA4 está caído, la reserva está atendida
    // igual y devolver 500 haría que Stripe reintentara —y volviera a mandar
    // el correo al cliente— por un fallo que no le importa a nadie. Entra en
    // el mismo `allSettled` sólo para no dejar una promesa suelta.
    const [notificationResult, clientEmailResult, ga4Result, agendaResult, registroResult] = await Promise.allSettled([
      sendPaidBookingNotification(session),
      sendClientConfirmationEmail(session),
      enviarConversionGa4(session),
      // APARTAR LA UNIDAD. Se hace aquí y no en el checkout a propósito: una
      // sesión de pago abierta y abandonada no debe bloquear a nadie. Entra
      // en el mismo `allSettled` y NO cuenta para `avisado`: si Redis está
      // caído, la reserva está cobrada y atendida igual, y devolver 500 haría
      // que Stripe reintentara el correo al cliente por un fallo de agenda.
      (async () => {
        const m = session.metadata || {};
        const v = ventanaDeOcupacion({
          serviceDate: String(m.serviceDate || ""),
          serviceTime: String(m.serviceTime || ""),
          serviceType: m.serviceType === "hour" || m.serviceType === "day" ? m.serviceType : "route",
          minutes: Number(m.minutes) || 0,
          rentalHours: Number(m.rentalHours) || 0,
          km: Number(m.km) || 0,
          redondo: m.redondo === "true",
          horasEspera: Number(m.horasEspera) || 0,
          airportPickup: m.airportPickup === "true",
        });
        if (!v || !m.category) return { apuntado: false, motivo: "sin datos" };
        if (m.escalade === "true") await apartar("escalade", v, session.id);
        return apartar(m.category as Parameters<typeof apartar>[0], v, session.id);
      })(),
      // REGISTRO CENTRAL (Supabase). Tampoco cuenta para `avisado`: si falla,
      // el cruce con Stripe cada 12 h la recupera. Ver lib/reservas.ts.
      registrarReserva(session),
    ]);

    console.info("Elite Route registro:", {
      sessionId: session.id,
      result: registroResult.status === "fulfilled" ? registroResult.value : String(registroResult.reason),
    });

    // Folio y recibo por WhatsApp, sólo si la venta la cerró el agente. Va
    // después del registro porque necesita el folio, y si falla no cuenta:
    // la reserva está cobrada y el correo ya salió.
    await avisarPagoPorWhatsapp(
      session,
      registroResult.status === "fulfilled" ? registroResult.value.folio : null,
    ).catch((error) => console.error("Elite Route WhatsApp de pago:", error));

    console.info("Elite Route agenda:", {
      sessionId: session.id,
      result: agendaResult.status === "fulfilled" ? agendaResult.value : "error",
    });

    console.info("Elite Route GA4 conversion:", {
      sessionId: session.id,
      result: ga4Result.status === "fulfilled" ? ga4Result.value : "error",
    });

    if (notificationResult.status === "fulfilled") {
      console.info("Elite Route operator notification:", {
        sessionId: session.id,
        sent: notificationResult.value.sent,
      });
    } else {
      console.error("Elite Route operator notification error:", notificationResult.reason);
    }

    if (clientEmailResult.status === "fulfilled") {
      console.info("Elite Route client confirmation email sent:", session.customer_details?.email);
    } else {
      console.error("Elite Route client email error:", clientEmailResult.reason);
    }

    /**
     * SI NO SE AVISÓ A NADIE, ESTO NO FUE UN ÉXITO.
     *
     * Antes del 28 de septiembre de 2026 esta ruta contestaba 200 pasara lo
     * que pasara. El único trabajo del webhook es avisar de que entró una
     * reserva; cuando ninguno de los canales lo consigue, devolver 200 es
     * mentirle a Stripe, y su panel enseñaba 0% de error mientras cuatro
     * reservas pagadas se quedaban sin atender.
     *
     * Con un 5xx, Stripe hace dos cosas que aquí valen oro: marca el endpoint
     * en rojo —se ve sin tener que ir a buscarlo— y REINTENTA durante días,
     * así que en cuanto el correo o el WhatsApp vuelvan a funcionar, los
     * avisos pendientes se entregan solos, sin tener que rescatarlos a mano.
     *
     * El cobro no se toca: ya ocurrió y es válido. Lo que se reintenta es el
     * aviso.
     */
    const avisado =
      notificationResult.status === "fulfilled" && notificationResult.value.sent === true;

    if (!avisado) {
      return NextResponse.json(
        { error: "Reserva cobrada pero no se pudo avisar por ningún canal" },
        { status: 500 },
      );
    }
  }

  if (event.type === "charge.refunded") {
    const charge = event.data.object as Stripe.Charge;
    try {
      console.info("Elite Route cancelación:", { chargeId: charge.id, result: await cancelarReserva(charge) });
    } catch (error) {
      console.error("Elite Route cancelación error:", error);
    }
  }

  return NextResponse.json({ received: true });
}
