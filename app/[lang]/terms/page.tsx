import { REGLA_KM } from "@/lib/service-limits";
import LegalPage from "../../_components/LegalPage";
import { pageMetadata } from "@/lib/seo";
import { path } from "@/lib/i18n";
import { LEGAL } from "@/lib/legal";
import { POLITICAS, MIN_ADVANCE_HOURS, URGENTE_HORAS, RECARGO_URGENTE_PCT, ESPERA_AEROPUERTO_MIN, ESPERA_OTROS_MIN, CANCELACION_HORAS, CANCELACION_RETENCION_PCT, ESPERA_ADICIONAL } from "@/lib/politicas";

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ lang: "en" }];
}

export async function generateMetadata() {
  return pageMetadata("en", "terms");
}

/**
 * La versión en inglés de los términos, traducida de /es/terminos.
 *
 * Como en el aviso de privacidad, el original en español es el que rige: el
 * contrato se celebra en México y se juzga en tribunales mexicanos. Los dos
 * archivos se cambian juntos o no se cambia ninguno.
 *
 * La política de cancelación (más de 24 h: reembolso de lo pagado menos 15%;
 * menos de 24 h o no presentado: sin reembolso) la fijó el dueño el 6 de
 * noviembre de 2026 (antes 25%). Se aplica a mano desde Stripe.
 */
export default function TermsPage() {
  return (
    <LegalPage
      lang="en"
      page="terms"
      kicker="Service conditions"
      title="Terms of service"
      intro="The rules of an Elite Route booking, written the way they actually work: what the price covers, how far ahead you book, what happens if your flight is delayed, and how a transfer is changed or cancelled."
    >
      <div className="lg-note">
        <p>
          This is a translation provided for convenience. In case of any
          discrepancy, the Spanish version at{" "}
          <a href={path("es", "terms")}>eliteroute.mx/es/terminos</a> prevails,
          as it is the one governed by Mexican law.
        </p>
      </div>

      <h2>What a booking is</h2>
      <p>
        By paying through the quote form you are requesting a private transfer
        with a chauffeur for a given date, time, pickup and destination.{" "}
        <strong>{POLITICAS.en.confirmacion}</strong> {POLITICAS.en.excepcion}
      </p>

      <h2>Minimum notice</h2>
      <p>
        Transfers are booked at least <strong>{MIN_ADVANCE_HOURS} hours in advance</strong>; under {URGENTE_HORAS} hours a {RECARGO_URGENTE_PCT}%
        urgent-service fee applies. The
        quote form will not let you pick a closer time. For anything more
        immediate, message us on WhatsApp at{" "}
        <a href={LEGAL.whatsappUrl}>{LEGAL.whatsapp}</a> and we will tell you
        whether a vehicle is free.
      </p>

      <h2>Price</h2>
      <p>
        The price shown in the quote form is <strong>fixed and includes VAT</strong>.
        It is calculated from the estimated distance and duration of the route,
        the vehicle category and, for airport pickups, the parking and waiting
        charge.
      </p>
      <ul>
        <li>Payment is made <strong>in full, in a single payment</strong> by card through Stripe, with no fee to you. Bookings are not held with a deposit.</li>
        <li>There are no surcharges for traffic, for night hours, or for tolls within the quoted route.</li>
        <li>Route changes during the service, extra waiting requested on the spot, and stops that were not quoted are agreed and charged separately.</li>
        <li>On hourly and daily services, the included mileage is shown in the quote form before you pay. {REGLA_KM.en}</li>
      </ul>

      <h2>Airport pickups</h2>
      <p>
        Pickups from any airport include{" "}
        <strong>parking and waiting time for flight delays</strong>. We track the
        flight and the chauffeur waits out the whole delay at no extra cost. For
        that to work, give us your flight number when you book. Once you have
        landed, the {ESPERA_AEROPUERTO_MIN} courtesy minutes described below start running. {ESPERA_ADICIONAL.en}
      </p>

      <h2>Luggage and passengers</h2>
      <p>
        Each vehicle category states its passenger and luggage capacity in the
        quote form. If you are travelling with more luggage than listed — or
        with special equipment — tell us beforehand so we can assign the right
        vehicle. The chauffeur may refuse a load that exceeds what the vehicle
        can carry safely. If the luggage exceeds the capacity of the booked
        category, a change of category with the corresponding fare adjustment
        will be required.
      </p>

      <h2>Changes and cancellations</h2>
      <p>
        To change or cancel a transfer, message us on WhatsApp at{" "}
        <a href={LEGAL.whatsappUrl}>{LEGAL.whatsapp}</a> or write to{" "}
        <a href={`mailto:${LEGAL.correoComercial}`}>{LEGAL.correoComercial}</a>{" "}
        quoting your booking reference.
      </p>
      <p>
        <strong>Cancellations:</strong> more than {CANCELACION_HORAS} hours before pickup, we
        refund what you paid <strong>minus {CANCELACION_RETENCION_PCT}%</strong>; within {CANCELACION_HORAS} hours, or in
        case of no-show, <strong>there is no refund</strong>. Bookings
        confirmed less than {CANCELACION_HORAS} hours before pickup are subject to these terms
        from the moment of confirmation.
      </p>
      <p>
        <strong>No-show</strong> means, at the airport, {ESPERA_AEROPUERTO_MIN} minutes after the
        actual landing time; elsewhere, {ESPERA_OTROS_MIN} minutes after the scheduled pickup
        time. Before recording a service as a no-show we try to
        reach you through the channels you gave us when booking — phone,
        WhatsApp and
        email. If there is no reply within that window, the service is recorded
        as a no-show and the chauffeur leaves.
      </p>
      <p>
        Refunds are processed through the original payment method via Stripe.
        The bank may take
        several business days to show the credit.
      </p>

      <h2>Liability</h2>
      <p>
        We provide the service with licensed chauffeurs and roadworthy vehicles.
        We are not liable for delays caused by events outside our control —
        extraordinary traffic, roadblocks, weather or road closures — though we
        will do what is reasonable to warn you and offer an alternative.
      </p>
      <p>
        Check the vehicle before you get out: items left behind are kept and
        returned when they can be traced, but we cannot guarantee their custody.
      </p>

      <h2>Invoicing</h2>
      <p>
        We issue CFDI invoices on request. Write to{" "}
        <a href={`mailto:${LEGAL.correoPrivacidad}`}>{LEGAL.correoPrivacidad}</a>{" "}
        with your tax details and the booking reference. The payment
        confirmation page carries a link that composes that request for you.
      </p>

      <h2>Personal data</h2>
      <p>
        How your data is handled is explained in the{" "}
        <a href={path("en", "privacy")}>privacy notice</a>.
      </p>

      <h2>Governing law</h2>
      <p>
        These terms are governed by Mexican law. Any dispute will be resolved
        before the competent courts of Mexico City.
      </p>
    </LegalPage>
  );
}
