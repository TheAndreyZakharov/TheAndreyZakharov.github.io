import projects, { projectRepositories } from "./projects.js";
import { pathFor } from "./seo.js";
import ProjectGallery from "./ProjectGallery.jsx";

const projectLogos = {
  "prism-ai": "prism-ai.webp",
  "streamdock-fifine-d6pro-macos-plugins": "streamdock-fifine-d6pro-macos-plugins.webp",
  "screen-motion-lab": "screen-motion-lab.webp",
  "spatial-noise-isolation": "spatial-noise-isolation.webp",
  "ai-companion": "ai-companion.webp",
  portfolio: "portfolio.webp",
  promptrunner: "promptrunner.webp",
  "it-interview": "it-interview.png",
  "mac-peripheral-hub": "mac-peripheral-hub.webp",
  "compass-ai": "compass-ai.webp",
  "urbanflow-ai": "urbanflow-ai.webp",
  "face-swap-studio": "face-swap-studio.webp",
  webcamera: "webcamera.webp",
  touchpad: "touchpad.webp",
  cartopia: "cartopia.webp",
  raas: "raas.webp",
  "suai-coursework": { ru: "suai-ru.svg", en: "suai-en.svg" },
};

const projectPeriods = projects.map(({ years }) => {
  const [start, end = start] = years.split("–");
  return { start: Number(start), end: Number(end) };
});
const firstProjectYear = Math.min(...projectPeriods.map(({ start }) => start));
const lastProjectYear = Math.max(...projectPeriods.map(({ end }) => end));
const projectCountsByYear = Array.from({ length: lastProjectYear - firstProjectYear + 1 }, (_, index) => {
  const year = firstProjectYear + index;
  const count = projectPeriods.filter(({ start, end }) => start <= year && year <= end).length;
  return { year, count };
});
const maxProjectsInYear = Math.max(...projectCountsByYear.map(({ count }) => count));

function LanguageText({ children }) {
  return <span className="language-text">{children}</span>;
}

function ProjectSummary({ text, language }) {
  const chartValues = projectCountsByYear.map(({ year, count }) => `${year} — ${count}`).join(", ");
  const duration = lastProjectYear - firstProjectYear;
  const yearUnit = text.projectsYearUnits[new Intl.PluralRules(language).select(duration)];

  return (
    <div className="projects-summary">
      <div><strong>{projects.length}</strong><LanguageText>{text.projectsTotal}</LanguageText></div>
      <div>
        <strong>{duration}<span className="projects-summary__duration-unit language-text">&nbsp;{yearUnit}</span></strong>
        <span className="language-text">{firstProjectYear}–{lastProjectYear}</span>
      </div>
      <div>
        <div className="projects-summary__chart" role="img" aria-label={`${text.projectsByYear}. ${chartValues}`}>
          {projectCountsByYear.map(({ year, count }) => (
            <div className="projects-summary__column" key={year} title={`${year} — ${count}`}>
              <small>{count}</small>
              <span className="projects-summary__bar" style={{ "--bar-height": `${count / maxProjectsInYear * 100}%` }} />
              <small>’{String(year).slice(-2)}</small>
            </div>
          ))}
        </div>
        <LanguageText>{text.projectsByYear}</LanguageText>
      </div>
    </div>
  );
}

function highlight(value, pattern) {
  if (!pattern) return value;
  return value.split(pattern).map((part, index) =>
    index % 2 === 0 ? part : <mark className="project-search-match" key={index}>{part}</mark>
  );
}

function ExternalLinkIcon() {
  return <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 8.5 9 3M5 3h4v4" /></svg>;
}

function ProjectLogo({ project, language, eager = false }) {
  if (project.id === "botyan") {
    return (
      <span className="project-logo project-logo--portrait" aria-hidden="true">
        <img className="project-gallery__portrait" src="/project-media/botyan/portrait.webp" alt="" width="52" height="52" loading={eager ? "eager" : "lazy"} decoding="async" />
      </span>
    );
  }
  const logo = projectLogos[project.id];
  const file = typeof logo === "string" ? logo : logo?.[language];
  if (file) {
    return (
      <span className={"project-logo" + (project.id === "suai-coursework" ? " project-logo--wide" : "")} aria-hidden="true">
        <img src={"/project-logos/" + file} alt="" width="52" height="52" loading={eager ? "eager" : "lazy"} decoding="async" />
      </span>
    );
  }
  const initials = project.initials ?? project.name.match(/[\p{L}\p{N}]+/gu)?.slice(0, 3).map((word) => word[0]).join("");
  return <span className="project-logo project-logo--initials" aria-hidden="true">{initials}</span>;
}

