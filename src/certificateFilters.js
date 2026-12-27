import certificateManifest from "./certificates.json";
import certificateLanguages from "./certificateLanguages.json";

export const certificateFilterGroups = {
  language: ["ru", "other"],
  subject: ["science", "publication", "conference", "award"],
  issuer: ["university", "academy", "institute", "journal"],
};

export function emptyCertificateFilters() {
  return { language: [], subject: [], issuer: [] };
}

const providers = certificateManifest.providers.map((provider, originalIndex) => {
  const { name } = provider;
  const journal = /\bISSN\b|\bjournal\b/i.test(name);
  const proceedings = /\b(?:conference proceedings|proceedings of|scientific and practical conference)\b/i.test(name);
  const issuer = [
    /\buniversity\b/i.test(name) && !/^(?:Atlassian|cPanel|MongoDB|Test Automation) University\b/i.test(name) && "university",
    /academy\b/i.test(name) && "academy",
    /\binstitute\b/i.test(name) && "institute",
    journal && "journal",
  ].filter(Boolean);
  const language = certificateLanguages[name];

  return {
    name,
    originalIndex,
    documents: provider.documents.map((document) => {
      const { title } = document;
      const publication = /\bpublication\b/i.test(title);
      const conference = /\b(?:conference|congress|symposium)\b/i.test(title) || proceedings;
      const science = journal || publication || conference || /\b(?:scientific (?:work|article)|research quality award)\b/i.test(title);
      const award = /\b(?:diploma|award|competition winner|olympiad)\b/i.test(title);
      const documentLanguage = typeof language === "string" ? language : language?.[title];

      return {
        ...document,
        searchText: `${name} ${title}`.toLowerCase(),
        filters: {
          language: documentLanguage ? [documentLanguage] : [],
          subject: [science && "science", publication && "publication", conference && "conference", award && "award"].filter(Boolean),
          issuer,
        },
      };
    }),
  };
});

export function filterCertificates(query, filters) {
  const activeGroups = Object.entries(filters).filter(([, options]) => options.length);
  return providers.flatMap((provider) => {
    const documents = provider.documents.filter((document) => (
      document.searchText.includes(query) && activeGroups.every(([group, options]) => (
        options.some((option) => document.filters[group].includes(option))
      ))
    ));
    return documents.length ? [{ ...provider, documents }] : [];
  });
}
