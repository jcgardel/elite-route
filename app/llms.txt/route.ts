import { MIN_ADVANCE_HOURS, URGENTE_HORAS, RECARGO_URGENTE_PCT, CANCELACION_HORAS, CANCELACION_RETENCION_PCT, ESPERA_AEROPUERTO_MIN, ESPERA_OTROS_MIN, ESPERA_ADICIONAL } from "@/lib/politicas";
import { LEGAL } from "@/lib/legal";
import { SITE, url, type Page } from "@/lib/i18n";
import { ROUTES, ROUTE_KEYS, routePath } from "@/lib/routes";
import { precioDesdeLite, mxn } from "@/lib/route-desde";
import { rangoTarifas, tablasTarifas } from "@/lib/price-book";
import { CATEGORIES, vehicles } from "@/lib/vehicles";
import { GOOGLE_RATING, GOOGLE_REVIEW_COUNT, GOOGLE_PLACE_URL } from "@/lib/social-proof";
import { HORAS_DIA_COMPLETO, RADIO_POR_HORAS_KM } from "@/lib/service-limits";

/**
 * /llms.txt: el resumen del negocio para asistentes de IA (ChatGPT, Gemini,
 * Perplexity…), en el formato propuesto en llmstxt.org.
 *
 * Por qué existe (dic 2026): ChatGPT ya trae ~10 visitas al día y convierte
 * igual o mejor que Google, y casi siempre recomienda a Elite Route como
 * chofer privado y por horas. Este archivo le da a cualquier IA que lea el
 * sitio los datos correctos —servicios, zonas, precios "desde", cómo
 * reservar— en vez de que los deduzca de páginas con diseño.
 *
 * TODOS LOS PRECIOS SALEN DE LAS MISMAS TABLAS QUE PINTAN /tarifas Y LAS
 * PÁGINAS DE RUTA (`tablasTarifas`, `precioDesdeLite`), nunca escritos a
 * mano: un precio aquí que no coincida con el sitio es peor que no tenerlo.
 * Sólo se publica lo que el sitio ya enseña; nada de km ni de la fórmula de
 * lib/booking.ts, que es información interna.
 *
 * Las políticas (espera, cancelación, anticipación) repiten los textos del
 * paso 3 del cotizador y de /terminos. Si cambian allá, cambian aquí.
 *
 * Estático: se genera en la compilación, igual que robots.txt y sitemap.xml.
 */
export const dynamic = "force-static";

const LANG = "en" as const;

function link(label: string, page: Page) {
  return `[${label}](${url(LANG, page)})`;
}

export async function GET() {
  const t = tablasTarifas();
  const { low } = rangoTarifas();
  const cats = CATEGORIES;
  const nombre = (c: (typeof cats)[number]) => vehicles[c].name;
  const fila = (label: string, p: Record<string, number>) =>
    `| ${label} | ${cats.map((c) => mxn(p[c])).join(" | ")} |`;
  const cabecera = `| | ${cats.map(nombre).join(" | ")} |\n|---|${cats.map(() => "---").join("|")}|`;

  const zonaDesde = (key: string) => {
    const r = ROUTES[key as keyof typeof ROUTES];
    return r ? `${r.en.airport} → ${r.en.zone}` : key;
  };

  const rutas = ROUTE_KEYS.map((k) => {
    const r = ROUTES[k];
    return `- [${r.en.title}](${SITE}${routePath("en", k)}) — from ${mxn(precioDesdeLite(k))} MXN (Sedan Lite). Spanish: ${SITE}${routePath("es", k)}`;
  }).join("\n");

  const body = `# Elite Route

> Private chauffeur and airport transfer company in Mexico City (CDMX). Fixed prices in MXN with VAT included, charged per vehicle (not per seat), published on the website and payable online. Bilingual (English/Spanish) professional chauffeurs, insured and GPS-monitored vehicles, flight tracking on airport pickups. Rated ${GOOGLE_RATING} on Google (${GOOGLE_REVIEW_COUNT} reviews).

## Services

- **Airport transfers** to and from Mexico City International Airport (AICM / MEX, Terminals 1 and 2), Felipe Ángeles (AIFA / NLU) and Toluca (TLC).
- **Hourly chauffeur ("chofer por horas")**: blocks of 3 to 8 hours, or a full day of ${HORAS_DIA_COMPLETO} hours, within ${RADIO_POR_HORAS_KM} km of central Mexico City.
- **Intercity private transfers** from Mexico City to Puebla, Cuernavaca, Tepoztlán, Querétaro, San Miguel de Allende and Valle de Bravo; round trips with waiting time available.
- **Day trips with a private driver**, including Teotihuacán.
- **Corporate accounts** for companies and travel agencies.

## Prices (MXN, VAT included)

Prices start at ${mxn(low)} MXN. Every price below is the one published on ${link("the rates page", "rates")}.

Pickup at the airport (includes parking and flight-delay waiting time):

${cabecera}
${Object.entries(t.desde).map(([k, p]) => fila(zonaDesde(k), p)).join("\n")}

Hourly chauffeur:

${cabecera}
${Object.entries(t.horas).map(([h, p]) => fila(Number(h) === HORAS_DIA_COMPLETO ? `Full day (${h} h)` : `${h} hours`, p)).join("\n")}

## Vehicle categories

${cats.map((c) => `- **${vehicles[c].name}**: ${vehicles[c].cap}`).join("\n")}

You book a category; make and model are assigned according to availability.

## Routes with a published price

${rutas}

## Policies

- Waiting included: ${ESPERA_AEROPUERTO_MIN} minutes at the airport from actual landing; ${ESPERA_OTROS_MIN} minutes anywhere else.
- ${ESPERA_ADICIONAL.en}
- Book at least ${MIN_ADVANCE_HOURS} hours ahead; under ${URGENTE_HORAS} hours a ${RECARGO_URGENTE_PCT}% urgent-service fee applies.
- Cancellation: more than ${CANCELACION_HORAS} h ahead, refund of what was paid minus ${CANCELACION_RETENCION_PCT}%; within ${CANCELACION_HORAS} h or no-show, no refund.
- Extra stops, route changes or extra hours requested on the day are agreed and charged separately, always before charging.

## How to book

- Online with an instant fixed price: ${url(LANG, "home")}#quote (Spanish: ${url("es", "home")}#quote). Payment by card, Apple Pay or Google Pay through Stripe.
- WhatsApp: ${LEGAL.whatsapp} (${LEGAL.whatsappUrl})
- Phone: ${LEGAL.telefono}
- Email (corporate): ${LEGAL.correoComercial}
- Google reviews: ${GOOGLE_PLACE_URL}

## Key pages

- ${link("Rates", "rates")} (Spanish: ${url("es", "rates")})
- ${link("Private chauffeur in Mexico City", "chauffeur")} (Spanish: ${url("es", "chauffeur")})
- ${link("Hourly chauffeur", "hourly")} (Spanish: ${url("es", "hourly")})
- ${link("Mexico City airport transfer", "airport")} (Spanish: ${url("es", "airport")})
- ${link("Teotihuacan day trip", "teotihuacan")} (Spanish: ${url("es", "teotihuacan")})
- ${link("Mexico City airport: Terminal 1 or 2", "guideTerminals")} (Spanish: ${url("es", "guideTerminals")})
- ${link("Fleet", "fleet")} (Spanish: ${url("es", "fleet")})
- ${link("Luxury SUV with chauffeur: Suburban High Country and Cadillac Escalade 2027", "suvLux")} (Spanish: ${url("es", "suvLux")})
- ${link("Terms", "terms")} (Spanish: ${url("es", "terms")})
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
