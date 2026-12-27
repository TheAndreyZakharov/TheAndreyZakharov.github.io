import { useState } from "react";
import CatalogSearch from "./CatalogSearch.jsx";
import publications from "./publications.js";
import { pathFor } from "./seo.js";

const defaults = { sort: "newest", years: [] };
const yearOf = (paper) => Number(paper.datePublished.slice(0, 4));
const years = [...new Set(publications.map(yearOf))].sort((a, b) => b - a);
const venues = new Set(publications.map((paper) => paper.venueTitle.en));
const conferences = new Set(publications.map((paper) => paper.conference?.en).filter(Boolean));
const journalCount = publications.filter((paper) => !paper.conference).length;

function fields(paper, language) {
  const ru = language === "ru";
  return [
    [ru ? "Авторы" : "Authors", paper.author[language]],
    [ru ? "Организация" : "Affiliation", paper.affiliation?.[language]],
    [ru ? "Научный руководитель" : "Supervisor", paper.supervisor?.[language]],
    [ru ? "Конференция" : "Conference", paper.conference?.[language]],
    [ru ? "Место и даты" : "Location and dates", paper.event?.[language]],
    [ru ? "Издание" : "Publication", paper.venueTitle[language]],
    [ru ? "Издательство" : "Publisher", paper.publisher?.[language]],
    [ru ? "Выпуск" : "Issue", paper.issue?.[language]],
    [ru ? "Дата публикации" : "Published", new Intl.DateTimeFormat(ru ? "ru-RU" : "en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(paper.datePublished))],
    [ru ? "Страницы" : "Pages", paper.pages],
    ["DOI", paper.doi], ["EDN", paper.edn], ["eLIBRARY ID", paper.elibrary],
    ["Article ID", paper.articleId], [ru ? "УДК" : "UDC", paper.udc],
    ["ISSN (print)", paper.issn], ["ISSN (online)", paper.eissn],
    ["ISBN (print)", paper.volumeIsbn], ["ISBN (online)", paper.electronicIsbn],
  ].filter(([, value]) => value);
}

function DocumentPanel({ label, file, ru }) {
  return (
    <details className="publication-document">
      <summary>{label} · PDF</summary>
      {file ? (
        <>
          <a href={file} target="_blank" rel="noopener noreferrer">{ru ? "Открыть PDF" : "Open PDF"}</a>
          <iframe src={file} title={label} loading="lazy" />
        </>
      ) : <p>{ru ? "PDF будет добавлен позже." : "The PDF will be added later."}</p>}
    </details>
  );
}

export default function PublicationsView({ language, text, publicationId, onOpen }) {
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState(defaults);
  const ru = language === "ru";
  const current = publications.find((item) => item.id === publicationId);
  const sample = ru ? "Демонстрационные данные" : "Sample data";
  if (current) {
    return (
      <article className="profile-card section-page projects-page publication-detail">
        <a className="publication-return" href={pathFor("publications", language)} onClick={(event) => onOpen(event, null)}>
          ← {ru ? "Все публикации" : "All publications"}
        </a>
        <header className="resume-page-header">
          <h1>{current.title[language]}</h1>
          {current.demo && <small>{sample}</small>}
        </header>
        <dl className="research-publication__details">
          {fields(current, language).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <DocumentPanel label={ru ? "Текст статьи" : "Full article"} file={current.pdf} ru={ru} />
        {current.conference && <DocumentPanel label={ru ? "Программа конференции" : "Conference program"} file={current.program} ru={ru} />}
      </article>
    );
  }

  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results = publications.filter((paper) => {
    if (options.years.length && !options.years.includes(yearOf(paper))) return false;
    if (!terms.length) return true;
    const searchable = [paper.title.ru, paper.title.en, paper.datePublished, ...fields(paper, language).flat()].join(" ").toLowerCase();
    return terms.every((term) => searchable.includes(term));
  });
  const byName = options.sort.startsWith("name");
  const reverse = options.sort === "oldest" || options.sort === "name-desc";
  results.sort((a, b) => {
    const order = byName
      ? a.title[language].localeCompare(b.title[language], language, { numeric: true })
      : b.datePublished.localeCompare(a.datePublished);
    return reverse ? -order : order;
  });

  return (
    <section className="profile-card section-page projects-page publication-index">
      <header className="resume-page-header">
        <h1><span className="language-text">{text.publicationsTitle}</span></h1>
        {publications.some((paper) => paper.demo) && <small>{sample}</small>}
        <div className="projects-summary">
          <div>
            <strong>{publications.length}</strong>
            <span className="language-text">{ru ? "Всего работ" : "Total publications"}</span>
            <small>{ru ? "В журналах" : "Journal articles"} · {journalCount} / {ru ? "В сборниках" : "Conference papers"} · {publications.length - journalCount}</small>
          </div>
          <div><strong>{venues.size}</strong><span className="language-text">{ru ? "Журналы и сборники" : "Journals and proceedings"}</span></div>
          <div><strong>{conferences.size}</strong><span className="language-text">{ru ? "Конференции" : "Conferences"}</span></div>
        </div>
      </header>
      <div className="projects-catalog__toolbar">
        <CatalogSearch text={text} query={query} onQuery={setQuery} options={options} onOptions={setOptions}
          years={years} sortLabel={ru ? "Порядок публикаций" : "Publication order"} yearLabel={ru ? "Год публикации" : "Publication year"} />
        <p className="search-options__results" role="status">
          {Boolean(terms.length || options.years.length) && `${text.projectsResults} ${results.length} / ${publications.length}`}
        </p>
      </div>
      <div className="research-publications">
        {results.map((paper) => (
          <a key={paper.id} className="publication-row" href={pathFor("publications", language, paper.id)} onClick={(event) => onOpen(event, paper.id)}>
            <time dateTime={paper.datePublished}>{yearOf(paper)}</time>
            <span className="language-text">{paper.title[language]}</span>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
          </a>
        ))}
        {!results.length && <p className="projects-catalog__empty">{ru ? "Публикации не найдены" : "No publications found"}</p>}
      </div>
    </section>
  );
}
