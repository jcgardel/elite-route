/**
 * Las rutas del sitio en los dos idiomas.
 *
 * Antes el idioma vivía en localStorage: la misma URL servía español o inglés
 * según lo que el visitante hubiera tocado. Eso significaba que Google sólo
 * podía indexar una versión, que nadie podía compartir «la página en inglés»
 * y que el idioma de una página dependía del historial del navegador. Ahora
 * cada idioma tiene su propia URL y el idioma es una propiedad de la
 * dirección, no del dispositivo.
 *
 * Los slugs están traducidos a propósito: quien busca en inglés escribe
 * "rates", no "tarifas". Este archivo es el único lugar donde se decide cómo
 * se escribe cada ruta — nada en la interfaz arma una URL a mano.
 */
export type Lang = "en" | "es";

export const LANGS = ["en", "es"] as const;

/** El idioma que se sirve cuando el visitante no expresa preferencia. */
export const DEFAULT_LANG: Lang = "en";

/** El host que responde 200. El ápex manda 307 a www, así que los canonical
 *  y los hreflang tienen que apuntar aquí: un hreflang que redirige es un
 *  hreflang que Google ignora. */
export const SITE = "https://www.eliteroute.mx";

/** Cookie que recuerda el idioma para resolver la raíz del sitio. */
export const LANG_COOKIE = "er-lang";

export type Page =
  | "home"
  | "rates"
  | "hourly"
  | "teotihuacan"
  | "chauffeur"
  | "executive"
  | "airport"
  | "fleet"
  | "suvLux"
  | "guideAirport"
  | "guideDayTrips"
  | "guideTerminals"
  | "corporate"
  | "quote"
  | "privacy"
  | "terms"
  | "about"
  | "success"
  | "cancel";

const SLUGS: Record<Page, Record<Lang, string>> = {
  home: { en: "", es: "" },
  rates: { en: "rates", es: "tarifas" },
  // Quien busca esto escribe "chofer por horas cdmx" o "hourly car service
  // Mexico City". Hasta ahora esa búsqueda caía en /tarifas, que habla de
  // todos los servicios a la vez y por eso no gana ninguno.
  hourly: { en: "hourly-chauffeur", es: "chofer-por-horas" },
  // Quien busca esto escribe "Teotihuacan day trip from Mexico City" desde
  // San Francisco o "viaje a Teotihuacán desde CDMX" desde aquí. El slug
  // persigue esas dos frases, no el nombre interno del producto —que es el
  // servicio por horas y no lo busca nadie así—.
  teotihuacan: { en: "teotihuacan-day-trip", es: "teotihuacan-desde-cdmx" },
  // Las dos búsquedas genéricas del sector. Hasta ahora las dos caían en la
  // portada, que es un cotizador con poco texto: gana una página con el
  // término en el H1 y contenido que lo sostenga.
  //
  // No se pisan entre ellas ni con lo que ya existe, y eso fue deliberado:
  // "chofer privado" es la persona —quién maneja, qué hace mientras esperas,
  // en qué se diferencia de una aplicación— y "transporte ejecutivo" es el
  // catálogo —los cuatro servicios y las cuatro categorías, con la puerta a
  // cada página concreta—. La cuenta corporativa sigue siendo de /b2b y el
  // bloque de horas sigue siendo de /chofer-por-horas.
  chauffeur: { en: "private-chauffeur-mexico-city", es: "chofer-privado-cdmx" },
  executive: { en: "executive-transportation-mexico-city", es: "transporte-ejecutivo-cdmx" },
  // La búsqueda de aeropuerto SIN destino: "traslado aeropuerto CDMX",
  // "Mexico City airport transfer". Las trece páginas de ruta contestan
  // "del AICM a Polanco", pero nadie contestaba la genérica, y es la que
  // hace el viajero que todavía no sabe cómo se escribe su colonia.
  airport: { en: "mexico-city-airport-transfer", es: "traslado-aeropuerto-cdmx" },
  // La flota. No existe para enseñar fotos —sólo hay cuatro imágenes de
  // categoría, las mismas de /b2b— sino para contestar la pregunta que el
  // sitio no contestaba en ningún sitio: CUÁL ELEGIR, y cuándo no elegirla.
  fleet: { en: "fleet", es: "flota" },
  // SUV Lux (dic 2026, decisión del dueño): la categoría de ticket más alto.
  // Persigue "suburban con chofer cdmx", "escalade con chofer" y "luxury SUV
  // with driver Mexico City", búsquedas en las que el sitio no aparecía.
  suvLux: { en: "luxury-suv-chauffeur-mexico-city", es: "suburban-con-chofer-cdmx" },
  // LAS TRES GUÍAS. No persiguen "traslado ejecutivo" —eso ya lo cubren las
  // páginas de servicio— sino la búsqueda que ocurre ANTES, cuando el viajero
  // todavía no sabe cómo se va a mover: "how to get from Mexico City airport",
  // "day trips from Mexico City", "terminal 1 or 2". Los slugs persiguen esas
  // frases en cada idioma y no se traducen literalmente entre sí: quien busca
  // en español escribe "cómo llegar del aeropuerto", no "transport guide".
  guideAirport: {
    en: "how-to-get-from-mexico-city-airport",
    es: "como-llegar-del-aeropuerto-cdmx",
  },
  guideDayTrips: {
    en: "day-trips-from-mexico-city",
    es: "excursiones-de-un-dia-desde-cdmx",
  },
  guideTerminals: {
    en: "mexico-city-airport-terminal-1-or-2",
    es: "aicm-terminal-1-o-terminal-2",
  },
  corporate: { en: "corporate", es: "b2b" },
  quote: { en: "corporate/quote", es: "b2b/cotizar" },
  privacy: { en: "privacy", es: "privacidad" },
  terms: { en: "terms", es: "terminos" },
  // Quiénes somos (nov 2026). Sólo datos que el sitio ya sostiene.
  about: { en: "about", es: "nosotros" },
  // Las páginas de resultado de pago no son contenido que se busque: no
  // necesitan una palabra distinta por idioma, sólo el prefijo.
  success: { en: "success", es: "success" },
  cancel: { en: "cancel", es: "cancel" },
};

