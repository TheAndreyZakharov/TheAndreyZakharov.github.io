# Andrey Zakharov’s portfolio

A bilingual React portfolio with software projects, resumes, education, publications, a searchable diploma and certificate archive, and contact information. English and Russian pages are served at separate URLs. GitHub Pages hosts the generated static files at [theandreyzakharov.com](https://theandreyzakharov.com/).

## Build and verify

```sh
npm ci
npm run lint
npm run build
npm run verify:build
```

The build prerenders each page with its canonical URL, language alternates, and structured data. It also generates `sitemap.xml` and `llms.txt` from the same indexable routes. Empty sections remain available at their URLs and stay out of those files.

Section metadata lives in `src/locales/en.js` and `src/locales/ru.js`. Project metadata lives in `src/projectSearchCopy.js`. The shared rules for both are in `src/seo.js`.

Each indexable route also has a bilingual counterpart and an `index.md` file generated from the same records. When adding a project or paper, include its ID in a related subject group in `scripts/page-markdown.mjs`. The build checks both topic guides and verifies document links, identifiers, gallery media and localized facts.

For credentials, run `./sync-certificates.sh` as usual. The catalog links to individual cards using the provider and document title, so renumbering archive folders leaves those links intact. GitHub Pages builds the localized catalogs on deployment. The generated files in `public/` should not be edited by hand.
