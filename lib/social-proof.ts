/**
 * La prueba social del negocio: la ficha de Google y las cifras del dueño.
 *
 * Vivía dentro de HomeClient, así que sólo la portada podía usarla. Pero la
 * portada no es donde llega la gente desde el buscador: llega a las páginas
 * de ruta, que hasta ahora enseñaban una tabla de precios sin una sola razón
 * para creer que detrás hay una empresa y no un sitio copiado. Esto se saca
 * aquí para que las dos lo compartan y no haya dos versiones del mismo dato.
 *
 * TODO lo de este archivo es verificable:
 *   · la calificación y el número de reseñas salen de la ficha real, y el
 *     enlace lleva a esa ficha para que cualquiera lo compruebe;
 *   · las reseñas están transcritas tal cual, sin traducir ni recortar —una
 *     reseña editada deja de ser la palabra de quien la escribió—;
 *   · las cifras del negocio las dio el dueño el 26 de agosto de 2026.
 *
 * Antes había aquí cinco testimonios inventados. Si alguna vez hace falta
 * rellenar un hueco, el hueco se queda vacío.
 */

export const GOOGLE_PLACE_ID = "ChIJwYyKBzB3-SYRmnY1eNB8Vf0";

/** La ficha "Elite Route MX" en Google Maps. */
export const GOOGLE_PLACE_URL =
  "https://www.google.com/maps/place/Elite+Route+MX/data=!4m7!3m6!1s0x26f97730078a8cc1:0xfd557cd07835769a!8m2!3d19.9422083!4d-99.440172!16s%2Fg%2F11zgs9m1dv!19s" +
  GOOGLE_PLACE_ID;

/** El formulario de Google para dejar una reseña en esa ficha. */
export const GOOGLE_WRITE_REVIEW_URL = `https://search.google.com/local/writereview?placeid=${GOOGLE_PLACE_ID}`;

/**
 * Lo que dice la ficha hoy. Verificado en Google el 1 de enero de 2027:
 * 5.0 con 43 reseñas (34 el 1 de diciembre de 2026, 32 el 17 de octubre). Eran 20 el 27 de agosto y 27
 * el 7 de septiembre, así que este número envejece solo. Conviene revisarlo cada cierto tiempo — decir menos reseñas de las
 * que hay es regalar prueba social que ya se ganó.
 */
export const GOOGLE_RATING = "5.0";
export const GOOGLE_REVIEW_COUNT = 43;

export type Review = {
  /** Transcrita literalmente de la ficha. */
  quote: string;
  name: string;
  /**
   * Cuántas reseñas ha escrito esa persona en Google. Opcional a propósito:
   * la ficha no lo enseña para todo el mundo, y de quien no lo enseña no hay
   * de dónde sacarlo. Cuando falta, la tarjeta se queda sin esa línea; nunca
   * se le pone un número aproximado.
   */
  count?: number;
  initial: string;
};

/**
 * Las de la portada, transcritas de la ficha. Las páginas de ruta, chofer
 * por horas, aeropuerto, flota y SUV Lux enseñan las dos primeras, y /b2b
 * las tres primeras, así que el orden importa.
 *
 * SÓLO CLIENTES. El 15 de septiembre de 2026 salió de aquí la reseña de
 * Itzel Sanchez: el dueño confirmó que es conductora de Elite Route. Google
 * prohíbe las reseñas de empleados, y ponerla en el sitio como si fuera de
 * una clienta es presentar la palabra del equipo como la de alguien de
 * fuera. Entró en su lugar la de Nestor Sotelo Rodriguez. Antes de añadir
 * una reseña, preguntar si quien la firma trabaja o ha trabajado con el
 * negocio.
 *
 * De Laura no hay `count`: la ficha no lo enseña. Se queda sin esa línea
 * antes que inventarle un número.
 *
 * Google enseña ocho de las 27 sin sesión de propietario; las otras 19 sólo
 * se leen desde el perfil, y hace falta verificar la ficha para entrar. Si
 * algún día hacen falta más tarjetas, salen de ahí — no de aquí.
 *
 * Una advertencia para quien venga a tocar esto: "literal" es literal. Al
 * cotejarlas contra la ficha aparecieron tres que no lo eran —a Octavio le
 * habían reescrito la frase entera, a Nayeli le habían abreviado el apellido
 * y a Itzel le habían puesto un punto final que ella no escribió—. Lo único
 * que se normaliza es el espacio en blanco: Octavio escribió "Puntualidad
 * ,amabilidad" con el espacio antes de la coma, y eso en la web se lee como
 * una errata nuestra, no suya. Las palabras no se tocan.
 */
