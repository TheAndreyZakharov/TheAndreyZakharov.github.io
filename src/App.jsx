import animateLayout from "./animateLayout.js";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import "./App.css";
import ProjectsView from "./ProjectsView.jsx";
import PublicationsView from "./PublicationsView.jsx";
import resumes from "./resumes.js";
import en from "./locales/en.js";
import ru from "./locales/ru.js";
import { headMarkup, pathFor, routeFromPath } from "./seo.js";

const emailAddress = "Andrey.Zakharov.Contact@gmail.com";
const mobileRenderingQuery = "(max-width: 680px), (hover: none) and (pointer: coarse)";

function resumePreviewSource(file) {
  return file.replace("/resumes/", "/resume-previews/").replace(/\.pdf$/i, ".webp");
}

function resumePreviewFallbackSource(file) {
  return file.replace("/resumes/", "/resume-previews/").replace(/\.pdf$/i, ".png");
}

const links = [
  { name: "GitHub", handle: "TheAndreyZakharov", url: "https://github.com/TheAndreyZakharov", icon: "/icons/icons8-github-96.png", primary: true },
  { name: "Telegram", handle: "TheAndreyZakharov", url: "https://t.me/TheAndreyZakharov", icon: "/icons/icons8-telegram-96.png", primary: true },
  { name: "LinkedIn", handle: "TheAndreyZakharov", url: "https://www.linkedin.com/in/TheAndreyZakharov", icon: "/icons/icons8-linkedin-96.png", primary: true },
  { name: "ORCID", handle: "0009-0005-4280-8352", url: "https://orcid.org/0009-0005-4280-8352", icon: "/icons/orcid.svg" },
  { name: "Hugging Face", handle: "TheAndreyZakharov", url: "https://huggingface.co/TheAndreyZakharov", icon: "/icons/icons8-hf-96.png" },
  { name: "GitLab", handle: "TheAndreyZakharov", url: "https://gitlab.com/TheAndreyZakharov", icon: "/icons/gitlab_logo.svg" },
  { name: "GitVerse", handle: "TheAndreyZakharov", url: "https://gitverse.ru/TheAndreyZakharov", icon: "/icons/gitverse.png" },
  { name: "Telegram Channel", handle: "@The_Andrey_Zakharov", url: "https://t.me/The_Andrey_Zakharov", icon: "/icons/icons8-telegram-96.png" },
  { name: "Twitch", handle: "TheAndreyZakharov", url: "https://www.twitch.tv/TheAndreyZakharov", icon: "/icons/icons8-twitch-96.png" },
  { name: "YouTube", handle: "TheAndreyZakharov", url: "https://www.youtube.com/@TheAndreyZakharov", icon: "/icons/icons8-youtube-96.png" },
  { name: "Discord", handle: "TheAndreyZakharov", url: "https://discord.gg/CVtA4QDPXN", icon: "/icons/icons8-discord-96.png" },
  { name: "Kick", handle: "TheAndreyZakharov", url: "https://kick.com/theandreyzakharov", icon: "/icons/kick.png" },
  { name: "Facebook", handle: "TheAndreyZakharov", url: "https://www.facebook.com/TheAndreyZakharov", icon: "/icons/icons8-facebook-96.png" },
  { name: "Instagram", handle: "the_andrey_zakharov", url: "https://www.instagram.com/the_andrey_zakharov", icon: "/icons/icons8-instagram-96.png" },
  { name: "Threads", handle: "the_andrey_zakharov", url: "https://www.threads.com/@the_andrey_zakharov", icon: "/icons/threads.png" },
  { name: "X", handle: "iAndreyZakharov", url: "https://x.com/iAndreyZakharov", icon: "/icons/icons8-x-96.png" },
  { name: "Bluesky", handle: "theandreyzakharov.bsky.social", url: "https://main.bsky.dev/profile/theandreyzakharov.bsky.social", icon: "/icons/icons8-bluesky-96.png" },
  { name: "Reddit", handle: "TheAndreyZakharov", url: "https://www.reddit.com/user/TheAndreyZakharov", icon: "/icons/icons8-reddit-96.png" },
  { name: "Pinterest", handle: "The_Andrey_Zakharov", url: "https://ru.pinterest.com/The_Andrey_Zakharov", icon: "/icons/icons8-pinterest-96.png" },
  { name: "Spotify", handle: { en: "My profile", ru: "Мой профиль" }, url: "https://open.spotify.com/user/31xnbwxotc2ixa65z42u5obuwwxi", icon: "/icons/icons8-spotify-96.png" },
  { name: { en: "VK Page", ru: "ВК страница" }, handle: "TheAndreyZakharov", url: "https://vk.com/TheAndreyZakharov", icon: "/icons/icons8-vk-96.png" },
  { name: { en: "VK Community", ru: "ВК сообщество" }, handle: "The_Andrey_Zakharov", url: "https://vk.ru/The_Andrey_Zakharov", icon: "/icons/icons8-vk-96.png" },
  { name: { en: "VK Video", ru: "VK Видео" }, handle: "The_Andrey_Zakharov", url: "https://vkvideo.ru/@the_andrey_zakharov", icon: "/icons/vk-video.png" },
  { name: { en: "VK Live", ru: "VK Live" }, handle: "TheAndreyZakharov", url: "https://live.vkvideo.ru/theandreyzakharov", icon: "/icons/vk-live.png" },
  { name: "RUTUBE", handle: "TheAndreyZakharov", url: "https://rutube.ru/channel/81932176/", icon: "/icons/rutube_logo.png" },
  { name: "LeetCode", handle: "TheAndreyZakharov", url: "https://leetcode.com/u/TheAndreyZakharov", icon: "/icons/icons8-leetcode-96.png" },
  { name: "Chess", handle: "TheAndreyZakharov", url: "https://www.chess.com/member/TheAndreyZakharov", icon: "/icons/icons8-chess-96.png" },
  { name: "Boosty", handle: "TheAndreyZakharov", url: "https://boosty.to/theandreyzakharov", icon: "/icons/boosty_logo.png" },
  { name: "DonationAlerts", handle: "TheAndreyZakharov", url: "https://www.donationalerts.com/r/theandreyzakharov", icon: "/icons/DonationAlerts.png" },
  { name: "DonateX", handle: "TheAndreyZakharov", url: "https://donatex.gg/donate/theandreyzakharov", icon: "/icons/DonateX.svg" },
  { name: "DonatePay", handle: "TheAndreyZakharov", url: "https://new.donatepay.ru/@TheAndreyZakharov", icon: "/icons/DontePay.png" },
];

