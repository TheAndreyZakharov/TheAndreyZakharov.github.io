import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pageMarkdown } from "./page-markdown.mjs";
import { writeCatalogs } from "./catalogs.mjs";
import archive from "../src/certificates.json" with { type: "json" };
import React from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";
import { headMarkup, siteRoutes } from "../src/seo.js";

const dist = new URL("../dist/", import.meta.url).pathname;
const template = await readFile(join(dist, "index.html"), "utf8");
// Only GitHub Pages serves this fallback. Keep it outside the indexable routes.
const routes = [...siteRoutes(), { view: "notFound", language: "en", path: "/" }];
const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom", logLevel: "error" });

try {
  const { default: App } = await vite.ssrLoadModule("/src/App.jsx");
  const { default: CertificatesView } = await vite.ssrLoadModule("/src/CertificatesView.jsx");
  const { default: projectDetails } = await vite.ssrLoadModule("/src/projectDetails.js");
  for (const route of routes) {
    const { view, language, id, path } = route;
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
    const destination = join(dist, path, view === "notFound" ? "404.html" : "index.html");
    await mkdir(join(dist, path), { recursive: true });
    await writeFile(destination, page);
    if (route.noindex === false) await writeFile(join(dist, path, "index.md"), pageMarkdown(route, archive));
    if (view === "publications" && id && language === "ru") {
      await copyFile(join(dist, "publications", id + ".pdf"), join(dist, path, "article.pdf"));
    }
  }
  await writeCatalogs(dist, archive);
} finally {
  await vite.close();
}
