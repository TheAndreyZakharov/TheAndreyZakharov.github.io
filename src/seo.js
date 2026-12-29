import paperDetails from "./publicationDetails.json" with { type: "json" };
import projects, { projectRepositories } from "./projects.js";
import galleries from "./projectGalleryData.json" with { type: "json" };
import projectSearchCopy from "./projectSearchCopy.js";
import publicationSearchCopy from "./publicationSearchCopy.js";
import researchPublications from "./publications.js";
import { educationHistory, emailAddress, links as profiles } from "./profile.js";
import resumes from "./resumes.js";
import { seo as enSeo } from "./locales/en.js";
import { seo as ruSeo } from "./locales/ru.js";

export const siteOrigin = "https://theandreyzakharov.com";
export const views = ["home", "socials", "projects", "resumes", "education", "certificates", "publications", "patents"];

const pageCopy = { en: enSeo, ru: ruSeo };
const paperCount = researchPublications.filter(item => !item.demo).length;
const authorName = { en: "Andrey Zakharov", ru: "Андрей Захаров" };
const jobTitle = {
  en: "Research and Development Software Engineer",
  ru: "Инженер по исследованиям и разработке программного обеспечения",
};

export function pathFor(view = "home", language = "en", detailId = null) {
  const prefix = language === "ru" ? "/ru" : "";
  return view === "home" ? `${prefix}/` : `${prefix}/${view}/${["projects", "publications"].includes(view) && detailId ? `${detailId}/` : ""}`;
}

export function routeFromPath(pathname) {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.at(-1) === "index.html") segments.pop();
  const language = segments[0] === "ru" ? "ru" : "en";
  const section = segments[language === "ru" ? 1 : 0];
  const view = section ?? "home";
  const candidate = segments[language === "ru" ? 2 : 1];
  const projectId = view === "projects" && projects.some((project) => project.id === candidate) ? candidate : null;
  const publicationId = view === "publications" && researchPublications.some((publication) => publication.id === candidate) ? candidate : null;
  const depth = segments.length - (language === "ru" ? 1 : 0);
  if (!views.includes(view) || depth !== (view === "home" ? 0 : projectId || publicationId ? 2 : 1)) {
    return { language, view: "notFound", projectId: null, publicationId: null };
  }
  return { language, view, projectId, publicationId };
}

export function pageMeta(view, language, detailId = null) {
  const project = view === "projects" && detailId ? projects.find((item) => item.id === detailId) : null;
  if (project) {
    const [title, description] = projectSearchCopy[project.id]?.[language] ?? [`${project.name} — ${authorName[language]}`, project.summary[language]];
    return { title, description, url: `${siteOrigin}${pathFor(view, language, detailId)}`, noindex: false };
  }
  const publication = view === "publications" && detailId ? researchPublications.find((item) => item.id === detailId) : null;
  if (publication) {
    const abstract = paperDetails[detailId]?.abstract[language];
    return {
      title: `${publication.title[language]} — ${authorName[language]}`,
      description: publicationSearchCopy[detailId]?.[language] ?? abstract?.split(/(?<=[.!?])\s/u)[0] ?? publication.title[language],
      url: `${siteOrigin}${pathFor(view, language, detailId)}`,
      noindex: Boolean(publication.demo),
    };
  }
  const [title, template] = pageCopy[language][view];
  const description = template.replace("{projects}", projects.length).replace("{papers}", paperCount);
  // The patents section is a placeholder until it has its own records.
  const noindex = view === "patents" || (view === "publications" && researchPublications.every((item) => item.demo));
  return { title, description, url: `${siteOrigin}${pathFor(view, language)}`, noindex };
}

export function siteRoutes() {
  const sections = views.map((view) => ({ view, id: null }));
  const projectPages = projects.map(({ id }) => ({ view: "projects", id }));
  const publicationPages = researchPublications.map(({ id }) => ({ view: "publications", id }));
  return ["en", "ru"].flatMap((language) =>
    [...sections, ...projectPages, ...publicationPages].map(({ view, id }) => ({
      language, view, id, path: pathFor(view, language, id), ...pageMeta(view, language, id),
    }))
  );
}

