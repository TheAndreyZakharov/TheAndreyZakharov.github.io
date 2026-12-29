import { useCallback, useEffect, useRef, useState } from "react";
import galleryData from "./projectGalleryData.json" with { type: "json" };

const streamDock = "streamdock-fifine-d6pro-macos-plugins";
const rotationDelay = 8500;

function GalleryIcon({ name }) {
  const path = name === "previous" ? "m14 6-6 6 6 6" : "m10 6 6 6-6 6";
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>;
}

function GalleryVideo({ src, poster, label, playback, onFinished }) {
  const video = useRef(null);
  const [manualPlayback, setManualPlayback] = useState(false);

  useEffect(() => {
    const element = video.current;
    if (playback) element.play().catch((error) => {
      if (error.name === "NotAllowedError") setManualPlayback(true);
    });
    else element.pause();
  }, [playback]);

  const finish = (event) => {
    onFinished();
    if (playback && !manualPlayback) event.currentTarget.play().catch(() => {});
  };

  return <video ref={video} src={src} poster={poster} aria-label={label} muted playsInline controls={!playback || manualPlayback} preload="none" onEnded={finish} onError={onFinished} />;
}

function GalleryMedia({ folder, media, alt, videoLabel, playback, durations, onFinished, preview }) {
  const image = useRef(null);
  const duration = durations?.[media];

  useEffect(() => {
    const element = image.current;
    if (!playback || preview || !element || !duration) return;

    // Animated images have no individual playback events. Start the first
    // cycle's timer only once the image has loaded, using its frame durations.
    let cancelled = false;
    let timer;
    const finish = () => onFinished(media);
    const start = () => {
      element.decode().catch(() => {}).then(() => {
        if (!cancelled) timer = window.setTimeout(finish, duration);
      });
    };
    if (element.complete) {
      if (element.naturalWidth) start();
      else finish();
    } else {
      element.addEventListener("load", start, { once: true });
      element.addEventListener("error", finish, { once: true });
    }
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      element.removeEventListener("load", start);
      element.removeEventListener("error", finish);
    };
  }, [duration, media, onFinished, playback, preview]);

  if (Array.isArray(media)) {
    const [video, poster] = media;
    if (preview) return <img src={folder + poster} alt="" loading="lazy" decoding="async" draggable="false" />;
    return <GalleryVideo src={folder + video} poster={folder + poster} label={alt || videoLabel} playback={playback} onFinished={() => onFinished(video)} />;
  }
  const src = folder + (preview && duration ? `previews/${media}.webp` : media);
  return <img key={src} ref={image} src={src} alt={alt} loading={preview ? "lazy" : undefined} decoding="async" draggable="false" />;
}

function galleryCaption(slide, language) {
  return slide.kind === "comparison" || slide.kind === "collage" ? slide.label?.[language] : null;
}

function GalleryCaptions({ slides, current, language }) {
  const labels = [...new Set(slides.map((slide) => galleryCaption(slide, language)).filter(Boolean))];
  if (!labels.length) return null;
  const active = galleryCaption(current, language);
  return (
    <div className="project-gallery__captions language-text" aria-hidden={!active}>
      {labels.map((label) => (
        <span key={label} aria-hidden={label !== active}>{label}</span>
      ))}
    </div>
  );
}

function GallerySlide({ folder, slide, language, playback, durations, onFinished, preview }) {
  const label = slide.label?.[language];
  const mediaProps = { folder, playback, durations, onFinished, preview };
  if (slide.kind === "comparison") {
    const descriptions = language === "ru" ? ["Фотография", "Генерация в Minecraft"] : ["Photograph", "Generated in Minecraft"];
    return (
      <div className="project-gallery__comparison">
        {slide.media.map((file, index) => (
          <figure key={file}>
            <GalleryMedia {...mediaProps} media={file} alt={preview ? "" : `${descriptions[index]}: ${label}`} />
          </figure>
        ))}
      </div>
    );
  }
  if (slide.kind === "collage") {
    const media = preview ? slide.media.slice(0, 6) : slide.media;
    return (
      <div className="project-gallery__collage" data-wide={media.length <= 4 ? "" : undefined}>
        {media.map((file) => (
          <div key={file}><GalleryMedia {...mediaProps} media={file} alt="" videoLabel={label} /></div>
        ))}
      </div>
    );
  }
  return <GalleryMedia {...mediaProps} media={slide.media[0]} alt={label} />;
}

