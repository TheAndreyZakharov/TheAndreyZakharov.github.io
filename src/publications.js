function example(number, datePublished, journal) {
  const conference = !journal;
  const title = { ru: `Статья ${number}`, en: `Article ${number}` };
  return {
    id: `example-${number}`, demo: true, title, datePublished,
    metaDescription: {
      ru: `${title.ru} – пример оформления научной публикации.`,
      en: `${title.en} – sample research publication record.`,
    },
    venueTitle: conference
      ? { ru: "Сборник материалов конференции 1", en: "Conference 1 Proceedings" }
      : { ru: `Научный журнал ${journal}`, en: `Research Journal ${journal}` },
    conference: conference ? { ru: "Конференция 1", en: "Conference 1" } : null,
    event: conference ? { ru: "Санкт-Петербург · 10–12 апреля 2026", en: "Saint Petersburg · 10–12 April 2026" } : null,
    author: { ru: "Автор 1, Автор 2", en: "Author 1, Author 2" },
    affiliation: { ru: "Университет 1", en: "University 1" },
    supervisor: { ru: "Научный руководитель 1", en: "Supervisor 1" },
    publisher: { ru: "Санкт-Петербург, Издательство 1", en: "Saint Petersburg, Publisher 1" },
    issue: conference ? { ru: "Часть 1", en: "Part 1" } : { ru: "Том 1, № 1", en: "Vol. 1, No. 1" },
    pages: "00–00", doi: "10.0000/0000.0000", udc: "000.00",
    edn: "XXXXXX", elibrary: "00000000", articleId: "000000",
    issn: journal && "0000-0000", eissn: journal && "0000-0000",
    volumeIsbn: conference && "978-0-0000-0000-0",
    electronicIsbn: conference && "978-0-0000-0000-0",
    pdf: null, program: null,
  };
}

export default [
  example(1, "2026-05-10", null),
  example(2, "2026-06-15", 1),
  example(3, "2026-09-20", 2),
  example(4, "2026-12-01", 1),
];
