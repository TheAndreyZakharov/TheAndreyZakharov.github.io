import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import projects, { projectRepositories } from "../src/projects.js";
import certificateId from "../src/certificateId.js";
import publicationFields from "../src/publicationFields.js";
import { projectMedia } from "./project-media.mjs";
import projectDetails from "../src/projectDetails.js";
import publications from "../src/publications.js";
import paperDetails from "../src/publicationDetails.json" with { type: "json" };
import projectSearchCopy from "../src/projectSearchCopy.js";
import publicationSearchCopy from "../src/publicationSearchCopy.js";
import resumes from "../src/resumes.js";
import { pathFor, routeFromPath, siteOrigin, siteRoutes } from "../src/seo.js";

const dist = new URL("../dist/", import.meta.url).pathname;
const manifest = JSON.parse(await readFile("src/certificates.json", "utf8"));
const documents = manifest.providers.flatMap(({ name, documents }) => documents.map(doc => ({ ...doc, provider: name, anchor: certificateId(name, doc.title) })));
const images = documents.flatMap(doc => doc.pages.map(page => siteOrigin + page));
const routes = siteRoutes();
const expectedUrls = new Set(routes.filter(({ noindex }) => !noindex).map(({ url }) => url));
const errors = [];
if (new Set(documents.map(doc => doc.anchor)).size !== documents.length) errors.push("Duplicate credential anchors");
const checkedTitles = new Set();
const checkedDescriptions = new Set();
const readJson = async path => JSON.parse(await readFile(join(dist, path), "utf8"));
const catalogs = { en: await readJson("catalog.json"), ru: await readJson("ru/catalog.json") };
const bibliography = await readJson("ru/publications/citations.json");
const papers = publications.filter(paper => !paper.demo);
const credentialCatalog = await readJson("certificates/catalog.json");
const credentials = credentialCatalog.flatMap(group => group.documents.map(doc => ({ ...doc, provider: group.provider })));
if (credentials.length !== documents.length || documents.some((doc, i) =>
  credentials[i].provider !== doc.provider || credentials[i].title !== doc.title ||
  credentials[i].en !== siteOrigin + "/certificates/#" + doc.anchor ||
  credentials[i].ru !== siteOrigin + "/ru/certificates/#" + doc.anchor ||
  JSON.stringify(credentials[i].pages) !== JSON.stringify(doc.pages.map(path => siteOrigin + path))
)) errors.push("Credential catalog mismatch");
if (bibliography.length !== papers.length) errors.push("Wrong number of bibliography records");
for (const paper of papers) {
  const item = bibliography.find(entry => entry.id === paper.id);
  const path = pathFor("publications", "ru", paper.id);
  const single = await readJson(path + "citations.json");
  if (!item || JSON.stringify([item]) !== JSON.stringify(single) || item.title !== paper.title.ru ||
      item.URL !== siteOrigin + path || item.DOI !== paper.doi || item.page !== paper.pages || item["number-of-pages"] !== paper.extent ||
      item.type !== (paper.proceedings ? "paper-conference" : "article-journal") ||
      item.issued["date-parts"][0].join(",") !== paper.datePublished.split("-").map(Number).join(",")) {
    errors.push(path + ": incorrect CSL citation");
  }
}
for (const [lang, catalog] of Object.entries(catalogs)) {
  if (catalog.language !== lang || catalog.projects.length !== projects.length || catalog.publications.length !== papers.length ||
      catalog.certificates.documents !== documents.length || catalog.resumes.length !== resumes.length) errors.push(lang + ": catalog totals mismatch");
  for (const group of ["projects", "publications"]) {
    const grouped = new Set(catalog.topics.flatMap(topic => topic[group]));
    if (grouped.size !== catalog[group].length || catalog[group].some(entry => !grouped.has(entry.id))) {
      errors.push(lang + ": incomplete topic map for " + group);
    }
  }
}

async function exists(path) {
  try { await access(path); return true; } catch { return false; }
}

// Resolve internal catalog URLs against static files, including fragment targets.
const targets = new Set();
function collectLinks(value) {
  if (typeof value === "string" && value.startsWith(siteOrigin + "/")) targets.add(value);
  else if (value && typeof value === "object") Object.values(value).forEach(collectLinks);
}
collectLinks([catalogs, credentialCatalog, bibliography]);
const anchorCache = new Map();
for (const target of targets) {
  const { pathname, hash } = new URL(target);
  const file = join(dist, decodeURIComponent(pathname), pathname.endsWith("/") ? "index.html" : "");
  if (!await exists(file)) errors.push("Missing catalog resource " + target);
  else if (hash) {
    if (!anchorCache.has(file)) anchorCache.set(file, await readFile(file, "utf8"));
    if (!anchorCache.get(file).includes(`id="${decodeURIComponent(hash.slice(1))}"`)) errors.push("Missing catalog anchor " + target);
  }
}

