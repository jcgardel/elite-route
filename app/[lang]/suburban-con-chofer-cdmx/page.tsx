import { notFound } from "next/navigation";
import SuvLuxPage, { suvLuxDesde, suvLuxFaqs, suvLuxPriceRange } from "../../_components/SuvLuxPage";
import { pageMetadata } from "@/lib/seo";
import { isLang, path, SITE, url } from "@/lib/i18n";

/**
 * /es/suburban-con-chofer-cdmx. Su gemela es /en/luxury-suv-chauffeur-mexico-city.
 */
const LANG = "es" as const;

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ lang: LANG }];
}

export async function generateMetadata() {
  // El "desde" del título sale del mismo cálculo que la tabla de la página.
  return pageMetadata(LANG, "suvLux", { desde: "$" + suvLuxDesde().toLocaleString("es-MX") });
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang) || lang !== LANG) notFound();

  const { low, high } = suvLuxPriceRange();
  const self = url(LANG, "suvLux");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "Suburban y Escalade con chofer en Ciudad de México",
    serviceType: "Camioneta de lujo con chofer",
    provider: { "@type": "LocalBusiness", "@id": `${SITE}/#business`, name: "Elite Route" },
    areaServed: { "@type": "City", name: "Ciudad de México" },
    offers: { "@type": "AggregateOffer", priceCurrency: "MXN", lowPrice: low, highPrice: high, url: self },
    mainEntityOfPage: self,
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: SITE + path(LANG, "home") },
      { "@type": "ListItem", position: 2, name: "SUV Lux", item: self },
    ],
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: suvLuxFaqs(LANG).map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <SuvLuxPage lang={LANG} />
    </>
  );
}
