import { REGLA_KM } from "@/lib/service-limits";
import LegalPage from "../../_components/LegalPage";
import { pageMetadata } from "@/lib/seo";
import { path } from "@/lib/i18n";
import { LEGAL } from "@/lib/legal";
import { POLITICAS, MIN_ADVANCE_HOURS, URGENTE_HORAS, RECARGO_URGENTE_PCT, ESPERA_AEROPUERTO_MIN, ESPERA_OTROS_MIN, CANCELACION_HORAS, CANCELACION_RETENCION_PCT, ESPERA_ADICIONAL } from "@/lib/politicas";

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ lang: "es" }];
}

export async function generateMetadata() {
  return pageMetadata("es", "terms");
}

/**
 * Términos del servicio. Todo lo que se afirma aquí es lo que el sitio ya
 * hace: la anticipación mínima (lib/politicas.ts) está validada en el cotizador y en las dos
 * rutas de cobro, el precio con IVA sale de lib/booking.ts, el recargo de
 * aeropuerto y la espera por retraso de vuelo están en la lógica de precio, y
 * la confirmación al pagar es el flujo real (lib/booking-status.ts: el
 * cotizador sólo vende horarios con unidad, ver lib/agenda.ts).
 *
 * Los números de las políticas salen de lib/politicas.ts.
 *
 * La política de cancelación (más de 24 h: reembolso de lo pagado menos 15%;
 * menos de 24 h o no presentado: sin reembolso) la fijó el dueño el 6 de
 * octubre de 2026; sustituye la tabla 0/50/100% del 20 de septiembre. Se aplica a mano: no hay automatismo de reembolso, así
 * que el equipo la ejecuta desde Stripe al recibir el aviso.
 *
 * Su gemelo en inglés es app/[lang]/terms/page.tsx. Son el mismo documento:
 * cambiar uno sin el otro deja al sitio diciendo dos cosas distintas.
 */
