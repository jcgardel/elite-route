/**
 * npm run verificar — que nadie vuelva a escribir a mano un dato comercial.
 *
 * Recorre app/ y lib/ buscando teléfonos, capacidades, anticipación y espera
 * fuera de su única fuente, y prueba las reglas de cobro. Sin red.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { CAPACIDAD, CATEGORIES, cabeEn } from "../lib/vehicles";
import { LEGAL } from "../lib/legal";
import { ESPERA_AEROPUERTO_MIN, ESPERA_OTROS_MIN, RECARGO_URGENTE_PCT } from "../lib/politicas";
import { MIN_ADVANCE_HOURS, URGENTE_HORAS, conRecargoUrgente } from "../lib/booking-form";

const fallas: string[] = [];
const espera = (ok: boolean, que: string) => { if (!ok) fallas.push(que); };

// 1. Los valores autorizados por el dueño (2 dic 2026; sedanes 14 dic 2026).
espera(JSON.stringify(CAPACIDAD) === JSON.stringify({
  sedan: { pax: 4, maletas: 3 }, executive: { pax: 4, maletas: 3 },
  minivan: { pax: 6, maletas: 4 }, suv: { pax: 6, maletas: 6 },
}), "CAPACIDAD cambió");
espera(LEGAL.whatsapp === "+52 55 4358 2919" && LEGAL.telefonoSchema === "+52-55-4358-2919", "teléfono");
espera(MIN_ADVANCE_HOURS === 3 && URGENTE_HORAS === 6 && RECARGO_URGENTE_PCT === 20, "anticipación/urgencia");
espera(ESPERA_AEROPUERTO_MIN === 60 && ESPERA_OTROS_MIN === 30, "espera (revisa también lib/seo.ts)");
espera(conRecargoUrgente(1000, 5.99) === 1200 && conRecargoUrgente(1000, 6) === 1000, "recargo en el límite de 6 h");

// 2. Todas las combinaciones de pasajeros y maletas.
for (const c of CATEGORIES)
  for (let p = -1; p <= 8; p++)
    for (let m = -1; m <= 8; m++)
      espera(cabeEn(c, p, m) === (p >= 1 && p <= CAPACIDAD[c].pax && m >= 0 && m <= CAPACIDAD[c].maletas &&
        !((c === "sedan" || c === "executive") && p === 4 && m > 2)), `${c} ${p}/${m}`);
for (const malo of [NaN, Infinity, 1.5]) espera(!cabeEn("suv", malo, 0) && !cabeEn("suv", 1, malo), `suv ${malo}`);

// 3. Nada escrito a mano fuera de su fuente.
const REGLAS: [RegExp, string, string[]][] = [
  [/525543582919|4358[ -]?2919/, "teléfono oficial", ["lib/legal.ts", "lib/choferes.ts"]],
  [/wa\.me\/\+?\d/, "enlace de WhatsApp con número", []],
  [/\b1 ?[-–a] ?[1-9] (pasaj|passen|pax)/i, "capacidad", []],
  [/\b(12|doce|twelve) (horas|hours) (de antic|ahead|in advance|.{0,3}notice)/i, "anticipación vieja", []],
  [/\b(60|30) ?(min\b|minutos|minutes)[^"`]{0,25}(espera|cortes|wait|courtes|desde que aterriz|from the moment you land)/i, "espera", []],
  [/\$ ?0 ?MXN/, "$0 MXN", []],
  [/\b\d{2} (reseñas|reviews) (en|on) Google/i, "contador de reseñas", []],
];
function* archivos(dir: string): Generator<string> {
  for (const n of readdirSync(dir)) {
    const r = join(dir, n);
    if (statSync(r).isDirectory()) yield* archivos(r);
    else if (/\.tsx?$/.test(n)) yield r;
  }
}
for (const raiz of ["app", "lib"])
  for (const f of archivos(raiz)) {
    const codigo = readFileSync(f, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, (x) => x.replace(/[^\n]/g, ""))
      .replace(/(^|\s)\/\/.*$/gm, "");
    codigo.split("\n").forEach((l, i) => {
      for (const [re, que, permitidos] of REGLAS)
        if (re.test(l) && !permitidos.includes(f)) fallas.push(`${f}:${i + 1} ${que} escrito a mano: ${l.trim().slice(0, 110)}`);
    });
  }

if (fallas.length) { console.error(fallas.join("\n")); process.exit(1); }
console.log("OK: valores, combinaciones y fuente única");
