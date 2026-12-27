import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import React from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";
import paperDetails from "../src/publicationDetails.json" with { type: "json" };
import projects from "../src/projects.js";
import researchPublications from "../src/publications.js";
import { headMarkup, siteRoutes } from "../src/seo.js";

const dist = new URL("../dist/", import.meta.url).pathname;
const template = await readFile(join(dist, "index.html"), "utf8");
const routes = siteRoutes();
const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom", logLevel: "error" });

try {
  const { default: App } = await vite.ssrLoadModule("/src/App.jsx");
  const { default: CertificatesView } = await vite.ssrLoadModule("/src/CertificatesView.jsx");
  const { default: projectDetails } = await vite.ssrLoadModule("/src/projectDetails.js");
  for (const { view, language, id, path } of routes) {
    const html = renderToString(React.createElement(App, {
      initialView: view, initialLanguage: language,
      initialProjectId: view === "projects" ? id : null,
      initialPublicationId: view === "publications" ? id : null,
      initialCertificatesView: view === "certificates" ? CertificatesView : null,
      initialProjectDetails: view === "projects" && id ? projectDetails : null,
    }));
    const page = template
      .replace('<html lang="en">', `<html lang="${language}">`)
      .replace(/<!-- SEO_HEAD_START -->[\s\S]*?<!-- SEO_HEAD_END -->/, () => headMarkup(view, language, id, projectDetails[id]?.stack))
      .replace('<div id="root"></div>', () => `<div id="root">${html}</div>`);
    const destination = join(dist, path, "index.html");
    await mkdir(join(dist, path), { recursive: true });
    await writeFile(destination, page);
    if (view === "publications" && id && language === "ru") {
      await copyFile(join(dist, "publications", id + ".pdf"), join(dist, path, "article.pdf"));
    }
  }
} finally {
  await vite.close();
}

const xmlEscape = (value) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const indexableRoutes = routes.filter(({ noindex }) => !noindex);
const entries = indexableRoutes.map(({ url }) => `  <url><loc>${xmlEscape(url)}</loc></url>`);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`;

const projectNames = new Map(projects.map(({ id, name }) => [id, name]));
const publicationNames = new Map(researchPublications.map(({ id, title }) => [id, title]));
function formatLink({ view, id, title, description, url, language }) {
  const label = id && view === "projects" ? projectNames.get(id)
    : id && view === "publications" ? publicationNames.get(id)[language]
      : title;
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

for (const [filename, contents] of [["sitemap.xml", sitemap], ["llms.txt", llms.join("\n")]]) {
  await writeFile(join(dist, filename), contents);
  await writeFile(new URL(`../public/${filename}`, import.meta.url), contents);
}
