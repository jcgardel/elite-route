/**
 * Las diez preguntas frecuentes de /tarifas y /rates.
 *
 * VIVEN AQUÍ Y NO EN TarifasClient.tsx porque hacen falta en los dos lados:
 * el componente las pinta —y es `"use client"`— y la página de servidor las
 * declara en JSON-LD. Un módulo marcado como cliente no se puede llamar desde
 * el servidor, así que mientras estuvieron dentro del componente la página no
 * podía leerlas: el `build` falla con "Attempted to call ratesFaqs() from the
 * server".
 *
 * La alternativa era escribirlas dos veces, y eso es justo lo que no puede
 * pasar: un `FAQPage` que no coincide con las preguntas visibles no sirve de
 * nada y Google lo puede tratar como esquema engañoso. Un solo sitio, leído
 * desde los dos.
 *
 * Sin `server-only` a propósito: este archivo cruza al navegador, y puede,
 * porque es texto que ya se ve en la página. Lo que no puede cruzar son las
 * distancias y el tarifario.
 */
import { vehicles, CAPACIDAD } from "./vehicles";
import { LEGAL } from "./legal";
import {
  ESPERA_AEROPUERTO_MIN,
  ESPERA_OTROS_MIN,
  ESPERA_ADICIONAL,
  MIN_ADVANCE_HOURS,
  URGENTE_HORAS,
  RECARGO_URGENTE_PCT,
  CANCELACION_HORAS,
  CANCELACION_RETENCION_PCT,
} from "./politicas";
import type { Lang } from "./i18n";

