"use client";

/**
 * El campo de teléfono del cotizador, en su propio archivo para cargarlo
 * aparte (2 dic 2026).
 *
 * `react-phone-number-input` trae los metadatos de numeración de todos los
 * países (libphonenumber) y la lista de nombres en español: unos 60 KB
 * comprimidos que iban en el JavaScript de la portada y se descargaban junto a
 * la foto principal, que es el LCP en el teléfono. El campo sólo aparece en el
 * paso 3, así que HomeClient lo importa con `next/dynamic` y `ssr: false`.
 *
 * La validez del número se calcula aquí y sube por `onValidChange`, para que
 * las validaciones del cotizador sigan siendo síncronas: `handleWhatsApp`
 * abre una ventana y un `await` antes de abrirla haría que el navegador la
 * bloqueara.
 */
import { useEffect } from "react";
import PhoneInput, { isValidPhoneNumber } from "react-phone-number-input";
import "react-phone-number-input/style.css";
// Nombres de país en el idioma de la página: sin `labels`, la lista sale en
// inglés también en /es ("Congo, Democratic Republic of the").
import phoneLabelsEs from "react-phone-number-input/locale/es.json";

type Props = {
  lang: "es" | "en";
  value: string | undefined;
  onChange: (v: string | undefined) => void;
  onValidChange: (valido: boolean) => void;
};

export default function PhoneField({ lang, value, onChange, onValidChange }: Props) {
  useEffect(() => {
    onValidChange(value ? isValidPhoneNumber(value) : false);
  }, [value, onValidChange]);

  return (
    // flagUrl local: por defecto el componente pide las banderas a
    // purecatamphetamine.github.io, un tercero del que no queremos depender
    // en cada carga.
    <PhoneInput
      international
      defaultCountry="MX"
      labels={lang === "es" ? phoneLabelsEs : undefined}
      numberInputProps={{ id: "phone-input" }}
      flagUrl="/flags/{XX}.svg"
      value={value}
      onChange={onChange}
      placeholder={lang === "es" ? "Tu número a 10 dígitos" : "Your phone number"}
    />
  );
}
