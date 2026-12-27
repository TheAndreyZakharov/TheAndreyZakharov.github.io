import { useEffect, useId, useRef, useState } from "react";

export default function SearchOptions({ search, label, activeCount, children }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const toolbar = useRef(null);
  const trigger = useRef(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event) => {
      if (toolbar.current && !toolbar.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  return (
    <div className="search-options" ref={toolbar} onKeyDown={(event) => {
      if (!open || event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      trigger.current.focus();
    }}>
      {search}
      <button className="search-options__trigger" ref={trigger} type="button" aria-label={label} title={label} aria-expanded={open} aria-controls={id} data-active={activeCount > 0 ? "" : undefined} onClick={() => setOpen((value) => !value)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9m4 0h3M4 12h3m4 0h9M4 17h11m4 0h1M13 5v4M7 10v4m8 1v4" /></svg>
        <span className="language-text">{label}</span>
        {activeCount > 0 && <small>{activeCount}</small>}
      </button>
      <div className="search-options__panel" id={id} data-open={open ? "" : undefined} inert={!open}>
        <div className="search-options__panel-clip">
          <div className="search-options__panel-content">{children}</div>
        </div>
      </div>
    </div>
  );
}
