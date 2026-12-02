import { MIN_ADVANCE_HOURS, URGENTE_HORAS, RECARGO_URGENTE_PCT } from "@/lib/politicas";
import Link from "next/link";
import BrandMark from "./BrandMark";
import LangToggle from "./LangToggle";
import { styles as exStyles } from "./ExecutivePage";
import { calculatePrice } from "@/lib/booking";
import { path, type Lang } from "@/lib/i18n";
import { LEGAL } from "@/lib/legal";
import { CAPACIDAD } from "@/lib/vehicles";
import { ROUTES, ROUTE_KEYS, routePath, type RouteKey } from "@/lib/routes";
import { LEGS, aeropuertoDeLeg } from "@/lib/distances";
import { ESCALADE_PRIMA, HORAS_MIN_CATEGORIA } from "@/lib/service-limits";
import { GOOGLE_PLACE_URL, GOOGLE_RATING, GOOGLE_REVIEW_COUNT, REVIEWS } from "@/lib/social-proof";

/**
 * SUV Lux: Suburban High Country y Cadillac Escalade 2027 con chofer.
 *
 * Decisión del dueño, 1 dic 2026: impulsar la categoría de ticket más alto.
 * En noviembre el sitio no apareció ni una vez en Google para "suburban con
 * chofer", "escalade con chofer" o "camioneta de lujo con chofer": la SUV
 * sólo vivía como una tarjeta dentro de /flota. Esta página es además el
 * destino de los anuncios de búsqueda de esas mismas frases.
 *
 * EL ARGUMENTO ES EL PRECIO PUBLICADO, NO LA COMPARACIÓN. El dueño sabe que
 * la competencia cobra más por lo mismo, pero aquí no se nombra a nadie ni
 * se dice "más barato que": la publicidad comparativa tiene que poder
 * probarse. Basta con enseñar el precio antes de reservar, que es lo que
 * nadie más hace.
 *
 * TODOS LOS PRECIOS SALEN DE `calculatePrice` con la categoría "suv" y el
 * mismo cálculo que las páginas de ruta (salida desde la terminal, con el
 * recargo de estacionamiento y espera). Ninguna cifra está escrita a mano.
 * Sin km publicados: son internos (ver ExecutivePage).
 *
 * Sin fotos por modelo, por instrucción del dueño: la imagen es la de la
 * categoría, la misma del cotizador.
 */

const CAT = "suv" as const;
const MIN_HORAS = HORAS_MIN_CATEGORIA[CAT] ?? 5;
const DIA_COMPLETO = 10;

function mxn(n: number) {
  return "$" + n.toLocaleString("es-MX");
}

/** El mismo cálculo que `precioDesdeLite`, con SUV Lux en vez de Sedan Lite. */
function precioRuta(key: RouteKey): number {
  const leg = LEGS[key];
  const desdeAeropuerto = ROUTES[key].precioUnico !== true;
  return calculatePrice(leg.km, leg.min, CAT, "route", 3, desdeAeropuerto, false, aeropuertoDeLeg(key));
}

const AEROPUERTO = ROUTE_KEYS.filter((k) => ROUTES[k].precioUnico !== true)
  .map((k) => ({ k, p: precioRuta(k) }))
  .sort((a, b) => a.p - b.p);
const FORANEAS = ROUTE_KEYS.filter((k) => ROUTES[k].precioUnico === true)
  .map((k) => ({ k, p: precioRuta(k) }))
  .sort((a, b) => a.p - b.p);

const horas = (h: number) => calculatePrice(0, 0, CAT, "hour", h);
const dia = () => calculatePrice(0, 0, CAT, "day", DIA_COMPLETO);

/** El "desde" del título: la salida de aeropuerto más barata en SUV Lux. */
export function suvLuxDesde(): number {
  return AEROPUERTO[0].p;
}

export function suvLuxPriceRange() {
  const all = [...AEROPUERTO, ...FORANEAS].map((r) => r.p).concat(horas(MIN_HORAS), dia());
  return { low: Math.min(...all), high: Math.max(...all) };
}

