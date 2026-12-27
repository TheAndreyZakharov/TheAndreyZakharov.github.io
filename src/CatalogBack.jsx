import { useEffect, useRef } from "react";

export default function CatalogBack({ theme, label, href, onBack, cardRef }) {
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
    <a ref={link} className="project-back" data-theme={theme} href={href} onClick={onBack} aria-label={label} title={label}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6 6-6-6 6-6" /></svg>
    </a>
  );
}
