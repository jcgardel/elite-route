import { MIN_ADVANCE_HOURS, URGENTE_HORAS, RECARGO_URGENTE_PCT } from "@/lib/politicas";
import Link from "next/link";
import WhatsAppLink from "./WhatsAppLink";
import { SiteFooter, SiteHeader } from "./SiteChrome";
import { calculatePrice } from "@/lib/booking";
import { conMinimoValle } from "@/lib/zona-centro";
import { vehicles, type Category } from "@/lib/vehicles";
import { path, type Lang } from "@/lib/i18n";
import { ROUTE_KEYS, ROUTES, routePath, type RouteKey } from "@/lib/routes";
import { LEGS, aeropuertoDeLeg } from "@/lib/distances";
import {
  GOOGLE_PLACE_URL,
  GOOGLE_RATING,
  GOOGLE_REVIEW_COUNT,
  REVIEWS,
  TRANSFERS_PER_YEAR,
  YEARS_OPERATING,
} from "@/lib/social-proof";

/**
 * La página de una ruta concreta: AICM → Polanco, AIFA → CDMX, y las demás.
 *
 * Existe porque nadie busca "transporte ejecutivo". Se busca "traslado AICM a
 * Polanco precio", con origen, destino y la palabra precio, y hasta ahora esa
 * búsqueda aterrizaba en /tarifas —una página sobre TODAS las rutas— que
 * competía contra páginas dedicadas a esa ruta exacta.
 *
 * Los precios no se escriben: los calcula `calculatePrice` con los mismos
 * kilómetros que publica /tarifas, así que no hay forma de que una página
 * diga un número y otra diga otro.
 */

const cats: Category[] = ["sedan", "executive", "minivan", "suv"];

function mxn(n: number) {
  return "$" + n.toLocaleString("es-MX");
}

