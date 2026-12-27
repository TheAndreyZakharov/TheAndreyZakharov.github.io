import animateLayout from "./animateLayout.js";
import CatalogBack from "./CatalogBack.jsx";
import { useRef, useState } from "react";
import CatalogSearch from "./CatalogSearch.jsx";
import publications from "./publications.js";
import details from "./publicationDetails.json";
import pageRatios from "./publicationPages.json";
import { pathFor } from "./seo.js";

const defaults = { sort: "newest", years: [] };
const yearOf = (paper) => Number(paper.datePublished.slice(0, 4));
const years = [...new Set(publications.map(yearOf))].sort((a, b) => b - a);
const countConferences = (papers) => new Set(papers.map((paper) => paper.eventName).filter(Boolean)).size;
const conferencePaperCount = publications.filter((paper) => paper.conference).length;
const journalCount = publications.filter((paper) => !paper.conference).length;

function fields(paper, language) {
  const ru = language === "ru";
  const year = yearOf(paper);
  const withYear = (issue) => issue.includes(String(year)) ? issue : year + " · " + issue;
  const row = (label, value) => [label, value?.[language]];
  const [first, last] = paper.pages?.split(/[–-]/).map(Number) ?? [];
  const count = last ? last - first + 1 : paper.extent;
  const length = count && count + (ru ? " с." : " pp.");
  return [
    row(ru ? "Тип публикации" : "Type", paper.publicationType),
    row(ru ? "Язык публикации" : "Language", paper.publicationLanguage),
    row(ru ? "Автор" : "Author", paper.author),
    row(ru ? "Организация автора" : "Affiliation", paper.affiliation),
    row(ru ? "Научный руководитель" : "Supervisor", paper.supervisor),
    !paper.proceedings && row(ru ? "Конференция" : "Conference", paper.conference),
    row(paper.proceedings ? (ru ? "Сборник" : "Proceedings") : (ru ? "Журнал" : "Journal"), paper.venueTitle),
    row(ru ? "Выпуск" : "Issue", { ru: withYear(paper.issue.ru), en: withYear(paper.issue.en) }),
    row(ru ? "Издательство" : "Publisher", paper.publisher),
    row(ru ? "Место издания" : "Place of publication", paper.place),
    [ru ? "Страницы" : "Pages", paper.pages && length ? `${paper.pages} (${length})` : paper.pages || length],
    ["DOI", paper.doi],
    [paper.proceedings ? (ru ? "DOI сборника" : "Proceedings DOI") : (ru ? "DOI выпуска" : "Issue DOI"), paper.issueDoi],
    [ru ? "УДК" : "UDC", paper.udc],
    [paper.eissn || paper.printOnlyConfirmed ? (ru ? "ISSN (печ.)" : "ISSN (print)") : "ISSN", paper.issn],
    [ru ? "ISSN (эл.)" : "ISSN (online)", paper.eissn],
    ["ISSN-L", paper.issnL],
    [paper.setIsbn ? (ru ? "ISBN части" : "Part ISBN") : "ISBN", paper.volumeIsbn],
    [ru ? "ISBN сборника" : "Set ISBN", paper.setIsbn],
    [ru ? "ISBN (эл.)" : "ISBN (online)", paper.electronicIsbn],
  ].filter((item) => item?.[1]);
}

function Citation({ paper, language }) {
  const ru = language === "ru";
  const [status, setStatus] = useState("");
  const citation = ru ? paper.citation : paper.citationEn;

  async function copy() {
    try {
      await navigator.clipboard.writeText(citation);
      setStatus("copied");
    } catch {
      setStatus(ru ? "Выделите и скопируйте текст вручную" : "Select and copy the text manually");
    }
  }

  return (
    <div>
      <dt>{ru ? "Выходные данные" : "Citation"}</dt>
      <dd className="publication-citation">
        <span lang={language}>{citation}</span>
        <button type="button" className="publication-document" data-copied={status === "copied"} onClick={copy} aria-live="polite">
          {status === "copied" ? (ru ? "Скопировано" : "Copied") : status || (ru ? "Скопировать" : "Copy")}
        </button>
      </dd>
    </div>
  );
}

