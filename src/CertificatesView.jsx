import animateLayout from "./animateLayout.js";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import certificateId from "./certificateId.js";
import certificateManifest from "./certificates.json";

import { siteOrigin, pathFor } from "./seo.js";

// Keep the archive metadata in this lazy-loaded view, including when prerendering.
const providers = certificateManifest.providers.map(provider => ({
  ...provider,
  documents: provider.documents.map(doc => ({ ...doc, anchor: certificateId(provider.name, doc.title) })),
}));

const CertificateMetadata = memo(function CertificateMetadata({ language }) {
  const url = siteOrigin + pathFor("certificates", language);
  const documents = providers.flatMap(({ name, documents }) => documents.map(({ title, pages, anchor }) => ({
    url: url + "#" + anchor,
    "@type": "DigitalDocument", name: title,
    publisher: { "@type": "Organization", name },
    about: { "@id": siteOrigin + "/#person" },
    image: pages.map((page) => siteOrigin + page),
  })));
  const data = {
    "@context": "https://schema.org",
    "@id": url + "#webpage",
    "@type": "CollectionPage",
    mainEntity: { "@type": "ItemList", numberOfItems: documents.length, itemListElement: documents },
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
});

const mobileRenderingQuery = "(max-width: 680px), (hover: none) and (pointer: coarse)";

function LanguageText({ children }) {
  return <span className="language-text">{children}</span>;
}

function highlightSearchMatch(value, pattern) {
  if (!pattern) return value;
  return value.split(pattern).map((part, index) => (
    index % 2 === 0 ? part : <mark className="certificate-search-match" key={index}>{part}</mark>
  ));
}

function ArrowUpIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5" /><path d="m6.5 11.5 5.5-6 5.5 6" /></svg>;
}

function SearchIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.5 15.5 5 5" /></svg>;
}

function ChevronIcon() {
  return <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>;
}

function useMediaQuery(query) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}
function pageCountLabel(count, language) {
  if (language === "ru") {
    if (count % 10 === 1 && count % 100 !== 11) return `${count} страница`;
    if ([2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100)) return `${count} страницы`;
    return `${count} страниц`;
  }
  return `${count} ${count === 1 ? "page" : "pages"}`;
}

function viewerPanelSize(imageRatio, viewport) {
  const ratio = Number.isFinite(imageRatio) && imageRatio > 0 ? imageRatio : 1.4;
  const mobile = viewport.width <= 480;
  const edgePadding = mobile ? 20 : 44;
  const maxPanelWidth = Math.min(viewport.width - edgePadding, 1280);
  const maxPanelHeight = Math.min(viewport.height - edgePadding, 1100);
  const horizontalChrome = mobile ? 22 : 34;
  const verticalChrome = mobile ? 88 : 104;
  const maxImageWidth = Math.max(160, maxPanelWidth - horizontalChrome);
  const maxImageHeight = Math.max(160, maxPanelHeight - verticalChrome);
  const imageWidth = Math.min(maxImageWidth, maxImageHeight * ratio);
  const imageHeight = imageWidth / ratio;
  return {
    width: `${Math.round(imageWidth + horizontalChrome)}px`,
    height: `${Math.round(imageHeight + verticalChrome)}px`,
  };
}