const TX = {
  es: {
    navRates: "Tarifas",
    navQuote: "Cotizar",
    navQuoteFull: "Cotizar en SUV Lux",
    kicker: "SUV Lux · Ciudad de México",
    title: "Suburban High Country y Cadillac Escalade 2027 con chofer",
    intro: (desde: string) =>
      `Camionetas de última generación, propias y aseguradas, con chofer profesional bilingüe. El precio es fijo, por vehículo y con IVA, y lo ves publicado antes de reservar: desde ${desde} del aeropuerto, sin cobros sorpresa.`,
    heroAlt: "SUV Lux de Elite Route: Suburban High Country o Cadillac Escalade",
    ctaTop: "Cotizar en SUV Lux",

    factModelValue: "Última generación",
    factModelLabel: "Suburban High Country y Cadillac Escalade 2027, unidades propias",
    factCapValue: `Hasta ${CAPACIDAD.suv.pax} pasajeros`,
    factCapLabel: "6 maletas; con equipaje completo, recomendado para 4",
    factPriceValue: "Precio publicado",
    factPriceLabel: "fijo, por vehículo y con IVA, antes de dar tu tarjeta",

    pricesTitle: "Cuánto cuesta la SUV Lux",
    pricesCopy:
      "Precios finales en pesos con IVA, por vehículo y no por persona. Las salidas desde aeropuerto ya incluyen estacionamiento, monitoreo del vuelo y la espera por retraso.",
    colService: "Servicio",
    colPrice: "Precio",
    groupAirport: "Desde el aeropuerto",
    groupHourly: "Por horas, dentro de la CDMX",
    groupIntercity: "Fuera de la ciudad",
    hourRow: (h: number) => (h === MIN_HORAS ? `${h} horas (mínimo)` : `${h} horas`),
    dayRow: `Día completo · ${DIA_COMPLETO} horas`,
    escaladeNote: (pct: number) =>
      `La reserva es por categoría: te llega la Suburban o la Escalade según disponibilidad. Si quieres la Escalade garantizada, márcala al cotizar (+${pct}%).`,
    allRates: "Todas las tarifas",

    includedTitle: "Qué incluye el precio",
    included: [
      "IVA incluido",
      "Casetas y gasolina en trayectos",
      "El tiempo de trayecto no cambia la tarifa",
      "Monitoreo de vuelo y 60 min de espera en aeropuerto",
      "Agua de cortesía",
      "Cargadores para celular",
      "Aire acondicionado",
      "Chofer profesional bilingüe, el mismo todo el servicio",
    ],

    whenTitle: "Cuándo conviene la SUV Lux",
    when: [
      "Llegadas de ejecutivos, clientes o invitados que quieres recibir bien desde la terminal.",
      "Familias o grupos de hasta 4 con equipaje completo, o hasta 6 con equipaje ligero.",
      "Bodas, eventos, conciertos y cenas: el chofer espera y la camioneta se queda contigo con el servicio por horas.",
      "Viajes a Valle de Bravo, Querétaro, San Miguel o Puebla con más espacio y comodidad.",
      "Un día en Teotihuacán y la Basílica en familia o con invitados, con el chofer esperando mientras recorren la zona.",
    ],

    faqTitle: "Preguntas frecuentes",
    faqs: (d: { aicm: string; h: string; pct: number }): ReadonlyArray<readonly [string, string]> => [
      [
        "¿Qué camionetas son?",
        "Suburban High Country y Cadillac Escalade 2027, unidades propias y aseguradas, con monitoreo GPS. Se reserva la categoría SUV Lux y la unidad se asigna según disponibilidad.",
      ],
      [
        "¿Puedo pedir que me toque la Escalade?",
        `Sí. Al cotizar en SUV Lux marca "Garantizar Cadillac Escalade 2027" y se suma el ${d.pct}% al precio. Sin esa opción te puede tocar cualquiera de las dos.`,
      ],
      [
        "¿Cuánto cuesta una Suburban con chofer en la CDMX?",
        `Del AICM a la ciudad, desde ${d.aicm} con IVA. Por horas, desde ${d.h} por ${MIN_HORAS} horas, que es el mínimo de esta categoría. El cotizador te da el precio exacto con tu dirección antes de pedirte la tarjeta.`,
      ],
      [
        "¿Cuántas personas y maletas caben?",
        `Hasta ${CAPACIDAD.suv.pax} pasajeros y ${CAPACIDAD.suv.maletas} maletas. Si todos llevan equipaje completo, recomendamos un máximo de ${CAPACIDAD.suv.maxConEquipaje} pasajeros.`,
      ],
      [
        "¿El precio cambia por tráfico o por la hora?",
        "No. El precio de un trayecto es fijo: no cambia por tráfico, por lo que tarde el viaje ni de noche. Lo único que se cobra aparte son paradas, horas o esperas extra que pidas el mismo día, y siempre se acuerda antes.",
      ],
      [
        "¿Con cuánta anticipación hay que reservar?",
        `Mínimo ${MIN_ADVANCE_HOURS} horas; con menos de ${URGENTE_HORAS} aplica un cargo de urgencia del ${RECARGO_URGENTE_PCT}%. En fechas de mucha demanda conviene reservar con días de anticipación, porque son dos unidades.`,
      ],
    ],

    trustTitle: "Lo que dicen quienes viajan con nosotros",
    trustRating: `${GOOGLE_REVIEW_COUNT} reseñas en Google`,
    trustSeeAll: "Ver las reseñas en Google",

    ctaTitle: "Cotiza tu SUV Lux",
    ctaCopy:
      "El cotizador abre con SUV Lux seleccionada, calcula el precio exacto con tu dirección y te deja pagar con tarjeta, Apple Pay o Google Pay.",
    ctaBtn: "Cotizar en SUV Lux",
    ctaWa: "Prefiero escribir por WhatsApp",

    alsoTitle: "También te puede servir",
    alsoFleet: "Toda la flota",
    alsoHourly: "Chofer por horas",
    alsoAirport: "Traslados de aeropuerto",
    alsoChauffeur: "Chofer privado",
    alsoTeotihuacan: "Día en Teotihuacán",
    alsoRates: "Todas las tarifas",

    footPay: "Pago seguro con",
    footTerms: "Términos",
    footPrivacy: "Aviso de privacidad",
  },
  en: {
    navRates: "Rates",
    navQuote: "Quote",
    navQuoteFull: "Get a quote in SUV Lux",
    kicker: "SUV Lux · Mexico City",
    title: "Suburban High Country and Cadillac Escalade 2027 with a chauffeur",
    intro: (desde: string) =>
      `Latest-generation SUVs, our own and insured, with a professional bilingual chauffeur. The price is fixed, per vehicle and VAT included, and you see it published before you book: from ${desde} MXN from the airport, no surprise charges.`,
    heroAlt: "Elite Route SUV Lux: Suburban High Country or Cadillac Escalade",
    ctaTop: "Get a quote in SUV Lux",

    factModelValue: "Latest generation",
    factModelLabel: "Suburban High Country and Cadillac Escalade 2027, our own vehicles",
    factCapValue: `Up to ${CAPACIDAD.suv.pax} passengers`,
    factCapLabel: "6 bags; with full luggage, recommended for 4",
    factPriceValue: "Published price",
    factPriceLabel: "fixed, per vehicle and VAT included, before you enter your card",

    pricesTitle: "What the SUV Lux costs",
    pricesCopy:
      "Final prices in Mexican pesos with VAT, per vehicle, not per person. Airport pickups already include parking, flight tracking and waiting for delays.",
    colService: "Service",
    colPrice: "Price",
    groupAirport: "From the airport",
    groupHourly: "Hourly, within Mexico City",
    groupIntercity: "Out of town",
    hourRow: (h: number) => (h === MIN_HORAS ? `${h} hours (minimum)` : `${h} hours`),
    dayRow: `Full day · ${DIA_COMPLETO} hours`,
    escaladeNote: (pct: number) =>
      `You book the category: you get the Suburban or the Escalade depending on availability. To guarantee the Escalade, tick it when you get a quote (+${pct}%).`,
    allRates: "All rates",

    includedTitle: "What the price includes",
    included: [
      "VAT included",
      "Tolls and fuel on transfers",
      "Travel time doesn't change the fare",
      "Flight tracking and 60 min waiting at the airport",
      "Complimentary water",
      "Phone chargers",
      "Air conditioning",
      "Professional bilingual chauffeur, the same for the whole service",
    ],

    whenTitle: "When the SUV Lux makes sense",
    when: [
      "Arrivals of executives, clients or guests you want to welcome properly at the terminal.",
      "Families or groups of up to 4 with full luggage, or up to 6 travelling light.",
      "Weddings, events, concerts and dinners: with hourly service the chauffeur waits and the SUV stays with you.",
      "Trips to Valle de Bravo, Querétaro, San Miguel or Puebla with more room and comfort.",
      "A day at Teotihuacán and the Basilica with family or guests, the chauffeur waiting while you explore.",
    ],

    faqTitle: "Frequently asked",
    faqs: (d: { aicm: string; h: string; pct: number }): ReadonlyArray<readonly [string, string]> => [
      [
        "Which SUVs are they?",
        "Suburban High Country and Cadillac Escalade 2027, our own insured vehicles with GPS monitoring. You book the SUV Lux category and the vehicle is assigned according to availability.",
      ],
      [
        "Can I make sure I get the Escalade?",
        `Yes. When you get a quote in SUV Lux, tick "Guarantee the Cadillac Escalade 2027" and ${d.pct}% is added to the price. Without it you may get either one.`,
      ],
      [
        "How much is a Suburban with a driver in Mexico City?",
        `From Mexico City airport (AICM) into the city, from ${d.aicm} MXN with VAT. Hourly, from ${d.h} MXN for ${MIN_HORAS} hours, the minimum for this category. The quote form gives you the exact price for your address before asking for your card.`,
      ],
      [
        "How many people and bags fit?",
        `Up to ${CAPACIDAD.suv.pax} passengers and ${CAPACIDAD.suv.maletas} bags. If everyone has full luggage, we recommend a maximum of ${CAPACIDAD.suv.maxConEquipaje} passengers.`,
      ],
      [
        "Does the price change with traffic or time of day?",
        "No. A transfer has a fixed price: it doesn't change with traffic, with how long the trip takes or at night. Only extra stops, hours or waiting you ask for on the day are charged separately, and always agreed first.",
      ],
      [
        "How far ahead should I book?",
        `${MIN_ADVANCE_HOURS} hours minimum; under ${URGENTE_HORAS} hours a ${RECARGO_URGENTE_PCT}% urgent-service fee applies. On busy dates, book days ahead: there are two vehicles.`,
      ],
    ],

    trustTitle: "What our clients say",
    trustRating: `${GOOGLE_REVIEW_COUNT} reviews on Google`,
    trustSeeAll: "Read the reviews on Google",

    ctaTitle: "Get your SUV Lux quoted",
    ctaCopy:
      "The quote form opens with SUV Lux selected, works out the exact price for your address and lets you pay by card, Apple Pay or Google Pay.",
    ctaBtn: "Get a quote in SUV Lux",
    ctaWa: "I'd rather write on WhatsApp",

    alsoTitle: "You may also need",
    alsoFleet: "The whole fleet",
    alsoHourly: "Hourly chauffeur",
    alsoAirport: "Airport transfers",
    alsoChauffeur: "Private chauffeur",
    alsoTeotihuacan: "Teotihuacán day trip",
    alsoRates: "All rates",

    footPay: "Secure payment with",
    footTerms: "Terms",
    footPrivacy: "Privacy notice",
  },
} as const;

