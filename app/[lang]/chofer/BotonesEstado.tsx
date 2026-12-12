"use client";

import { useState } from "react";
import { ESTADOS, type Gps } from "@/lib/estados-chofer";
import type { UnidadChofer } from "@/lib/portal-chofer";
import { deLaCategoria, textoUnidad } from "@/lib/unidades";
import { elegirUnidad, marcarEstado } from "./actions";
import s from "./chofer.module.css";

/** La ubicación del teléfono, o null si no dio permiso o tarda más de 10 s. */
function ubicacion(): Promise<Gps | null> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, precision: p.coords.accuracy }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  });
}

/**
 * "¿Con qué unidad vas?" (viene marcada la habitual) y En camino / Pasajero a
 * bordo / Terminado: toma la ubicación del teléfono, guarda el estado y abre
 * WhatsApp con el aviso para Kevin. Sin unidad no se puede salir.
 */
export default function BotonesEstado({
  folio,
  actual,
  categoria,
  unidades,
  vehiculo: inicial,
}: {
  folio: string;
  actual: string | null;
  categoria: string;
  unidades: UnidadChofer[];
  vehiculo: string | null;
}) {
  const [enviando, setEnviando] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [vehiculo, setVehiculo] = useState(inicial || "");
  const [guardando, setGuardando] = useState(false);

  const mias = unidades.filter((u) => u.mia || u.id === inicial);
  const categoriaServicio = unidades.filter((u) => !mias.includes(u) && deLaCategoria(u.categoria, categoria));
  const otras = unidades.filter((u) => !mias.includes(u) && !categoriaServicio.includes(u));
  const opcion = (u: UnidadChofer) => (
    <option key={u.id} value={u.id}>
      {textoUnidad(u)}
    </option>
  );

  async function cambiarUnidad(nueva: string) {
    const antes = vehiculo;
    setVehiculo(nueva);
    setError("");
    setGuardando(true);
    const ok = await elegirUnidad(folio, nueva);
    setGuardando(false);
    if (!ok) {
      setVehiculo(antes);
      setError("No se pudo guardar la unidad. Recarga la página e intenta de nuevo.");
    }
  }

  async function marcar(estado: string) {
    if (!vehiculo) {
      setError("Elige con qué unidad vas antes de marcar el servicio.");
      return;
    }
    setEnviando(estado);
    setError("");
    const gps = await ubicacion();
    const wa = await marcarEstado(folio, estado, gps);
    if (!wa) {
      setEnviando(null);
      setError("No se pudo guardar. Recarga la página e intenta de nuevo.");
      return;
    }
    if (!gps) setError("Se guardó sin ubicación: activa el GPS y permite la ubicación para eliteroute.mx.");
    setEnviando(null);
    window.location.assign(wa);
  }

  return (
    <>
      <label className={s.unidadLabel}>
        ¿Con qué unidad vas?
        <select
          className={s.unidadSelect}
          value={vehiculo}
          disabled={guardando || !!enviando}
          onChange={(e) => cambiarUnidad(e.currentTarget.value)}
        >
          {!vehiculo && <option value="">Elige tu unidad</option>}
          {mias.length > 0 && <optgroup label="Tus unidades">{mias.map(opcion)}</optgroup>}
          {categoriaServicio.length > 0 && <optgroup label={categoria}>{categoriaServicio.map(opcion)}</optgroup>}
          {otras.length > 0 && <optgroup label="Otras">{otras.map(opcion)}</optgroup>}
        </select>
      </label>
      <div className={s.estados}>
        {ESTADOS.map((x) => (
          <button
            key={x.valor}
            type="button"
            disabled={!!enviando || guardando}
            onClick={() => marcar(x.valor)}
            className={actual === x.valor ? `${s.estado} ${s.actual}` : s.estado}
          >
            {enviando === x.valor ? "Ubicando…" : x.texto}
          </button>
        ))}
      </div>
      {error && <p className={s.aviso}>{error}</p>}
    </>
  );
}