const fallback = await readFile(join(dist, "404.html"), "utf8");
for (const fragment of ['class="profile-card not-found-page"', 'name="robots" content="noindex, follow"', 'href="/"']) {
  if (!fallback.includes(fragment)) errors.push(`404.html: missing ${fragment}`);
}
for (const path of ["/missing/", "/ru/projects/not-a-project/", "/publications/unknown/", "/education/missing/"]) {
  if (routeFromPath(path).view !== "notFound") errors.push(`Expected 404 for ${path}`);
}

for (const route of routes) {
  const file = join(dist, route.path, "index.html");
  if (!(await exists(file))) { errors.push(`Missing page: ${route.path}`); continue; }
  const html = await readFile(file, "utf8");
  const { language, view, id, path, url, noindex } = route;
  if (!noindex) {
    const catalog = catalogs[language];
    if (!html.includes(`rel="describedby" type="application/json" href="${siteOrigin}${pathFor("home", language)}catalog.json"`)) {
      errors.push(path + ": missing localized catalog");
    }
    if (id) {
      const item = catalog[view].find(entry => entry.id === id);
      if (item?.url !== url || item.markdown !== url + "index.md" || item.description !== route.description) {
        errors.push(path + ": catalog source mismatch");
      }
      const fragments = view === "projects" ? ["roles", "stack", "implementation", "metrics"] : ["abstract", "citation", "keywords"];
      for (const fragment of fragments) {
        if (!html.includes(`id="${fragment}"`)) {
          errors.push(path + ": broken deep link " + fragment);
        }
      }
    }
    if (view === "resumes" && catalog.resumes.some(item => !html.includes(`id="${item.url.split("#")[1]}"`))) errors.push(path + ": broken resume link");
    if (view === "home" && html.includes("{projects}")) errors.push(path + ": unexpanded project total");
    const markdown = await readFile(join(dist, path, "index.md"), "utf8");
    if (!html.includes(`rel="alternate" type="text/markdown" href="${url}index.md"`) ||
        !markdown.includes(`(${url})`) || /\bundefined\b|\[object Object\]/.test(markdown)) {
      errors.push(`${path}: incomplete Markdown alternative`);
    }
    for (const [, target] of markdown.matchAll(/\]\((https:\/\/[^)]+)\)/g)) {
      const dest = new URL(target);
      if (dest.origin !== siteOrigin) continue;
      const file = join(dist, decodeURIComponent(dest.pathname), dest.pathname.endsWith("/") ? "index.html" : "");
      if (!(await exists(file))) errors.push(`${path}: broken Markdown link ${target}`);
    }
    const plain = markdown.replace(/\\([\\[\]`*_<>])/g, "$1");
    if (view === "home") {
      for (const detail of routes.filter(item => item.language === language && item.id && !item.noindex)) {
        if (!markdown.includes(`](${detail.url})`)) errors.push(`${path}: missing topic link to ${detail.url}`);
      }
    }
    if (view === "certificates") {
      for (const doc of documents) {
        const card = url + "#" + doc.anchor;
        if (!html.includes(`id="${doc.anchor}"`) || !html.includes(`href="${doc.pages[0]}"`) || !plain.includes(`[${doc.title}](${card})`) ||
            doc.pages.some(file => !markdown.includes(`(${siteOrigin}${file})`))) {
          errors.push(`${path}: missing document or original for ${card}`);
        }
      }
    }
    if (id && view === "publications") {
      const item = publications.find(paper => paper.id === id);
      const info = paperDetails[id];
      const fields = [info.abstract[language], info.keywords[language], language === "ru" ? item.citation : item.citationEn,
        ...publicationFields(item, language).flat(), item.issueDoi && "https://doi.org/" + item.issueDoi,
        pathFor(view, "ru", id) + "article.pdf", item.doi && "https://doi.org/" + item.doi, info.program].filter(Boolean);
      if (fields.some(field => !plain.includes(field))) errors.push(`${path}: incomplete paper or sources in Markdown`);
    }
    if (id && view === "projects") {
      const { work, metrics, stack, comparison } = projectDetails[id];
      const project = projects.find(item => item.id === id);
      const repos = projectRepositories[id];
      const fields = [project.name, project.years, project.summary[language], ...project.roles[language], ...work[language], ...stack];
      const record = catalog.projects.find(entry => entry.id === id);
      if (record?.results.length !== metrics.length || record.results.some(({ value, context }, i) => {
        const [amount, ru, en] = metrics[i];
        return value !== (typeof amount === "string" ? amount : amount[language]) || context !== (language === "ru" ? ru : en);
      })) errors.push(path + ": incorrect project results");
      if (repos) fields.push(...(Array.isArray(repos) ? repos.map(repo => repo.url) : [repos]));
      for (const row of comparison?.rows ?? []) fields.push(row.label[language], row.v1, row.v2, row.change[language]);
      for (const { label, items } of projectMedia.get(id)?.slides ?? []) {
        fields.push(label[language]);
        for (const { image, video } of items) {
          fields.push(image);
          if (video) fields.push(video);
        }
      }
      for (const [value, ru, en] of metrics) {
        fields.push(typeof value === "string" ? value : value[language], language === "ru" ? ru : en);
      }
      if (fields.some(field => !plain.includes(field))) errors.push(`${path}: incomplete project facts in Markdown`);
    }
  }
  const parsed = routeFromPath(path);
  if (parsed.view !== view || parsed.language !== language || (parsed.projectId ?? parsed.publicationId) !== id) {
    errors.push(`Route mismatch: ${path}`);
  }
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
    if (!noindex && ["home", "socials", "education", "projects", "publications", "resumes"].includes(view) &&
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
      const paper = publications.find(item => item.id === id);
      const container = JSON.stringify(article.isPartOf);
      for (const doi of [paper.doi, paper.issueDoi].filter(Boolean)) {
        if (!html.includes(`href="https://doi.org/${doi}"`)) errors.push(`${path}: missing DOI link ${doi}`);
      }
      const ids = [paper.issn, paper.eissn, paper.issnL, paper.volumeIsbn, paper.setIsbn, paper.electronicIsbn].filter(Boolean);
      if (article.identifier !== paper.doi || article.isPartOf.identifier !== paper.issueDoi ||
          ids.some(value => !container.includes(value)) || !container.includes(JSON.stringify(paper.venueTitle[language]))) {
        errors.push(`${path}: publication or issue identifiers mismatch`);
      }
      if (article.headline !== paper.title[language] || article.mainEntityOfPage?.["@id"] !== page["@id"] ||
        !publicationSearchCopy[id]?.[language] || !html.includes(`href="${siteOrigin}${pathFor(view, "ru", id)}citations.json"`) ||
        catalogs[language].publications.find(record => record.id === id)?.pdf !== siteOrigin + pdf) {
        errors.push(path + ": incomplete localized article or bibliography");
      }
      for (const file of [pdf, paperDetails[id].program].filter(Boolean)) {
        if (!html.includes(`href="${file}" type="application/pdf"`)) errors.push(`${path}: missing PDF link to ${file}`);
      }
      if (language === "ru") {
        for (const key of ["title", "author", "publication_date", "pdf_url"]) {
          if (!html.includes(`name="citation_${key}" content="`)) errors.push(`${path}: missing citation_${key}`);
        }
        const original = await readFile(join(dist, "publications", id + ".pdf"));
        if (!html.includes(`name="citation_pdf_url" content="${siteOrigin}${pdf}"`) ||
            !original.equals(await readFile(join(dist, pdf)))) errors.push(`${path}: citation PDF mismatch`);
      }
    }
    if (view === "certificates") {
      const data = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)?.[1]);
      const items = data.mainEntity.itemListElement;
      if (data["@id"] !== page["@id"] || items.length !== documents.length || documents.some((doc, i) =>
        items[i].url !== url + "#" + doc.anchor || items[i].name !== doc.title || items[i].publisher.name !== doc.provider ||
        JSON.stringify(items[i].image) !== JSON.stringify(doc.pages.map(page => siteOrigin + page)))) {
        errors.push(path + ": incorrect certificate metadata");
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
const catalog = await readFile(join(dist, "certificates.md"), "utf8");
const catalogImages = [...catalog.matchAll(/\]\((https:\/\/[^)]+\.(?:webp|avif|png|jpe?g))\)/g)].map(match => match[1]);
if (JSON.stringify(images) !== JSON.stringify(catalogImages)) errors.push("Certificate catalog links mismatch");
for (const language of ["en", "ru"]) {
  const url = siteOrigin + pathFor("certificates", language);
  for (const doc of documents) {
    if (!catalog.includes(`(${url}#${doc.anchor})`)) errors.push(`${url}: missing catalog entry ${doc.anchor}`);
  }
  const expected = new Map([[url, images]]);
  for (const [id, gallery] of projectMedia) expected.set(siteOrigin + pathFor("projects", language, id), gallery.images);
  const entries = sitemap.split("<url>");
  for (const [page, sources] of expected) {
    const listed = entries.filter(entry => entry.startsWith(`<loc>${page}</loc>`))
      .flatMap(entry => [...entry.matchAll(/<image:loc>([^<]+)</g)].map(match => match[1]));
    if (JSON.stringify(sources) !== JSON.stringify(listed)) errors.push(page + ": sitemap images mismatch");
  }
}
for (const [name, urls] of [["sitemap.xml", sitemapUrls], ["llms.txt", agentUrls]]) {
  const actual = new Set(urls);
  const expected = new Set(expectedUrls);
  if (name === "llms.txt") {
    for (const resource of ["/certificates.md", "/index.md", "/ru/index.md", "/catalog.json", "/ru/catalog.json",
      "/certificates/catalog.json", "/ru/publications/citations.json"]) expected.add(siteOrigin + resource);
  }
  const extra = name === "sitemap.xml" ? 2 * (Math.ceil(images.length / 1000) - 1) : 0;
  if (urls.length !== actual.size + extra) errors.push(`${name}: duplicate URLs`);
  for (const url of expected) if (!actual.has(url)) errors.push(`${name}: missing indexable URL ${url}`);
  for (const url of actual) if (!expected.has(url)) errors.push(`${name}: unexpected URL ${url}`);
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