const contactLinks = [
  { name: "Email", handle: emailAddress, url: `mailto:${emailAddress}`, icon: "/icons/icons8-mail-96.png" },
  ...links.filter((link) => link.primary),
];

const resumeLanguages = ["en", "ru"];

const educationHistory = [
  {
    year: "2031",
    emphasis: "primary",
    progress: "future",
    status: { en: "Planned defense", ru: "Планируемая защита" },
    title: { en: "PhD", ru: "Аспирантура" },
    detail: {
      en: "Technical Sciences",
      ru: "Кандидат технических наук",
    },
    institution: { en: "Saint Petersburg State University of Industrial Technologies and Design (SPbSUITD)", ru: "Санкт-Петербургский государственный университет промышленных технологий и дизайна (СПбГУПТД)" },
  },
  {
    year: "2027",
    emphasis: "primary",
    progress: "future",
    status: { en: "In progress", ru: "В процессе" },
    title: { en: "Master’s Degree", ru: "Магистратура" },
    detail: {
      en: "Management · Strategic Human Resource Management",
      ru: "Менеджмент · Стратегическое управление человеческими ресурсами",
    },
    institution: { en: "Saint Petersburg State University of Aerospace Instrumentation (SUAI)", ru: "Санкт-Петербургский государственный университет аэрокосмического приборостроения (ГУАП)" },
  },
  {
    year: "2026",
    progress: "in-progress",
    progressEndpoint: true,
    status: { en: "In progress", ru: "В процессе" },
    title: { en: "Professional Development", ru: "Повышение квалификации" },
    detail: {
      en: "Digital Industry Technologies",
      ru: "Технологии цифровой промышленности",
    },
    institution: { en: "Peter the Great Saint Petersburg Polytechnic University (SPbPU)", ru: "Санкт-Петербургский политехнический университет Петра Великого (СПбПУ)" },
  },
  {
    year: "2025",
    emphasis: "primary",
    progress: "complete",
    title: { en: "Bachelor’s Degree", ru: "Бакалавриат" },
    detail: {
      en: "Software Engineering · Software Systems Design",
      ru: "Программная инженерия · Проектирование программных систем",
    },
    institution: { en: "Saint Petersburg State University of Aerospace Instrumentation (SUAI)", ru: "Санкт-Петербургский государственный университет аэрокосмического приборостроения (ГУАП)" },
  },
  {
    year: "2024",
    progress: "complete",
    title: { en: "Professional Retraining", ru: "Профессиональная переподготовка" },
    detail: {
      en: "Fundamentals of Frontend Development · Web and Multimedia Applications Developer",
      ru: "Основы фронтенд-разработки · Разработчик веб- и мультимедийных приложений",
    },
    institution: { en: "Saint Petersburg State University of Aerospace Instrumentation (SUAI)", ru: "Санкт-Петербургский государственный университет аэрокосмического приборостроения (ГУАП)" },
  },
];

const copy = { en, ru };
let certificatesViewPromise;
function loadCertificatesView() {
  certificatesViewPromise ??= import("./CertificatesView.jsx")
    .then((module) => module.default)
    .catch((error) => { certificatesViewPromise = null; throw error; });
  return certificatesViewPromise;
}

let projectDetailsPromise;
function loadProjectDetails() {
  projectDetailsPromise ??= import("./projectDetails.js")
    .then((module) => module.default)
    .catch((error) => { projectDetailsPromise = null; throw error; });
  return projectDetailsPromise;
}



function GraduationCapIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2.5 9.5 9.5-4 9.5 4-9.5 4-9.5-4Z" /><path d="M6 11.2v4.1c2.9 2.1 9.1 2.1 12 0v-4.1" /><path d="M21.5 10v5" /></svg>;
}

function ResearchIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="1" /><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(45 12 12)" /><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-45 12 12)" /></svg>;
}

function ResumeIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h7l3 3v14H7z" /><path d="M14 3.5v3h3M9.5 11h5M9.5 14h5M9.5 17h3" /></svg>;
}

function MessageIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 5.5h15v10h-9l-4.5 3v-3H4.5z" /><path d="M8 10.5h.01M12 10.5h.01M16 10.5h.01" /></svg>;
}

function ChevronIcon() {
  return <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>;
}

function SunIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3.2" /><path d="M10 1.8v2m0 12.4v2M1.8 10h2m12.4 0h2M4.2 4.2l1.4 1.4m8.8 8.8 1.4 1.4m0-11.6-1.4 1.4m-8.8 8.8-1.4 1.4" /></svg>;
}

function MoonIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16.7 12.5A7.2 7.2 0 0 1 7.5 3.3a7.3 7.3 0 1 0 9.2 9.2Z" /></svg>;
}

function SystemThemeIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path className="theme-system-icon__half" d="M10 2.4a7.6 7.6 0 0 0 0 15.2Z" /><circle cx="10" cy="10" r="7.6" /><path d="M10 2.4v15.2" /></svg>;
}

function LanguageText({ children }) {
  return <span className="language-text">{children}</span>;
}

function handleInternalLink(event, action) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  action();
}

function SocialCard({ link, language, style }) {
  const name = typeof link.name === "string" ? link.name : link.name?.[language];
  const handle = typeof link.handle === "string" ? link.handle : link.handle?.[language];
  return (
    <a className="social-link social-link--icon" href={link.url} target={link.url.startsWith("mailto:") ? undefined : "_blank"} rel={link.url.startsWith("mailto:") ? undefined : "noreferrer"} style={style}>
      <span className="social-link__content">
        <span className="social-link__icon"><img className={link.icon === "/icons/threads.png" ? "social-link__icon-image--threads" : link.icon === "/icons/vk-video.png" || link.icon === "/icons/vk-live.png" || link.icon === "/icons/kick.png" ? "social-link__icon-image--compact" : undefined} src={link.icon} alt="" /></span>
        <span className="social-link__name"><LanguageText>{name}</LanguageText></span>
        <span className="social-link__handle"><LanguageText>{handle}</LanguageText></span>
      </span>
    </a>
  );
}

function SocialsView({ theme, text, language }) {
  const [showOtherLinks, setShowOtherLinks] = useState(false);
  const [disclosureMotion, setDisclosureMotion] = useState("");
  const [socialColumns, setSocialColumns] = useState(4);
  const otherLinks = links.filter((link) => !link.primary);
  const otherRows = Math.ceil(otherLinks.length / socialColumns);

  useEffect(() => {
    const updateColumns = () => setSocialColumns(window.innerWidth <= 680 ? 3 : 4);
    window.addEventListener("resize", updateColumns, { passive: true });
    return () => window.removeEventListener("resize", updateColumns);
  }, []);

  const otherCardStyle = (index) => {
    const row = Math.floor(index / socialColumns);
    return {
      "--social-reveal-delay-open": `${0.04 + row * 0.07}s`,
      "--social-reveal-delay-close": `${Math.max(0, otherRows - row - 1) * 0.04}s`,
    };
  };

  const toggleOtherLinks = () => {
    setShowOtherLinks((isOpen) => {
      const nextIsOpen = !isOpen;
      setDisclosureMotion(nextIsOpen ? "disclosure-icon--opening" : "disclosure-icon--closing");
      return nextIsOpen;
    });
  };

  return (
    <main className="page-shell" data-theme={theme}>
      <section className="profile-card socials-page">
        <header className="socials-page-header"><h1><LanguageText>{text.socialsPageTitle}</LanguageText></h1></header>

        <section className="social-section" aria-labelledby="main-contacts-title">
          <div className="section-divider"><span id="main-contacts-title"><LanguageText>{text.mainContacts}</LanguageText></span></div>
          <nav ref={animateLayout} className="social-links social-card-grid" aria-label={text.mainContacts}>
            {contactLinks.map((link) => <SocialCard key={link.name} language={language} link={link.name === "Email" ? { ...link, name: text.email } : link} />)}
          </nav>
        </section>

        <section className={`other-section ${showOtherLinks ? "other-section--open" : ""}`} aria-labelledby="other-links-title">
          <div className="other-toggle">
            <div className="other-toggle__control" onClick={toggleOtherLinks}>
              <button className="other-toggle__label" id="other-links-title" type="button" aria-expanded={showOtherLinks} aria-controls="other-links-panel"><LanguageText>{text.otherAccounts}</LanguageText></button>
              <button className="disclosure-button" type="button" aria-expanded={showOtherLinks} aria-controls="other-links-panel" aria-label={text.otherAccounts}>
                <span className={`disclosure-icon ${disclosureMotion}`} aria-hidden="true"><ChevronIcon /></span>
              </button>
            </div>
          </div>
          <div className="other-links-panel" id="other-links-panel"><div className="other-links-panel__inner"><p className="other-links-panel__intro"><LanguageText>{text.otherAccountsIntro}</LanguageText><br /><span className="other-links-panel__note"><LanguageText>{text.otherAccountsNote}</LanguageText></span></p><nav ref={animateLayout} className="social-links social-card-grid" aria-label={text.otherAccounts}>{otherLinks.map((link, index) => <SocialCard key={link.url} language={language} link={link} style={otherCardStyle(index)} />)}</nav></div></div>
        </section>
      </section>
    </main>
  );
}

function ResumeActionIcon({ action }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {action === "preview" && (
        <><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" /></>
      )}
      {action === "download" && (
        <><path d="M12 3v12m-4-4 4 4 4-4" /><path d="M5 16v4h14v-4" /></>
      )}
      {action === "close" && <path d="m6 6 12 12M18 6 6 18" />}
    </svg>
  );
}