function ProjectStatus({ project, language }) {
  return project.status && (
    <span className={"project-card__status" + (project.id === "prism-ai" ? " project-card__status--in-progress" : "")}>
      <LanguageText>{project.status[language]}</LanguageText>
    </span>
  );
}

function RepositoryLinks({ project, language, text, compact = false }) {
  const links = projectRepositories[project.id];
  const repositories = Array.isArray(links) ? links : [{ url: links }];
  return repositories.map(({ url, label }) => {
    const title = label?.[language] ?? text.projectRepository;
    return (
      <a
        className={"project-card__repo" + (compact ? " project-card__repo--icon" : "")}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        key={url}
        aria-label={compact ? project.name + " — " + title : undefined}
        title={compact ? title : undefined}
      >
        {compact ? (
          url.startsWith("https://github.com/")
            ? <img src="/icons/icons8-github-96.png" alt="" width="17" height="17" />
            : <ExternalLinkIcon />
        ) : <><LanguageText>{title}</LanguageText><ExternalLinkIcon /></>}
      </a>
    );
  });
}

function ProjectCatalog({ language, text, details, searchUnavailable, query, onQuery, onOpen }) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const searching = terms.length > 0;
  const pattern = searching
    ? new RegExp("(" + [...new Set(terms)].sort((a, b) => b.length - a.length)
      .map((term) => term.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&")).join("|") + ")", "giu")
    : null;
  const waitingForStack = searching && !details && !searchUnavailable;
  const results = projects.flatMap((project) => {
    if (!searching) return [{ project, matchingTags: [] }];
    const tags = [...project.roles[language], ...project.roles[language === "ru" ? "en" : "ru"], ...(details?.[project.id]?.stack ?? [])];
    const searchText = [
      project.name, project.expandedName, project.years, project.status?.[language],
      project.summary[language], ...tags,
    ].join(" ").toLowerCase();
    if (!terms.every((term) => searchText.includes(term))) return [];
    const matchingTags = [...new Set(terms
      .map((term) => tags.find((tag) => tag.toLowerCase().includes(term)))
      .filter(Boolean))].slice(0, 2);
    return [{ project, matchingTags }];
  });

  return (
    <>
      <header className="resume-page-header">
        <h1><LanguageText>{text.projectsTitle}</LanguageText></h1>
        <ProjectSummary text={text} language={language} />
      </header>
      <div className="projects-catalog__toolbar">
        <label className="project-search">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.5 15.5 5 5" /></svg>
          <input className="language-text-control" type="search" value={query} onChange={(event) => onQuery(event.target.value)} placeholder={text.projectsSearch} aria-label={text.projectsSearch} />
        </label>
        <p className="projects-catalog__results" role="status">
          {searching && <LanguageText>{waitingForStack ? text.projectsSearchLoading : text.projectsResults + " " + results.length + " / " + projects.length}</LanguageText>}
        </p>
      </div>
      {searchUnavailable && searching && !details && <p className="projects-catalog__empty"><LanguageText>{text.projectsSearchUnavailable}</LanguageText></p>}
      {waitingForStack ? null : results.length > 0 ? (
        <div className="project-list" data-search-active={searching ? "" : undefined}>
          {results.map(({ project, matchingTags }, index) => (
            <article className="project-tile" id={project.id} key={project.id}>
              <div className="project-tile__surface">
                <div className="project-tile__meta">
                  <span className="project-card__year">{project.years}</span>
                  <ProjectStatus project={project} language={language} />
                  <div className="project-tile__repositories"><RepositoryLinks project={project} text={text} language={language} compact /></div>
                </div>
                <div className="project-tile__identity">
                  <ProjectLogo project={project} language={language} eager={index < 3} />
                  <div>
                    <h2><a className="project-tile__link" href={pathFor("projects", language, project.id)} onClick={(event) => onOpen(event, project.id)}>{highlight(project.name, pattern)}</a></h2>
                    {project.expandedName && <p className="project-card__expanded-name" lang="en">{highlight(project.expandedName, pattern)}</p>}
                  </div>
                </div>
                <p className="project-tile__summary">{highlight(project.summary[language], pattern)}</p>
                {matchingTags.length > 0 && (
                  <div className="project-tile__matches">
                    {matchingTags.map((tag) => <span key={tag}>{highlight(tag, pattern)}</span>)}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : <p className="projects-catalog__empty"><LanguageText>{text.projectsEmpty}</LanguageText></p>}
    </>
  );
}

function ProjectComparison({ comparison, language }) {
  const formatDecimal = (value) => language === "ru" ? value.replace(".", ",") : value;

  return (
    <section className="project-card__metrics project-card__comparison">
      <h3><LanguageText>{comparison.title[language]}</LanguageText></h3>
      <p><LanguageText>{comparison.note[language]}</LanguageText></p>
      <table aria-label={comparison.title[language]}>
        <thead>
          <tr>
            <th scope="col"><LanguageText>{language === "ru" ? "Показатель" : "Metric"}</LanguageText></th>
            <th scope="col">v1</th>
            <th scope="col">v2</th>
            <th scope="col"><LanguageText>{language === "ru" ? "Изменение" : "Change"}</LanguageText></th>
          </tr>
        </thead>
        <tbody>
          {comparison.rows.map(({ label, v1, v2, change }) => (
            <tr key={label.en}>
              <th scope="row"><LanguageText>{label[language]}</LanguageText></th>
              <td><LanguageText>{formatDecimal(v1)}</LanguageText></td>
              <td><LanguageText>{formatDecimal(v2)}</LanguageText></td>
              <td><strong><LanguageText>{change[language]}</LanguageText></strong></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function ProjectDetail({ project, details, text, language, onBack }) {
  return (
    <>
      <a className="project-back" href={pathFor("projects", language)} onClick={onBack}>
        <span aria-hidden="true">←</span> <LanguageText>{text.projectsBack}</LanguageText>
      </a>
      <article className="project-card" id={project.id}>
        <div className="project-card__head">
          <div className="project-detail__identity">
            <ProjectLogo project={project} language={language} eager />
            <div className="project-card__identity">
              <span className="project-card__year">{project.years}</span>
              <h1>{project.name}</h1>
              {project.expandedName && <p className="project-card__expanded-name" lang="en">{project.expandedName}</p>}
            </div>
          </div>
          <div className="project-card__actions">
            <ProjectStatus project={project} language={language} />
            <RepositoryLinks project={project} text={text} language={language} />
          </div>
        </div>
        <p className="project-card__summary"><LanguageText>{project.summary[language]}</LanguageText></p>
        <ProjectGallery key={project.id} projectId={project.id} language={language} text={text} />
        <div className="project-card__roles">
          <span className="project-card__roles-label"><LanguageText>{text.projectRoles}</LanguageText></span>
          <div className="project-card__role-tags">{project.roles[language].map((role) => <span key={role}>{role}</span>)}</div>
        </div>
        {details && (
          <>
            <div className="project-card__stack">
              <h3><LanguageText>{text.projectsStack}</LanguageText></h3>
              <div className="project-card__tags">{details.stack.map((item) => <span key={item}>{item}</span>)}</div>
            </div>
            <div className="project-card__body">
              <ul>{details.work[language].map((item, index) => <li key={index}><LanguageText>{item}</LanguageText></li>)}</ul>
            </div>
            {details.metrics?.length > 0 && (
              <section className="project-card__metrics">
                <h3><LanguageText>{text.projectMetrics}</LanguageText></h3>
                <div className="project-card__metrics-lines">
                  {details.metrics.map(([value, ru, en]) => (
                    <p key={en}>
                      <LanguageText><strong>{typeof value === "string" ? value : value[language]}</strong>{" — "}{language === "ru" ? ru : en}</LanguageText>
                    </p>
                  ))}
                </div>
              </section>
            )}
            {details.comparison && <ProjectComparison comparison={details.comparison} language={language} />}
          </>
        )}
      </article>
    </>
  );
}

export default function ProjectsView({ theme, text, language, projectId, details, searchUnavailable, query, onQuery, onOpen, onBack }) {
  const project = projects.find(({ id }) => id === projectId);
  return (
    <main className="page-shell" data-theme={theme}>
      <section className="profile-card section-page projects-page">
        {project ? (
          <ProjectDetail project={project} details={details?.[projectId]} text={text} language={language} onBack={onBack} />
        ) : (
          <ProjectCatalog language={language} text={text} details={details} searchUnavailable={searchUnavailable} query={query} onQuery={onQuery} onOpen={onOpen} />
        )}
      </section>
    </main>
  );
}