const TX = {
  es: {
    navRates: "Tarifas",
    navQuote: "Cotizar",
    navQuoteFull: "Cotizar traslado",
    kicker: (a: string, z: string) => `${a} → ${z}`,
    distance: "Distancia",
    duration: "Duración aprox.",
    price: "Desde",
    minutes: (n: number) => `${n} min`,
    km: (n: number) => `${n} km`,
    tableTitle: "Precio por vehículo",
    tableNote:
      "Precios finales en pesos, IVA incluido. La salida desde aeropuerto incluye estacionamiento y espera por retraso de vuelo; por eso cuesta más que el trayecto de ida hacia el aeropuerto.",
    colVehicle: "Vehículo",
    colPrice: "Precio del traslado",
    tableNoteUnico:
      "Precios finales en pesos, IVA incluido, con casetas y combustible. Esta ruta no sale del aeropuerto, así que no lleva el recargo de estacionamiento y espera.",
    fromAirport: (a: string) => `Desde ${a}`,
    toAirport: (a: string) => `Hacia ${a}`,
    /*
      EL BLOQUE DE IDA Y VUELTA EN EL DÍA, sólo en las foráneas.

      POR QUÉ NO ES EL SERVICIO POR HORAS. Ninguna foránea cabe en él. Hoy
      incluye 25 km por hora, así que un día completo de diez horas cubre 250,
      y el viaje redondo son 210 a Cuernavaca, 270 a Puebla, 310 a Valle de
      Bravo, 440 a Querétaro y 580 a San Miguel: sólo Cuernavaca entra, y el
      dueño dejó el servicio por horas limitado a la CDMX y a los aeropuertos
      de AIFA y Toluca. Teotihuacán sí cabe —unos 100 km redondos— y por eso
      aquélla tiene tabla por horas y éstas no.

      QUÉ CAMBIÓ EL 2 DE OCTUBRE DE 2026. Hasta esa fecha este bloque mandaba
      a cotizar por WhatsApp, porque no había forma de reservarlo. Ahora el
      cotizador lo vende: en estas rutas aparece la casilla de viaje redondo.
      El texto cambió con el producto —seguir diciendo "te lo cotizamos" cuando
      ya se puede pagar en línea mandaría a la gente al canal lento por nada—.
    */
    diaTitle: "¿Ir y volver el mismo día?",
    diaCopy:
      "La tabla de arriba es el traslado sencillo, en un sentido. Si quieres ir, pasar el día y volver con el mismo chofer esperándote, resérvalo como viaje redondo en el cotizador: normalmente cuesta menos que dos traslados por separado e incluye dos horas de espera.",
    diaAlt:
      "Pon tu origen y este destino, continúa al paso 2 y marca «viaje redondo». Si necesitas más espera, puedes añadir horas antes de pagar.",
    diaBtn: "Reservar viaje redondo",
    aboutTitle: "Sobre esta ruta",
    includedTitle: "Qué incluye",
    included: [
      "Chofer profesional y vehículo en condiciones de operar.",
      "Precio fijo con IVA: no cambia por tráfico, horario nocturno ni casetas de la ruta cotizada.",
      "Monitoreo del vuelo y espera sin costo si llega tarde, en las salidas desde aeropuerto.",
      "Factura CFDI a solicitud.",
    ],
    faqTitle: "Preguntas frecuentes",
    ctaTitle: "Reserva esta ruta",
    ctaCopy:
      `El cotizador calcula el precio exacto con tu dirección real y te deja pagar con tarjeta. Mínimo ${MIN_ADVANCE_HOURS} horas de anticipación; con menos de ${URGENTE_HORAS} horas aplica un cargo de urgencia del ${RECARGO_URGENTE_PCT}%.`,
    ctaBtn: "Cotizar ahora",
    othersTitle: "Otras rutas",
    allRates: "Ver todas las tarifas",
    allExecutive: "Todos los servicios",
    allAirport: "Traslados de aeropuerto",
    trustTitle: "Quién te va a llevar",
    trustRating: `${GOOGLE_REVIEW_COUNT} reseñas en Google`,
    trustSeeAll: "Ver las reseñas en Google",
    trustYears: `+${YEARS_OPERATING} años`,
    trustYearsLabel: "de experiencia en el sector",
    trustVolume: `+${TRANSFERS_PER_YEAR}`,
    trustVolumeLabel: "viajes por año",
    trustPayValue: "Pago con tarjeta",
    trustPayLabel: "procesado por Stripe; la tarjeta no pasa por este sitio",
    footPay: "Pago seguro con",
    footTerms: "Términos",
    footPrivacy: "Aviso de privacidad",
  },
  en: {
    navRates: "Rates",
    // Corto a propósito: "Get a quote" mide 87 px y desbordaba la barra
    // en una pantalla de 360. El texto completo va en el aria-label.
    navQuote: "Quote",
    navQuoteFull: "Get a quote",
    kicker: (a: string, z: string) => `${a} → ${z}`,
    distance: "Distance",
    duration: "Approx. time",
    price: "From",
    minutes: (n: number) => `${n} min`,
    km: (n: number) => `${n} km`,
    tableTitle: "Price by vehicle",
    tableNote:
      "Final prices in Mexican pesos, VAT included. The airport pickup covers parking and waiting for flight delays, which is why it costs more than the run towards the airport.",
    colVehicle: "Vehicle",
    colPrice: "Transfer price",
    tableNoteUnico:
      "Final prices in Mexican pesos, VAT, tolls and fuel included. This route does not start at the airport, so it carries no parking-and-waiting surcharge.",
    fromAirport: (a: string) => `From ${a}`,
    toAirport: (a: string) => `To ${a}`,
    diaTitle: "Going and coming back the same day?",
    diaCopy:
      "The table above is the one-way transfer. If you want to go, spend the day and come back with the same chauffeur waiting for you, book it as a round trip in the quote form: it usually costs less than two separate transfers and includes two hours of waiting.",
    diaAlt:
      "Enter your pickup and this destination, continue to step 2 and tick \u201cround trip\u201d. If you need longer, you can add waiting hours before paying.",
    diaBtn: "Book a round trip",
    aboutTitle: "About this route",
    includedTitle: "What it covers",
    included: [
      "A professional chauffeur and a roadworthy vehicle.",
      "Fixed price with VAT: unchanged by traffic, night hours or tolls on the quoted route.",
      "Flight tracking and free waiting if it lands late, on airport pickups.",
      "CFDI invoice on request.",
    ],
    faqTitle: "Frequently asked",
    ctaTitle: "Book this route",
    ctaCopy:
      `The quote form works out the exact price from your real address and lets you pay by card. Minimum ${MIN_ADVANCE_HOURS} hours' notice; under ${URGENTE_HORAS} hours a ${RECARGO_URGENTE_PCT}% urgent-service fee applies.`,
    ctaBtn: "Get a quote",
    othersTitle: "Other routes",
    allRates: "See all rates",
    allExecutive: "All services",
    allAirport: "Airport transfers",
    trustTitle: "Who is driving you",
    trustRating: `${GOOGLE_REVIEW_COUNT} reviews on Google`,
    trustSeeAll: "Read the reviews on Google",
    trustYears: `+${YEARS_OPERATING} years`,
    trustYearsLabel: "of experience in the sector",
    trustVolume: `+${TRANSFERS_PER_YEAR}`,
    trustVolumeLabel: "trips a year",
    trustPayValue: "Card payment",
    trustPayLabel: "handled by Stripe; your card never passes through this site",
    footPay: "Secure payment with",
    footTerms: "Terms",
    footPrivacy: "Privacy notice",
  },
} as const;

