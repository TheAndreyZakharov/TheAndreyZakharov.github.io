import { projectMedia } from "./project-media.mjs";
import certificateId from "../src/certificateId.js";
import { pathFor, siteOrigin, programmingLanguages, paperPdfPath } from "../src/seo.js";
import projects, { projectRepositories } from "../src/projects.js";
import projectDetails from "../src/projectDetails.js";
import publications from "../src/publications.js";
import publicationFields from "../src/publicationFields.js";
import details from "../src/publicationDetails.json" with { type: "json" };
import { links, educationHistory, emailAddress } from "../src/profile.js";
import resumes from "../src/resumes.js";
import en from "../src/locales/en.js";
import ru from "../src/locales/ru.js";

const papers = publications.filter(p => !p.demo);
const conferencePapers = papers.filter(p => p.conference);
const conferenceCount = new Set(conferencePapers.map(p => p.eventName)).size;
const escape = value => String(value).replace(/([\\[\]`*_<>])/g, "\\$1");
const link = (label, url) => `[${escape(label)}](${url})`;
const bullet = (label, value) => `- **${label}** · ${value}`;

// Curated subject links do not imply that a paper evaluated the linked software.
export const topics = [
  ["ИИ в подборе персонала и управлении командами", "AI in recruitment and team management",
    ["prism-ai", "compass-ai", "frappe-hr-forge"],
    ["2026-generative-ai-in-recruitment-changing-practices-of", "2026-managing-young-professionals-in-multigenerational-teams-adaptation", "2026-integrating-ai-tools-into-management-processes-opportunities"]],
  ["Синтетические данные и машинное обучение", "Synthetic data and machine learning",
    ["prism-ai", "compass-ai", "raas"], ["2026-synthetic-data-in-digital-technologies-generation-methods"]],
  ["Геоданные, транспорт и моделирование", "Geospatial data, transport and simulation",
    ["cartopia", "urbanflow-ai", "raas"], ["2026-game-worlds-as-a-tool-for-visualising", "2026-fully-autonomous-transport-and-road-infrastructure-designed"]],
  ["Языковые модели, ИИ-агенты и чат-боты", "Language models, AI agents and chatbots",
    ["ai-companion", "botyan", "promptrunner"], ["2026-memory-management-for-large-language-model-agents", "2026-comparing-local-and-cloud-based-ai-models", "2026-how-ai-agents-transform-the-software-development"]],
  ["Звук, видео и периферия для macOS", "Audio, video and peripherals for macOS",
    ["screen-motion-lab", "spatial-noise-isolation", "mac-peripheral-hub", "streamdock-fifine-d6pro-macos-plugins", "touchpad", "webcamera", "face-swap-studio"], []],
  ["Программная инженерия и открытый исходный код", "Software engineering and open source",
    ["portfolio", "github-profile", "arcade-games"], ["2026-open-source-software-as-the-infrastructure-of", "2026-technical-debt-in-software-systems-causes-consequences", "2026-monolithic-and-microservice-architectures-use-cases-benefits"]],
  ["Генеративный ИИ и производительность разработки", "Generative AI and software development productivity",
    ["promptrunner"], ["2026-generative-ai-and-the-industrial-revolutions-comparing", "2026-making-software-development-more-accessible-with-generative", "2026-accelerating-software-development-with-generative-ai-benefits", "2026-how-ai-agents-transform-the-software-development"]],
  ["Цифровая экономика России и внедрение технологий в организациях", "Russia’s digital economy and technology adoption in organisations",
    [], ["2026-russia-s-digital-economy-in-2017-2024", "2026-trends-in-the-use-of-digital-technologies", "2026-cloud-service-adoption-in-the-russian-economy", "2026-ai-adoption-and-applications-in-russian-organisations", "2026-digitalisation-of-organisations-and-innovation-activity-in"]],
  ["Интернет, электронные госуслуги и цифровые навыки", "Internet use, digital public services and digital skills",
    [], ["2026-digital-technology-use-in-russia-trends-and", "2026-changing-patterns-of-internet-use-in-russia", "2026-electronic-public-services-in-russia-usage-trends", "2026-digital-and-ai-literacy-requirements-for-using"]],
  ["Персональные компьютеры и облачные вычисления", "Personal computers and cloud computing",
    [], ["2026-a-hybrid-personal-computing-model-interaction-between", "2026-changing-models-of-personal-computer-ownership-drivers", "2026-comparing-local-and-cloud-based-ai-models"]],
  ["Вычислительные архитектуры и инфраструктура", "Computing architectures and infrastructure",
    [], ["2026-chiplet-architecture-as-a-direction-for-modern", "2026-orbital-data-centres-technical-feasibility-advantages-limitations", "2026-biological-computing-using-cultured-neural-networks-learning"]],
  ["Умственный труд и принятие решений", "Knowledge work and decision-making",
    [], ["2026-sleep-physical-activity-and-nutrition-as-factors", "2026-voluntary-solitude-and-individual-productivity-opportunities-and", "2026-management-decisions-under-uncertainty-the-role-of"]],
  ["Рынок труда и профессиональное развитие", "Labour markets and professional development",
    ["prism-ai"], ["2026-career-stability-and-the-risk-of-skills", "2026-declining-entry-level-opportunities-and-workforce-renewal", "2026-managing-young-professionals-in-multigenerational-teams-adaptation", "2026-lifelong-learning-as-a-prerequisite-for-professional"]],
  ["Научная работа, критическое и системное мышление", "Research, critical thinking and systems thinking",
    ["suai-coursework"], ["2026-balancing-specialisation-and-interdisciplinary-training-amid-technological", "2026-foundational-knowledge-as-the-basis-for-critical", "2026-the-role-of-exact-and-natural-sciences", "2026-research-as-a-foundation-for-professional-development"]],
  ["Образование и подготовка ИТ-специалистов", "Education and IT skills development",
    ["suai-coursework", "it-interview", "certificates"], ["2026-the-impact-of-generative-ai-on-learning", "2026-changes-in-knowledge-assessment-in-the-age", "2026-lifelong-learning-as-a-prerequisite-for-professional"]],
];

// Text alternatives are built from the same records as the HTML, never fetched by the UI.
export function pageMarkdown(route, archive) {
  const { language, view, id, url, title } = route;
  const text = language === "ru" ? ru : en;
  const t = (ru, en) => language === "ru" ? ru : en;
  const local = value => typeof value === "string" ? value : value[language];
  const author = t("Захаров Андрей Сергеевич", "Andrey Sergeevich Zakharov");
  const page = (section, slug) => siteOrigin + pathFor(section, language, slug);
  const lines = [`# ${escape(title)}`, "", link(t("Страница на сайте", "Source page"), url),
    "", link(author, page("home")) + " · " + link("ORCID", links.find(item => item.name === "ORCID").url)];
  const heading = label => lines.push("", "## " + label, "");
  const stats = [
    [text.projectsTitle, projects.length, "projects"],
    [text.publicationsTitle, papers.length, "publications"],
    [text.certificatePageTitle, archive.totalDocuments, "certificates"],
    [text.resumePageTitle, resumes.length, "resumes"],
  ];
  if (view === "home") {
    lines.push("", text.professionalSummary, "");
    lines.push(link(t("Каталог работ и источников (JSON)", "Work and source catalog (JSON)"), url + "catalog.json"), "");
    for (const [label, count, section] of stats) lines.push(`- ${link(label, page(section) + "index.md")} · ${count}`);
    for (const section of ["education", "socials"]) lines.push("- " + link(text[section === "socials" ? "socialsPageTitle" : section], page(section) + "index.md"));
    for (const { lead, body, technical } of text.professionalSummaryMore) {
      heading(lead);
      lines.push(body);
      if (technical) lines.push("", technical);
    }
  } else if (view === "socials") {
    heading(text.socialsPageTitle);
    lines.push("- " + link(emailAddress, "mailto:" + emailAddress));
    for (const item of links) lines.push("- " + link(local(item.name), item.url));
  } else if (view === "education") {
    for (const item of educationHistory) {
      heading([item.year, local(item.title), item.status ? local(item.status) : t("Завершено", "Completed")].join(" · "));
      lines.push(local(item.detail), "", local(item.institution));
    }
  } else if (view === "resumes") {
    heading(text.resumePageTitle);
    for (const resume of resumes) {
      for (const [lang, file] of Object.entries(resume.files)) {
        lines.push("- " + link(resume.title + " · PDF · " + lang.toUpperCase(), siteOrigin + "/resumes/" + encodeURIComponent(file)));
      }
    }
  } else if (view === "certificates") {
    heading(text.certificatePageTitle);
    lines.push(link(t("Организации, документы и страницы (JSON)", "Providers, documents and pages (JSON)"), siteOrigin + "/certificates/catalog.json"), "");
    lines.push(bullet(text.totalDocuments, archive.totalDocuments), bullet(text.totalPlatforms, archive.providers.length),
      bullet(text.totalPages, archive.totalPages), "", link(t("Все документы и оригиналы", "All documents and original pages"), siteOrigin + "/certificates.md"), "");
    for (const provider of archive.providers) {
      heading(escape(provider.name) + " · " + provider.documents.length);
      for (const doc of provider.documents) {
        const card = link(doc.title, url + "#" + certificateId(provider.name, doc.title));
        const pages = doc.pages.map((file, i) => link(t("стр. ", "p. ") + (i + 1), siteOrigin + file));
        lines.push("- " + [card, ...pages].join(" · "));
      }
    }
  } else if (view === "projects" && !id) {
    const languages = new Map();
    for (const project of projects) {
      for (const name of programmingLanguages(projectDetails[project.id].stack)) {
        if (!languages.has(name)) languages.set(name, []);
        languages.get(name).push(project);
      }
    }
    heading(t("Языки программирования и примеры работ", "Programming languages and examples"));
    for (const [name, items] of languages) {
      lines.push(bullet(name, items.map(item => link(item.name, page(view, item.id))).join(", ")));
    }
    for (const item of projects) {
      heading(link(item.name, page(view, item.id)) + " · " + item.years);
      lines.push(local(item.summary), "", link(t("Роли, реализация и показатели", "Roles, implementation and metrics"), page(view, item.id) + "index.md"));
    }
  } else if (view === "projects") {
    const project = projects.find(item => item.id === id);
    const { stack, work, metrics, comparison } = projectDetails[id];
    const repos = projectRepositories[id];
    lines.push("", [project.name, project.expandedName, project.years, project.status?.[language]].filter(Boolean).join(" · "), "", local(project.summary), "");
    for (const repo of Array.isArray(repos) ? repos : [{ label: "GitHub", url: repos }]) {
      if (repo.url) lines.push("- " + link(local(repo.label), repo.url));
    }
    heading(text.projectRoles);
    lines.push(local(project.roles).join(", "), "", link(t("Роли на сайте", "View roles"), url + "#roles"));
    heading(text.projectsStack);
    lines.push(stack.map(escape).join(", "), "", link(t("Стек на сайте", "View technology stack"), url + "#stack"));
    heading(t("Реализация", "Implementation"));
    for (const item of local(work)) lines.push("- " + escape(item));
    heading(text.projectMetrics);
    if (metrics.length) lines.push(link(t("Показатели с условиями измерений", "Metrics and measurement context"), url + "#metrics"), "");
    for (const [value, ru, en] of metrics) lines.push(bullet(escape(local(value)), escape(t(ru, en))));
    if (comparison) {
      heading(local(comparison.title));
      lines.push(local(comparison.note), "");
      for (const row of comparison.rows) lines.push(bullet(local(row.label), `v1 ${row.v1} → v2 ${row.v2} (${local(row.change)})`));
    }
    const gallery = projectMedia.get(id);
    if (gallery) {
      heading(t("Иллюстрации и демонстрации", "Images and demos"));
      for (const { label, items, comparison } of gallery.slides) {
        const sources = items.map(({ image, video }, i) => {
          const title = comparison ? [t("Фотография", "Photograph"), t("Генерация в Minecraft", "Generated in Minecraft")][i]
            : video ? t("Кадр", "Frame") : t("Изображение", "Image");
          return video ? link(title, image) + " · " + link(t("Видео", "Video"), video) : link(title, image);
        });
        lines.push(bullet(escape(local(label)), sources.join(" · ")));
      }
    }
  } else if (view === "publications" && !id) {
    heading(text.publicationsTitle);
    lines.push(link(t("Библиография всех работ (CSL-JSON)", "Complete bibliography (CSL-JSON)"), siteOrigin + "/ru/publications/citations.json"), "");
    lines.push(bullet(t("Всего работ", "Total papers"), papers.length),
      bullet(t("Работы по материалам конференций", "Conference papers"), conferencePapers.length),
      bullet(t("Различных конференций", "Distinct conferences"), conferenceCount),
      bullet(t("Другие журнальные статьи", "Other journal articles"), papers.length - conferencePapers.length));
    for (const item of papers) {
      heading(link(local(item.title), page(view, item.id)));
      lines.push(local(item.venueTitle) + " · " + item.datePublished.slice(0, 4), "", local(details[item.id].keywords), "",
        link(t("Оригинал (PDF)", "Original (PDF, Russian)"), siteOrigin + paperPdfPath(item.id)), "",
        link(t("Аннотация и источники", "Abstract and sources"), page(view, item.id) + "index.md"));
    }
  } else if (view === "publications") {
    const paper = papers.find(item => item.id === id);
    const { abstract, keywords, program } = details[id];
    heading(t("Аннотация", "Abstract"));
    lines.push(local(abstract), "", bullet(t("Ключевые слова", "Keywords"), local(keywords)));
    heading(t("Сведения о публикации", "Publication details"));
    for (const [label, value] of publicationFields(paper, language)) lines.push(bullet(label, escape(value)));
    heading(t("Выходные данные", "Citation"));
    lines.push(t(paper.citation, paper.citationEn), "", link(t("Оригинал статьи (PDF)", "Original paper (PDF, Russian)"), siteOrigin + paperPdfPath(id)),
      "", link(t("Библиографическая запись (CSL-JSON)", "Bibliographic record (CSL-JSON)"), siteOrigin + pathFor(view, "ru", id) + "citations.json"));
    if (paper.doi) lines.push("", link("DOI", "https://doi.org/" + paper.doi));
    if (paper.issueDoi) lines.push("", link(paper.proceedings ? t("DOI сборника", "Proceedings DOI") : t("DOI выпуска", "Issue DOI"), "https://doi.org/" + paper.issueDoi));
    if (program) lines.push("", link(t("Программа конференции", "Conference program"), siteOrigin + program));
  }
  for (const [ru, en, software, research] of topics) {
    if (view !== "home" && !software.includes(id) && !research.includes(id)) continue;
    heading(t(ru, en));
    const related = software.filter(key => key !== id).map(key =>
      link(projects.find(item => item.id === key).name, page("projects", key)));
    if (related.length) lines.push(bullet(t("Проекты", "Projects"), related.join(", ")));
    for (const key of research.filter(key => key !== id)) {
      lines.push("- " + link(local(papers.find(item => item.id === key).title), page("publications", key)));
    }
  }
  return lines.join("\n") + "\n";
}
