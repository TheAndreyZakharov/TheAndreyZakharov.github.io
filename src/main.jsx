import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App.jsx";
import { pathFor, routeFromPath } from "./seo.js";

// Old bookmarked section URLs still open the matching clean URL.
const legacySection = {
  "#socials": "socials",
  "#projects": "projects",
  "#resumes": "resumes",
  "#education": "education",
  "#certificates": "certificates",
  "#publications": "publications",
  "#research": "publications",
  "#patents": "patents",
};
const hash = window.location.hash;
const section = legacySection[hash] ?? (hash.startsWith("#certificate-provider-") ? "certificates" : null);
// Pages serves the same 404.html at every missing URL, including nested paths.
const fallback = Boolean(document.querySelector(".not-found-page"));
if (section && !fallback) {
  const { language } = routeFromPath(window.location.pathname);
  window.history.replaceState(window.history.state, "", pathFor(section, language));
}

const root = document.getElementById("root");
const route = routeFromPath(window.location.pathname);
if (fallback) {
  route.view = "notFound";
  route.projectId = null;
  route.publicationId = null;
}
const initialCertificatesView = route.view === "certificates"
  ? (await import("./CertificatesView.jsx")).default
  : null;
const initialProjectDetails = route.projectId
  ? (await import("./projectDetails.js")).default
  : null;
const app = <StrictMode><App initialView={route.view} initialLanguage={route.language} initialProjectId={route.projectId} initialPublicationId={route.publicationId} initialCertificatesView={initialCertificatesView} initialProjectDetails={initialProjectDetails} /></StrictMode>;
// The static fallback is English. Render Russian directly rather than hydrating mismatched text.
if (root.hasChildNodes() && !section && !(fallback && route.language === "ru")) hydrateRoot(root, app);
else createRoot(root).render(app);
