import { MIN_ADVANCE_HOURS, URGENTE_HORAS, RECARGO_URGENTE_PCT, CANCELACION_HORAS, CANCELACION_RETENCION_PCT, ESPERA_AEROPUERTO_MIN, ESPERA_OTROS_MIN } from "./politicas";
import type { Lang } from "./i18n";
import { CAPACIDAD } from "./vehicles";

/**
 * Las rutas que Elite Route hace todos los días, cada una con su página.
 *
 * Hasta ahora las seis vivían aplastadas dentro de /tarifas, en una tabla.
 * Quien busca "traslado AICM a Polanco precio" —que es como se busca de
 * verdad, con origen, destino y la palabra precio— aterrizaba en una página
 * sobre *todas* las tarifas y competía contra páginas dedicadas a esa ruta
 * exacta. Perdía siempre.
 *
 * Las duraciones son las mismas que ya publicaba /tarifas: no
 * hay dos fuentes de verdad, y el precio de cada página lo calcula
 * `calculatePrice` en el momento, igual que en el resto del sitio.
 *
 * NADA de lo que se afirma aquí sobre una zona es inventado: son hechos
 * generales de la ciudad —dónde se concentran las oficinas, qué tan lejos
 * está cada aeropuerto— y todo lo que promete el servicio (precio fijo,
 * espera incluida, anticipación mínima) ya lo prometen los términos.
 */
export type RouteKey =
  | "polanco"
  | "santafe"
  | "centro"
  | "satelite"
  | "aifa"
  | "aifapolanco"
  | "aifasantafe"
  | "toluca"
  | "interlomas"
  | "coyoacan"
  | "delvalle"
  | "puebla"
  | "queretaro"
  | "cuernavaca"
  | "sanmiguel"
  | "vallebravo"
  | "tepoztlan";

export const ROUTE_KEYS: readonly RouteKey[] = [
  "polanco",
  "santafe",
  "centro",
  "satelite",
  "aifa",
  "aifapolanco",
  "aifasantafe",
  "toluca",
  "interlomas",
  "coyoacan",
  "delvalle",
  "puebla",
  "queretaro",
  "cuernavaca",
  "sanmiguel",
  "vallebravo",
  "tepoztlan",
];

/**
 * Las rutas foráneas no salen del aeropuerto: son Ciudad de México ↔ otra
 * ciudad. El recargo cubre estacionamiento y espera en terminal, así que
 * ahí no aplica y la tabla enseña un solo precio en vez de dos columnas.
 */
type Copy = {
  /** Lo que va en la URL. Distinto por idioma, como el resto del sitio. */
  slug: string;
  /** El nombre corto del aeropuerto tal como se dice en ese idioma. */
  airport: string;
  /** El destino, tal como se nombra en ese idioma. */
  zone: string;
  /** H1 de la página. */
  title: string;
  /**
   * El título del resultado de búsqueda. Hasta 60 caracteres: de ahí para
   * arriba Google lo corta.
   *
   * SIN "| Elite Route" AL FINAL, y es un cambio en marcha desde el 12 de
   * octubre de 2026. Los treinta y cuatro títulos de ruta acababan con la
   * marca y treinta y dos de las sesenta y cuatro páginas del sitio pasaban
   * de sesenta caracteres: Valle de Bravo y San Miguel llegaban a setenta y
   * cuatro, o sea catorce caracteres invisibles. La marca sobra ahí porque
   * Google ya enseña el nombre del sitio en su propio renglón del resultado,
   * y `siteName` lo declara aparte en lib/seo.ts.
   *
   * Quitarla recorta los catorce caracteres SIN tocar ninguna palabra por la
   * que la página aparece, que es la única forma segura de acortar un título:
   * recortar el término de búsqueda cuesta posiciones.
   *
   * VA DE POCOS EN POCOS, A PROPÓSITO. El título es una señal de
   * posicionamiento: se cambian por lotes y se mide en Search Console, no se
   * tocan los sesenta y cuatro de una vez para descubrir después qué pasó.
   *
   * - Lote 1, 12 oct 2026: Valle de Bravo, San Miguel de Allende y Del Valle,
   *   las tres rutas de los cinco títulos más largos del sitio. De 74, 73 y
   *   71 a 60, 59 y 57. Quedaban 26 páginas largas.
   * - Lote 2, 12 oct 2026: Interlomas, Cuernavaca y Tepoztlán, que eran las
   *   seis siguientes. De 70 y 69 a 56 y 55. Quedaban 20 páginas largas.
   * - Lote 3, 13 oct 2026: Querétaro (69 y 69 a 55 y 55), Santa Fe desde el
   *   AICM (60 y 68 a 46 y 54) y Coyoacán (64 y 68 a 50 y 54). Quedaban 15
   *   páginas largas y 16 títulos de ruta con la marca.
   * - Lote 4, 14 oct 2026: los dieciséis que quedaban, que resultaron ser
   *   ocho pares completos —Polanco, Centro, Satélite, AIFA, AIFA-Polanco,
   *   AIFA-Santa Fe, Toluca y Puebla—. Ninguno pasa ya de 53. Con esto NO
   *   QUEDA NINGÚN TÍTULO DE RUTA CON LA MARCA, que es el estado al que
   *   apuntaba este archivo: media convención es peor que ninguna, porque
   *   invita a "arreglarla" en la dirección equivocada.
   *
   * Se hizo entero y no por mitades porque ocho de los dieciséis ya estaban
   * por debajo de 60 y sólo quedaban por su par: partirlo habría dejado
   * gemelas diciendo cosas distintas, que es lo que este sitio no hace.
   *
   * LO QUE QUEDA LARGO YA NO ESTÁ AQUÍ. La portada en inglés y la guía de
   * Teotihuacán miden 68 y su título vive en `COPY` de lib/seo.ts. La portada
   * además es el único sitio donde la marca sí pinta algo en el título: es la
   * página del negocio. Ésas se deciden aparte, no con la regla de este
   * archivo.
   *
   * Los pares es/en se mueven juntos, como todo lo demás del sitio.
   */
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  /** Primer párrafo, el que responde antes de que haya que hacer scroll. */
  intro: string;
  /** Por qué esta ruta y no otra: lo que la hace distinta. */
  about: string;
  faqs: ReadonlyArray<readonly [string, string]>;
  /**
   * Bloque de SUV Lux debajo de la tabla (1 dic 2026). Sólo en rutas donde
   * el cliente de camioneta de lujo ya llega solo: hoy, Toluca, que es la
   * puerta de la aviación privada y ya está en primera página de Google.
   */
  suvLux?: { title: string; copy: string; cta: string };
};

export type Route = {
  /** Sin recargo de aeropuerto: una sola columna de precio. */
  precioUnico?: true;
  /**
   * La distancia y la duración NO viven aquí: están en lib/distances.ts,
   * que es server-only. Este archivo lo importa TarifasClient —componente
   * de cliente— para armar los enlaces, así que todo lo que contenga viaja
   * al navegador. Hasta el 23 sep 2026 se iban con él los kilómetros de las
   * trece rutas, y con el precio publicado al lado eso entrega la tarifa.
   */
  es: Copy;
  en: Copy;
};

/** Lo que se repite en todas las fichas y no vale la pena escribir seis veces. */
const ESPERA_ES: readonly [string, string] = [
  "¿El chofer me espera si mi vuelo se retrasa?",
  `Sí, y sin costo. La tarifa de salida desde aeropuerto ya incluye el estacionamiento y el tiempo de espera, por largo que sea el retraso. Danos tu número de vuelo al confirmar y lo monitoreamos. Desde que aterrizas tienes ${ESPERA_AEROPUERTO_MIN} minutos de cortesía para encontrarte con el chofer.`,
];
const ESPERA_EN: readonly [string, string] = [
  "Will the chauffeur wait if my flight is delayed?",
  "Yes, at no extra cost. The airport pickup fare already covers parking and waiting time, however long the delay. Give us your flight number when you confirm and we track it. Once you land you have 60 courtesy minutes to meet your chauffeur.",
];
const ANTICIPACION_ES: readonly [string, string] = [
  "¿Con cuánta anticipación tengo que reservar?",
  `Mínimo ${MIN_ADVANCE_HOURS} horas; con menos de ${URGENTE_HORAS} aplica un cargo de urgencia del ${RECARGO_URGENTE_PCT}%. El cotizador no deja elegir un horario más cercano. Si necesitas algo más inmediato, escríbenos por WhatsApp y te decimos si hay unidad disponible.`,
];
const ANTICIPACION_EN: readonly [string, string] = [
  "How far ahead do I need to book?",
  `${MIN_ADVANCE_HOURS} hours minimum; under ${URGENTE_HORAS} hours a ${RECARGO_URGENTE_PCT}% urgent-service fee applies. The quote form will not let you pick a closer time. For anything more immediate, message us on WhatsApp and we will tell you whether a vehicle is free.`,
];

/**
 * LAS FORÁNEAS EN INGLÉS DICEN "SHUTTLE", como Toluca (1 dic 2026).
 *
 * Search Console, 28 días a noviembre de 2026: las páginas en inglés de
 * Puebla, Querétaro, San Miguel y Valle de Bravo salían en posiciones 25 a 60
 * para "private shuttle service from mexico city to …", "door to door
 * shuttle …", "round trip shuttle …", "hotel transfer …", "van service …",
 * más de 2,000 impresiones y cero clics. La de Toluca, que ya usaba esas
 * palabras, está en posición 1.7. Mismo matiz que allá: "shuttle" nunca va
 * sola, siempre "private", y una pregunta aclara que no es compartido.
 */
