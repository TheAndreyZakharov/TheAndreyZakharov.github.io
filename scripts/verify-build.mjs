import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import projectDetails from "../src/projectDetails.js";
import projectSearchCopy from "../src/projectSearchCopy.js";
import { pathFor, siteOrigin, siteRoutes } from "../src/seo.js";

const dist = new URL("../dist/", import.meta.url).pathname;
const routes = siteRoutes();
const expectedUrls = new Set(routes.filter(({ noindex }) => !noindex).map(({ url }) => url));
const errors = [];
const checkedTitles = new Set();
const checkedDescriptions = new Set();

async function exists(path) {
  try { await access(path); return true; } catch { return false; }
}

for (const route of routes) {
  const file = join(dist, route.path, "index.html");
  if (!(await exists(file))) { errors.push(`Missing page: ${route.path}`); continue; }
  const html = await readFile(file, "utf8");
  const { language, view, id, path, url, noindex } = route;
  const other = language === "ru" ? "en" : "ru";
  const required = [
    `<html lang="${language}">`,
    `rel="canonical" href="${url}"`,
    `hreflang="${language}" href="${url}"`,
    `hreflang="${other}" href="${siteOrigin}${pathFor(view, other, id)}"`,
    `hreflang="x-default" href="${siteOrigin}${pathFor(view, "en", id)}"`,
    `name="robots" content="${noindex ? "noindex, follow" : "index, follow,"}`,
    `rel="describedby" type="text/plain" href="/llms.txt"`,
    `property="og:url" content="${url}"`,
    `property="og:image" content="${siteOrigin}/social-preview.png"`,
    '<div id="root">',
  ];
  for (const fragment of required) {
    if (!html.includes(fragment)) errors.push(`${path}: missing ${fragment}`);
  }
  for (const [label, pattern, seen] of [
    ["title", /<title data-seo>([^<]+)<\/title>/g, checkedTitles],
    ["description", /<meta data-seo name="description" content="([^"]+)"/g, checkedDescriptions],
  ]) {
    const entries = [...html.matchAll(pattern)].map((match) => match[1]);
    if (entries.length !== 1 || seen.has(entries[0])) errors.push(`${path}: expected one unique ${label}`);
    if (entries.length === 1) seen.add(entries[0]);
  }
  if ([...html.matchAll(/<h1[\s>]/g)].length !== 1 || html.includes('<div id="root"></div>')) {
    errors.push(`${path}: expected prerendered content with a single h1`);
  }

  try {
    const json = html.match(/<script data-seo type="application\/ld\+json">([^<]+)<\/script>/)?.[1];
    const graph = JSON.parse(json)["@graph"];
    const page = graph.find((node) => node["@id"] === `${url}#webpage`);
    if (page?.url !== url || page.inLanguage !== language) errors.push(`${path}: JSON-LD page URL or language mismatch`);
    if (view !== "home" && !noindex && !graph.some((node) => node["@type"] === "BreadcrumbList" && node.itemListElement.at(-1).item === url)) {
      errors.push(`${path}: missing breadcrumb for canonical URL`);
    }
    if (!noindex && ["home", "projects", "publications", "resumes"].includes(view) &&
        !graph.some((node) => node["@id"] === page?.mainEntity?.["@id"])) {
      errors.push(`${path}: missing JSON-LD main entity`);
    }
    if (view === "projects" && id) {
      const entity = graph.find((node) => node["@id"] === page.mainEntity["@id"]);
      if (!entity?.keywords?.length || JSON.stringify(entity.keywords) !== JSON.stringify(projectDetails[id].stack)) {
        errors.push(`${path}: project technology metadata mismatch`);
      }
    }
    if (view === "publications" && id && !noindex) {
      const article = graph.find((node) => node["@type"] === "ScholarlyArticle");
      const pdf = pathFor(view, "ru", id) + "article.pdf";
      if (!article?.keywords || !article.abstract?.["@value"] || article.abstract["@language"] !== language ||
          article.encoding?.contentUrl !== siteOrigin + pdf) errors.push(`${path}: incomplete article metadata`);
      if (language === "ru") {
        for (const key of ["title", "author", "publication_date", "pdf_url"]) {
          if (!html.includes(`name="citation_${key}" content="`)) errors.push(`${path}: missing citation_${key}`);
        }
        const original = await readFile(join(dist, "publications", id + ".pdf"));
        if (!html.includes(`name="citation_pdf_url" content="${siteOrigin}${pdf}"`) ||
            !original.equals(await readFile(join(dist, pdf)))) errors.push(`${path}: citation PDF mismatch`);
      }
    }
    if (view === "resumes") {
      const pdfs = graph.find((node) => node["@type"] === "ItemList")?.itemListElement ?? [];
      if (pdfs.length === 0) errors.push(`${path}: missing resume PDFs in structured data`);
      for (const { item } of pdfs) {
        const file = new URL(item.url).pathname;
        if (!(await exists(join(dist, decodeURIComponent(file))))) {
          errors.push(`${path}: resume structured data references missing PDF ${file}`);
        }
      }
    }
  } catch {
    errors.push(`${path}: missing or invalid JSON-LD`);
  }

  if (view === "projects" && id) {
    if (!projectSearchCopy[id]?.[language]) errors.push(`${path}: missing localized project metadata`);
    const firstWorkItem = projectDetails[id]?.work[language]?.[0];
    if (!firstWorkItem || !html.includes(firstWorkItem.slice(0, 24))) {
      errors.push(`${path}: missing prerendered project details`);
    }
  }
  if (!id && ["projects", "publications"].includes(view)) {
    for (const detail of routes.filter((detail) => detail.view === view && detail.language === language && detail.id)) {
      if (!html.includes(`href="${detail.path}"`)) errors.push(`${path}: missing crawlable link to ${detail.path}`);
    }
  }

  for (const match of html.matchAll(/(?:href|src)="(\/[^"]+)"/g)) {
    const localPath = match[1].split(/[?#]/, 1)[0];
    const target = join(dist, localPath, localPath.endsWith("/") ? "index.html" : "");
    if (!(await exists(target))) errors.push(`${path}: broken local reference ${match[1]}`);
  }
}