/** La ruta interna de una página. Es lo que va en cada href del sitio. */
export function path(lang: Lang, page: Page): string {
  const slug = SLUGS[page][lang];
  return slug ? `/${lang}/${slug}` : `/${lang}`;
}

/** La misma ruta, absoluta. Para canonical, hreflang, sitemap y Stripe. */
export function url(lang: Lang, page: Page): string {
  return SITE + path(lang, page);
}

export function otherLang(lang: Lang): Lang {
  return lang === "en" ? "es" : "en";
}

export function isLang(value: string): value is Lang {
  return value === "en" || value === "es";
}

/**
 * El bloque de alternates de una página, listo para el `metadata` de Next.
 *
 * En la portada, `x-default` apunta a la raíz porque es la única URL que
 * negocia idioma: a quien llegue sin preferencia declarada se le manda a la
 * versión que le corresponde en lugar de imponerle una.
 *
 * En las demás páginas apunta a su versión en inglés. Antes apuntaba a la
 * raíz en todas, y para una subpágina eso le decía a Google que su versión
 * "por defecto" era la portada, que no es la misma página (auditoría del
 * 16 nov 2026).
 */
export function alternates(lang: Lang, page: Page) {
  return {
    canonical: url(lang, page),
    languages: {
      en: url("en", page),
      "es-MX": url("es", page),
      "x-default": page === "home" ? SITE : url("en", page),
    },
  };
}

/**
 * Las rutas que existían antes de que el idioma viviera en la URL, con su
 * destino. Todas eran páginas en español, así que todas caen del lado
 * español: mandar a inglés lo que Google indexó en español rompería la
 * correspondencia entre lo que el buscador tiene guardado y lo que encuentra.
 */
export const LEGACY_ROUTES: ReadonlyArray<{ from: string; to: string }> = [
  { from: "/tarifas", to: path("es", "rates") },
  { from: "/b2b", to: path("es", "corporate") },
  { from: "/b2b/cotizar", to: path("es", "quote") },
  { from: "/privacidad", to: path("es", "privacy") },
  { from: "/terminos", to: path("es", "terms") },
];
