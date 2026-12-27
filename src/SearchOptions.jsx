import { useEffect, useId, useRef, useState } from "react";

export default function SearchOptions({ search, label, active, children }) {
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
      <button className="search-options__trigger" ref={trigger} type="button" aria-label={label} title={label} aria-expanded={open} aria-controls={id} data-active={active ? "" : undefined} onClick={() => setOpen((value) => !value)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h11M3 12h8M3 18h5m9-13v14m-3-3 3 3 3-3" /></svg>
      </button>
      <div className="search-options__panel" id={id} data-open={open ? "" : undefined} inert={!open}>
        <div className="search-options__panel-clip">
          <div className="search-options__panel-content">{children}</div>
        </div>
      </div>
    </div>
  );
}