const sitemap = await readFile(join(dist, "sitemap.xml"), "utf8");
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const llms = await readFile(join(dist, "llms.txt"), "utf8");
const agentUrls = [...llms.matchAll(/\]\((https:\/\/[^)]+)\)/g)].map((match) => match[1]);
for (const [name, urls] of [["sitemap.xml", sitemapUrls], ["llms.txt", agentUrls]]) {
  const actual = new Set(urls);
  if (urls.length !== actual.size) errors.push(`${name}: duplicate URLs`);
  for (const url of expectedUrls) if (!actual.has(url)) errors.push(`${name}: missing indexable URL ${url}`);
  for (const url of actual) if (!expectedUrls.has(url)) errors.push(`${name}: unexpected URL ${url}`);
}
const robots = await readFile(join(dist, "robots.txt"), "utf8");
if (!robots.split(/\r?\n/).includes(`Sitemap: ${siteOrigin}/sitemap.xml`)) errors.push("robots.txt: canonical sitemap is missing");
for (const filename of ["robots.txt", "llms.txt", "site.webmanifest"]) {
  if (!(await exists(join(dist, filename)))) errors.push(`Missing public file: ${filename}`);
}
for (const filename of [
  "social-preview.png",
  "fonts/dm-sans-latin.woff2",
  "fonts/dm-sans-latin-ext.woff2",
  "fonts/manrope-latin.woff2",
  "fonts/manrope-latin-ext.woff2",
  "fonts/manrope-cyrillic.woff2",
  "fonts/manrope-cyrillic-ext.woff2",
]) {
  if (!(await exists(join(dist, filename)))) errors.push(`Missing asset: ${filename}`);
}

if (errors.length) {
  console.error(errors.slice(0, 30).join("\n"));
  if (errors.length > 30) console.error(`...and ${errors.length - 30} more errors`);
  process.exitCode = 1;
} else {
  console.log(`Verified ${routes.length} pages and ${expectedUrls.size} indexable URLs across metadata, sitemap, agent index and local references.`);
}
