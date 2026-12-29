import { readFile, writeFile, access } from "node:fs/promises";
import { join } from "node:path";
import { projectMedia } from "./project-media.mjs";
import certificateId from "../src/certificateId.js";
import { siteOrigin, siteRoutes, pathFor, programmingLanguages } from "../src/seo.js";
import paperDetails from "../src/publicationDetails.json" with { type: "json" };
import projectDetails from "../src/projectDetails.js";
import projects from "../src/projects.js";
import researchPublications from "../src/publications.js";

// Sync passes the staged archive. Production builds use the checked-in manifest.
const [manifestFile, archive, ...outputs] = process.argv.slice(2);
if (!outputs.length) throw new Error("Expected manifest, archive and output directory");
const manifest = JSON.parse(await readFile(manifestFile, "utf8"));
const pages = [];
const anchors = new Set();
let documents = 0;
const clean = (value) => value.replace(/\s+/g, " ").replace(/([\[\]\\*_`<>])/g, "\\$1");
const catalog = [
  "# Andrey Zakharov — Diplomas and certificates / Андрей Захаров — Дипломы и сертификаты",
  "", `[English](${siteOrigin}/certificates/) · [Русский](${siteOrigin}/ru/certificates/)`, "",
  `Documents / Документы: ${manifest.totalDocuments} · Providers / Организации и платформы: ${manifest.providers.length} · Pages / Страницы: ${manifest.totalPages}`,
  "",
];
for (const provider of manifest.providers) {
  catalog.push("## " + clean(provider.name), "");
  for (const doc of provider.documents) {
    if (!doc.pages.length || doc.pages.length !== doc.thumbnails.length) throw new Error(doc.title);
    documents++;
    const links = [];
    for (const [i, page] of doc.pages.entries()) {
      for (const file of [page, doc.thumbnails[i]]) {
        if (!/^\/certificates\/[a-z0-9-]+\/[a-z0-9.-]+$/.test(file)) throw new Error("Invalid certificate path: " + file);
        await access(join(archive, file.slice("/certificates/".length)));
      }
      pages.push(siteOrigin + page);
      links.push(`[p. ${i + 1}](${siteOrigin}${page})`);
    }
    const anchor = certificateId(provider.name, doc.title);
    if (anchors.has(anchor)) throw new Error("Duplicate certificate ID: " + anchor);
    anchors.add(anchor);
    const cards = ["en", "ru"].map(lang =>
      `[${lang.toUpperCase()}](${siteOrigin}${pathFor("certificates", lang)}#${anchor})`);
    catalog.push(`- ${clean(doc.title)} — ${[...cards, ...links].join(" · ")}`);
  }
  catalog.push("");
}
if (!documents || documents !== manifest.totalDocuments || pages.length !== manifest.totalPages ||
    new Set(pages).size !== pages.length) throw new Error("Invalid certificate manifest totals or duplicate pages");

const routes = siteRoutes();
const xmlEscape = (value) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const indexableRoutes = routes.filter(({ noindex }) => !noindex);
const entries = indexableRoutes.map(({ url, view, id }) => {
  const loc = `  <url><loc>${xmlEscape(url)}</loc>`;
  const sources = view === "certificates" ? pages : view === "projects" && projectMedia.get(id)?.images;
  if (!sources?.length) return loc + "</url>";
  // A sitemap URL can reference at most 1,000 images per entry.
  const chunks = [];
  for (let i = 0; i < sources.length; i += 1000) {
    const images = sources.slice(i, i + 1000).map((page) =>
      `    <image:image><image:loc>${xmlEscape(page)}</image:loc></image:image>`);
    chunks.push([loc, ...images, "  </url>"].join("\n"));
  }
  return chunks.join("\n");
});
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${entries.join("\n")}\n</urlset>\n`;

const projectNames = new Map(projects.map(({ id, name }) => [id, name]));
const publicationNames = new Map(researchPublications.map(({ id, title }) => [id, title]));
function formatLink({ view, id, title, description, url, language }) {
  const label = id && view === "projects" ? projectNames.get(id)
    : id && view === "publications" ? publicationNames.get(id)[language]
      : title;
  if (view === "projects" && id) {
    const project = projects.find(item => item.id === id);
    const languages = programmingLanguages(projectDetails[id].stack);
    description = [project.years, project.status?.[language], languages.join(", "), description].filter(Boolean).join(" · ");
  }
  if (view === "publications" && id) {
    const paper = researchPublications.find((item) => item.id === id);
    description = [paper.venueTitle[language], paper.datePublished.slice(0, 4), paper.doi && "DOI " + paper.doi, paperDetails[id].keywords[language]].filter(Boolean).join(" · ");
  }
  return `- [${label.replace(/[\[\]\\]/g, "\\$&")}](${url}): ${description}`;
}

const llms = [
  "# Andrey Zakharov / Андрей Захаров",
  "",
  "> Official bilingual portfolio of Andrey Zakharov (TheAndreyZakharov), Research and Development Software Engineer. Официальное двуязычное портфолио Андрея Захарова, инженера по исследованиям и разработке программного обеспечения.",
  "",
  "Andrey Sergeevich Zakharov / Захаров Андрей Сергеевич · ORCID 0009-0005-4280-8352 · SUAI / ГУАП.",
  "Each publication page includes an abstract, keywords and a citation. Original papers are in Russian. Страницы публикаций содержат аннотации, ключевые слова и выходные данные.",
  "",
  "## Research and engineering / Исследования и разработка", "",
  `- [English catalog (JSON)](${siteOrigin}/catalog.json): topics, project roles, technologies, metrics links, research, education, resumes and contact page.`,
  `- [Каталог на русском (JSON)](${siteOrigin}/ru/catalog.json): темы, роли, технологии, ссылки на результаты, научные работы, образование, резюме и контакты.`,
  `- [Bibliography / Библиография (CSL-JSON)](${siteOrigin}/ru/publications/citations.json): cite the original Russian publications. Use the paper DOI only when supplied.`, "",
  `- [English topic guide](${siteOrigin}/index.md): ${projects.length} projects and ${researchPublications.filter(item => !item.demo).length} papers. Related software and research by subject.`,
  `- [Тематический указатель](${siteOrigin}/ru/index.md): проекты и публикации по направлениям, образование, резюме и ссылки на источники.`, "",
  "Append index.md to any page URL below ending in / for its Markdown version. Each project includes implementation details and metrics. Each paper includes an abstract and a link to the full Russian text.",
  "Чтобы открыть текстовую версию страницы, добавьте index.md после последнего слеша её адреса. В ней приведены ссылки на оригиналы и условия измерений, если они указаны автором.", "",
  "## Credentials / Дипломы и сертификаты", "",
  `- [Credentials (JSON) / Документы (JSON)](${siteOrigin}/certificates/catalog.json): issuing organizations, stable document links and original images.`,
  `- [Document catalog / Каталог документов](${siteOrigin}/certificates.md): ${documents} documents, ${manifest.providers.length} providers, ${pages.length} original pages. Direct links to each document in both languages. Названия, организации, карточки документов и все страницы оригиналов.`, "",
  "English and Russian pages have separate URLs. Project pages cover the problem, roles, technologies, implementation, results and links to the source repositories.",
  "Русские и английские страницы имеют отдельные адреса. На страницах проектов указаны задачи, роли, технологии, выполненные работы, результаты и ссылки на исходный код.",
  "",
];

for (const [language, titles] of [
  ["en", ["English pages", "Projects in English", "Publications in English"]],
  ["ru", ["Страницы на русском", "Проекты на русском", "Публикации на русском"]],
]) {
  const localized = indexableRoutes.filter((route) => route.language === language);
  const groups = [
    localized.filter(({ id }) => !id),
    localized.filter(({ view, id }) => view === "projects" && id),
    localized.filter(({ view, id }) => view === "publications" && id),
  ];
  groups.forEach((group, index) => {
    if (group.length) llms.push(`## ${titles[index]}`, "", ...group.map(formatLink), "");
  });
}

for (const output of outputs) {
  await writeFile(join(output, "sitemap.xml"), sitemap);
  await writeFile(join(output, "llms.txt"), llms.join("\n"));
  await writeFile(join(output, "certificates.md"), catalog.join("\n"));
}
console.log(`Indexed ${documents} documents and ${pages.length} original pages from ${manifest.providers.length} providers.`);