const TX_SOLO_WA = {
  es: {
    diaCopy:
      "La tabla de arriba es el traslado sencillo, en un sentido. Si quieres ir, pasar el día y volver con el mismo chofer esperándote, pídelo como viaje redondo: normalmente cuesta menos que dos traslados por separado e incluye dos horas de espera.",
    diaAlt: "Esta ruta se reserva sólo por WhatsApp: cotiza tu origen en el formulario y envíanos la solicitud.",
    ctaCopy: "El cotizador calcula el precio con tu dirección real. Esta ruta se reserva sólo por WhatsApp.",
  },
  en: {
    diaCopy:
      "The table above is the one-way transfer. If you want to go, spend the day and come back with the same chauffeur waiting for you, ask for a round trip: it usually costs less than two separate transfers and includes two hours of waiting.",
    diaAlt: "This route is booked over WhatsApp only: quote your pickup in the form and send us the request.",
    ctaCopy: "The quote form works out the price from your real address. This route is booked over WhatsApp only.",
  },
} as const;

const styles = `
  .rt-root { background:transparent; color:#ECEAE6; min-height:100vh; font-family:var(--font-barlow),sans-serif; font-weight:300; }
  .rt-nav { max-width:1180px; margin:0 auto; padding:24px 28px; display:flex; align-items:center; justify-content:space-between; gap:16px; }
  .rt-nav a { text-decoration:none; }
  .rt-nav-right { display:flex; align-items:center; gap:14px; }
  .rt-nav-link { font-size:11px; letter-spacing:0.12em; color:#BFC3C8; text-transform:uppercase; white-space:nowrap; }
  .rt-nav-link:hover { color:#fff; }
  .rt-nav-cta { border:1px solid #C8A46B; border-radius:2px; padding:10px 16px; color:#fff; font-size:11px; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; white-space:nowrap; }
  .rt-nav-cta:hover { background:#C8A46B; color:#0A0A0A; }

  .rt-wrap { max-width:900px; margin:0 auto; padding:16px 28px 100px; }

  .rt-kicker { color:#C8A46B; font-family:var(--font-barlow-condensed),sans-serif; font-weight:600; font-size:12px; letter-spacing:0.22em; text-transform:uppercase; margin:34px 0 14px; }
  .rt-title { font-family:var(--font-cormorant),Georgia,serif; font-weight:300; font-size:clamp(34px,5.4vw,56px); line-height:1.06; margin:0 0 20px; text-wrap:balance; }
  .rt-intro { color:#BFC3C8; font-size:17px; line-height:1.7; max-width:64ch; margin:0; }

  .rt-facts { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; max-width:620px; margin:34px 0 0; }
  .rt-fact { border-top:1px solid rgba(255,255,255,0.32); padding-top:14px; }
  .rt-fact-value { font-family:var(--font-barlow-condensed),sans-serif; font-size:24px; font-weight:700; letter-spacing:0.08em; }
  .rt-fact-label { color:#BFC3C8; font-size:12px; line-height:1.4; margin-top:4px; }

  .rt-section { margin-top:64px; }
  .rt-h2 { font-family:var(--font-cormorant),Georgia,serif; font-weight:300; font-size:clamp(26px,3.4vw,34px); line-height:1.15; margin:0 0 18px; color:#fff; text-wrap:balance; }
  .rt-p { color:#BFC3C8; font-size:16px; line-height:1.75; max-width:66ch; margin:0 0 16px; }

  .rt-table { width:100%; border-collapse:collapse; font-size:15px; }
  .rt-table th { text-align:left; font-family:var(--font-barlow-condensed),sans-serif; font-weight:700; font-size:11px; letter-spacing:0.14em; text-transform:uppercase; color:#B4B4AF; padding:0 0 12px; border-bottom:1px solid #232323; }
  .rt-table th + th, .rt-table td + td { text-align:right; }
  .rt-table td { border-bottom:1px solid #1a1a1a; padding:14px 0; color:#BFC3C8; font-variant-numeric:tabular-nums; }
  .rt-table td:first-child { color:#fff; }
  .rt-veh-cap { display:block; color:#B4B4AF; font-size:12px; margin-top:2px; }
  .rt-note { color:#B4B4AF; font-size:13px; line-height:1.65; max-width:66ch; margin:16px 0 0; }

  /* Deliberadamente sobrio y DESPUÉS de la tabla: el producto principal de
     esta página es el traslado sencillo, que es el que rankea. Esto es la
     segunda puerta, no la primera. */
  .rt-dia { margin-top:30px; border:1px solid rgba(200,164,107,0.3); border-radius:3px; background:rgba(200,164,107,0.05); padding:22px 24px; max-width:66ch; }
  .rt-dia-title { font-family:var(--font-barlow-condensed),sans-serif; font-weight:700; font-size:15px; letter-spacing:0.04em; color:#fff; margin:0 0 10px; }
  .rt-dia-copy { color:#BFC3C8; font-size:14.5px; line-height:1.7; margin:0 0 10px; }
  .rt-dia-alt { color:#B4B4AF; font-size:13px; line-height:1.65; margin:0 0 16px; }
  .rt-dia-btn { display:inline-block; border:1px solid #C8A46B; color:#fff; text-decoration:none; font-weight:700; font-size:11px; letter-spacing:0.12em; text-transform:uppercase; padding:11px 20px; border-radius:2px; }
  .rt-dia-btn:hover { background:#C8A46B; color:#0A0A0A; }

  .rt-list { color:#BFC3C8; font-size:16px; line-height:1.75; max-width:66ch; margin:0; padding-left:20px; }
  .rt-list li { margin-bottom:10px; }
  .rt-list li::marker { color:#C8A46B; }

  .rt-faq { border-top:1px solid #232323; padding:22px 0; }
  .rt-faq-q { font-family:var(--font-barlow-condensed),sans-serif; font-weight:700; font-size:16px; letter-spacing:0.03em; color:#fff; margin:0 0 8px; }
  .rt-faq-a { color:#BFC3C8; font-size:15px; line-height:1.7; max-width:70ch; margin:0; }

  .rt-cta { margin-top:64px; border:1px solid rgba(200,164,107,0.4); padding:36px 32px; text-align:center; }
  .rt-cta-btn { display:inline-block; margin-top:20px; background:#C8A46B; color:#0A0A0A; text-decoration:none; font-weight:700; font-size:12px; letter-spacing:0.14em; text-transform:uppercase; padding:15px 30px; }
  .rt-cta-wa { margin:16px 0 0; font-size:14px; }
  .rt-cta-wa a { color:#ECEAE6; display:inline-block; padding:8px 12px; }
  .rt-cta-btn:hover { background:#d9b67e; }

  .rt-others { display:flex; flex-wrap:wrap; gap:10px; margin-top:18px; }
  .rt-other { border:1px solid #232323; padding:11px 14px; color:#BFC3C8; text-decoration:none; font-size:13px; }
  .rt-other:hover { border-color:#C8A46B; color:#fff; }

  /* CONFIANZA — va justo debajo de la tabla de precios, que es donde nace
     la duda: el visitante acaba de ver una cifra y todavía no sabe si hay
     una empresa detrás. */
  .rt-trust { margin-top:64px; border:1px solid #232323; }
  .rt-trust-head { display:flex; align-items:center; gap:14px; flex-wrap:wrap; padding:20px 24px; border-bottom:1px solid #232323; }
  .rt-trust-badge { display:inline-flex; align-items:center; gap:12px; text-decoration:none; }
  .rt-trust-score { font-family:var(--font-cormorant),Georgia,serif; font-size:28px; line-height:1; color:#fff; }
  .rt-trust-stars { color:#C8A46B; font-size:13px; letter-spacing:1px; }
  .rt-trust-count { color:#BFC3C8; font-size:12.5px; }
  .rt-trust-see { margin-left:auto; color:#C8A46B; text-decoration:none; font-size:11px; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; white-space:nowrap; }
  .rt-trust-see:hover { color:#fff; }

  .rt-trust-quotes { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1px; background:#232323; }
  .rt-trust-quote { background:#0A0A0A; padding:22px 24px; display:flex; flex-direction:column; gap:12px; }
  .rt-trust-q { font-family:var(--font-cormorant),Georgia,serif; font-size:19px; line-height:1.45; color:#ECEAE6; margin:0; flex-grow:1; text-wrap:balance; }
  .rt-trust-who { font-family:var(--font-barlow-condensed),sans-serif; font-weight:600; font-size:13px; letter-spacing:0.05em; color:#B4B4AF; }
  .rt-trust-who b { color:#fff; font-weight:600; }

  .rt-trust-facts { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:1px; background:#232323; border-top:1px solid #232323; }
  .rt-trust-fact { background:#0A0A0A; padding:20px 24px; }
  .rt-trust-fact-v { font-family:var(--font-barlow-condensed),sans-serif; font-size:19px; font-weight:700; letter-spacing:0.07em; color:#fff; text-transform:uppercase; }
  .rt-trust-fact-l { color:#B4B4AF; font-size:12px; line-height:1.5; margin-top:5px; }

  .rt-foot { border-top:1px solid rgba(200,164,107,0.28); margin-top:64px; padding-top:24px; font-size:13px; color:#B4B4AF; }
  .rt-foot a { color:#C8A46B; text-decoration:none; }
  .rt-foot-id { display:flex; flex-direction:column; gap:5px; font-style:normal; line-height:1.6; margin-bottom:18px; }
  .rt-foot-name { font-family:var(--font-barlow-condensed),sans-serif; font-weight:700; font-size:12px; letter-spacing:0.16em; text-transform:uppercase; color:#BFC3C8; }
  .rt-foot-id a { color:#BFC3C8; border-bottom:1px solid rgba(200,164,107,0.3); padding-bottom:1px; }
  .rt-foot-id a:hover { color:#C8A46B; }
  .rt-foot-contact { display:flex; flex-wrap:wrap; gap:6px 18px; }
  .rt-foot-pay { display:flex; align-items:center; flex-wrap:wrap; gap:8px; font-size:12px; padding-bottom:16px; margin-bottom:16px; border-bottom:1px solid #191919; }
  .rt-stripe-mark { display:inline-block; background:#635BFF; color:#fff; font-weight:700; font-size:12px; padding:2px 8px 3px; border-radius:4px; line-height:1.35; }
  .rt-cardmark { font-family:var(--font-barlow-condensed),sans-serif; font-weight:600; font-size:10px; letter-spacing:0.12em; color:#B4B4AF; border:1px solid #333; border-radius:2px; padding:2px 6px 1px; line-height:1.5; }
  .rt-foot-links { display:flex; flex-wrap:wrap; gap:8px 20px; }

  .rt-root a:focus-visible { outline:2px solid #C8A46B; outline-offset:3px; }

  @media (max-width:700px) {
    .rt-nav { padding:16px 14px; gap:10px; }
    .rt-nav .er-brand-tagline { display:none; }
    .rt-nav-link { display:none; }
    .rt-nav-right { gap:8px; }
    .rt-nav-cta { font-size:10px; padding:8px 9px; letter-spacing:0.06em; }
    .rt-wrap { padding:8px 18px 72px; }
    .rt-facts { gap:10px; }
    .rt-fact-value { font-size:18px; }
    .rt-fact-label { font-size:11px; }
    .rt-section { margin-top:48px; }
    .rt-cta { padding:28px 20px; }
    .rt-table { font-size:14px; }
    .rt-trust { margin-top:48px; }
    .rt-trust-head { padding:16px 18px; gap:10px; }
    .rt-trust-see { margin-left:0; flex-basis:100%; }
    .rt-trust-quotes { grid-template-columns:1fr; }
    .rt-trust-quote { padding:18px; }
    .rt-trust-facts { grid-template-columns:1fr; }
    .rt-trust-fact { padding:16px 18px; }
  }
`;