const personIdentity = {
  "@type": "Person",
  "@id": `${siteOrigin}/#person`,
  url: `${siteOrigin}/`,
  identifier: { "@type": "PropertyValue", propertyID: "ORCID", value: profiles.find(item => item.name === "ORCID").handle },
  sameAs: profiles.filter(({ name }) => ["GitHub", "GitLab", "GitVerse", "LinkedIn", "ORCID", "Hugging Face"].includes(name)).map(({ url }) => url),
};

function itemList(id, items) {
  return {
    "@type": "ItemList", "@id": id, numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem", position: index + 1, ...item,
    })),
  };
}

export function programmingLanguages(stack = []) {
  // Match language tags with optional versions, excluding tools such as SwiftUI and Java HTTP Client.
  return [...new Set(stack.flatMap((tag) => {
    const name = tag.match(/^(C\+\+|C|Objective-C|Go|Java|JavaScript|TypeScript|Python|PHP|Swift|Rust|Bash|SQL|PL\/pgSQL|MATLAB|Prolog|Lisp|Assembly|QML)(?: ?[0-9.]+\+?| \(ARC\))?$/)?.[1];
    return name ? [name] : [];
  }))];
}

export function issueNumbers(paper) {
  return {
    issue: paper.issue.ru.match(/№\s*([^,]+)/)?.[1],
    volume: paper.issue.ru.match(/т\. (\d+)/)?.[1],
  };
}

// Keep issue identifiers separate from the identifiers of individual papers.
function publicationContainer(paper, language) {
  const { issue, volume } = issueNumbers(paper);
  const name = paper.venueTitle[language];
  const issn = [paper.issn, paper.eissn].filter(Boolean);
  const journal = {
    "@type": "Periodical", name,
    issn: issn.length ? issn : undefined,
    identifier: paper.issnL ? { "@type": "PropertyValue", propertyID: "ISSN-L", value: paper.issnL } : undefined,
  };
  const edition = {
    name: paper.issue[language],
    identifier: paper.issueDoi,
    sameAs: paper.issueDoi ? "https://doi.org/" + paper.issueDoi : undefined,
  };
  if (paper.proceedings) {
    const isbn = [paper.volumeIsbn, paper.electronicIsbn].filter(Boolean);
    return {
      "@type": "Book", ...edition, name, alternateName: edition.name,
      isbn: isbn.length ? isbn : undefined,
      isPartOf: paper.setIsbn ? { "@type": "Book", name, isbn: paper.setIsbn } : issn.length ? journal : undefined,
    };
  }
  return {
    "@type": "PublicationIssue", ...edition, issueNumber: issue,
    isPartOf: volume ? { "@type": "PublicationVolume", volumeNumber: volume, isPartOf: journal } : journal,
  };
}