export const RATES_FAQS: Record<Lang, Array<[string, string]>> = {
  es: [
    [`¿Los precios incluyen IVA?`, `Sí. Todos los precios que ves en esta página y en el cotizador incluyen IVA (16%). No hay cargos ocultos ni sorpresas al final del servicio.`],
    [`¿Por qué los traslados desde el aeropuerto cuestan más que hacia el aeropuerto?`, `Los traslados de salida desde cualquier aeropuerto incluyen un cargo por estacionamiento y tiempo de espera por posibles retrasos de vuelo. Monitoreamos tu vuelo en tiempo real y el chofer ajusta su hora de llegada sin cobrar extra.`],
    [`¿Qué pasa si mi vuelo se retrasa?`, `Nada mientras el vuelo siga en el aire: monitoreamos tu número de vuelo en tiempo real y el chofer ajusta su hora sin cobrar extra, por largo que sea el retraso. El cargo por espera ya está incluido en la tarifa de salida desde aeropuerto. Ya en tierra, tienes ${ESPERA_AEROPUERTO_MIN} minutos de cortesía desde la hora real de aterrizaje para encontrarte con tu chofer. ${ESPERA_ADICIONAL.es}`],
    [`¿Puedo pagar con tarjeta de crédito o débito?`, `Sí. Aceptamos todas las tarjetas de crédito y débito mediante pago seguro con Stripe, en un solo pago completo al reservar. También puedes coordinar tu reserva por WhatsApp.`],
    [`¿Emiten factura?`, `Sí. Emitimos factura CFDI para todos los servicios. Escríbenos a ${LEGAL.correoPrivacidad} con tus datos fiscales.`],
    [`¿Cuánto tiempo de anticipación necesito para reservar?`, `Se requiere un mínimo de ${MIN_ADVANCE_HOURS} horas de anticipación; con menos de ${URGENTE_HORAS} horas aplica un cargo de urgencia del ${RECARGO_URGENTE_PCT}%. Para servicios en horario de madrugada o rutas foráneas, lo ideal es reservar con 24 horas de antelación.`],
    [`¿Qué pasa si cancelo?`, `Si avisas con más de ${CANCELACION_HORAS} horas de anticipación, te reembolsamos lo pagado menos un ${CANCELACION_RETENCION_PCT}%. Con menos de ${CANCELACION_HORAS} horas, o si el pasajero no se presenta, no hay reembolso. Los reembolsos se procesan por el mismo medio de pago.`],
    [`¿Qué pasa si no llego a la hora acordada?`, `En el aeropuerto tienes ${ESPERA_AEROPUERTO_MIN} minutos desde la hora real de aterrizaje; en cualquier otro punto, ${ESPERA_OTROS_MIN} minutos desde la hora acordada. Si no logramos localizarte por teléfono, WhatsApp ni correo, el servicio se marca como no presentado, se cobra al 100% y el chofer se retira.`],
    [`¿Cuál es la diferencia entre ${vehicles.sedan.name}, ${vehicles.executive.name} y ${vehicles.suv.name}?`, `${vehicles.sedan.name}: ideal para 1-${CAPACIDAD.sedan.pax} pasajeros con equipaje ligero. ${vehicles.executive.name}: vehículos premium para 1-${CAPACIDAD.executive.pax} pasajeros, mayor confort y espacio. ${vehicles.minivan.name}: grupos de hasta ${CAPACIDAD.minivan.pax} personas, con un máximo de ${CAPACIDAD.minivan.maletas} maletas. ${vehicles.suv.name}: el nivel más alto de lujo para 1-${CAPACIDAD.suv.pax} pasajeros.`],
    [`¿Hacen traslados a Querétaro, Cuernavaca u otras ciudades?`, `Sí. Cubrimos rutas foráneas a cualquier destino desde Ciudad de México. Escríbenos a ${LEGAL.correoComercial} o usa el cotizador para calcular el precio exacto.`],
  ],
  en: [
    [`Do the prices include VAT?`, `Yes. Every price on this page and in the quote form includes 16% VAT. There are no hidden charges and no surprises at the end of the ride.`],
    [`Why do transfers from the airport cost more than transfers to it?`, `Pickups at any airport include a parking charge and waiting time for possible flight delays. We track your flight in real time and the chauffeur adjusts their arrival at no extra cost.`],
    [`What happens if my flight is delayed?`, `Nothing while the flight is in the air: we track your flight number in real time and the chauffeur adjusts their timing at no extra cost, however long the delay. The waiting charge is already included in the airport pickup fare. Once you are on the ground you have ${ESPERA_AEROPUERTO_MIN} courtesy minutes from the actual landing time to meet your chauffeur. ${ESPERA_ADICIONAL.en}`],
    [`Can I pay by credit or debit card?`, `Yes. We accept every credit and debit card through secure payment with Stripe, in a single full payment when you book. You can also arrange your booking over WhatsApp.`],
    [`Do you issue invoices?`, `Yes. We issue Mexican CFDI invoices for every service. Write to ${LEGAL.correoPrivacidad} with your tax details.`],
    [`How far in advance do I need to book?`, `A minimum of ${MIN_ADVANCE_HOURS} hours' notice is required; under ${URGENTE_HORAS} hours a ${RECARGO_URGENTE_PCT}% urgent-service fee applies. For early-morning services or out-of-town routes, 24 hours ahead is ideal.`],
    [`What happens if I cancel?`, `If you tell us more than ${CANCELACION_HORAS} hours before pickup, we refund what you paid minus ${CANCELACION_RETENCION_PCT}%. Within ${CANCELACION_HORAS} hours, or in case of no-show, there is no refund. Refunds are processed through the original payment method.`],
    [`What if I am not there at the agreed time?`, `At the airport you have ${ESPERA_AEROPUERTO_MIN} minutes from the actual landing time; anywhere else, ${ESPERA_OTROS_MIN} minutes from the agreed time. If we cannot reach you by phone, WhatsApp or email, the service is recorded as a no-show, charged in full, and the chauffeur leaves.`],
    [`What is the difference between ${vehicles.sedan.name}, ${vehicles.executive.name} and ${vehicles.suv.name}?`, `${vehicles.sedan.name}: ideal for 1-${CAPACIDAD.sedan.pax} passengers with light luggage. ${vehicles.executive.name}: premium vehicles for 1-${CAPACIDAD.executive.pax} passengers, with more comfort and space. ${vehicles.minivan.name}: groups of up to ${CAPACIDAD.minivan.pax}, with a maximum of ${CAPACIDAD.minivan.maletas} suitcases. ${vehicles.suv.name}: the highest level of luxury, for 1-${CAPACIDAD.suv.pax} passengers.`],
    [`Do you drive to Querétaro, Cuernavaca or other cities?`, `Yes. We cover out-of-town routes to any destination from Mexico City. Write to ${LEGAL.correoComercial} or use the quote form to calculate the exact price.`],
  ],
};