// Viewer and scroll state change frequently. Keep the archive independent of both.
const CertificateCatalog = memo(function CertificateCatalog({ language, text, openCertificate }) {
  const isMobileArchive = useMediaQuery(mobileRenderingQuery);
  const [query, setQuery] = useState("");
  const [showContents, setShowContents] = useState(false);
  const [contentsMotion, setContentsMotion] = useState("");
  const providerScrollTimer = useRef(null);
  const providerScrollFrame = useRef(null);
  const terms = [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))].sort((a, b) => b.length - a.length);
  const matchPattern = terms.length
    ? new RegExp("(" + terms.map(term => term.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&")).join("|") + ")", "giu")
    : null;
  const visibleProviders = providers.map((provider, originalIndex) => ({
    ...provider,
    originalIndex,
    documents: provider.documents.filter(document => {
      const text = `${provider.name} ${document.title}`.toLowerCase();
      return terms.every(term => text.includes(term));
    }),
  })).filter((provider) => provider.documents.length > 0);

  useEffect(() => () => {
    if (providerScrollTimer.current) window.clearTimeout(providerScrollTimer.current);
    if (providerScrollFrame.current) window.cancelAnimationFrame(providerScrollFrame.current);
  }, []);

  const toggleContents = () => {
    setShowContents((isOpen) => {
      const nextIsOpen = !isOpen;
      setContentsMotion(nextIsOpen ? "disclosure-icon--opening" : "disclosure-icon--closing");
      return nextIsOpen;
    });
  };

  const scrollToProvider = (index) => {
    const scroll = () => {
      const target = document.getElementById(`certificate-provider-${index}`);
      if (!target) return;
      const scrollRoot = document.scrollingElement || document.documentElement;
      let previousTop = null;
      let stableFrames = 0;
      let frameCount = 0;
      const measure = () => {
        const currentTarget = document.getElementById(`certificate-provider-${index}`);
        if (!currentTarget) return;
        const headerBottom = document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
        const topOffset = Math.max(20, headerBottom + 16);
        const currentTop = Math.round(currentTarget.getBoundingClientRect().top + window.scrollY - topOffset);
        stableFrames = currentTop === previousTop ? stableFrames + 1 : 0;
        previousTop = currentTop;
        frameCount += 1;
        if (stableFrames >= 2 || frameCount >= 30) {
          const maxTop = Math.max(0, scrollRoot.scrollHeight - window.innerHeight);
          window.scrollTo({ top: Math.min(Math.max(0, currentTop), maxTop), behavior: "smooth" });
          return;
        }
        providerScrollFrame.current = window.requestAnimationFrame(measure);
      };
      measure();
    };
    if (providerScrollTimer.current) window.clearTimeout(providerScrollTimer.current);
    if (providerScrollFrame.current) window.cancelAnimationFrame(providerScrollFrame.current);
    providerScrollTimer.current = window.setTimeout(() => {
      providerScrollFrame.current = window.requestAnimationFrame(scroll);
    }, showContents ? 650 : 0);
  };

  return (
    <section className="profile-card certificate-page">
      <div className="certificate-page__content">
      <header className="certificate-page-header"><h1><LanguageText>{text.certificatePageTitle}</LanguageText></h1></header>
      <div ref={animateLayout} className="certificate-summary">
        <div><strong>{certificateManifest.totalDocuments}</strong><span><LanguageText>{text.totalDocuments}</LanguageText></span></div>
        <div><strong>{certificateManifest.providers.length}</strong><span><LanguageText>{text.totalPlatforms}</LanguageText></span></div>
        <div><strong>{certificateManifest.totalPages}</strong><span><LanguageText>{text.totalPages}</LanguageText></span></div>
      </div>
      <div className="certificate-toolbar">
        <label className="certificate-search"><SearchIcon /><input className="language-text-control" value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder={text.certificateSearch} aria-label={text.certificateSearch} /></label>
      </div>
      {visibleProviders.length > 0 && <nav className={`certificate-toc ${showContents ? "certificate-toc--open" : ""}`} aria-label={text.certificateContents}>
        <div className="certificate-toc__control">
          <div className="certificate-toc__center" onClick={toggleContents}>
            <h2><button className="certificate-toc-title" type="button" aria-expanded={showContents} aria-controls="certificate-toc-panel"><LanguageText>{text.certificateContents}</LanguageText></button></h2>
            <button className="certificate-toc-toggle" type="button" aria-expanded={showContents} aria-controls="certificate-toc-panel" aria-label={text.certificateContents}>
              <span className={`disclosure-icon ${contentsMotion}`} aria-hidden="true"><ChevronIcon /></span>
            </button>
          </div>
        </div>
        <div className="certificate-toc-panel" id="certificate-toc-panel">
          <div className="certificate-toc-panel__inner">
            <div>{visibleProviders.map((provider, index) => <button type="button" onClick={() => scrollToProvider(provider.originalIndex)} style={{ "--toc-delay": `${index * 22}ms`, "--toc-close-delay": `${(visibleProviders.length - index) * 12}ms` }} key={provider.name}><span>{provider.name}</span><small>{provider.documents.length}</small></button>)}</div>
          </div>
        </div>
      </nav>}
      {visibleProviders.length > 0 ? (
        <div className="certificate-groups" data-search-active={matchPattern ? "" : undefined}>
          {visibleProviders.map((provider) => (
            <section className="certificate-group" id={`certificate-provider-${provider.originalIndex}`} key={provider.name}>
              <div className="certificate-group__heading"><h2>{highlightSearchMatch(provider.name, matchPattern)}</h2><span>{provider.documents.length}</span></div>
              <div ref={animateLayout} className="certificate-grid">
                {provider.documents.map((certificate) => {
                  const dimensions = certificate.pageDimensions?.[0] ?? { width: 1400, height: 1000 };
                  return (
                  <a id={certificate.anchor} className="certificate-card" href={certificate.pages[0]} aria-haspopup="dialog"
                    aria-label={`${certificate.title}, ${provider.name}, ${pageCountLabel(certificate.pages.length, language)}`}
                    key={certificate.anchor}
                    onKeyDown={event => {
                      if (event.key === " ") {
                        event.preventDefault();
                        if (!event.repeat) event.currentTarget.click();
                      }
                    }}
                    onClick={event => {
                      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                      event.preventDefault();
                      openCertificate(provider.name, certificate);
                    }}>
                    <img loading={isMobileArchive ? "eager" : "lazy"} decoding="async" width={dimensions.width} height={dimensions.height} src={certificate.thumbnails?.[0] ?? certificate.pages[0]} alt={`${certificate.title} — ${provider.name}`} />
                    <span>{highlightSearchMatch(certificate.title, matchPattern)}</span>
                    <small><LanguageText>{pageCountLabel(certificate.pages.length, language)}</LanguageText></small>
                  </a>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : <p className="certificate-empty"><LanguageText>{text.certificatePageEmpty}</LanguageText></p>}
      </div>
    </section>
  );
});

function PageArrow({ direction, label, onTurn }) {
  return (
    <button type="button" className={`certificate-arrow certificate-arrow--${direction}`} aria-label={label}
      onClick={() => onTurn(direction === "previous" ? -1 : 1)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={direction === "previous" ? "m14 6-6 6 6 6" : "m10 6 6 6-6 6"} /></svg>
    </button>
  );
}

function CertificatesView({ theme, text, language }) {
  const [activeCertificate, setActiveCertificate] = useState(null);
  const [certificateImageLoading, setCertificateImageLoading] = useState(false);
  const [activeOrientation, setActiveOrientation] = useState("landscape");
  const [activeImageRatio, setActiveImageRatio] = useState(1.4);
  const [activePage, setActivePage] = useState(0);
  const [previousPage, setPreviousPage] = useState(null);
  const [pageDirection, setPageDirection] = useState("");
  const [viewport, setViewport] = useState(() => ({ width: typeof window === "undefined" ? 1280 : window.innerWidth, height: typeof window === "undefined" ? 800 : window.innerHeight }));
  const [showScrollActions, setShowScrollActions] = useState(false);
  const [viewerClosing, setViewerClosing] = useState(false);
  const viewerCloseTimer = useRef(null);
  const pageFlipRequest = useRef(0);
  const pagePreview = useRef(null);
  const cancelPreview = useCallback(() => {
    pageFlipRequest.current += 1;
    const image = pagePreview.current;
    if (!image) return;
    pagePreview.current = null;
    image.onload = null;
    image.onerror = null;
    image.removeAttribute("src");
  }, []);

  const closeViewer = useCallback(() => {
    if (!activeCertificate || viewerClosing) return;
    cancelPreview();
    setViewerClosing(true);
    viewerCloseTimer.current = window.setTimeout(() => {
      setActiveCertificate(null);
      setViewerClosing(false);
      viewerCloseTimer.current = null;
    }, 300);
  }, [activeCertificate, viewerClosing, cancelPreview]);

  const changeViewerPage = useCallback((direction) => {
    if (viewerClosing || !activeCertificate || activeCertificate.pages.length < 2) return;
    cancelPreview();
    const nextPage = (activePage + direction + activeCertificate.pages.length) % activeCertificate.pages.length;
    const request = pageFlipRequest.current;
    const preview = new Image();
    pagePreview.current = preview;
    let finished = false;
    const showNextPage = () => {
      if (finished || request !== pageFlipRequest.current) return;
      finished = true;
      preview.onload = null;
      preview.onerror = null;
      if (pagePreview.current === preview) pagePreview.current = null;
      const ratio = preview.naturalWidth > 0 && preview.naturalHeight > 0
        ? preview.naturalWidth / preview.naturalHeight
        : activeImageRatio;
      setPageDirection(direction > 0 ? "next" : "previous");
      setPreviousPage(activePage);
      setActiveOrientation(ratio < 1 ? "portrait" : "landscape");
      setActiveImageRatio(ratio);
      setActivePage(nextPage);
    };
    preview.onerror = showNextPage;
    preview.onload = () => {
      preview.onload = null;
      if (typeof preview.decode !== "function") {
        showNextPage();
        return;
      }
      preview.decode().catch(() => {}).finally(showNextPage);
    };
    preview.src = activeCertificate.pages[nextPage];
    if (preview.complete && preview.naturalWidth > 0) preview.onload();
  }, [activeCertificate, activeImageRatio, activePage, cancelPreview, viewerClosing]);

  useEffect(() => () => {
    if (viewerCloseTimer.current) window.clearTimeout(viewerCloseTimer.current);
    cancelPreview();
  }, [cancelPreview]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = Math.max(
        window.scrollY,
        document.documentElement.scrollTop,
        document.body.scrollTop,
      );
      setShowScrollActions(scrollTop > 220);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("scroll", handleScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("scroll", handleScroll, true);
    };
  }, []);

  useEffect(() => {
    if (!activeCertificate) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeViewer();
      if (event.key === "ArrowLeft") changeViewerPage(-1);
      if (event.key === "ArrowRight") changeViewerPage(1);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeCertificate, changeViewerPage, closeViewer]);

  useEffect(() => {
    if (!activeCertificate) return undefined;
    const handleResize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [activeCertificate]);

  const openCertificate = useCallback((providerName, certificate) => {
    setViewport({ width: window.innerWidth, height: window.innerHeight });
    if (viewerCloseTimer.current) window.clearTimeout(viewerCloseTimer.current);
    pageFlipRequest.current += 1;
    const dimensions = certificate.pageDimensions?.[0] ?? { width: 1400, height: 1000 };
    setViewerClosing(false);
    setCertificateImageLoading(true);
    setActiveOrientation(dimensions.height > dimensions.width ? "portrait" : "landscape");
    setActiveImageRatio(dimensions.width / dimensions.height);
    setActiveCertificate({ ...certificate, providerName });
    setActivePage(0);
    setPreviousPage(null);
    setPageDirection("");
  }, []);

  const swipe = useRef(null);
  const swiped = useRef(false);
  const startSwipe = (event) => {
    swiped.current = false;
    swipe.current = event.isPrimary && event.pointerType !== "mouse"
      ? { id: event.pointerId, x: event.clientX, y: event.clientY }
      : null;
  };
  const endSwipe = (event) => {
    const start = swipe.current;
    swipe.current = null;
    if (start?.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 42 || Math.abs(dx) <= Math.abs(dy) * 1.25) return;
    swiped.current = true;
    changeViewerPage(dx < 0 ? 1 : -1);
  };

  const scrollToTop = () => {
    const scrollRoot = document.scrollingElement || document.documentElement;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    scrollRoot.scrollTo({ top: 0, behavior });
  };

  return (
    <>
      <CertificateMetadata language={language} />
      <main className={`page-shell page-shell--certificates ${activeCertificate && !viewerClosing ? "page-shell--viewer-open" : ""}`} data-theme={theme}>
        <CertificateCatalog language={language} text={text} openCertificate={openCertificate} />
      </main>
      <div className={`certificate-sticky-actions ${showScrollActions ? "certificate-sticky-actions--visible" : ""} ${activeCertificate && !viewerClosing ? "certificate-sticky-actions--viewer-open" : ""}`} data-theme={theme}>
        <button type="button" onClick={scrollToTop} aria-label={text.toTop} title={text.toTop}><ArrowUpIcon /></button>
      </div>
      {activeCertificate && (
        <div className={`certificate-viewer ${viewerClosing ? "certificate-viewer--closing" : ""}`} data-theme={theme} role="dialog" aria-modal="true" aria-label={activeCertificate.title}>
          <button className="certificate-viewer__backdrop" type="button" onClick={closeViewer} aria-label={text.close} />
          <div className={`certificate-viewer__panel certificate-viewer__panel--${activeOrientation}`} style={viewerPanelSize(activeImageRatio, viewport)}>
            <div className="certificate-viewer__header">
              <div><strong>{activeCertificate.title}</strong><small>{activeCertificate.providerName}</small></div>
              <div className="resume-viewer__actions">
                <button className="resume-viewer__action" type="button" onClick={closeViewer} aria-label={text.close} title={text.close}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
                </button>
              </div>
            </div>
            <div className="certificate-viewer__media" data-multiple={activeCertificate.pages.length > 1 || undefined}
              onPointerDown={startSwipe} onPointerUp={endSwipe} onPointerCancel={() => { swipe.current = null; }}
              onClickCapture={(event) => {
                // A swipe starting on an edge can also produce a button click.
                if (swiped.current && event.detail) event.stopPropagation();
              }}>
              {activeCertificate.pages.length > 1 && <PageArrow direction="previous" label={text.previous} onTurn={changeViewerPage} />}
              <div className="certificate-viewer__page-stack">
                <img className="certificate-viewer__page certificate-viewer__page--back" src={activeCertificate.pages[previousPage ?? activePage]} alt="" aria-hidden="true" />
                <img key={`${activeCertificate.title}-${activePage}`} className={`certificate-viewer__page certificate-viewer__page--current ${pageDirection ? `certificate-viewer__page--${pageDirection}` : ""}`} onLoad={(event) => { setCertificateImageLoading(false); setActiveOrientation(event.currentTarget.naturalHeight > event.currentTarget.naturalWidth ? "portrait" : "landscape"); setActiveImageRatio(event.currentTarget.naturalWidth / event.currentTarget.naturalHeight); }} onAnimationEnd={(event) => { if (event.animationName === "certificate-page-fade-in") { setPreviousPage(null); setPageDirection(""); } }} onError={() => { setCertificateImageLoading(false); setPreviousPage(null); setPageDirection(""); }} src={activeCertificate.pages[activePage]} alt={`${activeCertificate.title}, ${pageCountLabel(activePage + 1, language)}`} />
                {certificateImageLoading && <span className="certificate-viewer__loading" role="status" aria-label={text.loadingCertificate}><span className="certificate-viewer__spinner" aria-hidden="true" /></span>}
              </div>
              {activeCertificate.pages.length > 1 && <PageArrow direction="next" label={text.next} onTurn={changeViewerPage} />}
            </div>
            <div className="certificate-viewer__footer"><span>{activePage + 1} / {activeCertificate.pages.length}</span><span><LanguageText>{pageCountLabel(activeCertificate.pages.length, language)}</LanguageText></span></div>
          </div>
        </div>
      )}
    </>
  );
}

export default CertificatesView;
