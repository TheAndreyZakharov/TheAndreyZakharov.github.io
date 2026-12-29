// Static discovery files. Neither the full project data nor the archive is added
// to the browser's initial bundle to produce these indexes.
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { siteOrigin, pathFor, issueNumbers, paperPdfPath, pageMeta } from "../src/seo.js";
import { educationHistory, links } from "../src/profile.js";
import projects, { projectRepositories } from "../src/projects.js";
import projectDetails from "../src/projectDetails.js";
import publications from "../src/publications.js";
import paperDetails from "../src/publicationDetails.json" with { type: "json" };
import resumes from "../src/resumes.js";
import certificateId from "../src/certificateId.js";
import { topics } from "./page-markdown.mjs";

const papers = publications.filter(p => !p.demo);
const save = (dir, file, data) => writeFile(join(dir, file), JSON.stringify(data, null, 2) + "\n");

// Cite the original publication. Keep partial dates at their actual precision
// and never substitute the issue DOI for the article DOI.
function citation(paper) {
  const [family, ...given] = paper.author.ru.split(" ");
  return {
    id: paper.id,
    type: paper.proceedings ? "paper-conference" : "article-journal",
    title: paper.title.ru,
    author: [{ family, given: given.join(" ") }],
    issued: { "date-parts": [paper.datePublished.split("-").map(Number)] },
    language: "ru",
    "container-title": paper.venueTitle.ru,
    "event-title": paper.conference?.ru,
    publisher: paper.publisher.ru,
    "publisher-place": paper.place?.ru,
    ...issueNumbers(paper),
    page: paper.pages,
    "number-of-pages": paper.extent,
    DOI: paper.doi,
    ISSN: paper.issn || paper.eissn,
    ISBN: paper.volumeIsbn || paper.electronicIsbn || paper.setIsbn,
    URL: siteOrigin + pathFor("publications", "ru", paper.id),
    abstract: paperDetails[paper.id].abstract.ru,
    keyword: paperDetails[paper.id].keywords.ru,
  };
}

function catalog(language, archive) {
  const url = (view, id) => siteOrigin + pathFor(view, language, id);
  const author = links.find(profile => profile.name === "ORCID");
  return {
    language,
    profile: { url: url("home"), name: language === "ru" ? "Захаров Андрей Сергеевич" : "Andrey Sergeevich Zakharov",
      orcid: author.url, contact: url("socials"), summary: pageMeta("home", language).description },
    topics: topics.map(([ru, en, software, research]) => ({
      name: language === "ru" ? ru : en, projects: software, publications: research,
    })),
    projects: projects.map(project => {
      const { id } = project;
      const source = url("projects", id);
      const refs = projectRepositories[id];
      return {
        id, name: project.name, expandedName: project.expandedName, years: project.years, status: project.status?.[language],
        description: pageMeta("projects", language, id).description,
        roles: project.roles[language], stack: projectDetails[id].stack,
        url: source, markdown: source + "index.md", implementation: source + "#implementation",
        results: projectDetails[id].metrics.map(([value, ru, en]) => ({
          value: typeof value === "string" ? value : value[language],
          context: language === "ru" ? ru : en,
        })),
        metrics: projectDetails[id].metrics?.length ? source + "#metrics" : undefined,
        links: Array.isArray(refs) ? refs.map(ref => ref.url) : refs ? [refs] : [],
      };
    }),
    publications: papers.map(paper => {
      const { id } = paper;
      const source = url("publications", id);
      const details = paperDetails[id];
      return {
        id, title: paper.title[language], originalTitle: paper.title.ru, type: paper.publicationType[language],
        author: paper.author[language], affiliation: paper.affiliation[language],
        venue: paper.venueTitle[language], conference: paper.conference?.[language], published: paper.datePublished,
        issue: paper.issue[language], issueDoi: paper.issueDoi, pages: paper.pages, pageCount: paper.extent,
        description: pageMeta("publications", language, id).description, keywords: details.keywords[language],
        doi: paper.doi, url: source, markdown: source + "index.md", abstract: source + "#abstract",
        citation: source + "#citation", pdf: siteOrigin + paperPdfPath(id), pdfLanguage: "ru",
        bibliography: siteOrigin + pathFor("publications", "ru", id) + "citations.json",
        program: details.program && siteOrigin + details.program,
      };
    }),
    bibliography: siteOrigin + "/ru/publications/citations.json",
    education: { url: url("education"), entries: educationHistory.map(entry => ({
      year: entry.year, title: entry.title[language], subject: entry.detail[language], institution: entry.institution[language],
      status: entry.status?.[language] ?? (language === "ru" ? "Завершено" : "Completed"),
    })) },
    resumes: resumes.map(resume => ({
      title: resume.title, url: url("resumes") + "#resume-" + resume.key,
      files: Object.fromEntries(Object.entries(resume.files).map(([lang, file]) => [lang, siteOrigin + "/resumes/" + encodeURIComponent(file)])),
    })),
    certificates: { url: url("certificates"), documents: archive.totalDocuments, providers: archive.providers.length,
      pages: archive.totalPages, catalog: siteOrigin + "/certificates/catalog.json" },
  };
}

export async function writeCatalogs(dist, archive) {
  const bibliography = papers.map(citation);
  await save(dist, "ru/publications/citations.json", bibliography);
  for (const item of bibliography) {
    await save(dist, pathFor("publications", "ru", item.id) + "citations.json", [item]);
  }
  for (const language of ["en", "ru"]) {
    await save(dist, pathFor("home", language) + "catalog.json", catalog(language, archive));
  }
  await save(dist, "certificates/catalog.json", archive.providers.map(provider => ({
    provider: provider.name,
    documents: provider.documents.map(doc => {
      const anchor = "#" + certificateId(provider.name, doc.title);
      return { title: doc.title, en: siteOrigin + "/certificates/" + anchor, ru: siteOrigin + "/ru/certificates/" + anchor,
        pages: doc.pages.map(file => siteOrigin + file) };
    }),
  })));
}