export default function RoutePage({ lang, routeKey }: { lang: Lang; routeKey: RouteKey }) {
  const route = ROUTES[routeKey];
  const c = route[lang];
  // Valle de Bravo y Tepoztlán no se pagan en línea (ver lib/service-limits.ts).
  const soloWa = routeKey === "vallebravo" || routeKey === "tepoztlan";
  const t = soloWa ? { ...TX[lang], ...TX_SOLO_WA[lang] } : TX[lang];
  const home = path(lang, "home");
  // Las de aeropuerto abren el cotizador con la terminal ya puesta como
  // recogida. El otro extremo no: es una zona, y hace falta la dirección.
  const quote = ROUTES[routeKey].precioUnico === true ? `${home}#quote` : `${home}?desde=${aeropuertoDeLeg(routeKey)}#quote`;

  // El mismo cálculo que /tarifas: el trayecto de salida lleva el recargo de
  // aeropuerto —estacionamiento y espera—, el de vuelta no.
  // La distancia sale de lib/distances.ts, que es server-only: esta página
  // es un componente de servidor, así que puede leerla, pero el dato no
  // llega al navegador ni se pinta.
  const leg = LEGS[routeKey];

  // Las foráneas no salen de una terminal: ni recargo de aeropuerto ni dos
  // direcciones que comparar. Una sola columna de precio.
  const unico = route.precioUnico === true;

  /**
   * Las dos direcciones, explícitas. El `false` de antes significaba dos
   * cosas a la vez —"hacia el aeropuerto" en una ruta de terminal y "sin
   * aeropuerto por ningún lado" en una foránea— y desde el 12 oct 2026 ya no
   * cuestan lo mismo: la ida a la terminal lleva su propia alza.
   */
  const bruto = (cat: Category, airport: boolean) => {
    const p = calculatePrice(leg.km, leg.min, cat, "route", 3, airport, !airport && !unico, aeropuertoDeLeg(routeKey));
    return routeKey === "vallebravo" ? conMinimoValle(p, airport) : p;
  };
  const precio = (cat: Category, airport: boolean) => mxn(bruto(cat, airport));

  // El precio más bajo de la dirección que anuncia la página: en las de
  // aeropuerto, la SALIDA de la terminal (2 dic 2026; antes enseñaba el precio
  // del trayecto inverso). Misma función que pinta la tabla.
  const desde = Math.min(...cats.map((cat) => bruto(cat, !unico)));

  const otras = ROUTE_KEYS.filter((k) => k !== routeKey);

  return (
    <div className="rt-root">
      <style>{styles}</style>

      <SiteHeader lang={lang} toggle={{ hrefs: { es: routePath("es", routeKey), en: routePath("en", routeKey) } }} />

      <main className="rt-wrap">
        <p className="rt-kicker">{t.kicker(c.airport, c.zone)}</p>
        <h1 className="rt-title">{c.title}</h1>
        <p className="rt-intro">{c.intro}</p>

        <div className="rt-facts">
          {/* La distancia salió de aquí el 23 sep 2026: publicarla junto al
              precio deja despejar la tarifa por kilómetro. La duración sí se
              queda, que es lo que el pasajero pregunta de verdad. */}
          <div className="rt-fact">
            <div className="rt-fact-value">{t.minutes(leg.min)}</div>
            <div className="rt-fact-label">{t.duration}</div>
          </div>
          <div className="rt-fact">
            <div className="rt-fact-value">{mxn(desde)}</div>
            <div className="rt-fact-label">{t.price}</div>
          </div>
        </div>

        <section className="rt-section">
          <h2 className="rt-h2">{t.tableTitle}</h2>
          <table className="rt-table">
            <thead>
              <tr>
                <th>{t.colVehicle}</th>
                {unico ? (
                  <th>{t.colPrice}</th>
                ) : (
                  <>
                    <th>{t.fromAirport(c.airport)}</th>
                    <th>{t.toAirport(c.airport)}</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {cats.map((cat) => (
                <tr key={cat}>
                  <td>
                    {vehicles[cat].name}
                    <span className="rt-veh-cap">
                      {lang === "es" ? vehicles[cat].capEs : vehicles[cat].cap}
                    </span>
                    {(lang === "es" ? vehicles[cat].noteEs : vehicles[cat].note) && (
                      <span className="rt-veh-cap">
                        {lang === "es" ? vehicles[cat].noteEs : vehicles[cat].note}
                      </span>
                    )}
                  </td>
                  {unico ? (
                    <td>{precio(cat, false)}</td>
                  ) : (
                    <>
                      <td>{precio(cat, true)}</td>
                      <td>{precio(cat, false)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="rt-note">{unico ? t.tableNoteUnico : t.tableNote}</p>

          {/* Sólo en las foráneas: son las únicas donde "ir y volver en el
              día" es una pregunta real, y la única respuesta honesta es una
              cotización a la medida. Ver la nota larga en el diccionario. */}
          {unico && (
            <div className="rt-dia">
              <h3 className="rt-dia-title">{t.diaTitle}</h3>
              <p className="rt-dia-copy">{t.diaCopy}</p>
              <p className="rt-dia-alt">{t.diaAlt}</p>
              <Link className="rt-dia-btn" href={quote}>
                {t.diaBtn}
              </Link>
            </div>
          )}

          {/* SUV Lux, sólo donde la ruta lo trae (hoy Toluca, aviación privada). */}
          {c.suvLux && (
            <div className="rt-dia">
              <h3 className="rt-dia-title">{c.suvLux.title}</h3>
              <p className="rt-dia-copy">{c.suvLux.copy}</p>
              <Link className="rt-dia-btn" href={path(lang, "suvLux")}>
                {c.suvLux.cta}
              </Link>
            </div>
          )}
        </section>

        {/* Reseñas reales de la ficha de Google, las cifras del dueño y
            quién cobra la tarjeta. Dos reseñas y no las tres de la portada:
            aquí compiten con el contenido de la ruta, que es lo que trajo
            al visitante. */}
        <section className="rt-trust" aria-label={t.trustTitle}>
          <div className="rt-trust-head">
            <a className="rt-trust-badge" href={GOOGLE_PLACE_URL} target="_blank" rel="noopener noreferrer">
              <svg width="24" height="24" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.5 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5z" />
                <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.9 18.9 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.5 29.5 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                <path fill="#4CAF50" d="M24 44c5.4 0 10.3-2.1 14-5.5l-6.5-5.4C29.5 34.9 26.9 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.6 39.6 16.2 44 24 44z" />
                <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.6l6.5 5.4C39.9 37 44 31.5 44 24c0-1.3-.1-2.7-.4-3.5z" />
              </svg>
              <span className="rt-trust-score">{GOOGLE_RATING}</span>
              <span>
                <span className="rt-trust-stars">★★★★★</span>
                <br />
                <span className="rt-trust-count">{t.trustRating}</span>
              </span>
            </a>
            <a className="rt-trust-see" href={GOOGLE_PLACE_URL} target="_blank" rel="noopener noreferrer">
              {t.trustSeeAll} →
            </a>
          </div>

          <div className="rt-trust-quotes">
            {REVIEWS.slice(0, 2).map((r) => (
              <figure className="rt-trust-quote" key={r.name}>
                <blockquote className="rt-trust-q">“{r.quote}”</blockquote>
                <figcaption className="rt-trust-who">
                  <b>{r.name}</b> · Google
                </figcaption>
              </figure>
            ))}
          </div>

          <div className="rt-trust-facts">
            <div className="rt-trust-fact">
              <div className="rt-trust-fact-v">{t.trustYears}</div>
              <div className="rt-trust-fact-l">{t.trustYearsLabel}</div>
            </div>
            <div className="rt-trust-fact">
              <div className="rt-trust-fact-v">{t.trustVolume}</div>
              <div className="rt-trust-fact-l">{t.trustVolumeLabel}</div>
            </div>
            <div className="rt-trust-fact">
              <div className="rt-trust-fact-v">{t.trustPayValue}</div>
              <div className="rt-trust-fact-l">{t.trustPayLabel}</div>
            </div>
          </div>
        </section>

        <section className="rt-section">
          <h2 className="rt-h2">{t.aboutTitle}</h2>
          <p className="rt-p">{c.about}</p>
        </section>

        <section className="rt-section">
          <h2 className="rt-h2">{t.includedTitle}</h2>
          <ul className="rt-list">
            {t.included.map((i) => <li key={i}>{i}</li>)}
          </ul>
        </section>

        <section className="rt-section">
          <h2 className="rt-h2">{t.faqTitle}</h2>
          {c.faqs.map(([q, a]) => (
            <div className="rt-faq" key={q}>
              <p className="rt-faq-q">{q}</p>
              <p className="rt-faq-a">{a}</p>
            </div>
          ))}
        </section>

        <div className="rt-cta">
          <h2 className="rt-h2" style={{ marginBottom: 12 }}>{t.ctaTitle}</h2>
          <p className="rt-p" style={{ margin: "0 auto", maxWidth: "52ch" }}>{t.ctaCopy}</p>
          <Link href={quote} className="rt-cta-btn">{t.ctaBtn}</Link>
          <p className="rt-cta-wa"><WhatsAppLink lang={lang} origen="ruta">WhatsApp</WhatsAppLink></p>
        </div>

        <section className="rt-section">
          <h2 className="rt-h2">{t.othersTitle}</h2>
          <div className="rt-others">
            {otras.map((k) => (
              <Link key={k} href={routePath(lang, k)} className="rt-other">
                {ROUTES[k][lang].airport} → {ROUTES[k][lang].zone}
              </Link>
            ))}
            {/* La salida hacia arriba: quien llegó buscando una ruta y no era
                la suya se queda sin a dónde ir si aquí sólo hay más rutas. */}
            <Link href={path(lang, "airport")} className="rt-other">{t.allAirport}</Link>
            <Link href={path(lang, "executive")} className="rt-other">{t.allExecutive}</Link>
          </div>
        </section>

        {/* El pie eran dos enlaces. Quien llega aquí desde el buscador no
            ha visto la portada, así que esta es la única ocasión de decirle
            quién es el negocio y dónde encontrarlo. */}
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
