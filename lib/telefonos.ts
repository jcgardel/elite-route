/**
 * Teléfonos del cliente. A veces el campo trae más de uno, con etiqueta:
 * "+1 956 326 6300 (Sandra) / +52 55 2971 6632 (Ximena)". Se separan para
 * mostrarlos uno por renglón y para que los links usen sólo el primero.
 */
export type Telefono = { texto: string; digitos: string };

export function telefonos(campo: string | null | undefined): Telefono[] {
  return (campo || "")
    .split(/\s*(?:\/|,|;|\n|\s+y\s+|\s+o\s+)\s*/i)
    .map((parte) => {
      const texto = parte.trim();
      const d = texto.replace(/[^0-9]/g, "");
      if (d.length < 8) return null;
      // Sin "+" ni espacios: 10 dígitos = celular de México; más, con lada internacional.
      const legible = /[+\s]/.test(texto)
        ? texto
        : d.length === 10
          ? `${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}`
          : `+${d}`;
      return { texto: legible, digitos: d.length === 10 && !texto.includes("+") ? `52${d}` : d };
    })
    .filter((t): t is Telefono => t !== null);
}

/** Dígitos del primer teléfono, para wa.me y tel:. */
export function primerTelefono(campo: string | null | undefined) {
  return telefonos(campo)[0]?.digitos || "";
}