const PCT = Math.round(ESCALADE_PRIMA * 100);

/** Las preguntas, para declararlas en JSON-LD sin reescribirlas. */
export function suvLuxFaqs(lang: Lang) {
  return TX[lang].faqs({ aicm: mxn(suvLuxDesde()), h: mxn(horas(MIN_HORAS)), pct: PCT });
}

const extra = `
  .sx-hero { margin:30px 0 0; border:1px solid #232323; background:#080808; }
  .sx-hero img { display:block; width:100%; height:auto; aspect-ratio:16 / 9; object-fit:cover; }
  .sx-cta-top { display:inline-block; margin-top:26px; background:#C8A46B; color:#0A0A0A; text-decoration:none; font-weight:700; font-size:12px; letter-spacing:0.14em; text-transform:uppercase; padding:15px 30px; }
  .sx-cta-top:hover { background:#d9b67e; }
  .sx-group td { font-family:var(--font-barlow-condensed),sans-serif; font-weight:700; font-size:11px; letter-spacing:0.14em; text-transform:uppercase; color:#C8A46B !important; padding-top:24px !important; }
  .sx-incl { list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px 24px; max-width:720px; }
  .sx-incl li { display:flex; gap:10px; align-items:flex-start; color:#ECEAE6; font-size:15px; line-height:1.5; }
  .sx-incl svg { flex-shrink:0; margin-top:4px; color:#C8A46B; }
  .sx-wa { display:block; margin-top:14px; color:#BFC3C8; font-size:13px; }
  .sx-wa:hover { color:#fff; }
  @media (max-width:700px) { .sx-incl { grid-template-columns:1fr; } }
`;

