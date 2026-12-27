import SearchOptions from "./SearchOptions.jsx";

export default function CatalogSearch({ text, query, onQuery, options, onOptions, years, sortLabel, yearLabel, types, typeLabel, resultStatus }) {
  const hasActiveOptions = Boolean(options.types?.length) || options.years.length > 0 || options.sort !== "newest";
  return (
    <SearchOptions label={text.projectSearchOptions} active={hasActiveOptions} search={(
      <label className="project-search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.5 15.5 5 5" /></svg>
        <input className="language-text-control" type="search" value={query} onChange={(event) => onQuery(event.target.value)} placeholder={text.projectsSearch} aria-label={text.projectsSearch} />
      </label>
    )}>
      <fieldset className="search-options__group">
        <legend>{sortLabel}</legend>
        {Object.entries(text.projectSortOptions).map(([value, label]) => (
          <label key={value}><input type="radio" name="project-sort" value={value} checked={options.sort === value} onChange={() => onOptions((current) => ({ ...current, sort: value }))} />{label}</label>
        ))}
      </fieldset>
      <fieldset className="search-options__group">
        <legend>{yearLabel}</legend>
        <div className="search-options__years">
          {years.map((year) => (
            <label key={year}><input type="checkbox" checked={options.years.includes(year)} onChange={() => onOptions((current) => ({
              ...current,
              years: current.years.includes(year) ? current.years.filter((item) => item !== year) : [...current.years, year],
            }))} />{year}</label>
          ))}
        </div>
      </fieldset>
      {types && <fieldset className="search-options__group">
        <legend>{typeLabel}</legend>
        {Object.entries(types).map(([key, label]) => (
          <label key={key}>
            <input type="checkbox" checked={options.types?.includes(key) ?? false} onChange={() => onOptions(({ types = [], ...rest }) => ({
              ...rest,
              types: types.includes(key) ? types.filter((type) => type !== key) : [...types, key],
            }))} />
            {label}
          </label>
        ))}
      </fieldset>}
      {hasActiveOptions && <button className="search-options__reset" type="button" onClick={() => onOptions({ sort: "newest", years: [] })}>{text.searchOptionsReset}</button>}
      <p className="search-options__results" role="status">{resultStatus}</p>
    </SearchOptions>
  );
}
