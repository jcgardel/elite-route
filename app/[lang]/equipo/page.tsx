import type { Metadata } from "next";
import { buildGoogleCalendarUrl } from "@/lib/calendar";
import { CHOFERES, choferDe, choferPorTel, type Chofer } from "@/lib/choferes";
import {
  bitacoraEquipo,
  choferesEquipo,
  eventosEquipo,
  reservasEquipo,
  vehiculosEquipo,
  sesionEquipo,
  type CambioEquipo,
  type EventoChofer,
  type ServicioEquipo,
  type Vehiculo,
} from "@/lib/reservas";
import { primerTelefono, telefonos } from "@/lib/telefonos";
import { textoUnidad } from "@/lib/unidades";
import { esVueloValido } from "@/lib/booking-form";
import { isAirportAddress } from "@/lib/vehicles";
import { claveEquipo, sesionPorRenovar } from "@/lib/sesion-equipo";
import { redirect } from "next/navigation";
import { enviarCodigo, entrar, entrarConCodigo, guardarChofer, guardarUnidad, guardarVuelo, salir } from "./actions";
import ChoferSelect, { type OpcionChofer } from "./ChoferSelect";
import EnviarChofer from "./EnviarChofer";
import ImagenChofer from "./ImagenChofer";
import UnidadSelect from "./UnidadSelect";
import s from "./equipo.module.css";

/**
 * SERVICIOS PROGRAMADOS PARA EL EQUIPO, en vivo desde la tabla de reservas.
 *
 * Sustituye a la lista armada a mano: lo que se paga en la web o se registra
 * en la tabla aparece aquí solo. Sin precios ni montos (los filtra Postgres en
 * `reservas_equipo`, no esta página). Entra con la clave del equipo.
 */
export const metadata: Metadata = {
  title: "Servicios programados · EliteRoute",
  robots: { index: false, follow: false },
};

const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TIPO: Record<string, string> = { route: "Traslado", hour: "Por horas", day: "Por día" };
const ACCION: Record<string, string> = { chofer: "Chofer", unidad: "Unidad", vuelo: "Vuelo" };
const ESTADO_CHOFER: Record<string, string> = { en_camino: "En camino", en_sitio: "Ya llegó", a_bordo: "Pasajero a bordo", terminado: "Terminado" };

const horaCdmx = (iso: string) =>
  new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

function partes(servicio: string | null) {
  const m = servicio?.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!m) return null;
  const [, y, mo, d, h, mi] = m;
  const dia = new Date(Date.UTC(+y, +mo - 1, +d)).getUTCDay();
  return { fecha: `${y}-${mo}-${d}`, hora: `${h}:${mi}`, etiqueta: `${DIAS[dia]} ${+d} ${MESES[+mo - 1]}` };
}

const COLOR_EN: Record<string, string> = { Negro: "Black", Blanco: "White", Gris: "Gray", Plata: "Silver", Azul: "Blue", Rojo: "Red" };

/** Fecha en inglés para el mensaje al cliente extranjero. */
function fechaEn(servicio: string | null) {
  const m = servicio?.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!m) return "";
  const [, y, mo, d, h, mi] = m;
  const dia = new Date(Date.UTC(+y, +mo - 1, +d)).getUTCDay();
  return `${DAYS[dia]}, ${MONTHS[+mo - 1]} ${+d} · ${h}:${mi}`;
}

type Auto = { auto: string; color: string; placa: string };

/** La unidad elegida para el servicio (no la de la tarjeta del chofer). */
function autoDe(r: ServicioEquipo): Auto | null {
  return r.placa ? { auto: r.auto || "", color: r.auto_color || "", placa: r.placa } : null;
}

