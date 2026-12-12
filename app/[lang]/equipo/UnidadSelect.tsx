"use client";

import type { Vehiculo } from "@/lib/reservas";
import { deLaCategoria, textoUnidad } from "@/lib/unidades";

/**
 * Unidad del servicio: primero las de la categoría reservada, luego las demás.
 * Se guarda al elegir (envía su formulario).
 */
export default function UnidadSelect({
  className,
  vehiculos,
  categoria,
  actual,
}: {
  className: string;
  vehiculos: Vehiculo[];
  categoria: string;
  actual: string | null | undefined;
}) {
  const propias = vehiculos.filter((v) => deLaCategoria(v.categoria, categoria));
  const otras = vehiculos.filter((v) => !propias.includes(v));
  const opcion = (v: Vehiculo) => (
    <option key={v.id} value={v.id}>
      {textoUnidad(v)}
      {v.chofer ? ` (${v.chofer.split(" ")[0]})` : ""}
    </option>
  );
  return (
    <select
      className={className}
      name="vehiculo"
      aria-label="Unidad del servicio"
      defaultValue={actual || ""}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
    >
      <option value="">Unidad por asignar</option>
      {propias.length > 0 && <optgroup label={categoria}>{propias.map(opcion)}</optgroup>}
      {otras.length > 0 && <optgroup label={propias.length ? "Otra categoría" : "Unidades"}>{otras.map(opcion)}</optgroup>}
    </select>
  );
}
