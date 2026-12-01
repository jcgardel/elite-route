/**
 * Avisa a Bing (y al resto de buscadores de IndexNow) de que las páginas del
 * sitio cambiaron, para que las vuelvan a leer el mismo día y no cuando les
 * toque.
 *
 * Por qué importa (dic 2026): ChatGPT busca en el índice de Bing. Si Bing
 * tiene una versión vieja de una página —un precio anterior, un título
 * anterior—, eso es lo que ChatGPT ve y cita.
 *
 * USO, después de que un despliegue a producción esté listo:
 *
 *   npm run indexnow                 → todas las URLs del sitemap
 *   npm run indexnow -- /es/tarifas /en/rates   → sólo esas
 *
 * La clave es pública a propósito: IndexNow comprueba que el sitio es tuyo
 * pidiendo https://www.eliteroute.mx/<clave>.txt, que vive en /public. No da
 * acceso a nada; sólo prueba que quien avisa controla el dominio.
 */
const SITE = "https://www.eliteroute.mx";
const KEY = "5f10d025291041341407850935c14ad3";

async function urlsDelSitemap(): Promise<string[]> {
  const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
}

async function main() {
  const args = process.argv.slice(2);
  const urlList = args.length
    ? args.map((p) => (p.startsWith("http") ? p : `${SITE}${p.startsWith("/") ? p : `/${p}`}`))
    : [...(await urlsDelSitemap()), `${SITE}/llms.txt`];

  if (!urlList.length) throw new Error("El sitemap no devolvió ninguna URL");

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(SITE).host,
      key: KEY,
      keyLocation: `${SITE}/${KEY}.txt`,
      urlList,
    }),
  });

  // 200 = recibido; 202 = recibido, la clave se está validando (normal la
  // primera vez). Cualquier otra cosa es un error que hay que leer.
  console.log(`IndexNow: ${res.status} ${res.statusText} · ${urlList.length} URLs`);
  if (res.status !== 200 && res.status !== 202) {
    console.error(await res.text());
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