export default function TerminosPage() {
  return (
    <LegalPage
      lang="es"
      page="terms"
      kicker="Condiciones del servicio"
      title="Términos del servicio"
      intro="Las reglas de una reserva en Elite Route, escritas como funcionan de verdad: qué incluye el precio, con cuánta anticipación se reserva, qué pasa si tu vuelo se retrasa y cómo se cambia o cancela un traslado."
    >
      <h2>Qué es una reserva</h2>
      <p>
        Al pagar en el cotizador solicitas un traslado privado con chofer para
        una fecha, hora, origen y destino determinados.{" "}
        <strong>{POLITICAS.es.confirmacion}</strong> {POLITICAS.es.excepcion}
      </p>

      <h2>Anticipación mínima</h2>
      <p>
        Los traslados se reservan con un mínimo de <strong>{MIN_ADVANCE_HOURS} horas de
        anticipación</strong>; con menos de {URGENTE_HORAS} horas se cobra un cargo de
        urgencia del {RECARGO_URGENTE_PCT}%. El cotizador no permite seleccionar un horario
        más cercano. Para algo más inmediato, escríbenos por WhatsApp al{" "}
        <a href={LEGAL.whatsappUrl}>{LEGAL.whatsapp}</a> y te decimos si hay
        unidad disponible.
      </p>

      <h2>Precio</h2>
      <p>
        El precio que ves en el cotizador es <strong>fijo y con IVA incluido</strong>.
        Se calcula a partir de la distancia y la duración estimadas de la ruta,
        la categoría de vehículo y, en el caso de las salidas desde aeropuerto,
        el cargo por estacionamiento y espera.
      </p>
      <ul>
        <li>El pago es <strong>completo, en un solo pago</strong> con tarjeta a través de Stripe, sin comisión para ti. No se aparta con anticipo.</li>
        <li>No hay cargos por tráfico, ni por horario nocturno, ni por casetas dentro de la ruta cotizada.</li>
        <li>Los cambios de ruta durante el servicio, las esperas adicionales solicitadas en el momento y las paradas no cotizadas se acuerdan y cobran aparte.</li>
        <li>En los servicios por hora y por día, el kilometraje incluido se muestra en el cotizador antes de pagar. {REGLA_KM.es}</li>
      </ul>

      <h2>Traslados desde aeropuerto</h2>
      <p>
        Las salidas desde cualquier aeropuerto incluyen{" "}
        <strong>estacionamiento y tiempo de espera por retraso de vuelo</strong>.
        Monitoreamos el vuelo y el chofer espera sin costo adicional todo lo
        que el vuelo se retrase. Para que funcione, danos tu número de vuelo al
        reservar. Una vez que aterrizas empiezan a correr los {ESPERA_AEROPUERTO_MIN} minutos de
        cortesía descritos abajo. {ESPERA_ADICIONAL.es}
      </p>

      <h2>Equipaje y pasajeros</h2>
      <p>
        Cada categoría de vehículo indica su capacidad de pasajeros y maletas en
        el cotizador. Si viajas con más equipaje del indicado —o con equipo
        especial— avísanos antes para asignar la unidad adecuada. El chofer
        puede rechazar carga que exceda la capacidad segura del vehículo. Si el
        equipaje excede la capacidad de la categoría reservada, será necesario
        cambiar de categoría con el ajuste de tarifa correspondiente.
      </p>

      <h2>Cambios y cancelaciones</h2>
      <p>
        Para cambiar o cancelar un traslado, escríbenos por WhatsApp al{" "}
        <a href={LEGAL.whatsappUrl}>{LEGAL.whatsapp}</a> o a{" "}
        <a href={`mailto:${LEGAL.correoComercial}`}>{LEGAL.correoComercial}</a>{" "}
        indicando el folio de tu reserva.
      </p>
      <p>
        <strong>Cancelaciones:</strong> con más de {CANCELACION_HORAS} horas de anticipación te
        reembolsamos lo pagado <strong>menos un {CANCELACION_RETENCION_PCT}%</strong>; con menos de {CANCELACION_HORAS}
        horas, o si el pasajero no se presenta, <strong>no hay reembolso</strong>. Las reservas confirmadas con menos de {CANCELACION_HORAS} horas de
        anticipación quedan sujetas a estas condiciones desde el momento de la
        confirmación.
      </p>
      <p>
        <strong>No presentarse</strong> significa, en el aeropuerto, {ESPERA_AEROPUERTO_MIN} minutos
        después de la hora real de aterrizaje; en cualquier otro punto, {ESPERA_OTROS_MIN}{" "}
        minutos después de la hora de recogida acordada. Antes de dar un servicio por no presentado intentamos comunicarnos
        contigo por los
        medios que nos dejaste al reservar —teléfono, WhatsApp y correo—. Si
        dentro de ese plazo no hay respuesta, el servicio se marca como no
        presentado y el chofer se retira.
      </p>
      <p>
        Los reembolsos se procesan por el mismo medio de pago, a través de
        Stripe, y el banco
        puede tardar varios días hábiles en reflejar el abono.
      </p>

      <h2>Responsabilidad</h2>
      <p>
        Prestamos el servicio con choferes licenciados y vehículos en
        condiciones de operar. No respondemos por retrasos causados por hechos
        fuera de nuestro control —tráfico extraordinario, bloqueos, condiciones
        meteorológicas o cierres viales— aunque haremos lo razonable por
        avisarte y ofrecer una alternativa.
      </p>
      <p>
        Revisa el vehículo al bajar: los objetos olvidados se resguardan y se
        devuelven cuando es posible localizarlos, pero no podemos garantizar su
        custodia.
      </p>

      <h2>Facturación</h2>
      <p>
        Emitimos factura CFDI a solicitud. Escribe a{" "}
        <a href={`mailto:${LEGAL.correoPrivacidad}`}>{LEGAL.correoPrivacidad}</a>{" "}
        con tus datos fiscales y el folio de la reserva. En la página de
        confirmación de pago encontrarás un enlace que arma esa solicitud por ti.
      </p>

      <h2>Datos personales</h2>
      <p>
        El tratamiento de tus datos se explica en el{" "}
        <a href={path("es", "privacy")}>aviso de privacidad</a>.
      </p>

      <h2>Ley aplicable</h2>
      <p>
        Estos términos se rigen por la legislación mexicana. Cualquier
        controversia se resolverá ante los tribunales competentes de la Ciudad
        de México.
      </p>
    </LegalPage>
  );
}
