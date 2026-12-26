import { useCallback, useEffect, useRef, useState } from "react";
import galleryData from "./projectGalleryData.json";

const streamDock = "streamdock-fifine-d6pro-macos-plugins";
const rotationDelay = 8500;

function GalleryIcon({ name }) {
  const paths = {
    previous: "m14 6-6 6 6 6",
    next: "m10 6 6 6-6 6",
    pause: "M9 6v12m6-12v12",
    play: "m9 6 9 6-9 6z",
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} /></svg>;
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

function GalleryMedia({ folder, media, alt, videoLabel, playback, durations, onFinished }) {
  const image = useRef(null);
  const duration = durations?.[media];

  useEffect(() => {
    const element = image.current;
    if (!element || !duration) return;

    // Animated images have no individual playback events. Start the first
    // cycle's timer only once the image has loaded, using its frame durations.
    let timer;
    const finish = () => onFinished(media);
    const start = () => { timer = window.setTimeout(finish, duration); };
    if (element.complete) {
      if (element.naturalWidth) start();
      else finish();
    } else {
      element.addEventListener("load", start, { once: true });
      element.addEventListener("error", finish, { once: true });
    }
    return () => {
      window.clearTimeout(timer);
      element.removeEventListener("load", start);
      element.removeEventListener("error", finish);
    };
  }, [duration, media, onFinished]);

  if (Array.isArray(media)) {
    const [video, poster] = media;
    return <GalleryVideo src={folder + video} poster={folder + poster} label={alt || videoLabel} playback={playback} onFinished={() => onFinished(video)} />;
  }
  return <img ref={image} src={folder + media} alt={alt} decoding="async" draggable="false" />;
}

function GallerySlide({ folder, slide, language, text, playback, durations, onFinished }) {
  const label = slide.label?.[language];
  const mediaProps = { folder, playback, durations, onFinished };
  if (slide.kind === "comparison") {
    return (
      <div className="project-gallery__comparison">
        {label && <p className="project-gallery__location language-text">{label}</p>}
        {slide.media.map((file, index) => (
          <figure key={file}>
            <GalleryMedia {...mediaProps} media={file} alt="" />
            <figcaption className="language-text">{index === 0 ? text.projectGalleryPhoto : text.projectGalleryGenerated}</figcaption>
          </figure>
        ))}
      </div>
    );
  }
  if (slide.kind === "collage") {
    return (
      <div className="project-gallery__collage" data-wide={slide.media.length <= 4 ? "" : undefined} aria-label={label}>
        {slide.media.map((file) => (
          <div key={file}><GalleryMedia {...mediaProps} media={file} alt="" videoLabel={label} /></div>
        ))}
      </div>
    );
  }
  const media = <GalleryMedia {...mediaProps} media={slide.media[0]} alt={label} />;
  return slide.url ? (
    <a className="project-gallery__external" href={slide.url} target="_blank" rel="noopener noreferrer">{media}</a>
  ) : media;
}

function Gallery({ folder, groups, slides, durations, language, text }) {
  const [{ index, completed }, setSelection] = useState({ index: 0, completed: [] });
  const [paused, setPaused] = useState(false);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const gallery = useRef(null);
  const gesture = useRef(null);
  const swiped = useRef(false);
  const rotationStart = useRef(0);
  const slide = slides[index];
  const hasRotation = slides.length > 1;
  const playback = motionAllowed && visible && tabVisible && !paused;
  const rotating = hasRotation && playback && !hovered && !focused;
  const animationsFinished = slide.media.every((file) => (
    Array.isArray(file) ? completed.includes(file[0]) : !durations?.[file] || completed.includes(file)
  ));

  const finishMedia = useCallback((file) => {
    setSelection((selection) => {
      if (selection.index !== index || selection.completed.includes(file)) return selection;
      return { index, completed: [...selection.completed, file] };
    });
  }, [index]);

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
    if (rotating) rotationStart.current = performance.now();
  }, [index, rotating]);

  useEffect(() => {
    if (!rotating || !animationsFinished) return;
    const remaining = Math.max(0, rotationDelay - (performance.now() - rotationStart.current));
    const timer = window.setTimeout(() => {
      setSelection({ index: (index + 1) % slides.length, completed: [] });
    }, remaining);
    return () => window.clearTimeout(timer);
  }, [animationsFinished, index, rotating, slides.length]);

  const move = (direction) => setSelection((current) => ({ index: (current.index + direction + slides.length) % slides.length, completed: [] }));
  const previous = () => move(-1);
  const next = () => move(1);
  const onKeyDown = (event) => {
    if (!hasRotation || event.target.matches("select, video")) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  };
  const onPointerDown = (event) => {
    swiped.current = false;
    if (hasRotation && event.isPrimary && event.pointerType !== "mouse") {
      gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    }
  };
  const onPointerUp = (event) => {
    const start = gesture.current;
    if (start?.id !== event.pointerId) return;
    gesture.current = null;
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
      <div
        className="project-gallery__stage"
        data-kind={slide.kind}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { gesture.current = null; }}
        onClickCapture={(event) => { if (swiped.current) event.preventDefault(); }}
      >
        <div className="project-gallery__slide" key={index}>
          <GallerySlide folder={folder} slide={slide} language={language} text={text} playback={playback} durations={durations} onFinished={finishMedia} />
        </div>
      </div>
      {hasRotation && (
        <div className="project-gallery__footer">
          {groups && (
            <select className="language-text-control" value={slide.group} aria-label={text.projectGalleryGroup} onChange={(event) => setSelection({ index: Number(event.target.value), completed: [] })}>
              {groups.map(({ label, start }) => <option key={start} value={start}>{label[language]}</option>)}
            </select>
          )}
          <div className="project-gallery__controls">
            <button type="button" onClick={previous} aria-label={text.projectGalleryPrevious} title={text.projectGalleryPrevious}><GalleryIcon name="previous" /></button>
            <output aria-live={rotating ? "off" : "polite"}>{index + 1} / {slides.length}</output>
            <button type="button" onClick={next} aria-label={text.projectGalleryNext} title={text.projectGalleryNext}><GalleryIcon name="next" /></button>
            {motionAllowed && (
              <button type="button" onClick={() => setPaused((value) => !value)} aria-label={paused ? text.projectGalleryPlay : text.projectGalleryPause} title={paused ? text.projectGalleryPlay : text.projectGalleryPause}>
                <GalleryIcon name={paused ? "play" : "pause"} />
              </button>
            )}
          </div>
        </div>
      )}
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
    fetch(folder + "gallery.json", { signal: controller.signal })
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
        const slides = [];
        const groups = (data.groups ?? data).map(({ label, pages }) => {
          const start = slides.length;
          for (const media of pages) slides.push({ kind: "collage", media, label, group: start });
          return { label, start };
        });
        setGallery({ slides, groups, animationDurations });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [folder, projectId, total]);

  if (!first) return null;
  return <Gallery folder={folder} slides={gallery?.slides ?? [first]} groups={gallery?.groups} durations={gallery?.animationDurations} language={language} text={text} />;
}