function DocumentButton({ label, file, theme, text, title }) {
  const [mode, setMode] = useState(null);
  const dialog = useRef(null);
  const heading = useRef(null);
  const [closing, setClosing] = useState(false);
  const close = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) dialog.current.close();
    else setClosing(true);
  };
  return (
    <>
      <button className="publication-document" type="button" aria-haspopup="dialog" onClick={() => {
        const mobile = window.matchMedia("(pointer: coarse)").matches || !navigator.pdfViewerEnabled;
        setMode(mobile ? "pages" : "pdf");
        dialog.current.showModal();
        heading.current.focus({ preventScroll: true });
      }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h4" /></svg>
        {label}
      </button>
      <dialog ref={dialog} className={`publication-viewer certificate-viewer${closing ? " certificate-viewer--closing" : ""}`} data-theme={theme} aria-label={label}
        onClose={() => setMode(null)}
        onCancel={(event) => { event.preventDefault(); close(); }}
        onAnimationEnd={(event) => {
          if (event.target === dialog.current && event.animationName === "viewer-out") {
            dialog.current.close();
            setClosing(false);
          }
        }}
        onClick={(event) => { if (event.target === dialog.current) close(); }}>
        <div className="certificate-viewer__panel">
          <div className="certificate-viewer__header">
            <div><strong ref={heading} tabIndex={-1}>{label}</strong><small>{title}</small></div>
            <div className="resume-viewer__actions">
              {file && <a className="resume-viewer__action" href={file} download aria-label={text.download} title={text.download}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4" /></svg>
              </a>}
              <button type="button" className="resume-viewer__action" aria-label={text.close} title={text.close} onClick={close}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
              </button>
            </div>
          </div>
          <div className="publication-sheet">
            {mode === "pdf" && <iframe src={file} title={label} />}
            {mode === "pages" && <div className="publication-pages">
              {pageRatios[file].map((ratio, index) => (
                <img key={index} src={file.slice(0, -4) + "/" + (index + 1) + ".webp"}
                  alt={label + " · " + (index + 1)} loading="lazy" decoding="async"
                  style={{ aspectRatio: "1 / " + ratio }} onError={() => setMode("pdf")} />
              ))}
            </div>}
          </div>
        </div>
      </dialog>
    </>
  );
}

export default function PublicationsView({ theme, language, text, publicationId, onOpen }) {
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState(defaults);
  const ru = language === "ru";
  const current = publications.find((item) => item.id === publicationId);
  const cardRef = useRef(null);
  if (current) {
    const rows = fields(current, language);
    const { abstract, keywords, editorial, program } = details[current.id];
    const documentProps = { theme, text, title: current.title[language] };
    return (
      <>
        <CatalogBack theme={theme} label={ru ? "Все публикации" : "All publications"} href={pathFor("publications", language)}
          onBack={(event) => onOpen(event, null)} cardRef={cardRef} />
        <article ref={cardRef} className="profile-card section-page projects-page publication-detail">
          <header className="resume-page-header"><h1>{current.title[language]}</h1></header>
          <dl className="research-publication__details">
            {rows.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
            <Citation key={current.id + language} paper={current} language={language} />
          </dl>
          <section className="publication-summary">
            <h2>{ru ? "Аннотация" : "Abstract"}</h2>
            <p>{abstract[language]}</p>
            <h2>{ru ? "Ключевые слова" : "Keywords"}</h2>
            <p>{keywords[language]}</p>
            {editorial && <small>{ru ? "Аннотация и ключевые слова подготовлены для сайта." : "The abstract and keywords were prepared for this website."}</small>}
          </section>
          <div className="publication-actions">
            <DocumentButton key={current.id} {...documentProps} label={ru ? "Смотреть оригинал статьи" : "View original article"} file={`/publications/${current.id}.pdf`} />
            {program && <DocumentButton key={program} {...documentProps} label={ru ? "Программа конференции" : "Conference program"} file={program} />}
          </div>
        </article>
      </>
    );
  }

  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results = publications.filter((paper) => {
    if (options.years.length && !options.years.includes(yearOf(paper))) return false;
    if (options.types?.length === 1 && options.types[0] !== (paper.conference ? "conference" : "article")) return false;
    if (!terms.length) return true;
    const searchable = [paper.title.ru, paper.title.en, ...Object.values(details[paper.id].keywords), paper.datePublished, paper.citation, paper.citationEn, paper.section?.[language], paper.publisher?.[language], paper.affiliation?.[language], paper.eventName, ...fields(paper, language).flat().filter(Boolean)].join(" ").toLowerCase();
    return terms.every((term) => searchable.includes(term));
  });
  const conferencesOnly = options.types?.length === 1 && options.types[0] === "conference";
  const resultStatus = conferencesOnly
    ? (ru ? `Работ: ${results.length} · Конференций: ${countConferences(results)}`
      : `Papers: ${results.length} · Conferences: ${countConferences(results)}`)
    : `${text.projectsResults} ${results.length} / ${publications.length}`;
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
        <div ref={animateLayout} className="projects-summary">
          <div>
            <strong>{publications.length}</strong>
            <span className="language-text">{ru ? "Всего работ" : "Total publications"}</span>
          </div>
          <div><strong>{journalCount}</strong><span className="language-text">{ru ? "Статьи" : "Articles"}</span></div>
          <div><strong>{conferencePaperCount}</strong><span className="language-text">{ru ? "Конференции" : "Conferences"}</span></div>
        </div>
      </header>
      <div className="projects-catalog__toolbar">
        <CatalogSearch resultStatus={resultStatus}
          text={text} query={query} onQuery={setQuery} options={options} onOptions={setOptions}
          typeLabel={ru ? "Тип публикации" : "Publication type"}
          types={{ article: ru ? "Статьи" : "Articles", conference: ru ? "Конференции" : "Conferences" }}
          years={years} sortLabel={ru ? "Порядок публикаций" : "Publication order"} yearLabel={ru ? "Год публикации" : "Publication year"} />
      </div>
      <div ref={animateLayout} className="research-publications">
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
