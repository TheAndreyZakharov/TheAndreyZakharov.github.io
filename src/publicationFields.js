export default function fields(paper, language) {
  const ru = language === "ru";
  const year = paper.datePublished.slice(0, 4);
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
