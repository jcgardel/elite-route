import { NextResponse } from "next/server";
import { getMapsLimiter, getIp } from "@/lib/rate-limit";
import { lookupRouteDistance, RouteLookupError } from "@/lib/distance";
import { precioHoraExtraRedondo } from "@/lib/booking";
import { enPuebla, enSanMiguelDeAllende } from "@/lib/service-limits";
import { precioRedondoForaneo, precioTraslado } from "@/lib/zona-centro";
import { CATEGORIES, airportCodeOf, isAirportAddress } from "@/lib/vehicles";
import { admiteRedondo, REDONDO_HORAS_CORTESIA } from "@/lib/service-limits";
import type { PrecioPorCategoria, TablasRedondo } from "@/lib/rate-tables";

/**
 * Devuelve la ruta y, con ella, el precio de las cuatro categorías.
 *
 * El precio viaja aquí y no se calcula en el navegador porque calcularlo ahí
 * obligaba a bajar el tarifario completo —costo por kilómetro, tarifa por
 * hora, mínimo y descuentos por tramo— dentro del JavaScript del sitio, al
 * alcance de cualquiera que abriera las herramientas de desarrollo. Se
 * mandan las cuatro de una vez para que cambiar de vehículo sea instantáneo
 * y no dispare otra petición.
 *
 * Esto no es una vía para cobrar: el importe que se le pasa a Stripe lo
 * vuelve a calcular /api/checkout con sus propios datos.
 */
export async function POST(req: Request) {
  const limiter = getMapsLimiter();
  if (limiter) {
    const { success } = await limiter.limit(getIp(req));
    if (!success) {
      return NextResponse.json({ error: "Demasiadas solicitudes, espera un momento" }, { status: 429 });
    }
  }

  try {
    const { origin, destination, airportPickup, airportDropoff } = await req.json();

    if (!origin || !destination) {
      return NextResponse.json(
        { error: "Origen y destino son obligatorios" },
        { status: 400 },
      );
    }

    const medida = await lookupRouteDistance(String(origin), String(destination));
    const { km, minutes } = medida;

    // La misma regla que /api/checkout, letra por letra. El texto del origen
    // no basta: cuando el cliente elige el AICM en el desplegable de Google,
    // el campo se llena con la dirección de la calle ("Av. Capitán Carlos
    // León S/N, Peñón de los Baños…"), que no dice "aeropuerto" por ningún
    // lado. Por eso la interfaz manda además lo que Google confirmó como
    // aeropuerto. Se suma con OR y nunca se resta: la bandera del cliente
    // sólo puede AÑADIR el recargo, así que mentir encarece, no abarata.
    const airport = isAirportAddress(String(origin)) || Boolean(airportPickup);

    // LA LLEGADA A UNA TERMINAL YA MUEVE EL PRECIO desde el 12 oct 2026, así
    // que esta bandera dejó de ser sólo informativa. Se detecta igual que la
    // de salida: el texto del destino más lo que el cliente confirmó en el
    // autocompletado de Google, sumado con OR. Si el viaje sale de una
    // terminal, manda el recargo de salida y la ida no entra.
    const hacia = !airport && (isAirportAddress(String(destination)) || Boolean(airportDropoff));

    // Qué aeropuerto, por el texto del lado que lo es: AICM, AIFA o Toluca
    // tienen tabla propia en SUV Lux. Ante la duda, AICM.
    const aeropuerto = airportCodeOf(String(airport ? origin : destination));

    const prices = Object.fromEntries(
      CATEGORIES.map((c) => [c, precioTraslado(medida, c, airport, hacia, aeropuerto)]),
    );

    // El viaje redondo sólo existe en las foráneas, y quien lo decide es la
    // distancia que acaba de medir el servidor —no una bandera del cliente—.
    // Va resuelto en las cuatro categorías para que el selector de horas se
    // mueva sin pedir nada más. /api/checkout lo vuelve a comprobar todo: esto
    // es para pintar, no para cobrar.
    const porCat = (fn: (c: (typeof CATEGORIES)[number]) => number) =>
      Object.fromEntries(CATEGORIES.map((c) => [c, fn(c)])) as PrecioPorCategoria;
    // El destino decide tanto como la distancia. Se mira el texto —igual que
    // el recargo— y se suma lo que el cliente haya confirmado como terminal en
    // el autocompletado de Google, que el servidor no ve. Sólo puede QUITAR el
    // redondo, así que la bandera del cliente no abarata nada.
    const destinoEsAeropuerto =
      isAirportAddress(String(destination)) || Boolean(airportDropoff);
    const redondo: TablasRedondo | null = admiteRedondo(km, destinoEsAeropuerto)
      ? {
          base: porCat((c) => precioRedondoForaneo(km, minutes, c, REDONDO_HORAS_CORTESIA, airport,
            [origin, destination].some((d) => enSanMiguelDeAllende(String(d))),
            [origin, destination].some((d) => enPuebla(String(d))))),
          horaExtra: porCat(precioHoraExtraRedondo),
        }
      : null;

    return NextResponse.json({ km, minutes, airport, prices, redondo });
  } catch (error) {
    if (error instanceof RouteLookupError) {
      return NextResponse.json(
        { error: error.message, status: error.status },
        { status: error.status === "NO_KEY" ? 500 : 400 },
      );
    }

    return NextResponse.json(
      { error: "Error interno al calcular ruta" },
      { status: 500 },
    );
  }
}
