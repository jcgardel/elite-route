"use client";

import { useState } from "react";

export type OpcionChofer = { nombre: string; tel: string };

const OTRO = "__otro";

/**
 * Chofer del servicio: se elige de la lista y se guarda solo, con su WhatsApp.
 * "Otro chofer…" abre los campos para escribir uno que no está en la lista.
 */
export default function ChoferSelect({
  choferes,
  actual,
  actualTel,
  className,
  inputClassName,
  botonClassName,
}: {
  choferes: OpcionChofer[];
  actual: string;
  actualTel: string;
  className: string;
  inputClassName: string;
  botonClassName: string;
}) {
  const lista = actual && !choferes.some((c) => c.nombre === actual) ? [{ nombre: actual, tel: actualTel }, ...choferes] : choferes;
  const [otro, setOtro] = useState(false);
  const [tel, setTel] = useState(actualTel);

  return (
    <>
      <select
        className={className}
        name="chofer"
        aria-label="Chofer del servicio"
        defaultValue={actual}
        onChange={(e) => {
          const valor = e.currentTarget.value;
          if (valor === OTRO) {
            setOtro(true);
            setTel("");
            return;
          }
          setOtro(false);
          setTel(lista.find((c) => c.nombre === valor)?.tel || "");
          const form = e.currentTarget.form;
          // El teléfono oculto se actualiza antes de enviar.
          setTimeout(() => form?.requestSubmit(), 0);
        }}
      >
        <option value="">Sin chofer</option>
        {lista.map((c) => (
          <option key={c.nombre} value={c.nombre}>
            {c.nombre}
          </option>
        ))}
        <option value={OTRO}>Otro chofer…</option>
      </select>
      {otro ? (
        <>
          <input className={inputClassName} name="chofer_otro" placeholder="Nombre del chofer" aria-label="Nombre del chofer" maxLength={80} required />
          <input
            className={inputClassName}
            name="tel"
            type="tel"
            inputMode="tel"
            placeholder="WhatsApp"
            aria-label="WhatsApp del chofer"
            maxLength={20}
            required
          />
          <button className={botonClassName} type="submit">
            Guardar
          </button>
        </>
      ) : (
        <input type="hidden" name="tel" value={tel} />
      )}
    </>
  );
}