export default function SuvLuxPage({ lang }: { lang: Lang }) {
  const t = TX[lang];
  const home = path(lang, "home");
  // ?cat=suv: el cotizador de la portada abre con SUV Lux seleccionada.
  const quote = `${home}?cat=suv#quote`;
  const rates = path(lang, "rates");
  const desde = mxn(suvLuxDesde());
  const faqs = suvLuxFaqs(lang);

  return (
    <div className="ex-root">
      <style>{exStyles + extra}</style>

      <nav className="ex-nav">
        <Link href={home} aria-label="Elite Route">
          <BrandMark size={17} compact={14} />
        </Link>
        <div className="ex-nav-right">
          <Link href={rates} className="ex-nav-link">{t.navRates}</Link>
          <Link href={quote} className="ex-nav-cta" aria-label={t.navQuoteFull}>{t.navQuote}</Link>
          <LangToggle lang={lang} page="suvLux" />
        </div>
      </nav>

      <main className="ex-wrap">
        <p className="ex-kicker">{t.kicker}</p>
        <h1 className="ex-title">{t.title}</h1>
        <p className="ex-intro">{t.intro(desde)}</p>
        <Link href={quote} className="sx-cta-top">{t.ctaTop}</Link>

        <div className="sx-hero">
          <img src="/flota/high-suv.webp" alt={t.heroAlt} width={1400} height={788} fetchPriority="high" />
        </div>

        <div className="ex-facts">
          <div className="ex-fact">
            <div className="ex-fact-value">{t.factModelValue}</div>
            <div className="ex-fact-label">{t.factModelLabel}</div>
          </div>
          <div className="ex-fact">
            <div className="ex-fact-value">{t.factCapValue}</div>
            <div className="ex-fact-label">{t.factCapLabel}</div>
          </div>
          <div className="ex-fact">
            <div className="ex-fact-value">{t.factPriceValue}</div>
            <div className="ex-fact-label">{t.factPriceLabel}</div>
          </div>
        </div>

        <section className="ex-section">
          <h2 className="ex-h2">{t.pricesTitle}</h2>
          <p className="ex-p">{t.pricesCopy}</p>
          <div className="ex-table-scroll">
            <table className="ex-table">
              <thead>
                <tr>
                  <th>{t.colService}</th>
                  <th>{t.colPrice}</th>
                </tr>
              </thead>
              <tbody>
                <tr className="sx-group"><td colSpan={2}>{t.groupAirport}</td></tr>
                {AEROPUERTO.map(({ k, p }) => (
                  <tr key={k}>
                    <td><Link href={routePath(lang, k)}>{ROUTES[k][lang].title}</Link></td>
                    <td>{mxn(p)}</td>
                  </tr>
                ))}
                <tr className="sx-group"><td colSpan={2}>{t.groupHourly}</td></tr>
                {[MIN_HORAS, 6, 8].map((h) => (
                  <tr key={h}>
                    <td>{t.hourRow(h)}</td>
                    <td>{mxn(horas(h))}</td>
                  </tr>
                ))}
                <tr>
                  <td>{t.dayRow}</td>
                  <td>{mxn(dia())}</td>
                </tr>
                <tr className="sx-group"><td colSpan={2}>{t.groupIntercity}</td></tr>
                {FORANEAS.map(({ k, p }) => (
                  <tr key={k}>
                    <td><Link href={routePath(lang, k)}>{ROUTES[k][lang].title}</Link></td>
                    <td>{mxn(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="ex-note">{t.escaladeNote(PCT)}</p>
          <p className="ex-note">
            <Link href={rates} style={{ color: "#C8A46B" }}>{t.allRates} →</Link>
          </p>
        </section>

        <section className="ex-section">
          <h2 className="ex-h2">{t.includedTitle}</h2>
          <ul className="sx-incl">
            {t.included.map((i) => (
              <li key={i}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>{i}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="ex-section">
          <h2 className="ex-h2">{t.whenTitle}</h2>
          <ul className="ex-list">
            {t.when.map((i) => <li key={i}>{i}</li>)}
          </ul>
        </section>

        <section className="ex-trust" aria-label={t.trustTitle}>
          <div className="ex-trust-head">
            <a className="ex-trust-badge" href={GOOGLE_PLACE_URL} target="_blank" rel="noopener noreferrer">
              <span className="ex-trust-score">{GOOGLE_RATING}</span>
              <span>
                <span className="ex-trust-stars">★★★★★</span>
                <br />
                <span className="ex-trust-count">{t.trustRating}</span>
              </span>
            </a>
            <a className="ex-trust-see" href={GOOGLE_PLACE_URL} target="_blank" rel="noopener noreferrer">
              {t.trustSeeAll} →
            </a>
          </div>
          <div className="ex-trust-quotes">
            {REVIEWS.slice(0, 2).map((r) => (
              <figure className="ex-trust-quote" key={r.name}>
                <blockquote className="ex-trust-q">“{r.quote}”</blockquote>
                <figcaption className="ex-trust-who">
                  <b>{r.name}</b> · Google
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="ex-section">
          <h2 className="ex-h2">{t.faqTitle}</h2>
          {faqs.map(([q, a]) => (
            <div className="ex-faq" key={q}>
              <p className="ex-faq-q">{q}</p>
              <p className="ex-faq-a">{a}</p>
            </div>
          ))}
        </section>

        <div className="ex-cta">
          <h2 className="ex-h2" style={{ marginBottom: 12 }}>{t.ctaTitle}</h2>
          <p className="ex-p" style={{ margin: "0 auto", maxWidth: "52ch" }}>{t.ctaCopy}</p>
          <Link href={quote} className="ex-cta-btn">{t.ctaBtn}</Link>
          <a className="sx-wa" href={LEGAL.whatsappUrl} target="_blank" rel="noopener noreferrer">{t.ctaWa}</a>
        </div>

        <section className="ex-section">
          <h2 className="ex-h2">{t.alsoTitle}</h2>
          <div className="ex-also">
            <Link href={path(lang, "fleet")}>{t.alsoFleet}</Link>
            <Link href={path(lang, "hourly")}>{t.alsoHourly}</Link>
            <Link href={path(lang, "airport")}>{t.alsoAirport}</Link>
            <Link href={path(lang, "chauffeur")}>{t.alsoChauffeur}</Link>
            <Link href={path(lang, "teotihuacan")}>{t.alsoTeotihuacan}</Link>
            <Link href={rates}>{t.alsoRates}</Link>
          </div>
        </section>

        <footer className="ex-foot">
          <p className="ex-foot-pay">
            <span>{t.footPay}</span>
            <span className="ex-stripe-mark">stripe</span>
            <span className="ex-cardmark">VISA</span>
            <span className="ex-cardmark">MASTERCARD</span>
            <span className="ex-cardmark">AMEX</span>
            <span className="ex-cardmark">APPLE PAY</span>
            <span className="ex-cardmark">GOOGLE PAY</span>
          </p>
          <address className="ex-foot-id">
            <span className="ex-foot-name">{LEGAL.responsable}</span>
            <span className="ex-foot-contact">
              <a href={LEGAL.whatsappUrl} target="_blank" rel="noopener noreferrer">{LEGAL.whatsapp}</a>
              <a href={`mailto:${LEGAL.correoComercial}`}>{LEGAL.correoComercial}</a>
            </span>
          </address>
          <div className="ex-foot-links">
            <Link href={rates}>{t.alsoRates}</Link>
            <Link href={path(lang, "terms")}>{t.footTerms}</Link>
            <Link href={path(lang, "privacy")}>{t.footPrivacy}</Link>
            <Link href={home}>eliteroute.mx</Link>
          </div>
        </footer>
      </main>
    </div>
  );
}