export function structuredData(view, language, detailId = null, stack) {
  const meta = pageMeta(view, language, detailId);
  const project = view === "projects" && detailId ? projects.find((item) => item.id === detailId) : null;
  const publication = view === "publications" && detailId ? researchPublications.find((item) => item.id === detailId) : null;
  const person = {
    ...personIdentity,
    name: authorName[language],
    givenName: language === "ru" ? "Андрей" : "Andrey",
    familyName: language === "ru" ? "Захаров" : "Zakharov",
    additionalName: language === "ru" ? "Сергеевич" : "Sergeevich",
    alternateName: [authorName[language === "ru" ? "en" : "ru"], "TheAndreyZakharov", "Andrey Sergeevich Zakharov", "Захаров Андрей Сергеевич"],
    alumniOf: { "@type": "CollegeOrUniversity", name: "Saint Petersburg State University of Aerospace Instrumentation", alternateName: ["SUAI", "ГУАП", "Санкт-Петербургский государственный университет аэрокосмического приборостроения"] },
    jobTitle: jobTitle[language],
    description: pageMeta("home", language).description,
    ...(view === "socials" && { email: emailAddress }),
    ...(publication && { affiliation: { "@type": "CollegeOrUniversity", name: publication.affiliation[language] } }),
    knowsAbout: language === "ru"
      ? ["Программная инженерия", "Бэкенд-разработка", "Настольные приложения", "Машинное обучение", "Анализ данных", "Искусственный интеллект", "Прикладные исследования", "Геоинформационные системы"]
      : ["Software engineering", "Backend development", "Desktop applications", "Machine learning", "Data analysis", "Artificial intelligence", "Applied research", "Geographic information systems"],
  };
  const reference = (id) => ({ "@id": id });
  const website = {
    "@type": "WebSite", "@id": `${siteOrigin}/#website`, name: authorName.en,
    alternateName: authorName.ru, url: `${siteOrigin}/`, inLanguage: ["en", "ru"],
    publisher: reference(person["@id"]),
  };
  const page = {
    "@type": view === "home" ? "ProfilePage" : view === "socials" ? "ContactPage" : project || publication || meta.noindex ? "WebPage" : "CollectionPage",
    "@id": `${meta.url}#webpage`, url: meta.url, name: meta.title, description: meta.description,
    inLanguage: language, isPartOf: reference(website["@id"]),
    ...(view === "home" || view === "socials" ? { mainEntity: reference(person["@id"]) } : { about: reference(person["@id"]) }),
  };
  const graph = [website, person, page];
  if (view === "home") {
    page.hasPart = views.filter(key => key !== "home" && !pageMeta(key, language).noindex)
      .map(key => reference(siteOrigin + pathFor(key, language) + "#webpage"));
  }
  if (view !== "home" && !meta.noindex) {
    const section = pageMeta(view, language);
    const sectionName = pageCopy[language][view][0].split(" — ")[0];
    const breadcrumbs = [
      { name: authorName[language], item: `${siteOrigin}${pathFor("home", language)}` },
      { name: sectionName, item: section.url },
    ];
    if (project || publication) breadcrumbs.push({ name: project?.name ?? publication.title[language], item: meta.url });
    const id = `${meta.url}#breadcrumbs`;
    const trail = itemList(id, breadcrumbs);
    graph.push({ "@type": "BreadcrumbList", "@id": id, itemListElement: trail.itemListElement });
    page.breadcrumb = reference(id);
  }
  if (view === "education") {
    person.hasCredential = educationHistory.filter(entry => entry.progress === "complete").map(entry => ({
      "@type": "EducationalOccupationalCredential", name: entry.detail[language],
      credentialCategory: entry.title[language],
    }));
    const id = `${meta.url}#education`;
    graph.push(itemList(id, educationHistory.map((entry) => ({
      name: [entry.year, entry.title[language], entry.status?.[language]].filter(Boolean).join(" · "),
      description: [entry.detail[language], entry.institution[language]].join(" · "),
    }))));
    page.mainEntity = reference(id);
  }
  if (project) {
    const links = projectRepositories[project.id];
    const repositories = (Array.isArray(links) ? links.map(({ url }) => url) : [links]).filter((url) => url?.startsWith("https://github.com/"));
    const hasSoftware = project.id !== "suai-coursework" && repositories.length > 0;
    const id = siteOrigin + pathFor(view, "en", detailId) + "#project";
    const preview = galleries[project.id]?.first;
    const images = preview?.kind === "collage" ? preview.media.slice(0, 1) : preview?.media;
    graph.push({
      "@type": hasSoftware ? "SoftwareSourceCode" : "CreativeWork", "@id": id,
      creditText: [authorName[language], project.years, project.roles[language].join(", ")].join(" · "),
      image: images?.map(file => siteOrigin + "/project-media/" + project.id + "/" + (Array.isArray(file) ? file[1] : file)),
      keywords: stack, creativeWorkStatus: project.status?.[language],
      programmingLanguage: hasSoftware ? programmingLanguages(stack) : undefined,
      name: project.name, alternateName: project.expandedName, description: project.summary[language],
      url: meta.url, creator: reference(person["@id"]), mainEntityOfPage: reference(page["@id"]),
      ...(hasSoftware ? { codeRepository: repositories } : { sameAs: repositories }),
    });
    page.mainEntity = reference(id);
  } else if (view === "projects") {
    const id = `${meta.url}#projects`;
    graph.push(itemList(id, projects.map(project => ({
      item: { "@id": siteOrigin + pathFor(view, "en", project.id) + "#project",
        "@type": project.id === "suai-coursework" ? "CreativeWork" : "SoftwareSourceCode",
        name: project.name, url: siteOrigin + pathFor(view, language, project.id), creator: reference(person["@id"]) },
    }))));
    page.mainEntity = reference(id);
  } else if (view === "resumes") {
    const id = `${meta.url}#resumes`;
    graph.push(itemList(id, resumes.flatMap(({ title, files }) =>
      Object.entries(files).map(([inLanguage, filename]) => ({
        item: {
          "@type": "DigitalDocument", name: title, url: `${siteOrigin}/resumes/${encodeURIComponent(filename)}`,
          inLanguage, encodingFormat: "application/pdf", author: reference(person["@id"]),
        },
      }))
    )));
    page.mainEntity = reference(id);
  }
  if (publication && !publication.demo) {
    const id = siteOrigin + pathFor(view, "ru", detailId) + "#article";
    graph.push({
      "@type": "ScholarlyArticle", "@id": id, url: meta.url,
      name: publication.title.ru, headline: publication.title[language], mainEntityOfPage: reference(page["@id"]),
      description: meta.description,
      keywords: paperDetails[detailId].keywords[language],
      abstract: { "@value": paperDetails[detailId].abstract[language], "@language": language },
      encoding: { "@type": "MediaObject", contentUrl: paperPdf(detailId), encodingFormat: "application/pdf", inLanguage: "ru" },
      publisher: { "@type": "Organization", name: publication.publisher[language] },
      genre: publication.publicationType[language],
      alternateName: publication.title.en,
      inLanguage: "ru", author: reference(person["@id"]),
      datePublished: publication.datePublished,
      pagination: publication.pages ?? (publication.extent ? publication.extent + (language === "ru" ? " с." : " pp.") : undefined),
      pageStart: publication.pages?.split("–")[0], pageEnd: publication.pages?.split("–")[1],
      articleSection: publication.section?.[language],
      identifier: publication.doi,
      sameAs: publication.doi ? `https://doi.org/${publication.doi}` : undefined,
      isPartOf: publicationContainer(publication, language),
    });
    page.mainEntity = reference(id);
  } else if (view === "publications" && !meta.noindex) {
    const id = `${meta.url}#publications`;
    const papers = researchPublications.filter(p => !p.demo).sort((a, b) => b.datePublished.localeCompare(a.datePublished));
    graph.push(itemList(id, papers.map(paper => ({
      item: { "@id": siteOrigin + pathFor(view, "ru", paper.id) + "#article", "@type": "ScholarlyArticle",
        name: paper.title[language], url: siteOrigin + pathFor(view, language, paper.id),
        datePublished: paper.datePublished, author: reference(person["@id"]), inLanguage: "ru" },
    }))));
    page.mainEntity = reference(id);
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

// Scholar expects the full text in the same directory as the original-language abstract.
export function paperPdfPath(id) {
  return pathFor("publications", "ru", id) + "article.pdf";
}

function paperPdf(id) {
  return siteOrigin + paperPdfPath(id);
}

function citationTags(id) {
  const paper = researchPublications.find((item) => item.id === id);
  if (!paper || paper.demo) return [];
  const [firstpage, lastpage] = paper.pages?.split("–") ?? [];
  const fields = {
    title: paper.title.ru, author: paper.author.ru, author_institution: paper.affiliation.ru,
    publication_date: paper.datePublished.replaceAll("-", "/"), language: "ru",
    journal_title: paper.proceedings ? undefined : paper.venue,
    conference_title: paper.conference?.ru,
    ...issueNumbers(paper),
    publisher: paper.publisher.ru,
    abstract_html_url: siteOrigin + pathFor("publications", "ru", id),
    issn: paper.issn || paper.eissn, isbn: paper.volumeIsbn || paper.electronicIsbn || paper.setIsbn,
    firstpage, lastpage, doi: paper.doi, pdf_url: paperPdf(id),
  };
  return Object.entries(fields).filter(([, value]) => value).map(([key, value]) =>
    `<meta data-seo name="citation_${key}" content="${escapeHtml(value)}" />`);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

export function headMarkup(view, language, detailId = null, stack) {
  if (view === "notFound") {
    const title = language === "ru" ? "Страница не найдена" : "Page not found";
    return `<title data-seo>404 · ${title} — ${authorName[language]}</title>
    <meta data-seo name="robots" content="noindex, follow" />`;
  }
  const meta = pageMeta(view, language, detailId);
  const other = language === "ru" ? "en" : "ru";
  const image = `${siteOrigin}/social-preview.png`;
  const paper = view === "publications" && detailId && !meta.noindex
    ? researchPublications.find(item => item.id === detailId) : null;
  const catalog = siteOrigin + pathFor("home", language) + "catalog.json";
  const json = JSON.stringify(structuredData(view, language, detailId, stack)).replace(/</g, "\\u003c");
  return [
    ...(view === "publications" && detailId && language === "ru" ? citationTags(detailId) : []),
    `<title data-seo>${escapeHtml(meta.title)}</title>`,
    `<meta data-seo name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta data-seo name="author" content="${authorName[language]}" />`,
    `<meta data-seo name="robots" content="${meta.noindex ? "noindex, follow" : "index, follow, max-snippet:-1, max-image-preview:large"}" />`,
    `<link data-seo rel="canonical" href="${meta.url}" />`,
    `<link data-seo rel="alternate" hreflang="${language}" href="${meta.url}" />`,
    `<link data-seo rel="alternate" hreflang="${other}" href="${siteOrigin}${pathFor(view, other, detailId)}" />`,
    `<link data-seo rel="alternate" hreflang="x-default" href="${siteOrigin}${pathFor(view, "en", detailId)}" />`,
    ...(!meta.noindex ? [`<link data-seo rel="alternate" type="text/markdown" href="${meta.url}index.md" />`] : []),
    ...(!meta.noindex ? [`<link data-seo rel="describedby" type="application/json" href="${catalog}" />`] : []),
    ...(paper ? [
      `<link data-seo rel="alternate" type="application/pdf" href="${paperPdf(detailId)}" />`,
      `<link data-seo rel="cite-as" href="${escapeHtml(paper.doi ? "https://doi.org/" + paper.doi : siteOrigin + pathFor(view, "ru", detailId))}" />`,
      `<meta data-seo property="article:author" content="${siteOrigin}${pathFor("home", language)}" />`,
      ...(paper.datePublished.length === 10 ? [`<meta data-seo property="article:published_time" content="${paper.datePublished}" />`] : []),
      ...paperDetails[detailId].keywords[language].split(/[,;]\s*/).filter(Boolean).map(word =>
        `<meta data-seo property="article:tag" content="${escapeHtml(word)}" />`),
    ] : []),
    ...(view === "certificates" ? [
      `<link data-seo rel="describedby" type="application/json" href="${siteOrigin}/certificates/catalog.json" />`,
    ] : []),
    ...(view === "publications" && !meta.noindex ? [
      `<link data-seo rel="describedby" type="application/vnd.citationstyles.csl+json" href="${siteOrigin}${pathFor(view, "ru", detailId)}citations.json" />`,
    ] : []),
    `<link data-seo rel="describedby" type="text/plain" href="/llms.txt" />`,
    `<meta data-seo property="og:type" content="${view === "home" ? "profile" : view === "publications" && detailId && !meta.noindex ? "article" : "website"}" />`,
    `<meta data-seo property="og:site_name" content="Andrey Zakharov" />`,
    `<meta data-seo property="og:locale" content="${language === "ru" ? "ru_RU" : "en_US"}" />`,
    `<meta data-seo property="og:locale:alternate" content="${language === "ru" ? "en_US" : "ru_RU"}" />`,
    `<meta data-seo property="og:url" content="${meta.url}" />`,
    `<meta data-seo property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta data-seo property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta data-seo property="og:image" content="${image}" />`,
    `<meta data-seo property="og:image:type" content="image/png" />`,
    `<meta data-seo property="og:image:width" content="1200" />`,
    `<meta data-seo property="og:image:height" content="630" />`,
    `<meta data-seo property="og:image:alt" content="Andrey Zakharov" />`,
    `<meta data-seo name="twitter:card" content="summary_large_image" />`,
    `<meta data-seo name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta data-seo name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    `<meta data-seo name="twitter:image" content="${image}" />`,
    `<meta data-seo name="twitter:image:alt" content="Andrey Zakharov" />`,
    `<script data-seo type="application/ld+json">${json}</script>`,
  ].join("\n    ");
}