/** Datos del chofer y la unidad del servicio para el cliente, sólo texto (sin tarjeta con foto). */
function mensajeCliente(r: ServicioEquipo, ch: Chofer, u: Auto, etiqueta: string, en: boolean) {
  const tel = ch.telCliente || ch.tel;
  const nombre = (r.cliente || "").split(" ")[0];
  return (
    en
      ? [
          `Hello${nombre ? ` ${nombre}` : ""}, here are the details for your EliteRoute service:`,
          "",
          `Date: ${fechaEn(r.servicio) || etiqueta}`,
          `Pickup: ${r.origen}`,
          "",
          `Chauffeur: ${ch.nombre}`,
          `WhatsApp: ${tel}`,
          `Vehicle: ${[u.auto, COLOR_EN[u.color] || u.color].filter(Boolean).join(" · ")}`,
          `Plates: ${u.placa}`,
          "",
          "Thank you for choosing us.",
          "EliteRoute Team",
        ]
      : [
          `Hola${nombre ? ` ${nombre}` : ""}, le compartimos los datos de su servicio con EliteRoute:`,
          "",
          `Fecha: ${etiqueta}`,
          `Recogida: ${r.origen}`,
          "",
          `Conductor: ${ch.nombre}`,
          `WhatsApp: ${tel}`,
          `Vehículo: ${[u.auto, u.color].filter(Boolean).join(" · ")}`,
          `Placas: ${u.placa}`,
          "",
          "Gracias por su preferencia.",
          "Equipo EliteRoute",
        ]
  ).join("\n");
}

function color(unidad: string) {
  const u = unidad.toLowerCase();
  if (u.includes("lux") || u.includes("high")) return s.lux;
  if (u.includes("exec")) return s.exec;
  if (u.includes("urban") || u.includes("van")) return s.urban;
  return s.sedan;
}

/** WhatsApp del chofer para el link directo; 10 dígitos = celular de México (+52). */
function telChofer(tel: string | null) {
  const digitos = (tel || "").replace(/[^0-9]/g, "");
  if (digitos.length === 10) return `52${digitos}`;
  return digitos.length > 10 ? digitos : "";
}

/**
 * Mensaje para el chofer, sin el precio al cliente. Con ficha (imagen), que ya
 * trae todo el detalle, va corto: lo que necesita a la mano (hora, recogida,
 * unidad, pago). Sin ficha, va completo.
 */
function mensajeChofer(r: ServicioEquipo, etiqueta: string, conFicha: boolean) {
  const unidad = r.placa ? textoUnidad({ auto: r.auto, color: r.auto_color, placa: r.placa }) : r.unidad;
  return [
    `*EliteRoute · ${r.folio}*`,
    `🗓 ${etiqueta}${r.tipo ? ` · ${TIPO[r.tipo]}` : ""}`,
    "",
    `📍 *Recoger:* ${r.origen}`,
    conFicha ? null : `🏁 *Destino:* ${r.destino}`,
    r.vuelo ? `✈️ *Vuelo:* ${r.vuelo}` : null,
    r.cliente ? `👤 ${r.cliente}${r.pasajeros ? ` · ${r.pasajeros} pax` : ""}` : null,
    ...telefonos(r.telefono).map((t) => `📞 ${t.texto}`),
    `🚘 ${unidad}`,
    !conFicha && r.notas ? `📝 ${r.notas}` : null,
    r.pago_chofer ? `💵 *Tu pago:* ${r.pago_chofer}` : null,
    "",
    conFicha ? "Todo el detalle va en la ficha." : null,
    "Confírmame de recibido, por favor 👍",
  ]
    .filter((x) => x !== null)
    .join("\n");
}

const ultimos10 = (tel: string) => tel.replace(/[^0-9]/g, "").slice(-10);

/**
 * Choferes para el selector: el directorio (con su WhatsApp ya formateado) y
 * los del portal que no estén en él. Un mismo teléfono aparece una sola vez.
 */