function ResumeList({ text, onPreview }) {
  const [selectedLanguage, setSelectedLanguage] = useState("en");
  const actions = [{ label: text.resumePreview, preview: true }, { label: text.download, preview: false }];

  return (
    <div className="resume-library">
      <div className={`resume-language-control control-group control-group--language control-group--${selectedLanguage}`} role="group" aria-label={text.resumeFileLanguage}>
        <span className="control-group__indicator" aria-hidden="true" />
        {resumeLanguages.map((version) => (
          <button key={version} type="button" className={`control-button${selectedLanguage === version ? " control-button--active" : ""}`} aria-pressed={selectedLanguage === version} onClick={() => setSelectedLanguage(version)}>
            <LanguageText>{text.resumeLanguages[version]}</LanguageText>
          </button>
        ))}
      </div>
      <ul className="resume-list" role="list" aria-label={text.resumePageTitle}>
        {resumes.map((resume) => {
          const language = selectedLanguage;
          const filename = resume.files[language] ?? resume.files.en;
          const file = `/resumes/${filename}`;
          return (
            <li className="resume-list__row" key={resume.key}>
              <span className="resume-list__role" lang="en">{resume.title}</span>
              <div className="resume-list__actions">
                {actions.map(({ label, preview }) => {
                  const actionLabel = `${label} — ${resume.title} — ${text.resumeLanguages[language]}`;
                  return (
                    <a
                      key={preview ? "preview" : "download"}
                      className="resume-list__action"
                      href={file}
                      aria-label={actionLabel}
                      title={actionLabel}
                      download={preview ? undefined : filename}
                      target={preview ? "_blank" : undefined}
                      rel={preview ? "noopener noreferrer" : undefined}
                      onClick={preview ? (event) => handleInternalLink(event, () => {
                        onPreview({ resume, language }, event.currentTarget);
                      }) : undefined}
                    >
                      <ResumeActionIcon action={preview ? "preview" : "download"} />
                    </a>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ResumeDocument({ title, file, text, switchingLanguage }) {
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [previewSource, setPreviewSource] = useState(() => resumePreviewSource(file));

  return (
    <div className={`resume-viewer__document${switchingLanguage ? " resume-viewer__document--switching" : ""}`}>
      {previewSource ? (
        <img className={`resume-viewer__preview ${previewLoaded ? "resume-viewer__preview--loaded" : ""}`} onLoad={() => setPreviewLoaded(true)} onError={() => {
          setPreviewSource(previewSource.endsWith(".webp") ? resumePreviewFallbackSource(file) : null);
        }} src={previewSource} alt={`${title}, ${text.resumeViewerAuthor}`} />
      ) : (
        <object className="resume-viewer__pdf" data={file} type="application/pdf" aria-label={title}>
          <a href={file} target="_blank" rel="noopener noreferrer"><LanguageText>{text.resumeOpenPdf}</LanguageText></a>
        </object>
      )}
    </div>
  );
}

function ResumeViewer({ resume, initialLanguage, theme, text, onClose, onStartClose }) {
  const [closing, setClosing] = useState(false);
  const [language, setLanguage] = useState(initialLanguage);
  const [switchingLanguage, setSwitchingLanguage] = useState(false);
  const closeTimer = useRef(null);
  const languageTimer = useRef(null);
  const closeButton = useRef(null);
  const nextLanguage = language === "en" ? "ru" : "en";
  const languageLabel = `${text.resumeFileLanguage}: ${text.resumeLanguages[nextLanguage]}`;
  const filename = resume.files[language] ?? resume.files.en;
  const file = `/resumes/${filename}`;

  const switchLanguage = () => {
    if (closing || languageTimer.current !== null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLanguage(nextLanguage);
      return;
    }
    setSwitchingLanguage(true);
    languageTimer.current = window.setTimeout(() => {
      languageTimer.current = null;
      setLanguage(nextLanguage);
      setSwitchingLanguage(false);
    }, 160);
  };

  const close = useCallback(() => {
    if (closing) return;
    window.clearTimeout(languageTimer.current);
    onStartClose();
    setClosing(true);
    closeTimer.current = window.setTimeout(onClose, 300);
  }, [closing, onClose, onStartClose]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") close();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [close]);

  useEffect(() => {
    closeButton.current?.focus();
    return () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
      window.clearTimeout(languageTimer.current);
    };
  }, []);

  return (
    <div className={`certificate-viewer ${closing ? "certificate-viewer--closing" : ""}`} data-theme={theme} role="dialog" aria-modal="true" aria-label={`${resume.title} — ${text.resumeLanguages[language]}`}>
      <button className="certificate-viewer__backdrop" type="button" onClick={close} aria-label={text.close} />
      <div className="certificate-viewer__panel resume-viewer__panel">
        <div className="certificate-viewer__header resume-viewer__header">
          <div><strong lang="en">{resume.title}</strong><small><LanguageText>{text.resumeViewerAuthor} · {text.resumeLanguages[language]}</LanguageText></small></div>
          <div className="resume-viewer__actions">
            <button className="resume-viewer__action" type="button" aria-label={languageLabel} title={languageLabel} onClick={switchLanguage}>
              {nextLanguage.toUpperCase()}
            </button>
            <a className="resume-viewer__action" href={file} download={filename} aria-label={text.download} title={text.download}>
              <ResumeActionIcon action="download" />
            </a>
            <button className="resume-viewer__action" ref={closeButton} type="button" aria-label={text.close} title={text.close} onClick={close}>
              <ResumeActionIcon action="close" />
            </button>
          </div>
        </div>
        <ResumeDocument key={language} title={resume.title} file={file} text={text} switchingLanguage={switchingLanguage} />
        <div className="certificate-viewer__footer"><span>{resume.title}</span><span>PDF</span></div>
      </div>
    </div>
  );
}

function SiteHeader({ language, theme, themeMode, setThemeMode, changeLanguage, view, projectId, publicationId, text, onNavigate }) {
  const innerRef = useRef(null);
  useLayoutEffect(() => {
    const inner = innerRef.current;
    const header = inner.parentElement;
    const nav = inner.querySelector(".site-nav");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let previous;
    let movement;
    let expansion;

    const observer = new ResizeObserver(() => {
      // Layout offsets exclude transforms, even when a resize reverses mid-animation.
      const row = getComputedStyle(nav).gridRowStart;
      const height = inner.offsetHeight + header.offsetHeight - header.clientHeight;
      const x = nav.offsetLeft + (nav.offsetWidth - header.clientWidth) / 2;
      const y = nav.offsetTop;
      if (previous && previous.row !== row && !reducedMotion.matches) {
        const matrix = getComputedStyle(nav).transform;
        const transform = new DOMMatrixReadOnly(matrix === "none" ? undefined : matrix);
        const dx = previous.x - x + transform.m41;
        const dy = previous.y - y + transform.m42;
        const startHeight = expansion?.playState === "running" ? header.offsetHeight : previous.height;
        movement?.cancel();
        expansion?.cancel();
        const timing = { duration: 340, easing: "cubic-bezier(.22, .75, .25, 1)" };
        movement = nav.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], timing);
        expansion = header.animate([{ height: `${startHeight}px` }, { height: `${height}px` }], timing);
      }
      previous = { x, y, height, row };
    });
    observer.observe(inner);
    return () => {
      observer.disconnect();
      movement?.cancel();
      expansion?.cancel();
    };
  }, []);

  const activeView = view;
  const navigation = [
    ["socials", text.socialsPageTitle, language === "ru" ? "Соцсети" : "Socials"],
    ["projects", text.projectsTitle, language === "ru" ? "Проекты" : "Projects"],
    ["resumes", text.resumeTitle],
    ["education", text.education],
    ["certificates", text.certificatesNav, language === "ru" ? "Сертификаты" : "Certificates"],
    ["publications", text.publicationsTitle],
    // ["patents", text.patentsTitle], // Keep the page available for a future navigation item.
  ];
  const givenName = language === "ru" ? "Андрей" : "Andrey";
  const surname = language === "ru" ? "Захаров" : "Zakharov";
  const detailId = view === "projects" ? projectId : view === "publications" ? publicationId : null;

  return (
    <header className="site-header" data-theme={theme}>
      <div className="site-header__inner" ref={innerRef}>
        <a className={`site-brand ${activeView === "home" ? "site-brand--active" : ""}`} href={pathFor("home", language)} onClick={(event) => handleInternalLink(event, () => onNavigate("home"))} aria-label={language === "ru" ? "На главную — Андрей Захаров" : "Home — Andrey Zakharov"} aria-current={activeView === "home" ? "page" : undefined}>
          <span className="site-brand__logo" aria-hidden="true">
            <img className="site-brand__logo-light" src="/logo.png" alt="" />
            <img className="site-brand__logo-dark" src="/logo_d.png" alt="" />
          </span>
          <span className="site-brand__name"><LanguageText>{givenName}</LanguageText><LanguageText>{surname}</LanguageText></span>
        </a>

        <nav className="site-nav" aria-label={language === "ru" ? "Основная навигация" : "Main navigation"}>
          {navigation.map(([key, label, compactLabel]) => (
            <a className={`site-nav__link ${activeView === key ? "site-nav__link--active" : ""}`} href={pathFor(key, language)} key={key} onPointerEnter={key === "certificates" ? () => { loadCertificatesView().catch(() => {}); } : undefined} onFocus={key === "certificates" ? () => { loadCertificatesView().catch(() => {}); } : undefined} onClick={(event) => handleInternalLink(event, () => onNavigate(key))} aria-current={activeView === key ? "page" : undefined}>
              {compactLabel ? <><span className="site-nav__label-full"><LanguageText>{label}</LanguageText></span><span className="site-nav__label-compact"><LanguageText>{compactLabel}</LanguageText></span></> : <LanguageText>{label}</LanguageText>}
            </a>
          ))}
        </nav>

        <div className="site-header__controls">
          <div className={`control-group control-group--language control-group--${language}`} aria-label={text.language}>
            <span className="control-group__indicator" aria-hidden="true" />
            {["en", "ru"].map((code) => {
              const className = language === code ? "control-button control-button--active" : "control-button";
              const label = <LanguageText>{code.toUpperCase()}</LanguageText>;
              return view === "notFound"
                ? <button key={code} type="button" className={className} lang={code} aria-pressed={language === code} onClick={() => changeLanguage(code)}>{label}</button>
                : <a key={code} className={className} href={pathFor(view, code, detailId)} lang={code} onClick={(event) => handleInternalLink(event, () => changeLanguage(code))}>{label}</a>;
            })}
          </div>
          <div className={`control-group control-group--theme control-group--${themeMode}`} aria-label={text.theme}>
            <span className="control-group__indicator" aria-hidden="true" />
            <button className={themeMode === "light" ? "control-button control-button--active" : "control-button"} type="button" onClick={() => setThemeMode("light")} title={text.light} aria-label={text.light}><SunIcon /></button>
            <button className={themeMode === "dark" ? "control-button control-button--active" : "control-button"} type="button" onClick={() => setThemeMode("dark")} title={text.dark} aria-label={text.dark}><MoonIcon /></button>
            <button className={themeMode === "system" ? "control-button control-button--active" : "control-button"} type="button" onClick={() => setThemeMode("system")} title={text.system} aria-label={text.system}><SystemThemeIcon /></button>
          </div>
        </div>
      </div>
    </header>
  );
}

function App({ initialView, initialLanguage, initialProjectId, initialPublicationId, initialCertificatesView = null, initialProjectDetails = null } = {}) {
  const [language, setLanguage] = useState(() => initialLanguage ?? (typeof window === "undefined" ? "en" : routeFromPath(window.location.pathname).language));
  const [languageTransitioning, setLanguageTransitioning] = useState(false);
  const languageTransitionTimer = useRef(null);
  const navigationRequest = useRef(0);
  const educationTimelineRef = useRef(null);
  const [view, setView] = useState(() => initialView ?? (typeof window === "undefined" ? "home" : routeFromPath(window.location.pathname).view));
  const [projectId, setProjectId] = useState(() => initialProjectId ?? (typeof window === "undefined" ? null : routeFromPath(window.location.pathname).projectId));
  const [publicationId, setPublicationId] = useState(() => initialPublicationId ?? (typeof window === "undefined" ? null : routeFromPath(window.location.pathname).publicationId));
  const [projectQuery, setProjectQuery] = useState("");
  const [projectOptions, setProjectOptions] = useState({ sort: "newest", years: [] });
  const [projectSearchUnavailable, setProjectSearchUnavailable] = useState(false);
  const [projectDetails, setProjectDetails] = useState(initialProjectDetails);
  const [activeResume, setActiveResume] = useState(null);
  const [resumeViewerClosing, setResumeViewerClosing] = useState(false);
  const resumeTrigger = useRef(null);
  const [CertificatesComponent, setCertificatesComponent] = useState(() => initialCertificatesView);
  const [themeMode, setThemeMode] = useState("system");
  const [systemTheme, setSystemTheme] = useState("light");
  const [themeInitialized, setThemeInitialized] = useState(false);
  const text = copy[language];
  const theme = themeMode === "system" ? systemTheme : themeMode;

  const ensureCertificatesView = useCallback(() => loadCertificatesView().then((component) => {
    setCertificatesComponent(() => component);
    return component;
  }), []);

  const ensureProjectDetails = useCallback(() => loadProjectDetails().then((details) => {
    setProjectDetails(details);
    return details;
  }), []);

  useEffect(() => {
    if (view !== "projects" || projectDetails) return;
    ensureProjectDetails().catch(() => setProjectSearchUnavailable(true));
  }, [view, projectDetails, ensureProjectDetails]);

  useLayoutEffect(() => {
    let savedTheme = null;
    try { savedTheme = window.localStorage.getItem("theme-mode"); } catch { /* Storage can be unavailable. */ }
    setThemeMode(["light", "dark", "system"].includes(savedTheme) ? savedTheme : "system");
    setSystemTheme(window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setThemeInitialized(true);
  }, []);

  useLayoutEffect(() => {
    const timeline = educationTimelineRef.current;
    if (view !== "education" || !timeline) return undefined;
    let active = true;

    const updateLine = () => {
      const timelineTop = timeline.getBoundingClientRect().top;
      const dots = timeline.querySelectorAll(".education-timeline__dot");
      const endDot = timeline.querySelector('[data-progress-end="true"] .education-timeline__dot');
      if (!dots.length || !endDot) return;
      const centerOffset = (dot) => {
        const rect = dot.getBoundingClientRect();
        return `${rect.top - timelineTop + rect.height / 2}px`;
      };
      timeline.style.setProperty("--education-timeline-start", centerOffset(dots[0]));
      timeline.style.setProperty("--education-timeline-end", centerOffset(dots[dots.length - 1]));
      timeline.style.setProperty("--education-progress-end", centerOffset(endDot));
    };

    updateLine();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateLine);
    observer?.observe(timeline);
    timeline.querySelectorAll(".education-timeline__item").forEach((item) => observer?.observe(item));
    window.addEventListener("resize", updateLine);
    document.fonts?.ready?.then(() => { if (active) updateLine(); });
    return () => {
      active = false;
      observer?.disconnect();
      window.removeEventListener("resize", updateLine);
    };
  }, [view, language]);

  const transitionView = useCallback((nextView, updateHistory) => {
    const update = () => {
      if (updateHistory) updateHistory();
      setView(nextView);
    };
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobileDevice = window.matchMedia(mobileRenderingQuery).matches;
    // Capturing a long page for a View Transition delays navigation while the
    // browser rasterizes it. Switch directly when either side is project-heavy.
    if (view === "certificates" || view === "projects" || nextView === "projects") {
      update();
      return;
    }
    if (nextView === view || reducedMotion || isMobileDevice || typeof document.startViewTransition !== "function") {
      update();
      return;
    }
    document.startViewTransition(update);
  }, [view]);

  useEffect(() => {
    const handleHistoryChange = () => {
      const request = ++navigationRequest.current;
      const route = routeFromPath(window.location.pathname);
      const updateRoute = () => {
        if (request !== navigationRequest.current) return;
        setLanguage(route.language);
        setProjectId(route.projectId);
        setPublicationId(route.publicationId);
        transitionView(route.view);
      };
      if (route.view === "certificates" && !CertificatesComponent) ensureCertificatesView().then(updateRoute).catch(() => window.location.reload());
      else if (route.projectId && !projectDetails) ensureProjectDetails().then(updateRoute).catch(() => window.location.reload());
      else updateRoute();
    };
    window.addEventListener("popstate", handleHistoryChange);
    return () => {
      window.removeEventListener("popstate", handleHistoryChange);
    };
  }, [transitionView, CertificatesComponent, ensureCertificatesView, projectDetails, ensureProjectDetails]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const updateSystemTheme = (event) => setSystemTheme(event.matches ? "dark" : "light");
    mediaQuery.addEventListener("change", updateSystemTheme);
    return () => mediaQuery.removeEventListener("change", updateSystemTheme);
  }, []);

  useEffect(() => {
    if (!themeInitialized) return;
    try { window.localStorage.setItem("theme-mode", themeMode); } catch { /* Storage can be unavailable. */ }
  }, [themeMode, themeInitialized]);

  useEffect(() => {
    if (view !== "resumes") {
      resumeTrigger.current = null;
      setActiveResume(null);
      setResumeViewerClosing(false);
    }
  }, [view]);

  useEffect(() => {
    if (view !== "resumes") return undefined;
    const previews = resumes.flatMap((resume) => Object.values(resume.files)).map((filename) => {
      const image = new Image();
      image.decoding = "async";
      image.src = resumePreviewSource(`/resumes/${filename}`);
      return image;
    });
    return () => previews.forEach((image) => {
      image.onload = null;
      image.onerror = null;
    });
  }, [view]);

  useEffect(() => {
    document.documentElement.lang = language;
    const template = document.createElement("template");
    template.innerHTML = headMarkup(view, language, view === "projects" ? projectId : publicationId, projectDetails?.[projectId]?.stack);
    document.head.querySelectorAll("[data-seo]").forEach((node) => node.remove());
    // Only insert the tagged elements. Formatting whitespace would accumulate on every navigation.
    document.head.append(...template.content.children);
  }, [view, language, projectId, publicationId, projectDetails]);

  useEffect(() => {
    if (!document.fonts?.load) return;
    document.fonts.load('650 48px "Manrope"', "Andrey Zakharov Андрей Захаров").catch(() => {});
  }, []);

  useEffect(() => () => {
    if (languageTransitionTimer.current) window.clearTimeout(languageTransitionTimer.current);
    document.documentElement.classList.remove("language-transitioning");
    navigationRequest.current += 1;
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.removeAttribute("data-initial-theme");
    document.documentElement.style.backgroundColor = theme === "dark" ? "#161716" : "#ecece9";
  }, [theme]);

  const navigateView = (nextView) => {
    const request = ++navigationRequest.current;
    if (nextView === "certificates" && !CertificatesComponent) {
      ensureCertificatesView().then(() => {
        if (request !== navigationRequest.current) return;
        setProjectId(null);
        setPublicationId(null);
        transitionView("certificates", () => window.history.pushState({ view: "certificates" }, "", pathFor("certificates", language)));
      }).catch(() => { if (request === navigationRequest.current) window.location.assign(pathFor("certificates", language)); });
      return;
    }
    setProjectId(null);
    setPublicationId(null);
    transitionView(nextView, () => window.history.pushState({ view: nextView }, "", pathFor(nextView, language)));
  };

  const navigateProject = (nextProjectId) => {
    const request = ++navigationRequest.current;
    const update = () => {
      if (request !== navigationRequest.current) return;
      window.history.pushState({ view: "projects" }, "", pathFor("projects", language, nextProjectId));
      setProjectId(nextProjectId);
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    if (projectDetails) update();
    else ensureProjectDetails().then(update).catch(() => {
      if (request === navigationRequest.current) window.location.assign(pathFor("projects", language, nextProjectId));
    });
  };

  const navigatePublication = (nextPublicationId) => {
    navigationRequest.current += 1;
    window.history.pushState({ view: "publications" }, "", pathFor("publications", language, nextPublicationId));
    setPublicationId(nextPublicationId);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const changeLanguage = (nextLanguage) => {
    try { window.localStorage.setItem("site-language", nextLanguage); } catch { /* Storage can be unavailable. */ }
    if (nextLanguage === language) return;
    navigationRequest.current += 1;
    if (languageTransitionTimer.current) window.clearTimeout(languageTransitionTimer.current);
    setLanguageTransitioning(true);
    document.documentElement.classList.add("language-transitioning");
    if (view !== "notFound") {
      window.history.pushState({ view }, "", pathFor(view, nextLanguage, view === "projects" ? projectId : publicationId));
    }
    setLanguage(nextLanguage);
    languageTransitionTimer.current = window.setTimeout(() => {
      setLanguageTransitioning(false);
      document.documentElement.classList.remove("language-transitioning");
    }, 480);
  };

  if (view === "notFound") {
    // Leave the HTTP 404 document completely when opening a valid page.
    return (
      <>
        <SiteHeader language={language} theme={theme} themeMode={themeMode} setThemeMode={setThemeMode} changeLanguage={changeLanguage} view={view} text={text}
          onNavigate={(next) => window.location.assign(pathFor(next, language))} />
        <main className="page-shell" data-theme={theme}>
          <section className="profile-card not-found-page">
            <div className="not-found-code">404</div>
            <h1><LanguageText>{text.notFoundTitle}</LanguageText></h1>
            <p><LanguageText>{text.notFoundDescription}</LanguageText></p>
            <a className="publication-document" href={pathFor("home", language)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7" /></svg>
              <LanguageText>{text.notFoundHome}</LanguageText>
            </a>
          </section>
        </main>
      </>
    );
  }

  if (view === "resumes") {
    return (
      <>
        <SiteHeader language={language} theme={theme} themeMode={themeMode} setThemeMode={setThemeMode} changeLanguage={changeLanguage} view={view} text={text} onNavigate={navigateView} />
        <main className={`page-shell ${activeResume && !resumeViewerClosing ? "page-shell--viewer-open" : ""}`} data-theme={theme} inert={Boolean(activeResume)}>
        <section className="profile-card resume-page">
          <header className="resume-page-header"><h1><LanguageText>{text.resumePageTitle}</LanguageText></h1></header>
          <ResumeList text={text} onPreview={(selectedResume, trigger) => {
            resumeTrigger.current = trigger;
            setResumeViewerClosing(false);
            setActiveResume(selectedResume);
          }} />
        </section>
        </main>
        {activeResume && <ResumeViewer key={activeResume.resume.key} resume={activeResume.resume} initialLanguage={activeResume.language} theme={theme} text={text} onStartClose={() => setResumeViewerClosing(true)} onClose={() => {
          setActiveResume(null);
          setResumeViewerClosing(false);
          window.requestAnimationFrame(() => {
            resumeTrigger.current?.focus();
            resumeTrigger.current = null;
          });
        }} />}
      </>
    );
  }

  if (view === "certificates") {
    return <><SiteHeader language={language} theme={theme} themeMode={themeMode} setThemeMode={setThemeMode} changeLanguage={changeLanguage} view={view} text={text} onNavigate={navigateView} /><CertificatesComponent theme={theme} text={text} language={language} /></>;
  }

  if (view === "education") {
    return (
      <>
        <SiteHeader language={language} theme={theme} themeMode={themeMode} setThemeMode={setThemeMode} changeLanguage={changeLanguage} view={view} text={text} onNavigate={navigateView} />
        <main className="page-shell" data-theme={theme}>
        <section className="profile-card education-page">
          <header className="resume-page-header"><h1><LanguageText>{text.education}</LanguageText></h1></header>
          <div className="education-timeline" ref={educationTimelineRef}>
            {educationHistory.map((item) => (
              <article className={`education-timeline__item education-timeline__item--${item.progress} education-timeline__item--${item.emphasis ?? "additional"}`} data-progress-end={item.progressEndpoint ? "true" : undefined} key={item.year}>
                <span className="education-timeline__year">{item.year}{item.status && <small><LanguageText>{item.status[language]}</LanguageText></small>}</span>
                <span className="education-timeline__dot" aria-hidden="true" />
                <div className="education-timeline__details">
                  <h2><LanguageText>{item.title[language]}</LanguageText></h2>
                  <p><LanguageText>{item.detail[language]}</LanguageText></p>
                  {item.institution && <small><LanguageText>{item.institution[language]}</LanguageText></small>}
                </div>
              </article>
            ))}
          </div>
        </section>
        </main>
      </>
    );
  }

  if (view === "socials") {
    return <><SiteHeader language={language} theme={theme} themeMode={themeMode} setThemeMode={setThemeMode} changeLanguage={changeLanguage} view={view} text={text} onNavigate={navigateView} /><SocialsView theme={theme} text={text} language={language} /></>;
  }

  if (view === "projects") {
    return (
      <>
        <SiteHeader language={language} theme={theme} themeMode={themeMode} setThemeMode={setThemeMode} changeLanguage={changeLanguage} view={view} projectId={projectId} text={text} onNavigate={navigateView} />
        <ProjectsView
          theme={theme}
          text={text}
          language={language}
          projectId={projectId}
          details={projectDetails}
          searchUnavailable={projectSearchUnavailable}
          query={projectQuery}
          onQuery={setProjectQuery}
          options={projectOptions}
          onOptions={setProjectOptions}
          onOpen={(event, id) => handleInternalLink(event, () => navigateProject(id))}
          onBack={(event) => handleInternalLink(event, () => {
            navigateView("projects");
            window.scrollTo({ top: 0, behavior: "instant" });
          })}
        />
      </>
    );
  }

  if (view === "publications") {
    return (
      <>
        <SiteHeader language={language} theme={theme} themeMode={themeMode} setThemeMode={setThemeMode} changeLanguage={changeLanguage} view={view} publicationId={publicationId} text={text} onNavigate={navigateView} />
        <main className="page-shell" data-theme={theme}>
          <PublicationsView theme={theme} language={language} text={text} publicationId={publicationId}
            onOpen={(event, id) => handleInternalLink(event, () => navigatePublication(id))} />
        </main>
      </>
    );
  }

  if (view === "patents") {
    return (
      <>
        <SiteHeader language={language} theme={theme} themeMode={themeMode} setThemeMode={setThemeMode} changeLanguage={changeLanguage} view={view} text={text} onNavigate={navigateView} />
        <main className="page-shell" data-theme={theme}>
          <section className="profile-card section-page patents-page">
            <header className="resume-page-header"><h1><LanguageText>{text.patentsTitle}</LanguageText></h1></header>
            <div className="projects-placeholder"><span className="projects-placeholder__mark" aria-hidden="true">+</span><p><LanguageText>{text.patentsPlaceholder}</LanguageText></p></div>
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      <SiteHeader language={language} theme={theme} themeMode={themeMode} setThemeMode={setThemeMode} changeLanguage={changeLanguage} view={view} text={text} onNavigate={navigateView} />
      <main className={`page-shell ${languageTransitioning ? "language-transitioning" : ""}`} data-theme={theme}>
        <section className="profile-card home-page">
          <div ref={animateLayout} className="home-hero">
            <div className="home-hero__copy">
              <section className="professional-summary" aria-label={language === "ru" ? "Обо мне" : "About me"}>
                <div className="professional-summary__content">
                  <div className="professional-summary__section">
                    <h1 className="professional-summary__lead"><LanguageText>{text.professionalSummaryTitle}</LanguageText></h1>
                    <p><LanguageText>{text.professionalSummary}</LanguageText></p>
                  </div>
                  {text.professionalSummaryMore.map(({ lead, body, technical }, index) => (
                    <div className="professional-summary__section" key={index}>
                      <h2 className="professional-summary__lead"><LanguageText>{lead}</LanguageText></h2>
                      <p><LanguageText>{body}{technical && <><br />{technical}</>}</LanguageText></p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
            <div className="home-hero__profile">
              <ul className="home-highlights">
                {text.homeHighlights.map(({ value, label }) => (
                  <li key={value}>
                    <LanguageText><strong>{value}</strong>{" "}{label}</LanguageText>
                  </li>
                ))}
              </ul>
              <div className="home-photo-placeholder" aria-label={language === "ru" ? "Место для фотографии" : "Photo placeholder"} />
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

export default App;