function Gallery({ folder, slides, durations, language, text }) {
  const [{ position, completed }, setSelection] = useState({ position: 0, completed: [] });
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [touching, setTouching] = useState(false);
  const gallery = useRef(null);
  const stage = useRef(null);
  const gesture = useRef(null);
  const swiped = useRef(false);
  const rotationStart = useRef(0);
  const index = ((position % slides.length) + slides.length) % slides.length;
  const slide = slides[index];
  const hasRotation = slides.length > 1;
  const offsets = hasRotation ? [-3, -2, -1, 0, 1, 2, 3] : [0];
  const playback = motionAllowed && visible && tabVisible;
  const rotating = hasRotation && playback && !hovered && !focused && !touching;
  const animationsFinished = slide.media.every((file) => (
    Array.isArray(file) ? completed.includes(file[0]) : !durations?.[file] || completed.includes(file)
  ));

  const finishMedia = useCallback((file) => {
    setSelection((selection) => {
      if (selection.position !== position || selection.completed.includes(file)) return selection;
      return { position, completed: [...selection.completed, file] };
    });
  }, [position]);
  const move = useCallback((direction) => {
    setSelection((current) => ({ position: current.position + direction, completed: [] }));
  }, []);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const sync = () => setMotionAllowed(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const sync = () => setTabVisible(!document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.25 });
    observer.observe(gallery.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!hasRotation) return;
    const element = stage.current;
    let lastWheel = -Infinity;
    let distance = 0;
    let moved = false;

    const onWheel = (event) => {
      const { deltaMode, deltaX, deltaY } = event;
      if (event.ctrlKey || Math.abs(deltaX) <= Math.abs(deltaY) * 1.2) return;
      if (event.cancelable) event.preventDefault();

      // Momentum events belong to the same gesture until scrolling stops.
      const now = performance.now();
      if (now - lastWheel > 180) {
        distance = 0;
        moved = false;
      }
      lastWheel = now;
      if (moved) return;
      const unit = deltaMode === 1 ? 16 : deltaMode === 2 ? element.clientWidth : 1;
      distance += deltaX * unit;
      if (Math.abs(distance) >= 42) {
        moved = true;
        move(distance > 0 ? 1 : -1);
      }
    };

    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [hasRotation, move]);

  useEffect(() => {
    if (rotating) rotationStart.current = performance.now();
  }, [position, rotating]);

  useEffect(() => {
    if (!rotating || !animationsFinished) return;
    const remaining = Math.max(0, rotationDelay - (performance.now() - rotationStart.current));
    const timer = window.setTimeout(() => {
      if (!document.hidden) move(1);
    }, remaining);
    return () => window.clearTimeout(timer);
  }, [animationsFinished, move, position, rotating]);

  const onKeyDown = (event) => {
    if (!hasRotation || event.target.matches("video")) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  };
  const onPointerDown = (event) => {
    swiped.current = false;
    if (hasRotation && event.isPrimary && event.pointerType !== "mouse") {
      gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
      setTouching(true);
    }
  };
  const endTouch = () => {
    gesture.current = null;
    setTouching(false);
  };
  const onPointerUp = (event) => {
    const start = gesture.current;
    if (start?.id !== event.pointerId) return;
    endTouch();
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 42 || Math.abs(dx) <= Math.abs(dy) * 1.25) return;
    swiped.current = true;
    move(dx < 0 ? 1 : -1);
  };

  return (
    <section
      className="project-gallery"
      ref={gallery}
      aria-label={text.projectGallery}
      onKeyDown={onKeyDown}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") setHovered(false); }}
      onFocus={() => setFocused(true)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
    >
      {hasRotation && (
        <div className="project-gallery__toolbar">
          <output aria-live={rotating ? "off" : "polite"}>{index + 1} / {slides.length}</output>
        </div>
      )}
      <div
        className="project-gallery__stage"
        data-comparison={slide.kind === "comparison" ? "" : undefined}
        ref={stage}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={(event) => { if (gesture.current?.id === event.pointerId) endTouch(); }}
        onClickCapture={(event) => {
          if (swiped.current && event.detail > 0) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        <GalleryCaptions slides={slides} current={slide} language={language} />
        <div className="project-gallery__track">
          {offsets.map((offset) => {
            const active = offset === 0;
            const slideIndex = ((index + offset) % slides.length + slides.length) % slides.length;
            return (
              <div className="project-gallery__slide" key={position + offset} data-offset={offset} style={{ "--offset": offset }} aria-hidden={!active} inert={!active}>
                {Math.abs(offset) <= 2 && (
                  <GallerySlide folder={folder} slide={slides[slideIndex]} language={language} playback={active && playback} durations={durations} onFinished={finishMedia} preview={!active} />
                )}
              </div>
            );
          })}
        </div>
        {hasRotation && [-1, 1].map((offset) => {
          const direction = offset < 0 ? "previous" : "next";
          const label = offset < 0 ? text.projectGalleryPrevious : text.projectGalleryNext;
          return (
            <button className={`project-gallery__side project-gallery__side--${direction}`} type="button" onClick={() => move(offset)} aria-label={label} key={offset}>
              <GalleryIcon name={direction} />
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default function ProjectGallery({ projectId, language, text }) {
  const folder = `/project-media/${projectId}/`;
  const first = galleryData[projectId]?.first;
  const total = galleryData[projectId]?.total ?? 0;
  const [gallery, setGallery] = useState(null);

  useEffect(() => {
    if (total < 2) return;
    const controller = new AbortController();
    fetch(folder + "gallery.json", { cache: "no-cache", signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Gallery unavailable");
        return response.json();
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        const { animationDurations } = data;
        if (projectId !== streamDock) {
          setGallery({ slides: data.slides ?? data, animationDurations });
          return;
        }
        const slides = (data.groups ?? data).flatMap(({ label, pages }) => (
          pages.map((media) => ({ kind: "collage", media, label }))
        ));
        setGallery({ slides, animationDurations });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [folder, projectId, total]);

  if (!first) return null;
  return <Gallery folder={folder} slides={gallery?.slides ?? [first]} durations={gallery?.animationDurations} language={language} text={text} />;
}