function listaChoferes(db: { nombre: string; tel: string }[]): OpcionChofer[] {
  const lista: OpcionChofer[] = [];
  const vistos = new Set<string>();
  const agregar = (nombre: string, tel: string) => {
    const k = ultimos10(tel);
    if (!nombre || (k && vistos.has(k)) || lista.some((c) => c.nombre === nombre)) return;
    if (k) vistos.add(k);
    lista.push({ nombre, tel });
  };
  for (const c of CHOFERES) agregar(c.nombre, c.tel);
  // Primero los que ya traen lada (+1…), para que el teléfono extranjero no se tome como de México.
  for (const c of [...db].sort((a, b) => Number(b.tel.startsWith("+")) - Number(a.tel.startsWith("+")))) {
    const d = c.tel.replace(/[^0-9]/g, "");
    agregar(c.nombre, c.tel.startsWith("+") ? c.tel : d.length === 10 ? `+52 ${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}` : c.tel);
  }
  return lista.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

function Tarjeta({
  r,
  lang,
  eventos,
  vehiculos,
  choferes,
  errorVuelo,
  cambio,
}: {
  r: ServicioEquipo;
  lang: string;
  eventos: EventoChofer[];
  vehiculos: Vehiculo[];
  choferes: OpcionChofer[];
  errorVuelo: boolean;
  cambio?: CambioEquipo;
}) {
  const p = partes(r.servicio);
  const tel = primerTelefono(r.telefono);
  const telCh = telChofer(r.chofer_tel);
  const ch = choferDe(r.chofer) ?? choferPorTel(r.chofer_tel);
  const u = autoDe(r);
  // Recogida en aeropuerto sin vuelo: no se puede monitorear la llegada ni mandar al chofer.
  const faltaVuelo = isAirportAddress(r.origen) && !esVueloValido(r.vuelo || "");
  const etiqueta = p ? `${p.etiqueta} · ${p.hora}` : "Fecha y hora por confirmar";
  // La imagen subida a mano manda; si no hay, la ficha se genera sola en cuanto hay pago al chofer.
  const imagen = r.imagen_chofer
    ? `/${lang}/equipo/imagen/${encodeURIComponent(r.folio)}`
    : r.pago_chofer
      ? `/${lang}/equipo/tarjeta/${encodeURIComponent(r.folio)}`
      : null;
  const calendario = p
    ? buildGoogleCalendarUrl({
        titulo: `${r.folio} · ${r.cliente || ""} · ${r.unidad}`,
        detalle: [
          `${r.origen} › ${r.destino}`,
          r.vuelo ? `Vuelo ${r.vuelo}` : "",
          r.telefono ? `Tel ${r.telefono}` : "",
          r.notas || "",
        ].filter(Boolean),
        lugar: r.origen,
        fecha: p.fecha,
        hora: p.hora,
        uid: r.folio,
        aviso: `${r.folio} ${r.cliente || ""}`,
      })
    : null;

  return (
    <article id={r.folio} className={`${s.card} ${color(r.unidad)}`}>
      <header className={s.top}>
        <span className={s.hora}>{p ? p.hora : "Hora por confirmar"}</span>
        <span className={s.unidad}>{r.unidad}</span>
        {faltaVuelo && <span className={s.faltaVuelo}>Falta vuelo</span>}
        <span className={r.estado === "Pagado" ? s.pagado : s.anticipo}>{r.estado}</span>
      </header>
      <p className={s.cliente}>
        {r.cliente} <span className={s.folio}>{r.folio}</span>
      </p>
      <p className={s.ruta}>
        {r.origen} <span className={s.flecha}>›</span> {r.destino}
      </p>
      <p className={s.meta}>
        {[r.tipo ? TIPO[r.tipo] : "", r.vuelo ? `Vuelo ${r.vuelo}` : "", r.pasajeros ? `${r.pasajeros} pax` : ""]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {r.notas && <p className={s.notas}>{r.notas}</p>}
      {faltaVuelo && (
        <form action={guardarVuelo} className={s.chofer}>
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="folio" value={r.folio} />
          <input
            className={`${s.choferInput} ${s.sinChofer}`}
            name="vuelo"
            defaultValue={r.vuelo || ""}
            placeholder="Número de vuelo (AM 123)"
            aria-label="Número de vuelo"
            maxLength={12}
            autoCapitalize="characters"
            required
          />
          <button className={s.choferBoton} type="submit">Guardar vuelo</button>
        </form>
      )}
      {faltaVuelo && errorVuelo && <p className={s.aviso}>Vuelo no válido: escribe aerolínea y número (p. ej. AM 123)</p>}
      <form action={guardarChofer} className={s.chofer}>
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="folio" value={r.folio} />
        <ChoferSelect
          className={r.chofer ? s.choferInput : `${s.choferInput} ${s.sinChofer}`}
          inputClassName={`${s.choferInput} ${s.telInput}`}
          botonClassName={s.choferBoton}
          choferes={choferes}
          actual={r.chofer || ""}
          actualTel={r.chofer_tel || ""}
        />
      </form>
      {r.chofer_tel && <p className={s.meta}>WhatsApp del chofer: {r.chofer_tel}</p>}
      {r.chofer && !telCh && <p className={s.aviso}>Falta el WhatsApp del chofer (10 dígitos)</p>}
      {eventos.length > 0 ? (
        <ul className={s.eventos}>
          {eventos.map((ev) => (
            <li key={`${ev.estado}-${ev.marcado}`}>
              {ESTADO_CHOFER[ev.estado] || ev.estado} · {horaCdmx(ev.marcado)} ·{" "}
              {ev.lat != null && ev.lng != null ? (
                <a href={`https://maps.google.com/?q=${ev.lat},${ev.lng}`} target="_blank" rel="noopener">
                  ver en mapa{ev.precision_m ? ` (±${Math.round(ev.precision_m)} m)` : ""}
                </a>
              ) : (
                "sin GPS"
              )}
            </li>
          ))}
        </ul>
      ) : (
        r.estado_chofer && (
          <p className={s.meta}>
            Chofer: {ESTADO_CHOFER[r.estado_chofer] || r.estado_chofer}
            {r.estado_chofer_at ? ` · ${horaCdmx(r.estado_chofer_at)}` : ""}
          </p>
        )
      )}
      <form action={guardarUnidad} className={s.chofer}>
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="folio" value={r.folio} />
        <UnidadSelect
          className={u || !r.chofer ? s.choferInput : `${s.choferInput} ${s.faltaTel}`}
          vehiculos={vehiculos}
          categoria={r.unidad}
          actual={r.vehiculo_id}
        />
      </form>
      {r.chofer && !u && <p className={s.aviso}>Falta elegir la unidad del servicio</p>}
      {r.pago_chofer && <p className={s.meta}>Pago al chofer: {r.pago_chofer}</p>}
      {cambio && (
        <p className={s.meta}>
          {ACCION[cambio.accion] || cambio.accion}
          {cambio.detalle ? `: ${cambio.detalle}` : ""} · por {cambio.quien} · {horaCdmx(cambio.cuando)}
        </p>
      )}
      {imagen && (
        <a href={imagen} target="_blank" rel="noopener">
          {/* eslint-disable-next-line @next/next/no-img-element -- imagen privada, servida con la clave del equipo */}
          <img className={s.imagen} src={imagen} alt={`Imagen del servicio ${r.folio}`} loading="lazy" />
        </a>
      )}
      <nav className={s.acciones}>
        {telCh && faltaVuelo && <span className={s.bloqueado}>Captura el vuelo para enviar al chofer</span>}
        {telCh && !faltaVuelo && (
          <EnviarChofer
            className={s.enviar}
            wa={`https://wa.me/${telCh}?text=${encodeURIComponent(mensajeChofer(r, etiqueta, false))}`}
            imagen={imagen}
            mensaje={mensajeChofer(r, etiqueta, !!imagen)}
            folio={r.folio}
          />
        )}
        {tel && ch && u && (
          <a className={s.enviar} href={`https://wa.me/${tel}?text=${encodeURIComponent(mensajeCliente(r, ch, u, etiqueta, false))}`}>
            Datos al cliente
          </a>
        )}
        {tel && ch && u && (
          <a href={`https://wa.me/${tel}?text=${encodeURIComponent(mensajeCliente(r, ch, u, etiqueta, true))}`}>EN</a>
        )}
        <ImagenChofer folio={r.folio} lang={lang} tiene={!!r.imagen_chofer} />
        {tel && <a href={`tel:+${tel}`}>Llamar cliente</a>}
        {tel && <a href={`https://wa.me/${tel}`}>WhatsApp cliente</a>}
        {calendario && <a href={calendario}>+ Calendario</a>}
      </nav>
    </article>
  );
}

export default async function EquipoPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ error?: string; vuelo?: string; paso?: string; email?: string }>;
}) {
  const { lang } = await params;
  const { error, vuelo, paso, email } = await searchParams;
  // El token de acceso dura 1 h: si venció, se renueva (30 días) y se regresa aquí.
  if (await sesionPorRenovar()) redirect(`/${lang}/equipo/sesion`);
  const clave = await claveEquipo();
  const [servicios, eventos, vehiculos, choferesDb, bitacora, miembro] = clave
    ? await Promise.all([
        reservasEquipo(clave),
        eventosEquipo(clave),
        vehiculosEquipo(clave),
        choferesEquipo(clave),
        bitacoraEquipo(clave),
        sesionEquipo(),
      ])
    : [null, [], [], [], [], null];

  if (!servicios) {
    return (
      <main className={s.page}>
        <div className={s.login}>
          <h1 className={s.titulo}>Servicios programados</h1>
          <p className={s.sub}>EliteRoute · Equipo</p>
          {paso === "codigo" && email ? (
            <>
              <form action={entrarConCodigo} className={s.login} style={{ margin: 0 }}>
                <input type="hidden" name="lang" value={lang} />
                <input type="hidden" name="email" value={email} />
                <p className={s.meta}>Te mandamos un código a {email}. Revisa también spam.</p>
                <input
                  className={s.input}
                  name="codigo"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6,8}"
                  maxLength={8}
                  placeholder="Código de 6 dígitos"
                  required
                />
                {error === "codigo" && <p className={s.error}>Código incorrecto o vencido</p>}
                <button className={s.boton} type="submit">Entrar</button>
              </form>
              <form action={enviarCodigo}>
                <input type="hidden" name="lang" value={lang} />
                <input type="hidden" name="email" value={email} />
                <button className={s.salir} type="submit">Reenviar código</button>
              </form>
              <a className={s.meta} href={`/${lang}/equipo`}>Usar otro correo</a>
            </>
          ) : (
            <form action={enviarCodigo} className={s.login} style={{ margin: 0 }}>
              <input type="hidden" name="lang" value={lang} />
              <input
                className={s.input}
                name="email"
                type="email"
                autoComplete="email"
                defaultValue={email || ""}
                placeholder="Tu correo"
                required
              />
              {error === "correo" && <p className={s.error}>Ese correo no tiene acceso o no se pudo mandar el código</p>}
              <button className={s.boton} type="submit">Mandar código</button>
            </form>
          )}
          <details>
            <summary className={s.meta}>Entrar con la clave del equipo</summary>
            <form action={entrar} className={s.login} style={{ margin: "8px 0 0" }}>
              <input type="hidden" name="lang" value={lang} />
              <input className={s.input} name="clave" type="password" placeholder="Clave del equipo" autoComplete="current-password" required />
              {error === "1" && <p className={s.error}>Clave incorrecta</p>}
              <button className={s.boton} type="submit">Entrar</button>
            </form>
          </details>
        </div>
      </main>
    );
  }

  // Último cambio de cada servicio (la bitácora viene de lo más nuevo a lo más viejo).
  const ultimoCambio = new Map<string, CambioEquipo>();
  for (const c of bitacora) if (!ultimoCambio.has(c.folio)) ultimoCambio.set(c.folio, c);

  const choferes = listaChoferes(choferesDb);
  const dias = new Map<string, ServicioEquipo[]>();
  for (const r of servicios) {
    const k = partes(r.servicio)?.etiqueta || "Fecha por confirmar";
    dias.set(k, [...(dias.get(k) || []), r]);
  }
  const ahora = new Intl.DateTimeFormat("es-MX", {
    timeZone: "America/Mexico_City",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  return (
    <main className={s.page}>
      <header className={s.head}>
        <div>
          <h1 className={s.titulo}>Servicios programados</h1>
          <p className={s.sub}>
            {servicios.length} servicios · {servicios.filter((r) => !r.chofer).length} sin chofer ·{" "}
            {servicios.filter((r) => isAirportAddress(r.origen) && !esVueloValido(r.vuelo || "")).length} sin vuelo · actualizado {ahora}
          </p>
          <p className={s.sub}>{miembro ? `Sesión: ${miembro}` : "Entraste con la clave compartida"}</p>
        </div>
        <nav className={s.acciones} style={{ marginTop: 0 }}>
          <form action={salir}>
            <input type="hidden" name="lang" value={lang} />
            <button className={s.salir} type="submit">Salir</button>
          </form>
        </nav>
      </header>
      {servicios.length === 0 && <p className={s.sub}>No hay servicios próximos.</p>}
      {[...dias].map(([dia, lista]) => (
        <section key={dia}>
          <h2 className={s.dia}>{dia}</h2>
          {lista.map((r) => (
            <Tarjeta
              key={r.folio}
              r={r}
              lang={lang}
              eventos={eventos.filter((ev) => ev.folio === r.folio)}
              vehiculos={vehiculos}
              choferes={choferes}
              errorVuelo={vuelo === r.folio}
              cambio={ultimoCambio.get(r.folio)}
            />
          ))}
        </section>
      ))}
    </main>
  );
}
