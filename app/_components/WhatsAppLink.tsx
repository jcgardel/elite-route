"use client";

import { LEGAL } from "@/lib/legal";
import { track } from "@/lib/analytics";
import type { Lang } from "@/lib/i18n";

/** Enlace a WhatsApp que se mide: `origen` dice desde dónde se pulsó. */
export default function WhatsAppLink({ lang, origen, className, ariaLabel, children }: {
  lang: Lang; origen: string; className?: string; ariaLabel?: string; children: React.ReactNode;
}) {
  const texto = lang === "es" ? "Hola, quisiera cotizar un traslado." : "Hello, I would like to get a quote.";
  return (
    <a className={className} aria-label={ariaLabel} href={`${LEGAL.whatsappUrl}?text=${encodeURIComponent(texto)}`}
      target="_blank" rel="noopener noreferrer" onClick={() => track("clic_whatsapp", { origen })}>
      {children}
    </a>
  );
}
