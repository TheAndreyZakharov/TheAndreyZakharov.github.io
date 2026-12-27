import { Fragment, useEffect, useRef } from "react";
import projects, { projectRepositories } from "./projects.js";
import { pathFor } from "./seo.js";
import ProjectGallery from "./ProjectGallery.jsx";
import SearchOptions from "./SearchOptions.jsx";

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
  botyan: "botyan.webp",
  raas: "raas.webp",
  "suai-coursework": "s_guap-sign-2.png",
};

const projectPeriods = projects.map(({ id, years }) => {
  const [start, end = start] = years.split("–");
  return { id, start: Number(start), end: Number(end) };
});
const projectPeriodById = new Map(projectPeriods.map((period) => [period.id, period]));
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

function ProjectLogo({ project, eager = false }) {
  const file = projectLogos[project.id];
  if (file) {
    const image = <img className={project.id === "portfolio" ? "project-logo__round" : undefined} src={"/project-logos/" + file} alt="" width="52" height="52" loading={eager ? "eager" : "lazy"} decoding="async" />;
    return (
      <span className="project-logo" aria-hidden="true">
        {project.id === "botyan" ? <span className="project-logo__portrait">{image}</span> : image}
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

function ProjectCatalog({ language, text, details, searchUnavailable, query, onQuery, options, onOptions, onOpen }) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const searching = terms.length > 0;
  const pattern = searching
    ? new RegExp("(" + [...new Set(terms)].sort((a, b) => b.length - a.length)
      .map((term) => term.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&")).join("|") + ")", "giu")
    : null;
  const waitingForStack = searching && !details && !searchUnavailable;
  const activeCount = options.years.length + Number(options.sort !== "catalog");
  const results = projects.flatMap((project) => {
    const { start, end } = projectPeriodById.get(project.id);
    if (options.years.length && !options.years.some((year) => start <= year && year <= end)) return [];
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
  if (options.sort !== "catalog") {
    const direction = options.sort.endsWith("-desc") ? -1 : 1;
    const names = new Intl.Collator(language, { sensitivity: "base", numeric: true });
    results.sort(({ project: a }, { project: b }) => {
      const nameOrder = names.compare(a.name, b.name);
      if (options.sort.startsWith("name")) return direction * nameOrder;
      const aPeriod = projectPeriodById.get(a.id);
      const bPeriod = projectPeriodById.get(b.id);
      return direction * (aPeriod.start - bPeriod.start || aPeriod.end - bPeriod.end) || nameOrder;
    });
  }

  return (
    <>
      <header className="resume-page-header">
        <h1><LanguageText>{text.projectsTitle}</LanguageText></h1>
        <ProjectSummary text={text} language={language} />
      </header>
      <div className="projects-catalog__toolbar">
        <SearchOptions label={text.projectSearchOptions} activeCount={activeCount} search={(
          <label className="project-search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.5 15.5 5 5" /></svg>
            <input className="language-text-control" type="search" value={query} onChange={(event) => onQuery(event.target.value)} placeholder={text.projectsSearch} aria-label={text.projectsSearch} />
          </label>
        )}>
          <fieldset className="search-options__group">
            <legend>{text.projectSortLabel}</legend>
            {Object.entries(text.projectSortOptions).map(([value, label]) => (
              <label key={value}><input type="radio" name="project-sort" value={value} checked={options.sort === value} onChange={() => onOptions((current) => ({ ...current, sort: value }))} />{label}</label>
            ))}
          </fieldset>
          <fieldset className="search-options__group">
            <legend>{text.projectFilterYears}</legend>
            <div className="search-options__years">
              {projectCountsByYear.map(({ year }) => (
                <label key={year}><input type="checkbox" checked={options.years.includes(year)} onChange={() => onOptions((current) => ({
                  ...current,
                  years: current.years.includes(year) ? current.years.filter((item) => item !== year) : [...current.years, year],
                }))} />{year}</label>
              ))}
            </div>
          </fieldset>
          {activeCount > 0 && <button className="search-options__reset" type="button" onClick={() => onOptions({ sort: "catalog", years: [] })}>{text.searchOptionsReset}</button>}
        </SearchOptions>
        <p className="search-options__results" role="status">
          {(searching || options.years.length > 0) && <LanguageText>{waitingForStack ? text.projectsSearchLoading : text.projectsResults + " " + results.length + " / " + projects.length}</LanguageText>}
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
                  <ProjectLogo project={project} eager={index < 3} />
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

function ProjectBack({ theme, text, language, onBack, cardRef }) {
  const link = useRef(null);

  useEffect(() => {
    const header = document.querySelector(".site-header");
    const card = cardRef.current;
    if (!header || !card) return;
    const button = link.current;
    let frame = 0;
    let lastTop;
    const update = () => {
      frame = 0;
      const top = Math.ceil(Math.max(header.getBoundingClientRect().bottom + 10, card.getBoundingClientRect().top));
      if (top !== lastTop) {
        lastTop = top;
        button.style.setProperty("--project-back-top", `${top}px`);
      }
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    const observer = new ResizeObserver(schedule);
    observer.observe(header);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [cardRef]);

  return (
    <a ref={link} className="project-back" data-theme={theme} href={pathFor("projects", language)} onClick={onBack} aria-label={text.projectsBack} title={text.projectsBack}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6 6-6-6 6-6" /></svg>
    </a>
  );
}

function ProjectTags({ tags, className }) {
  return (
    <div className={className}>
      {tags.map((tag, index) => (
        <Fragment key={tag}>{index > 0 && " "}<span>{tag}</span></Fragment>
      ))}
    </div>
  );
}

function ProjectDetail({ project, details, text, language, cardRef }) {
  return (
    <article ref={cardRef} className="profile-card section-page projects-page project-card" id={project.id}>
      <div className="project-card__head">
        <div className="project-detail__identity">
          <ProjectLogo project={project} eager />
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
        <ProjectTags className="project-card__role-tags" tags={project.roles[language]} />
      </div>
      {details && (
        <>
          <div className="project-card__stack">
            <h3><LanguageText>{text.projectsStack}</LanguageText></h3>
            <ProjectTags className="project-card__tags" tags={details.stack} />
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
  );
}

export default function ProjectsView({ theme, text, language, projectId, details, searchUnavailable, query, onQuery, options, onOptions, onOpen, onBack }) {
  const cardRef = useRef(null);
  const project = projects.find(({ id }) => id === projectId);
  if (project) {
    return (
      <>
        <ProjectBack theme={theme} text={text} language={language} onBack={onBack} cardRef={cardRef} />
        <main className="page-shell page-shell--project-detail" data-theme={theme}>
          <ProjectDetail project={project} details={details?.[projectId]} text={text} language={language} cardRef={cardRef} />
        </main>
      </>
    );
  }

  return (
    <main className="page-shell" data-theme={theme}>
      <section className="profile-card section-page projects-page">
        <ProjectCatalog language={language} text={text} details={details} searchUnavailable={searchUnavailable} query={query} onQuery={onQuery} options={options} onOptions={onOptions} onOpen={onOpen} />
      </section>
    </main>
  );
}