const SHUTTLE_PRIVADO_EN: readonly [string, string] = [
  "Is this a shared shuttle?",
  "No. The vehicle is yours alone: no other passengers, no stops to pick anyone else up, no waiting for a van to fill. The chauffeur collects you at your hotel, home or office and drives you straight to your address. That is why the price is per vehicle, not per seat.",
];
const REDONDO_EN: readonly [string, string] = [
  "Can I book a round trip?",
  "Yes, online. Tick \u201cround trip\u201d in the quote form: the chauffeur drives you there, waits and brings you back the same day. It usually costs less than two separate transfers and includes two hours of waiting, with more available when you book. For a return on another day, book each leg separately.",
];
const VAN_EN: readonly [string, string] = [
  "Do you have vans for groups?",
  `Yes. SUV Urban and SUV Lux (Chevrolet Suburban or Cadillac Escalade) carry up to ${CAPACIDAD.suv.pax} passengers. For larger groups we send more than one vehicle, travelling together: message us on WhatsApp with the number of people and bags.`,
];

export const ROUTES: Record<RouteKey, Route> = {
  polanco: {
    es: {
      slug: "aicm-polanco",
      airport: "AICM",
      zone: "Polanco",
      title: "Traslado del AICM a Polanco",
      metaTitle: "Traslado AICM a Polanco | Precio Fijo con IVA",
      metaDescription:
        "Traslado privado del aeropuerto AICM a Polanco y Lomas de Chapultepec. Unos 30 minutos. Precio fijo con IVA, monitoreo de vuelo y espera incluida.",
      keywords:
        "traslado AICM Polanco, taxi aeropuerto Polanco, chofer privado Polanco, transporte aeropuerto Lomas de Chapultepec, traslado aeropuerto Polanco precio",
      intro:
        "Unos treinta minutos sin tráfico entre las terminales del AICM y Polanco. El precio es fijo y con IVA incluido: no cambia si el tráfico se pone pesado ni si tu vuelo llega tarde.",
      about:
        "Polanco y Lomas de Chapultepec concentran buena parte de los hoteles de negocios y las oficinas corporativas de la ciudad, así que es la ruta que más piden los viajeros que aterrizan en el AICM por trabajo. Llegamos a cualquier punto de la zona: Masaryk, Campos Elíseos, Antara, Granada y Nuevo Polanco. El tráfico decide el tiempo: a media mañana o a la salida de oficinas los treinta minutos se pueden convertir en cincuenta, y la tarifa no se mueve por eso.",
      faqs: [
        [
          "¿Cuánto tarda el traslado del AICM a Polanco?",
          "Unos 30 minutos sin tráfico. En hora pico puede llegar a 50. El precio es el mismo en los dos casos: no se cobra el tiempo detenido.",
        ],
        ESPERA_ES,
        [
          "¿Recogen en Terminal 1 y en Terminal 2?",
          "En las dos. Al confirmar la reserva nos dices la terminal y coordinamos el punto de encuentro por WhatsApp.",
        ],
        ANTICIPACION_ES,
        [
          "¿Cómo se paga y qué pasa si cancelo?",
          `Se paga completo al reservar, con tarjeta por Stripe y sin comisión. Si cancelas con más de ${CANCELACION_HORAS} horas de anticipación te reembolsamos lo pagado menos ${CANCELACION_RETENCION_PCT}%; con menos de ${CANCELACION_HORAS} horas no hay reembolso.`,
        ],
      ],
    },
    en: {
      slug: "mexico-city-airport-polanco",
      airport: "Mexico City International Airport (AICM)",
      zone: "Polanco",
      title: "Airport transfer to Polanco",
      metaTitle: "Mexico City Airport to Polanco Transfer | Fixed Price",
      metaDescription:
        "Private transfer from Mexico City Airport (MEX/AICM) to Polanco and Lomas de Chapultepec. About 30 minutes. Fixed price, VAT included, flight tracked.",
      keywords:
        "Mexico City airport to Polanco, MEX airport transfer Polanco, private driver Polanco, airport transfer Lomas de Chapultepec",
      intro:
        "About thirty minutes without traffic between the AICM terminals and Polanco. The price is fixed and includes VAT: it does not change if traffic turns heavy or if your flight lands late.",
      about:
        "Polanco and Lomas de Chapultepec hold much of the city's business hotels and corporate offices, which makes this the route most often requested by travellers landing at AICM for work. We drop off anywhere in the area: Masaryk, Campos Elíseos, Antara, Granada and Nuevo Polanco. Traffic decides the time: mid-morning or at the end of the working day the thirty minutes can stretch to fifty, and the fare does not move for it.",
      faqs: [
        [
          "How long does the airport to Polanco transfer take?",
          "About 30 minutes without traffic. At rush hour it can reach 50. The price is the same either way — time spent standing still is not charged.",
        ],
        ESPERA_EN,
        [
          "Do you pick up at both Terminal 1 and Terminal 2?",
          "Both. When you confirm the booking you tell us the terminal, and we agree the meeting point over WhatsApp.",
        ],
        ANTICIPACION_EN,
        [
          "Does the chauffeur speak English?",
          "Executive and SUV Lux come with a bilingual chauffeur. Sedan Lite and SUV Urban chauffeurs speak basic English; if you need a fluent English speaker, choose Executive.",
        ],
        [
          "How do I pay, and what if I cancel?",
          `You pay in full when you book, by card through Stripe, with no card fee. Cancel more than ${CANCELACION_HORAS} hours ahead and we refund what you paid minus ${CANCELACION_RETENCION_PCT}%; within ${CANCELACION_HORAS} hours there is no refund.`,
        ],
      ],
    },
  },

  santafe: {
    es: {
      slug: "aicm-santa-fe",
      airport: "AICM",
      zone: "Santa Fe",
      title: "Traslado del AICM a Santa Fe",
      metaTitle: "Traslado AICM a Santa Fe | Precio Fijo con IVA",
      metaDescription:
        "Traslado privado del aeropuerto AICM a Santa Fe e Interlomas. Unos 50 minutos. Precio fijo con IVA, monitoreo de vuelo y espera incluida.",
      keywords:
        "traslado AICM Santa Fe, transporte aeropuerto Santa Fe CDMX, chofer privado Interlomas, traslado aeropuerto Santa Fe precio",
      intro:
        "De punta a punta de la ciudad: es el traslado más largo dentro de la Ciudad de México y el que más castiga el tráfico. El precio es fijo, así que la hora a la que aterrices no cambia lo que pagas.",
      about:
        "Santa Fe es el distrito corporativo del poniente, y llegar ahí desde el AICM significa cruzar la ciudad entera. Es justo la ruta donde un taxi con taxímetro se vuelve impredecible: cincuenta minutos en un buen día, mucho más si se atraviesa la hora pico. Aquí el precio fijo no es un detalle de mercadotecnia, es la diferencia entre saber y no saber cuánto vas a pagar.",
      faqs: [
        [
          "¿Cuánto tarda el traslado del AICM a Santa Fe?",
          "Unos 50 minutos sin tráfico. En hora pico puede pasar de una hora y media. La tarifa no cambia por eso.",
        ],
        ESPERA_ES,
        [
          "¿También hacen Interlomas y Bosques de las Lomas?",
          "Sí, entran en la misma zona y en la misma tarifa. Si tu destino queda notablemente más lejos, el cotizador lo detecta con la dirección exacta.",
        ],
        ANTICIPACION_ES,
      ],
    },
    en: {
      slug: "mexico-city-airport-santa-fe",
      airport: "Mexico City International Airport (AICM)",
      zone: "Santa Fe",
      title: "Airport transfer to Santa Fe",
      metaTitle: "Mexico City Airport to Santa Fe Transfer | Fixed Price",
      metaDescription:
        "Private transfer from Mexico City International Airport (MEX/AICM) to Santa Fe and Interlomas. About 50 minutes. Fixed price, VAT included, flight tracked.",
      keywords:
        "Mexico City airport to Santa Fe, MEX airport transfer Santa Fe, private driver Interlomas, airport transfer Santa Fe price",
      intro:
        "From one end of the city to the other: the longest transfer inside Mexico City, and the one traffic punishes hardest. The price is fixed, so the hour you land does not change what you pay.",
      about:
        "Santa Fe is the corporate district on the western edge, and reaching it from AICM means crossing the entire city. This is exactly the route where a metered taxi turns unpredictable: fifty minutes on a good day, considerably more through rush hour. Here a fixed price is not a marketing detail — it is the difference between knowing and not knowing what you will pay.",
      faqs: [
        [
          "How long does the airport to Santa Fe transfer take?",
          "About 50 minutes without traffic. At rush hour it can pass an hour and a half. The fare does not change for it.",
        ],
        ESPERA_EN,
        [
          "Do you also cover Interlomas and Bosques de las Lomas?",
          "Yes, they fall in the same zone and the same fare. If your destination sits noticeably further out, the quote form detects it from the exact address.",
        ],
        ANTICIPACION_EN,
      ],
    },
  },

  centro: {
    es: {
      slug: "aicm-centro-roma-condesa",
      airport: "AICM",
      zone: "Centro Histórico, Roma y Condesa",
      title: "Traslado del AICM al Centro, Roma y Condesa",
      metaTitle: "Traslado AICM a Centro, Roma y Condesa | Precio Fijo",
      metaDescription:
        "Traslado privado del aeropuerto AICM al Centro Histórico, la Roma y la Condesa. Unos 25 minutos. Precio fijo con IVA y espera incluida.",
      keywords:
        "traslado AICM Centro Histórico, transporte aeropuerto Roma Condesa, chofer privado Condesa, taxi aeropuerto Centro CDMX",
      intro:
        "Unos veinticinco minutos: es la ruta más corta que hacemos desde el AICM. Precio fijo con IVA, monitoreo de vuelo y espera incluida.",
      about:
        "El Centro Histórico, la Roma y la Condesa son la zona a la que llega quien viene por turismo o por una estancia corta, y también la más cercana al aeropuerto. Ser la más corta no la hace la más simple: son calles estrechas, de un solo sentido y con carga y descarga a media mañana. Un chofer que conoce la zona ahorra más tiempo aquí que en una autopista.",
      faqs: [
        [
          "¿Cuánto tarda el traslado del AICM al Centro?",
          "Unos 25 minutos sin tráfico. Es la ruta más corta desde el aeropuerto.",
        ],
        ESPERA_ES,
        [
          "¿Pueden llegar hasta la puerta del hotel en calles cerradas?",
          "En lo que la autoridad permita ese día. En el Centro hay calles peatonales y cierres por eventos; si tu dirección queda dentro de una, el chofer te deja en el punto accesible más cercano y te acompaña con el equipaje.",
        ],
        ANTICIPACION_ES,
      ],
    },
    en: {
      slug: "mexico-city-airport-downtown",
      airport: "Mexico City International Airport (AICM)",
      zone: "Centro Histórico, Roma and Condesa",
      title: "Airport transfer to Downtown, Roma and Condesa",
      metaTitle: "Mexico City Airport to Downtown, Roma & Condesa",
      metaDescription:
        "Private transfer from Mexico City International Airport (MEX/AICM) to Centro Histórico, Roma and Condesa. About 25 minutes. Fixed price, VAT included.",
      keywords:
        "Mexico City airport to Roma Norte, MEX airport transfer Condesa, airport to downtown Mexico City, private driver Centro Historico",
      intro:
        "About twenty-five minutes: the shortest route we run from AICM. Fixed price with VAT, flight tracking and waiting included.",
      about:
        "Centro Histórico, Roma and Condesa are where visitors on a short stay tend to land, and the closest of our zones to the airport. Shortest does not mean simplest: narrow one-way streets, and loading and unloading through the middle of the morning. A chauffeur who knows these blocks saves more time here than on a motorway.",
      faqs: [
        [
          "How long does the airport to downtown transfer take?",
          "About 25 minutes without traffic. It is the shortest route from the airport.",
        ],
        ESPERA_EN,
        [
          "Can you reach the hotel door on closed streets?",
          "As far as the authorities allow that day. Downtown has pedestrian streets and closures for events; if your address falls inside one, the chauffeur drops you at the nearest accessible point and walks you over with the luggage.",
        ],
        ANTICIPACION_EN,
      ],
    },
  },

  satelite: {
    es: {
      slug: "aicm-satelite-naucalpan",
      airport: "AICM",
      zone: "Satélite y Naucalpan",
      title: "Traslado del AICM a Satélite y Naucalpan",
      metaTitle: "Traslado AICM a Satélite y Naucalpan | Precio Fijo",
      metaDescription:
        "Traslado privado del aeropuerto AICM a Ciudad Satélite y Naucalpan. Unos 40 minutos. Precio fijo con IVA, monitoreo de vuelo y espera incluida.",
      keywords:
        "traslado AICM Satélite, transporte aeropuerto Naucalpan, chofer privado Ciudad Satélite, taxi aeropuerto Satélite precio",
      intro:
        "Hacia el norponiente, unos cuarenta minutos. Salir del aeropuerto hacia el Estado de México es de los trayectos donde más varía lo que te cobran; aquí el precio se fija antes de que subas.",
      about:
        "Satélite y Naucalpan quedan ya en el Estado de México, cruzando el Periférico. Es una ruta habitual de trabajo —parques industriales y corporativos del norponiente— y una donde el transporte por aplicación suele encarecerse justo en las horas en que la gente la necesita. La tarifa se calcula por la distancia real de tu dirección, no por la hora del día.",
      faqs: [
        [
          "¿Cuánto tarda el traslado del AICM a Satélite?",
          "Unos 40 minutos sin tráfico. El Periférico en hora pico lo alarga bastante, y el precio no cambia por eso.",
        ],
        ESPERA_ES,
        [
          "¿Cubren todo el norponiente del Estado de México?",
          "Sí. Tlalnepantla, Atizapán y Lomas Verdes entran en el mismo tipo de trayecto. El cotizador calcula la distancia exacta de la dirección que escribas.",
        ],
        ANTICIPACION_ES,
      ],
    },
    en: {
      slug: "mexico-city-airport-satelite",
      airport: "Mexico City International Airport (AICM)",
      zone: "Satélite and Naucalpan",
      title: "Airport transfer to Satélite and Naucalpan",
      metaTitle: "Mexico City Airport to Satélite & Naucalpan",
      metaDescription:
        "Private transfer from Mexico City International Airport (MEX/AICM) to Ciudad Satélite and Naucalpan. About 40 minutes. Fixed price, VAT included.",
      keywords:
        "Mexico City airport to Satelite, MEX airport transfer Naucalpan, private driver Ciudad Satelite, airport transfer Estado de Mexico",
      intro:
        "To the north-west, about forty minutes. Leaving the airport for Estado de México is one of the trips where the fare varies most; here it is settled before you get in.",
      about:
        "Satélite and Naucalpan sit in Estado de México, across the Periférico ring road. It is a routine work run — the industrial parks and corporate offices of the north-west — and one where ride-hailing tends to surge at exactly the hours people need it. The fare is calculated from the real distance to your address, not from the time of day.",
      faqs: [
        [
          "How long does the airport to Satélite transfer take?",
          "About 40 minutes without traffic. The Periférico at rush hour stretches it considerably, and the price does not change for it.",
        ],
        ESPERA_EN,
        [
          "Do you cover the whole north-west of Estado de México?",
          "Yes. Tlalnepantla, Atizapán and Lomas Verdes fall into the same kind of trip. The quote form works out the exact distance to whatever address you enter.",
        ],
        ANTICIPACION_EN,
      ],
    },
  },

  aifa: {
    es: {
      slug: "aifa-cdmx",
      airport: "AIFA",
      zone: "Ciudad de México",
      title: "Traslado del AIFA a la Ciudad de México",
      metaTitle: "Traslado AIFA a CDMX | Precio Fijo con IVA",
      metaDescription:
        "Traslado privado del Aeropuerto Felipe Ángeles (AIFA) a cualquier zona de la Ciudad de México. Unos 75 minutos. Precio fijo con IVA y espera incluida.",
      keywords:
        "traslado AIFA CDMX, transporte aeropuerto Felipe Ángeles, chofer privado AIFA, cómo llegar del AIFA a la ciudad, traslado AIFA precio",
      intro:
        "Hora y cuarto de camino: el AIFA está lejos de la ciudad, y esa distancia es todo lo que hay que saber para entender por qué conviene llevar el traslado resuelto de antemano.",
      about:
        "El Aeropuerto Internacional Felipe Ángeles queda en Zumpango, al norte del Estado de México, y la oferta de transporte a la salida es bastante más delgada que en el AICM. Llegar sin nada arreglado a las once de la noche es una mala idea. Reservar antes fija el precio, garantiza la unidad y pone a alguien esperándote con tu nombre en cuanto salgas.",
      faqs: [
        [
          "¿Cuánto tarda el traslado del AIFA a la Ciudad de México?",
          "Alrededor de 75 minutos hasta el centro de la ciudad, según la zona exacta. Es el trayecto más largo que hacemos con regularidad.",
        ],
        ESPERA_ES,
        [
          "¿Llegan a cualquier zona de la CDMX desde el AIFA?",
          "Sí. La tarifa base cubre la ciudad; si tu destino queda al sur o al poniente la distancia crece y el cotizador lo refleja con la dirección exacta.",
        ],
        ANTICIPACION_ES,
      ],
    },
    en: {
      slug: "aifa-mexico-city",
      airport: "Felipe Ángeles Airport (AIFA)",
      zone: "Mexico City",
      // Mismo caso que Toluca, con menos volumen: 87 impresiones y cero clics
      // en los 28 días a septiembre de 2026. Ver la nota larga en `toluca.en`
      // para el porqué de "shuttle" y por qué nunca va sin "private".
      title: "Private airport shuttle from AIFA to Mexico City",
      metaTitle: "Private AIFA Airport Shuttle to Mexico City",
      metaDescription:
        "Private door-to-door shuttle from Felipe Ángeles airport (NLU/AIFA) to any part of Mexico City. Your own vehicle, never shared. Fixed price, VAT included.",
      keywords:
        "AIFA airport shuttle to Mexico City, private shuttle service from AIFA, NLU airport transfer, door to door shuttle AIFA, how to get from AIFA to Mexico City, AIFA private driver",
      intro:
        "An hour and a quarter on the road, door to door, in a private car rather than a shared van. AIFA sits well outside the city, and that distance is all you need to know to see why this run is worth arranging in advance.",
      about:
        "Felipe Ángeles International Airport is in Zumpango, north of Mexico City in Estado de México, and the ground transport waiting outside is considerably thinner than at AICM. Arriving with nothing arranged at eleven at night is a bad idea. Booking ahead fixes the price, guarantees the vehicle, and puts someone holding your name at the door.",
      faqs: [
        [
          "Is this a shared shuttle?",
          "No. The vehicle is yours alone: no other passengers, no stops to pick anyone else up, no waiting for the van to fill. The chauffeur meets you and drives you straight to your address. That is also why the price is per vehicle and not per seat.",
        ],
        [
          "How long does the AIFA to Mexico City shuttle take?",
          "Around 75 minutes to the centre of the city, depending on the exact area. It is the longest run we make regularly.",
        ],
        ESPERA_EN,
        [
          "Do you reach any part of Mexico City from AIFA?",
          "Yes. The base fare covers the city; if your destination lies south or west the distance grows and the quote form reflects it from the exact address.",
        ],
        ANTICIPACION_EN,
      ],
    },
  },

  aifapolanco: {
    es: {
      slug: "aifa-polanco",
      airport: "AIFA",
      zone: "Polanco",
      title: "Traslado del AIFA a Polanco",
      metaTitle: "Traslado AIFA a Polanco | Precio Fijo con IVA",
      metaDescription:
        "Traslado privado del Aeropuerto Felipe Ángeles (AIFA) a Polanco y Lomas de Chapultepec. Poco más de una hora. Precio fijo con IVA, monitoreo de vuelo y espera.",
      keywords:
        "traslado AIFA Polanco, transporte AIFA a Polanco, chofer privado AIFA Polanco, taxi AIFA Polanco precio, traslado Felipe Ángeles Polanco",
      intro:
        "Poco más de una hora entre el AIFA y Polanco cuando la carretera está libre. El precio es fijo y con IVA incluido: no lo mueve el tráfico ni un vuelo que llegue tarde.",
      about:
        "El AIFA queda al norte, fuera de la ciudad, y Polanco es el destino que más piden quienes aterrizan ahí por trabajo: es donde están buena parte de los hoteles de negocios y de las oficinas corporativas. El camino entra a la ciudad por el norte, así que la hora del día pesa más que en un traslado corto: a media mañana y a la salida de oficinas la hora larga se puede convertir en hora y media, y la tarifa no cambia por eso.",
      faqs: [
        [
          "¿Cuánto tarda el traslado del AIFA a Polanco?",
          "Poco más de una hora con la carretera libre. En hora pico puede acercarse a hora y media. El precio es el mismo en los dos casos: no se cobra el tiempo detenido.",
        ],
        ESPERA_ES,
        [
          "¿Por qué cuesta más que un traslado desde el AICM?",
          "Porque el AIFA está bastante más lejos de la ciudad que el AICM, y el trayecto es más largo en tiempo y en camino. Cada aeropuerto tiene su propia tarifa y las dos están publicadas.",
        ],
        [
          "¿Cuál es la diferencia con la página del AIFA a la Ciudad de México?",
          "Aquélla cubre la ciudad en general y toma como referencia un cruce más largo. Ésta es el trayecto concreto a Polanco y Lomas de Chapultepec, que queda más cerca y por eso cuesta menos. Si tu destino es otro, el cotizador lo calcula con la dirección exacta.",
        ],
        ANTICIPACION_ES,
      ],
    },
    en: {
      slug: "aifa-airport-polanco",
      airport: "Felipe Ángeles Airport (AIFA)",
      zone: "Polanco",
      title: "AIFA airport transfer to Polanco",
      metaTitle: "AIFA Airport to Polanco Transfer | Fixed Price",
      metaDescription:
        "Private transfer from Felipe Ángeles Airport (NLU/AIFA) to Polanco and Lomas de Chapultepec. Just over an hour. Fixed price, VAT included, flight tracked.",
      keywords:
        "AIFA to Polanco, Felipe Angeles airport to Polanco, NLU to Polanco transfer, AIFA private driver Polanco, airport transfer Polanco",
      intro:
        "Just over an hour between AIFA and Polanco when the road is clear. The price is fixed, VAT included: neither traffic nor a late flight moves it.",
      about:
        "AIFA sits north of the city, well outside it, and Polanco is the destination most people ask for when they land there on business: much of the city's business hotels and corporate offices are there. The drive enters Mexico City from the north, so time of day matters more than on a short transfer: mid-morning or at the end of the working day the long hour can stretch towards an hour and a half, and the fare does not change for it.",
      faqs: [
        [
          "How long does the AIFA to Polanco transfer take?",
          "Just over an hour with a clear road. At peak times it can approach an hour and a half. The price is the same either way: standing still is not billed.",
        ],
        ESPERA_EN,
        [
          "Why does it cost more than a transfer from AICM?",
          "Because AIFA is considerably further from the city than AICM, and the run is longer in both time and road. Each airport has its own fare and both are published.",
        ],
        [
          "How is this different from the AIFA to Mexico City page?",
          "That one covers the city in general and takes a longer crossing as its reference. This is the specific run to Polanco and Lomas de Chapultepec, which is closer and therefore cheaper. If your destination is elsewhere, the quote form works it out from the exact address.",
        ],
        ANTICIPACION_EN,
      ],
    },
  },

  aifasantafe: {
    es: {
      slug: "aifa-santa-fe",
      airport: "AIFA",
      zone: "Santa Fe",
      title: "Traslado del AIFA a Santa Fe",
      metaTitle: "Traslado AIFA a Santa Fe | Precio Fijo con IVA",
      metaDescription:
        "Traslado privado del Aeropuerto Felipe Ángeles (AIFA) a Santa Fe. Alrededor de hora y cuarto. Precio fijo con IVA, monitoreo de vuelo y espera incluida.",
      keywords:
        "traslado AIFA Santa Fe, transporte AIFA a Santa Fe, chofer privado AIFA Santa Fe, traslado Felipe Ángeles Santa Fe, taxi AIFA Santa Fe precio",
      intro:
        "Alrededor de hora y cuarto, y es el cruce más largo que publicamos dentro de la zona metropolitana: el AIFA está al norte y Santa Fe al poniente, en la esquina opuesta. El precio es fijo y con IVA incluido.",
      about:
        "Santa Fe concentra corporativos, hoteles de negocios y dos universidades, y desde el AIFA hay que atravesar la ciudad entera para llegar. Eso convierte la hora del día en el factor que manda: fuera de hora la hora y cuarto se sostiene, y en hora pico se alarga. Para el vuelo de regreso conviene salir con más margen del que uno calcularía desde cualquier otra zona, porque el tráfico de Santa Fe hacia el norte es de los peores de la ciudad.",
      faqs: [
        [
          "¿Cuánto tarda el traslado del AIFA a Santa Fe?",
          "Hora y cuarto aproximadamente con la vialidad despejada. En hora pico se alarga: es el cruce más largo que hacemos dentro de la zona metropolitana. El precio no cambia por el tiempo detenido.",
        ],
        ESPERA_ES,
        [
          "¿Con cuánto margen debo salir de Santa Fe hacia el AIFA?",
          "Con más del que calcularías desde otra zona. Al tiempo del traslado hay que sumarle la salida de Santa Fe, que en horas de oficina es lenta. Al reservar dinos la hora de tu vuelo y te proponemos la hora de recogida.",
        ],
        [
          "¿Es lo mismo que la página del AIFA a la Ciudad de México?",
          "El precio coincide, y no es un error: la tarifa general del AIFA toma como referencia justo un cruce de esta longitud. Esta página existe para el detalle del trayecto a Santa Fe; si vas a Polanco, que queda más cerca, esa ruta tiene su propia página y cuesta menos.",
        ],
        ANTICIPACION_ES,
      ],
    },
    en: {
      slug: "aifa-airport-santa-fe",
      airport: "Felipe Ángeles Airport (AIFA)",
      zone: "Santa Fe",
      title: "AIFA airport transfer to Santa Fe",
      metaTitle: "AIFA Airport to Santa Fe Transfer | Fixed Price",
      metaDescription:
        "Private transfer from Felipe Ángeles International Airport (NLU/AIFA) to Santa Fe. Around an hour and a quarter. Fixed price, VAT included, flight tracked.",
      keywords:
        "AIFA to Santa Fe, Felipe Angeles airport to Santa Fe, NLU to Santa Fe transfer, AIFA private driver Santa Fe, airport transfer Santa Fe",
      intro:
        "Around an hour and a quarter, and the longest crossing we publish inside the metropolitan area: AIFA is north, Santa Fe is west, opposite corners. The price is fixed, VAT included.",
      about:
        "Santa Fe holds corporate headquarters, business hotels and two universities, and reaching it from AIFA means crossing the whole city. That makes time of day the deciding factor: off-peak the hour and a quarter holds, at rush hour it stretches. For the flight back, leave more margin than you would from anywhere else, because traffic out of Santa Fe heading north is among the worst in the city.",
      faqs: [
        [
          "How long does the AIFA to Santa Fe transfer take?",
          "About an hour and a quarter with clear roads. At peak times it stretches: it is the longest crossing we make inside the metropolitan area. Standing still does not change the price.",
        ],
        ESPERA_EN,
        [
          "How much margin should I leave from Santa Fe to AIFA?",
          "More than you would from anywhere else. On top of the transfer itself you have to add getting out of Santa Fe, which is slow during office hours. Tell us your flight time when booking and we will propose a pickup time.",
        ],
        [
          "Is this the same as the AIFA to Mexico City page?",
          "The price matches, and that is not a mistake: the general AIFA fare takes a crossing of exactly this length as its reference. This page exists for the detail of the run to Santa Fe; if you are heading to Polanco, which is closer, that route has its own page and costs less.",
        ],
        ANTICIPACION_EN,
      ],
    },
  },

  toluca: {
    es: {
      slug: "toluca-cdmx",
      airport: "Aeropuerto de Toluca",
      zone: "Ciudad de México",
      title: "Traslado del Aeropuerto de Toluca a la CDMX",
      metaTitle: "Transporte Aeropuerto de Toluca a CDMX | Precio Fijo",
      metaDescription:
        "Transporte privado del Aeropuerto de Toluca (TLC) a la Ciudad de México. Unos 85 minutos. Precio fijo con IVA y espera incluida.",
      keywords:
        "traslado Toluca CDMX, transporte aeropuerto Toluca, chofer privado aeropuerto Toluca, TLC a Ciudad de México, traslado Toluca precio, Suburban con chofer aeropuerto Toluca, Escalade con chofer Toluca",
      intro:
        "Alrededor de hora y media por carretera. Es el traslado más largo del catálogo y el que más agradece llevarse resuelto desde antes de despegar.",
      about:
        "El Aeropuerto Internacional de Toluca recibe sobre todo vuelos privados y de bajo costo, y está fuera de la ciudad: se llega por la carretera México-Toluca, cruzando la sierra. No es un trayecto que convenga improvisar de noche ni con equipaje. El precio se fija antes y no cambia por el tráfico de la salida a Constituyentes, que es donde suele perderse el tiempo.",
      faqs: [
        [
          "¿Hay transporte privado del aeropuerto de Toluca a la CDMX?",
          "Sí. Un chofer te recoge en el aeropuerto y te lleva directo a tu dirección, en un auto sólo para ti. El precio se fija antes de reservar, por vehículo y no por persona.",
        ],
        [
          "¿Cuánto tarda el traslado del Aeropuerto de Toluca a la CDMX?",
          "Alrededor de 85 minutos hasta el poniente de la ciudad. Hacia el centro o el sur, más. La tarifa se calcula por la distancia real de tu dirección.",
        ],
        ESPERA_ES,
        [
          "¿Hacen también el traslado de la CDMX al Aeropuerto de Toluca?",
          "Sí, en los dos sentidos. La salida hacia el aeropuerto cuesta menos porque no incluye el cargo de estacionamiento y espera.",
        ],
        ANTICIPACION_ES,
      ],
      suvLux: {
        title: "¿Llegas en vuelo privado? Suburban o Escalade",
        copy:
          `La mayoría de los vuelos que aterrizan en Toluca son privados. Para ellos está SUV Lux: Chevrolet Suburban High Country o Cadillac Escalade 2027, hasta ${CAPACIDAD.suv.pax} pasajeros, con precio cerrado e IVA incluido. Te esperamos en el FBO o en la terminal, con el vuelo monitoreado.`,
        cta: "Ver SUV Lux",
      },
    },
    en: {
      slug: "toluca-airport-mexico-city",
      airport: "Toluca Airport",
      zone: "Mexico City",
      /**
       * ESTA PÁGINA DICE "SHUTTLE" A PROPÓSITO, y el resto del catálogo no.
       *
       * Search Console, 28 días a septiembre de 2026: recibió **324
       * impresiones y CERO clics**. Las búsquedas que las generaban eran
       * "private shuttle service from toluca to mexico city" (50),
       * "round trip shuttle from toluca to mexico city" (49), "door to door
       * shuttle from toluca to mexico city" (41) y "shuttle" (115). La página
       * decía "transfer" 83 veces y "shuttle" ninguna. Google la enseñaba
       * —entiende que son sinónimos— pero el usuario no veía ni una de las
       * palabras que había escrito y se iba al siguiente resultado.
       *
       * OJO AL MATIZ: en Estados Unidos "shuttle" suele significar VAN
       * COMPARTIDA, que no es lo que vendemos. Por eso la palabra nunca va
       * sola —siempre pegada a "private"— y hay una pregunta frecuente que lo
       * aclara sin rodeos. Se usa el término del cliente para que nos
       * encuentre, y se le dice de inmediato en qué nos diferenciamos.
       */
      title: "Private airport shuttle from Toluca (TLC) to Mexico City",
      metaTitle: "Private Toluca Airport Shuttle to Mexico City",
      metaDescription:
        "Private door-to-door shuttle from Toluca airport (TLC) to Mexico City. Your own vehicle, never shared. Round trips available. Fixed price, VAT included.",
      keywords:
        "Toluca airport shuttle to Mexico City, private shuttle service from Toluca to Mexico City, door to door shuttle Toluca, round trip shuttle Toluca Mexico City, TLC airport transfer, Toluca private driver, luxury SUV Toluca airport, private jet ground transportation Toluca",
      intro:
        "Around an hour and a half of highway, door to door. A private car with your name on it, not a shared van waiting to fill up. The longest run we make, and the one that most rewards arranging before you take off.",
      about:
        "Toluca International Airport handles mostly private and low-cost flights, and it sits outside the city: the way in is the México–Toluca highway, over the mountains. Not a trip to improvise at night or with luggage. The price is settled beforehand and does not move with the traffic on the Constituyentes approach, which is where the time usually goes.",
      faqs: [
        // Va PRIMERA porque es la duda que trae el visitante que buscó
        // "shuttle": quiere saber si acabará esperando a que se llene una van.
        [
          "Is this a shared shuttle?",
          "No. The vehicle is yours alone: no other passengers, no stops to pick anyone else up, no waiting for the van to fill. The chauffeur meets you and drives you straight to your address. That is also why the price is per vehicle and not per seat.",
        ],
        [
          "How long does the Toluca airport shuttle to Mexico City take?",
          "Around 85 minutes to the west of the city. To the centre or the south, longer. The fare is worked out from the real distance to your address.",
        ],
        ESPERA_EN,
        [
          "Can I book a round trip?",
          "Yes. Book each leg separately in the quote form so that every pickup carries its own date, time and flight number. The return to the airport costs less, because it carries no parking and waiting charge.",
        ],
        [
          "Do you also run Mexico City to Toluca airport?",
          "Yes, both directions. The run towards the airport costs less because it carries no parking and waiting charge.",
        ],
        ANTICIPACION_EN,
      ],
      suvLux: {
        title: "Flying private? Suburban or Escalade",
        copy:
          `Most flights landing at Toluca are private. For them there is SUV Lux: a Chevrolet Suburban High Country or a Cadillac Escalade 2027, up to ${CAPACIDAD.suv.pax} passengers, bilingual chauffeur, fixed fare with VAT included. We meet you at the FBO or the terminal, with your flight tracked.`,
        cta: "See SUV Lux",
      },
    },
  },
  interlomas: {
    es: {
      slug: "aicm-interlomas-huixquilucan",
      airport: "AICM",
      zone: "Interlomas",
      title: "Traslado del AICM a Interlomas",
      metaTitle: "Traslado AICM a Interlomas y Huixquilucan | Precio Fijo",
      metaDescription:
        "Traslado privado del aeropuerto AICM a Interlomas, Huixquilucan y Bosques de las Lomas. Precio fijo con IVA, monitoreo de vuelo y espera incluida.",
      keywords:
        "traslado AICM Interlomas, transporte aeropuerto Huixquilucan, chofer privado Interlomas, traslado aeropuerto Bosques de las Lomas",
      intro:
        "De punta a punta de la ciudad: del oriente, donde está el AICM, al poniente alto. Sin tráfico son unos cincuenta y cinco minutos; en hora pico, bastante más. El precio no cambia por eso.",
      about:
        "Interlomas y Huixquilucan crecieron como zona corporativa y residencial sin dejar de estar lejos del aeropuerto, y el trayecto cruza la ciudad entera por el Periférico o por Reforma. Es de las rutas donde más se nota llevar chofer: son casi dos horas de manejo en hora pico que el pasajero no tiene que hacer.",
      faqs: [
        [
          "¿Cuánto se tarda del AICM a Interlomas?",
          "Unos 55 minutos con tráfico ligero. A media tarde entre semana puede pasar de la hora y media. El precio es el mismo en los dos casos.",
        ],
        ESPERA_ES,
        [
          "¿Llegan también a Bosques de las Lomas y Santa Fe?",
          "Sí. Bosques de las Lomas entra en esta misma tarifa; Santa Fe tiene su propia página porque la distancia es distinta.",
        ],
        ANTICIPACION_ES,
      ],
    },
    en: {
      slug: "mexico-city-airport-interlomas",
      airport: "Mexico City International Airport (AICM)",
      zone: "Interlomas",
      title: "Airport transfer to Interlomas",
      metaTitle: "Mexico City Airport to Interlomas Transfer | Fixed Price",
      metaDescription:
        "Private transfer from Mexico City International Airport (MEX/AICM) to Interlomas, Huixquilucan and Bosques de las Lomas. Fixed price, VAT included.",
      keywords:
        "Mexico City airport to Interlomas, MEX airport transfer Huixquilucan, private driver Interlomas, airport transfer Bosques de las Lomas",
      intro:
        "From one end of the city to the other: from the east, where the AICM sits, to the high western side. Without traffic it is about fifty-five minutes; at rush hour, considerably more. The price does not change for that.",
      about:
        "Interlomas and Huixquilucan grew into a corporate and residential district without getting any closer to the airport, and the drive crosses the whole city along the Periférico or Reforma. It is one of the routes where a chauffeur earns their keep: at rush hour it is close to two hours of driving the passenger does not have to do.",
      faqs: [
        [
          "How long does the AICM to Interlomas transfer take?",
          "About 55 minutes in light traffic. On a weekday afternoon it can pass an hour and a half. The price is the same either way.",
        ],
        ESPERA_EN,
        [
          "Do you also serve Bosques de las Lomas and Santa Fe?",
          "Yes. Bosques de las Lomas falls under this same fare; Santa Fe has its own page because the distance is different.",
        ],
        ANTICIPACION_EN,
      ],
    },
  },

  coyoacan: {
    es: {
      slug: "aicm-coyoacan-san-angel",
      airport: "AICM",
      zone: "Coyoacán y San Ángel",
      title: "Traslado del AICM a Coyoacán y San Ángel",
      metaTitle: "Traslado AICM a Coyoacán y San Ángel | Precio Fijo",
      metaDescription:
        "Traslado privado del aeropuerto AICM a Coyoacán, San Ángel y Ciudad Universitaria. Precio fijo con IVA, monitoreo de vuelo y espera incluida.",
      keywords:
        "traslado AICM Coyoacán, transporte aeropuerto San Ángel, chofer privado Coyoacán, traslado aeropuerto Ciudad Universitaria",
      intro:
        "Hacia el sur por Viaducto y Tlalpan, unos treinta y cinco minutos sin tráfico, y el precio incluye IVA y no se mueve si el camino se complica.",
      about:
        "El sur de la ciudad recibe un tipo de viajero distinto: congresos en Ciudad Universitaria, hoteles pequeños en Coyoacán, visitas a los museos de San Ángel. Es una zona de calles estrechas y sentidos cambiantes donde llegar con chofer evita dar vueltas buscando dónde dejar el coche.",
      faqs: [
        [
          "¿Cuánto tarda el traslado del AICM a Coyoacán?",
          "Unos 35 minutos sin tráfico por Viaducto y Calzada de Tlalpan. En hora pico puede llegar a una hora.",
        ],
        ESPERA_ES,
        [
          "¿Cubren Ciudad Universitaria y el Pedregal?",
          "Sí, los dos entran en esta tarifa junto con Coyoacán y San Ángel. Si el destino queda más al sur, el cotizador calcula el precio exacto.",
        ],
        ANTICIPACION_ES,
      ],
    },
    en: {
      slug: "mexico-city-airport-coyoacan",
      airport: "Mexico City International Airport (AICM)",
      zone: "Coyoacán and San Ángel",
      title: "Airport transfer to Coyoacán and San Ángel",
      metaTitle: "Mexico City Airport to Coyoacán Transfer | Fixed Price",
      metaDescription:
        "Private transfer from Mexico City International Airport (MEX/AICM) to Coyoacán, San Ángel and Ciudad Universitaria. Fixed price, VAT included.",
      keywords:
        "Mexico City airport to Coyoacan, MEX airport transfer San Angel, private driver Coyoacan, airport transfer UNAM",
      intro:
        "South along Viaducto and Tlalpan, about thirty-five minutes without traffic, VAT included, and the price does not move if the drive gets complicated.",
      about:
        "The south of the city draws a different traveller: conferences at Ciudad Universitaria, small hotels in Coyoacán, the museums of San Ángel. It is a district of narrow streets and shifting one-ways where arriving with a chauffeur saves circling for somewhere to leave the car.",
      faqs: [
        [
          "How long does the AICM to Coyoacán transfer take?",
          "About 35 minutes without traffic, along Viaducto and Calzada de Tlalpan. At rush hour it can reach an hour.",
        ],
        ESPERA_EN,
        [
          "Do you cover Ciudad Universitaria and Pedregal?",
          "Yes, both fall under this fare along with Coyoacán and San Ángel. For destinations further south, the quote form gives the exact price.",
        ],
        ANTICIPACION_EN,
      ],
    },
  },

  delvalle: {
    es: {
      slug: "aicm-del-valle-insurgentes-sur",
      airport: "AICM",
      zone: "Del Valle e Insurgentes Sur",
      title: "Traslado del AICM a Del Valle e Insurgentes Sur",
      metaTitle: "Traslado AICM a Del Valle e Insurgentes Sur | Precio Fijo",
      metaDescription:
        "Traslado privado del aeropuerto AICM a Del Valle, Insurgentes Sur y Nápoles. Precio fijo con IVA, monitoreo de vuelo y espera incluida.",
      keywords:
        "traslado AICM Del Valle, transporte aeropuerto Insurgentes Sur, chofer privado Nápoles, traslado aeropuerto World Trade Center",
      intro:
        "La ruta más corta de las que publicamos: media hora sin tráfico entre las terminales y el corredor de Insurgentes Sur, con precio fijo e IVA incluido.",
      about:
        "Insurgentes Sur concentra oficinas, el World Trade Center y buena parte de las agencias y despachos de la ciudad, así que es una ruta de lunes a viernes y de maleta de mano. Al ser corta, el mínimo de cada categoría pesa más que la distancia: por eso el Sedan Lite cuesta aquí casi lo mismo que en trayectos algo más largos.",
      faqs: [
        [
          "¿Cuánto tarda el traslado del AICM a Del Valle?",
          "Unos 30 minutos sin tráfico por Viaducto. Es de las rutas más rápidas desde el aeropuerto.",
        ],
        ESPERA_ES,
        [
          "¿Entra el World Trade Center y la colonia Nápoles?",
          "Sí. Nápoles, Del Valle y el tramo de Insurgentes Sur hasta Mixcoac comparten esta tarifa.",
        ],
        ANTICIPACION_ES,
      ],
    },
    en: {
      slug: "mexico-city-airport-del-valle",
      airport: "Mexico City International Airport (AICM)",
      zone: "Del Valle and Insurgentes Sur",
      title: "Airport transfer to Del Valle and Insurgentes Sur",
      metaTitle: "Mexico City Airport to Del Valle Transfer | Fixed Price",
      metaDescription:
        "Private transfer from Mexico City International Airport (MEX/AICM) to Del Valle, Insurgentes Sur and Nápoles. Fixed price, VAT included.",
      keywords:
        "Mexico City airport to Del Valle, MEX airport transfer Insurgentes Sur, private driver Napoles, airport transfer World Trade Center",
      intro:
        "The shortest route we publish: half an hour without traffic between the terminals and the Insurgentes Sur corridor, at a fixed price with VAT included.",
      about:
        "Insurgentes Sur holds offices, the World Trade Center and much of the city's agency and professional-services world, which makes this a Monday-to-Friday, carry-on-only route. Being short, each category's minimum weighs more than the distance — which is why the Sedan Lite costs about the same here as on somewhat longer trips.",
      faqs: [
        [
          "How long does the AICM to Del Valle transfer take?",
          "About 30 minutes without traffic, along Viaducto. It is one of the quickest routes from the airport.",
        ],
        ESPERA_EN,
        [
          "Does it include the World Trade Center and Nápoles?",
          "Yes. Nápoles, Del Valle and the stretch of Insurgentes Sur down to Mixcoac share this fare.",
        ],
        ANTICIPACION_EN,
      ],
    },
  },

  puebla: {
    precioUnico: true,
    es: {
      slug: "cdmx-puebla",
      airport: "Ciudad de México",
      zone: "Puebla",
      title: "Traslado de Ciudad de México a Puebla",
      metaTitle: "Traslado privado CDMX a Puebla | Precio Fijo con IVA",
      metaDescription:
        `Traslado privado de Ciudad de México a Puebla con chofer. Unas dos horas por la autopista. Precio fijo con IVA incluido y ${ESPERA_OTROS_MIN} minutos de espera sin costo.`,
      keywords:
        "traslado CDMX Puebla, chofer privado a Puebla, transporte ejecutivo Puebla, viaje privado México Puebla precio",
      intro:
        "Unas dos horas de camino por la México-Puebla, precio cerrado con IVA y sin recargo de aeropuerto: esta ruta no sale de la terminal.",
      about:
        "Puebla está lo bastante cerca para ir y volver en el día y lo bastante lejos para que manejarlo uno mismo arruine la jornada. Es la foránea que más piden las empresas, normalmente para una reunión de mañana con regreso por la tarde. El chofer espera durante la estancia si el servicio se contrata por el día.",
      faqs: [
        [
          "¿Cuánto tarda el viaje de CDMX a Puebla?",
          "Unas dos horas por la autopista en condiciones normales. La salida de la ciudad es lo que más varía según la hora.",
        ],
        [
          "¿El precio incluye casetas?",
          "Sí. El precio que ves es final: incluye IVA, casetas y combustible. No hay nada que liquidar al llegar.",
        ],
        [
          "¿También hacen el regreso de Puebla a la CDMX?",
          "Sí, en los dos sentidos. Escribe tu hotel o dirección de Puebla como lugar de recogida y el cotizador te da el precio exacto.",
        ],
        [
          "¿Van a Val'Quirico?",
          "Sí. Escríbelo como destino en el cotizador: el precio depende de la distancia real, así que puede ser distinto al de Puebla.",
        ],
        ANTICIPACION_ES,
      ],
    },
    en: {
      slug: "mexico-city-puebla",
      airport: "Mexico City",
      zone: "Puebla",
      title: "Private shuttle from Mexico City to Puebla",
      metaTitle: "Private Shuttle Mexico City to Puebla | Door to Door",
      metaDescription:
        "Private door-to-door shuttle from Mexico City to Puebla, never shared. About two hours. Round trips and vans for groups. Fixed price with VAT and tolls.",
      keywords:
        "private shuttle Mexico City to Puebla, door to door shuttle Mexico City Puebla, round trip shuttle Mexico City Puebla, hotel transfer Mexico City to Puebla, van service Mexico City to Puebla, Mexico City to Puebla transfer, private driver Puebla",
      intro:
        "About two hours along the México-Puebla motorway, door to door. A private car or van with your name on it, not a shared shuttle, at a closed price including VAT and tolls.",
      about:
        "Puebla is close enough for a same-day return and far enough that driving yourself ruins the working day. It is the intercity route companies ask for most, usually a morning meeting with an afternoon return. The chauffeur waits through the stay when the service is booked by the day.",
      faqs: [
        [
          "How long is the drive from Mexico City to Puebla?",
          "About two hours by motorway under normal conditions. Getting out of the city is the part that varies most with the hour.",
        ],
        [
          "Are tolls included in the price?",
          "Yes. The price you see is final: VAT, tolls and fuel included. There is nothing to settle on arrival.",
        ],
        [
          "Do you also run Puebla to Mexico City?",
          "Yes, both directions. Enter your Puebla hotel or address as the pickup in the quote form and you get the exact price.",
        ],
        [
          "Can you pick me up and drop me off at my hotel?",
          "Yes. It is door to door: from the address you give us to the address you are going to, hotels included.",
        ],
        [
          "Do you go to Val'Quirico?",
          "Yes. Enter Val'Quirico as the destination in the quote form: the price depends on the real distance, so it can differ from the Puebla fare shown here.",
        ],
        SHUTTLE_PRIVADO_EN,
        REDONDO_EN,
        VAN_EN,
        ANTICIPACION_EN,
      ],
    },
  },

  queretaro: {
    precioUnico: true,
    es: {
      slug: "cdmx-queretaro",
      airport: "Ciudad de México",
      zone: "Querétaro",
      title: "Traslado de Ciudad de México a Querétaro",
      metaTitle: "Traslado privado CDMX a Querétaro | Precio Fijo con IVA",
      metaDescription:
        "Traslado privado de Ciudad de México a Querétaro con chofer. Unas tres horas. Precio fijo con IVA, casetas incluidas.",
      keywords:
        "traslado CDMX Querétaro, chofer privado Querétaro, transporte ejecutivo Querétaro, viaje privado México Querétaro",
      intro:
        "Cerca de tres horas de camino por la México-Querétaro, con precio cerrado, IVA y casetas incluidas.",
      about:
        "El corredor industrial del Bajío mueve un tipo de viaje muy concreto: directivos que van a planta por el día y vuelven de noche. Tres horas por lado son demasiado para manejar antes de una junta, y el vuelo no siempre compensa por lo que se pierde en el aeropuerto.",
      faqs: [
        [
          "¿Cuánto tarda el viaje de CDMX a Querétaro?",
          "Unas tres horas por la autopista. Es un trayecto parejo salvo la salida de la ciudad.",
        ],
        [
          "¿Conviene contratar el día completo?",
          "Si hay reunión y regreso el mismo día, normalmente sí: el servicio por día deja al chofer disponible durante la estancia en vez de cobrar dos viajes sueltos.",
        ],
        ANTICIPACION_ES,
      ],
    },
    en: {
      slug: "mexico-city-queretaro",
      airport: "Mexico City",
      zone: "Querétaro",
      title: "Private shuttle from Mexico City to Querétaro",
      metaTitle: "Private Shuttle Mexico City to Queretaro | Door to Door",
      metaDescription:
        "Private door-to-door shuttle from Mexico City to Querétaro, never shared. About three hours. Round trips and vans for groups. Fixed price with VAT and tolls.",
      keywords:
        "private shuttle Mexico City to Queretaro, door to door shuttle Mexico City Queretaro, round trip shuttle Mexico City Queretaro, hotel transfer Mexico City to Queretaro, van service Mexico City to Queretaro, Mexico City to Queretaro transfer, private driver Queretaro",
      intro:
        "Close to three hours along the México-Querétaro motorway, door to door. A private car or van, not a shared shuttle, at a closed price with VAT and tolls included.",
      about:
        "The Bajío industrial corridor generates a very specific kind of trip: directors visiting a plant for the day and returning at night. Three hours each way is too much to drive before a meeting, and flying does not always pay once airport time is counted.",
      faqs: [
        [
          "How long is the drive from Mexico City to Querétaro?",
          "About three hours by motorway. It is a steady run except for getting out of the city.",
        ],
        [
          "Is the full-day service worth it?",
          "For a meeting with a same-day return, usually yes: the day service keeps the chauffeur available throughout the stay instead of charging two separate trips.",
        ],
        SHUTTLE_PRIVADO_EN,
        REDONDO_EN,
        VAN_EN,
        ANTICIPACION_EN,
      ],
    },
  },

  cuernavaca: {
    precioUnico: true,
    es: {
      slug: "cdmx-cuernavaca",
      airport: "Ciudad de México",
      zone: "Cuernavaca",
      title: "Traslado de Ciudad de México a Cuernavaca",
      metaTitle: "Traslado privado CDMX a Cuernavaca | Precio Fijo con IVA",
      metaDescription:
        "Traslado privado de Ciudad de México a Cuernavaca con chofer. Alrededor de hora y media. Precio fijo con IVA y casetas incluidas.",
      keywords:
        "traslado CDMX Cuernavaca, chofer privado Cuernavaca, transporte ejecutivo Morelos, viaje privado México Cuernavaca",
      intro:
        "Alrededor de hora y media por la autopista del sol, con precio cerrado, IVA y casetas incluidas.",
      about:
        "Cuernavaca es la escapada corta de la Ciudad de México y también sede de eventos y bodas de fin de semana. La bajada es rápida y la subida de regreso, los domingos por la tarde, es justo cuando nadie quiere manejar.",
      faqs: [
        [
          "¿Cuánto tarda el viaje de CDMX a Cuernavaca?",
          "Hora y media aproximadamente. Los domingos por la tarde el regreso puede alargarse bastante por el tráfico de la autopista.",
        ],
        [
          "¿Hacen el viaje redondo el mismo día?",
          "Sí, y se reserva en línea. Marca «viaje redondo» en el cotizador: el chofer te lleva, te espera y te regresa el mismo día. Normalmente cuesta menos que dos traslados por separado e incluye dos horas de espera, y puedes añadir más al reservar.",
        ],
        ANTICIPACION_ES,
      ],
    },
    en: {
      slug: "mexico-city-cuernavaca",
      airport: "Mexico City",
      zone: "Cuernavaca",
      title: "Private transfer from Mexico City to Cuernavaca",
      metaTitle: "Mexico City to Cuernavaca Private Transfer | Fixed Price",
      metaDescription:
        "Private chauffeured transfer from Mexico City to Cuernavaca. Around an hour and a half. Fixed price including VAT and tolls.",
      keywords:
        "Mexico City to Cuernavaca transfer, private driver Cuernavaca, executive transport Morelos, chauffeur Cuernavaca",
      intro:
        "Around an hour and a half along the Autopista del Sol, at a closed price with VAT and tolls included.",
      about:
        "Cuernavaca is Mexico City's short escape and a weekend venue for events and weddings. The drive down is quick; the climb back on a Sunday afternoon is exactly when nobody wants to be at the wheel.",
      faqs: [
        [
          "How long is the drive from Mexico City to Cuernavaca?",
          "About an hour and a half. On Sunday afternoons the return can stretch considerably with motorway traffic.",
        ],
        [
          "Do you do the round trip in one day?",
          "Yes, and you can book it online. Tick \u201cround trip\u201d in the quote form: the chauffeur drives you there, waits and brings you back the same day. It usually costs less than two separate transfers and includes two hours of waiting, with more available when you book.",
        ],
        ANTICIPACION_EN,
      ],
    },
  },

  sanmiguel: {
    precioUnico: true,
    es: {
      slug: "cdmx-san-miguel-de-allende",
      airport: "Ciudad de México",
      zone: "San Miguel de Allende",
      title: "Traslado de Ciudad de México a San Miguel de Allende",
      metaTitle: "Traslado privado CDMX a San Miguel de Allende | Precio Fijo",
      metaDescription:
        "Traslado privado de Ciudad de México a San Miguel de Allende con chofer. Unas cuatro horas. Precio fijo con IVA y casetas incluidas.",
      keywords:
        "traslado CDMX San Miguel de Allende, chofer privado San Miguel, transporte aeropuerto San Miguel de Allende, viaje privado a San Miguel",
      intro:
        "Cerca de cuatro horas de camino. Precio cerrado, con IVA y casetas incluidas, y sin recargo de aeropuerto.",
      about:
        "San Miguel de Allende recibe sobre todo viajeros que aterrizan en Ciudad de México y no quieren un segundo vuelo ni cuatro horas de autobús. Es la ruta más larga que publicamos, y la que más agradece salir temprano: el tramo final por el Bajío se disfruta con luz.",
      faqs: [
        [
          "¿Cuánto tarda el viaje de CDMX a San Miguel de Allende?",
          "Alrededor de cuatro horas por autopista, con una parada breve si el pasajero la pide.",
        ],
        [
          "¿Recogen directamente en el aeropuerto?",
          "Sí, y es lo más común en esta ruta. Danos el número de vuelo al reservar para monitorear la llegada.",
        ],
        ANTICIPACION_ES,
      ],
    },
    en: {
      slug: "mexico-city-san-miguel-de-allende",
      airport: "Mexico City",
      zone: "San Miguel de Allende",
      title: "Private shuttle from Mexico City to San Miguel de Allende",
      metaTitle: "Private Shuttle Mexico City to San Miguel de Allende",
      metaDescription:
        "Private door-to-door shuttle from Mexico City or its airport to San Miguel de Allende, never shared. About four hours. Vans for groups. Fixed price with VAT and tolls.",
      keywords:
        "private shuttle Mexico City to San Miguel de Allende, door to door shuttle Mexico City San Miguel de Allende, Mexico City airport to San Miguel de Allende, hotel transfer Mexico City to San Miguel de Allende, van service Mexico City to San Miguel de Allende, private driver San Miguel",
      intro:
        "Close to four hours on the road, door to door from your hotel or the airport. A private car or van, not a shared shuttle. A closed price, VAT and tolls included.",
      about:
        "San Miguel de Allende mostly receives travellers who land in Mexico City and want neither a second flight nor four hours on a coach. It is the longest route we publish, and the one that rewards an early start: the final stretch through the Bajío is better seen in daylight.",
      faqs: [
        [
          "How long is the drive from Mexico City to San Miguel de Allende?",
          "Around four hours by motorway, with a short stop if the passenger asks for one.",
        ],
        [
          "Do you pick up directly at the airport?",
          "Yes, and it is the most common arrangement on this route. Give us the flight number when booking so we can track the arrival.",
        ],
        SHUTTLE_PRIVADO_EN,
        VAN_EN,
        ANTICIPACION_EN,
      ],
    },
  },

  vallebravo: {
    precioUnico: true,
    es: {
      slug: "cdmx-valle-de-bravo",
      airport: "Ciudad de México",
      zone: "Valle de Bravo",
      title: "Traslado de Ciudad de México a Valle de Bravo",
      metaTitle: "Traslado privado CDMX a Valle de Bravo | Precio Fijo con IVA",
      metaDescription:
        "Traslado privado de Ciudad de México a Valle de Bravo con chofer. Cerca de dos horas y media. Precio fijo con IVA y casetas incluidas.",
      keywords:
        "traslado CDMX Valle de Bravo, chofer privado Valle de Bravo, transporte Valle de Bravo desde CDMX, traslado aeropuerto Valle de Bravo, viaje privado México Valle de Bravo",
      intro:
        "Cerca de dos horas y media por la autopista a Toluca y el descenso hacia el lago. Precio cerrado, con IVA, casetas y combustible incluidos.",
      about:
        "Valle de Bravo es destino de fin de semana, de bodas y de reuniones fuera de la oficina, y el último tramo es carretera de montaña con curvas: no es un camino que apetezca manejar de noche ni después de un evento. Los viernes por la tarde la salida de la ciudad es lenta y los domingos el regreso también, así que conviene reservar con la hora pensada en función de eso y no del reloj de la autopista.",
      faqs: [
        [
          "¿Cuánto tarda el viaje de CDMX a Valle de Bravo?",
          "Cerca de dos horas y media con la vialidad despejada. Los viernes por la tarde y los domingos de regreso se alarga bastante, y el precio no cambia por eso.",
        ],
        [
          "¿El precio incluye casetas y gasolina?",
          "Sí. Es un precio cerrado con IVA que cubre las casetas de la ruta cotizada y el combustible. No se cobra nada aparte al llegar.",
        ],
        [
          "¿Recogen directo en el aeropuerto?",
          "Sí, y es una salida habitual. Danos el número de vuelo al reservar y monitoreamos la llegada para ajustar la hora del chofer al aterrizaje real.",
        ],
        [
          "¿Hacen el viaje redondo el mismo día?",
          "Sí, y se reserva en línea. Marca «viaje redondo» en el cotizador: el chofer te lleva, te espera y te regresa el mismo día. Normalmente cuesta menos que dos traslados por separado e incluye dos horas de espera, y puedes añadir más al reservar.",
        ],
        ANTICIPACION_ES,
      ],
    },
    en: {
      slug: "mexico-city-valle-de-bravo",
      airport: "Mexico City",
      zone: "Valle de Bravo",
      title: "Private shuttle from Mexico City to Valle de Bravo",
      metaTitle: "Private Shuttle Mexico City to Valle de Bravo | Door to Door",
      metaDescription:
        "Private door-to-door shuttle between Mexico City and Valle de Bravo, never shared. Close to two and a half hours. Round trips and vans for groups. Fixed price with VAT and tolls.",
      keywords:
        "private shuttle Mexico City to Valle de Bravo, door to door shuttle Valle de Bravo, round trip shuttle Mexico City Valle de Bravo, pickup service Valle de Bravo to Mexico City, hotel transfer Mexico City to Valle de Bravo, van service Valle de Bravo, Mexico City to Valle de Bravo transfer",
      intro:
        "Close to two and a half hours along the Toluca motorway and down towards the lake, door to door and in both directions. A private car or van, not a shared shuttle. A closed price, with VAT, tolls and fuel included.",
      about:
        "Valle de Bravo is a weekend destination, a wedding venue and a place for meetings held away from the office, and the final stretch is a winding mountain road: not a drive anyone wants after dark or after an event. Getting out of the city on a Friday afternoon is slow, and so is the Sunday return, so it pays to book with that in mind rather than with the motorway clock.",
      faqs: [
        [
          "How long is the drive from Mexico City to Valle de Bravo?",
          "Close to two and a half hours with clear roads. Friday afternoons out and Sunday returns stretch considerably, and the price does not change for it.",
        ],
        [
          "Does the price include tolls and fuel?",
          "Yes. It is a closed price with VAT that covers the tolls on the quoted route and the fuel. Nothing extra is charged on arrival.",
        ],
        [
          "Do you pick up directly at the airport?",
          "Yes, and it is a common arrangement. Give us the flight number when booking and we track the arrival to match the chauffeur's time to the actual landing.",
        ],
        [
          "Do you do the round trip in one day?",
          "Yes, and you can book it online. Tick \u201cround trip\u201d in the quote form: the chauffeur drives you there, waits and brings you back the same day. It usually costs less than two separate transfers and includes two hours of waiting, with more available when you book.",
        ],
        SHUTTLE_PRIVADO_EN,
        VAN_EN,
        ANTICIPACION_EN,
      ],
    },
  },

  /**
   * TEPOZTLÁN, añadida el 3 de octubre de 2026.
   *
   * POR QUÉ EXISTE. Ese mismo día el umbral del viaje redondo bajó a 70 km, y
   * eso volvió reservable un destino que el sitio no mencionaba en ninguna
   * parte: el cotizador ya lo cobra por distancia, pero sin ficha no compite
   * en el buscador. Las otras cinco foráneas tienen página; ésta no la tenía.
   *
   * La distancia —97 km— la validó el dueño ANTES de escribir esto, igual que
   * se hizo con Valle de Bravo. Google mide 87.6 desde el AICM; la buena es la
   * del dueño, que conoce la ruta que de verdad toman los choferes. Ver la
   * nota en lib/distances.ts.
   *
   * `precioUnico` como las demás foráneas: no sale de una terminal, así que no
   * lleva el recargo de estacionamiento y espera, y la tabla enseña una sola
   * columna en vez de dos.
   */
  tepoztlan: {
    precioUnico: true,
    es: {
      slug: "cdmx-tepoztlan",
      airport: "Ciudad de México",
      zone: "Tepoztlán",
      title: "Traslado de Ciudad de México a Tepoztlán",
      metaTitle: "Traslado privado CDMX a Tepoztlán | Precio Fijo con IVA",
      metaDescription:
        "Traslado privado de Ciudad de México a Tepoztlán con chofer. Hora y media por la autopista del sol. Precio fijo con IVA y casetas, y viaje redondo el mismo día.",
      keywords:
        "traslado CDMX Tepoztlán, chofer privado Tepoztlán, transporte privado Tepoztlán, viaje redondo Tepoztlán, pueblo mágico Morelos chofer",
      intro:
        "Hora y media por la autopista del sol, con precio cerrado, IVA y casetas incluidas. También como viaje redondo el mismo día, con el chofer esperándote.",
      about:
        "Tepoztlán es escapada de fin de semana y destino de retiros, y el viaje tiene una particularidad que decide cómo conviene reservarlo: el pueblo es pequeño y se camina entero, así que casi nadie necesita el auto mientras está ahí. Lo que sí se agradece es no manejar de regreso por la carretera de curvas al caer la tarde.",
      faqs: [
        [
          "¿Cuánto tarda el viaje de CDMX a Tepoztlán?",
          "Alrededor de hora y media por la autopista del sol. Los domingos por la tarde el regreso se alarga bastante: es la hora a la que todo el mundo vuelve a la ciudad.",
        ],
        [
          "¿Hacen el viaje redondo el mismo día?",
          "Sí, y se reserva en línea. Marca «viaje redondo» en el cotizador: el chofer te lleva, te espera y te regresa el mismo día. Normalmente cuesta menos que dos traslados por separado e incluye dos horas de espera, y puedes añadir más al reservar.",
        ],
        [
          "¿Cuántas horas de espera conviene contratar?",
          "Para comer y caminar el centro, de tres a cuatro horas suelen bastar. Si piensas subir al Tepozteco, calcula más: la subida y la bajada se llevan buena parte de la mañana.",
        ],
        ANTICIPACION_ES,
      ],
    },
    en: {
      slug: "mexico-city-tepoztlan",
      airport: "Mexico City",
      zone: "Tepoztlán",
      title: "Private transfer from Mexico City to Tepoztlán",
      metaTitle: "Mexico City to Tepoztlan Private Transfer | Fixed Price",
      metaDescription:
        "Private chauffeured transfer from Mexico City to Tepoztlán. About ninety minutes. Fixed price including VAT and tolls, and available as a same-day round trip.",
      keywords:
        "Mexico City to Tepoztlan transfer, private driver Tepoztlan, Tepoztlan day trip from Mexico City, round trip Tepoztlan, Morelos private chauffeur",
      intro:
        "About ninety minutes down the Autopista del Sol, at a closed price with VAT and tolls included. Also available as a same-day round trip, with the chauffeur waiting for you.",
      about:
        "Tepoztl\u00e1n is a weekend escape and a retreat destination, and one detail decides how to book it: the town is small and you walk all of it, so almost nobody needs the car while they are there. What you do want is not to drive back along a winding road as the light goes.",
      faqs: [
        [
          "How long is the drive from Mexico City to Tepoztl\u00e1n?",
          "About ninety minutes down the Autopista del Sol. Sunday afternoons the return takes considerably longer \u2014 that is when everyone drives back to the city.",
        ],
        [
          "Do you do the round trip in one day?",
          "Yes, and you can book it online. Tick \u201cround trip\u201d in the quote form: the chauffeur drives you there, waits and brings you back the same day. It usually costs less than two separate transfers and includes two hours of waiting, with more available when you book.",
        ],
        [
          "How many waiting hours should I book?",
          "Three to four is usually enough for lunch and the town centre. If you plan to climb the Tepozteco, allow more \u2014 the hike up and back takes most of a morning.",
        ],
        ANTICIPACION_EN,
      ],
    },
  },

};

/** El slug de una ruta en un idioma. */
export function routeSlug(lang: Lang, key: RouteKey): string {
  return ROUTES[key][lang].slug;
}

/** El segmento que va antes del slug: /es/traslados/… y /en/transfers/… */
export const ROUTE_SEGMENT: Record<Lang, string> = {
  es: "traslados",
  en: "transfers",
};

/** La ruta interna de la página de una ruta. */
export function routePath(lang: Lang, key: RouteKey): string {
  return `/${lang}/${ROUTE_SEGMENT[lang]}/${routeSlug(lang, key)}`;
}

/** De un slug a su ruta, para resolver la página. */
export function routeFromSlug(lang: Lang, slug: string): RouteKey | null {
  return ROUTE_KEYS.find((k) => ROUTES[k][lang].slug === slug) ?? null;
}