export const REVIEWS: readonly Review[] = [
  // LAS TRES EN INGLÉS VAN PRIMERO, decisión del dueño (1 dic 2026): son las
  // dos que enseñan las páginas de ruta, aeropuerto y SUV Lux, y quien paga
  // un traslado ejecutivo suele llegar de fuera. Transcritas de la ficha
  // abierta en inglés (con la interfaz en español Google las enseña
  // traducidas). El dueño confirmó ese día que los tres son clientes.
  {
    quote:
      "I will always use this company in CDMX whenever I am there! They were extremely flexible and professional! Amazing business!",
    name: "Carlos Sosa",
    count: 2,
    initial: "C",
  },
  {
    quote:
      "They're the only service I would trust with the safety of my family because of their professionalism and reliability. I have recommended them to family members, friends, and even clients, and everyone has been completely satisfied. Without a doubt, they are the best—their service truly deserves five stars.",
    name: "Daniel Maldonado",
    count: 2,
    initial: "D",
  },
  {
    quote:
      "It is the most exclusive, sophisticated, and reliable private transportation service in Mexico City. Their discretion is unmatched. No matter the route, destination, or time of day, you can always count on Itzel and Kevin.",
    name: "Andrea Rosas",
    count: 18,
    initial: "A",
  },
  {
    quote:
      "Muy profesionales y confiables al proporcionar el servicio! Me he sentido super seguro y tranquilo en todos los viajes que he tomado con ellos! Más servicios así por favor!",
    name: "Nestor Sotelo Rodriguez",
    count: 3,
    initial: "N",
  },
  {
    quote:
      "Lo que uno siempre espera de un servicio de aplicación. Puntualidad, amabilidad y un excelente servicio. Super recomendado!",
    name: "Octavio Santos",
    count: 3,
    initial: "O",
  },
  {
    quote:
      "Excelente servicio, puntuales, atentos y limpieza perfecta en la unidad. Creo que si tu prioridad es discreción y un servicio premium, Elite Route MX es la primera opción.",
    name: "Fabiola Escalante Araiza",
    count: 1,
    initial: "F",
  },
  {
    quote: "Me encantó, servicio confiable y seguro.",
    name: "Nayeli Reyes Hernández",
    count: 4,
    initial: "N",
  },
  {
    quote:
      "Me encantó el servicio; el estado de las unidades, la puntualidad y amabilidad de los conductores. Sin duda los recomendaré y seguiré prefiriendo sus servicios.",
    name: "Laura García",
    initial: "L",
  },
];

/**
 * Las cifras que sólo Elite Route puede decir. Las dio el dueño; no se
 * calculan solas, así que si cambian hay que venir a cambiarlas aquí.
 *
 * Aquí y en ningún otro sitio: la portada las tenía escritas a mano aparte,
 * y el día que se actualizaron una sola de las dos versiones el sitio habría
 * dicho dos cifras distintas del mismo negocio en páginas contiguas.
 *
 * Actualizadas por el dueño el 31 de agosto de 2026 (antes: 4 años y 600).
 * "Experiencia en el sector" cuenta la trayectoria del dueño, que es más
 * larga que la vida de la marca; por eso el número sube más de lo que ha
 * pasado el tiempo.
 */
export const YEARS_OPERATING = 6;
export const TRANSFERS_PER_YEAR = 1200;
