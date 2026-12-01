import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { webMessages, type WebLanguage } from "./web-messages";

export type { WebLanguage };
export type Translate = (text: string, values?: object) => string;
const storageKey = "trofy-web-language";
const languages = {
  en: { name: "English", short: "EN" },
  "pt-BR": { name: "Português (Brasil)", short: "PT-BR" },
  es: { name: "Español", short: "ES" },
  fr: { name: "Français", short: "FR" },
  de: { name: "Deutsch", short: "DE" },
  it: { name: "Italiano", short: "IT" },
  ru: { name: "Русский", short: "RU" },
  ko: { name: "한국어", short: "KO" },
  "zh-CN": { name: "简体中文", short: "ZH" },
  ja: { name: "日本語", short: "JA" },
} satisfies Record<WebLanguage, { name: string; short: string }>;
const languageCodes = Object.keys(languages) as WebLanguage[];
const isWebLanguage = (value: string | null): value is WebLanguage =>
  value !== null && Object.hasOwn(languages, value);

export function keepWebLanguageHint() {
  const hint = new URLSearchParams(location.hash.slice(1)).get("lang");
  if (isWebLanguage(hint)) {
    try { sessionStorage.setItem(storageKey, hint); } catch {}
  }
}

export function readWebLanguage(): WebLanguage {
  try {
    const saved = localStorage.getItem(storageKey);
    if (isWebLanguage(saved)) return saved;
  } catch {}
  const hint = new URLSearchParams(location.hash.slice(1)).get("lang");
  if (isWebLanguage(hint)) return hint;
  try {
    const sessionHint = sessionStorage.getItem(storageKey);
    if (isWebLanguage(sessionHint)) return sessionHint;
  } catch {}
  return "en";
}

export function translator(language: WebLanguage): Translate {
  return (text, values) => {
    const message = language !== "pt-BR" && Object.hasOwn(webMessages, text) ? webMessages[text][language] : text;
    return values ? message.replace(/\{(\w+)\}/g, (match, field: string) =>
      Object.hasOwn(values, field) ? String((values as Record<string, unknown>)[field]) : match) : message;
  };
}

export function useWebLanguage() {
  const [language, updateLanguage] = useState(readWebLanguage);
  useLayoutEffect(() => { document.documentElement.lang = language; }, [language]);
  return {
    language, t: translator(language),
    setLanguage(value: WebLanguage) {
      updateLanguage(value);
      try { localStorage.setItem(storageKey, value); } catch {}
    },
  };
}

export const WebLocale = createContext({ language: "en" as WebLanguage, t: translator("en") });
export const useWebLocale = () => useContext(WebLocale);

function Flag({ language }: { language: WebLanguage }) {
  return <svg className="web-language-flag" viewBox="0 0 30 20" preserveAspectRatio="none" aria-hidden="true">
    {language === "en" && <>
      <path fill="#fff" d="M0 0h30v20H0z" />
      <path stroke="#b22234" strokeWidth={20/13} d="M0 .77h30M0 3.85h30M0 6.92h30M0 10h30M0 13.08h30M0 16.15h30M0 19.23h30" />
      <path fill="#3c3b6e" d="M0 0h12v10.77H0z" />
      <path stroke="#fff" strokeLinecap="round" d="M2 2h.1M6 2h.1M10 2h.1M4 4.25h.1M8 4.25h.1M2 6.5h.1M6 6.5h.1M10 6.5h.1M4 8.75h.1M8 8.75h.1" />
    </>}
    {language === "pt-BR" && <>
      <path fill="#009739" d="M0 0h30v20H0z" />
      <path fill="#ffdf00" d="M15 2.6 27 10l-12 7.4L3 10z" />
      <circle cx="15" cy="10" r="4.4" fill="#002776" />
      <path fill="none" stroke="#fff" strokeWidth=".95" d="M10.8 8.8q4.9-.7 8.4 3.4" />
    </>}
    {language === "es" && <>
      <path fill="#aa151b" d="M0 0h30v20H0z" />
      <path fill="#f1bf00" d="M0 5h30v10H0z" />
      <path fill="#aa151b" d="M8 7.7h5v4.1c0 1-1.6 2-2.5 2.2-.9-.2-2.5-1.2-2.5-2.2z" />
      <path stroke="#f1bf00" d="M10.5 8.5v4M8.6 10.5h3.8" />
    </>}
    {language === "fr" && <>
      <path fill="#002395" d="M0 0h10v20H0z" />
      <path fill="#fff" d="M10 0h10v20H10z" />
      <path fill="#ed2939" d="M20 0h10v20H20z" />
    </>}
    {language === "de" && <>
      <path fill="#000" d="M0 0h30v6.67H0z" />
      <path fill="#dd0000" d="M0 6.67h30v6.66H0z" />
      <path fill="#ffce00" d="M0 13.33h30v6.67H0z" />
    </>}
    {language === "it" && <>
      <path fill="#009246" d="M0 0h10v20H0z" />
      <path fill="#fff" d="M10 0h10v20H10z" />
      <path fill="#ce2b37" d="M20 0h10v20H20z" />
    </>}
    {language === "ru" && <>
      <path fill="#fff" d="M0 0h30v6.67H0z" />
      <path fill="#0039a6" d="M0 6.67h30v6.66H0z" />
      <path fill="#d52b1e" d="M0 13.33h30v6.67H0z" />
    </>}
    {language === "ko" && <>
      <path fill="#fff" d="M0 0h30v20H0z" />
      <g transform="rotate(33.69 15 10)">
        <circle cx="15" cy="10" r="5" fill="#cd2e3a" />
        <path fill="#0047a0" d="M10 10a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 1 5 0 5 5 0 0 1-10 0z" />
      </g>
      <g fill="none" stroke="#181818" strokeWidth=".65">
        <path transform="rotate(-56 5.4 4.3)" d="M3.4 3.2h4m-4 1.1h4m-4 1.1h4" />
        <path transform="rotate(56 24.6 4.3)" d="M22.6 3.2h1.7m.6 0h1.7m-4 1.1h4m-4 1.1h1.7m.6 0h1.7" />
        <path transform="rotate(56 5.4 15.7)" d="M3.4 14.6h4m-4 1.1h1.7m.6 0h1.7m-4 1.1h4" />
        <path transform="rotate(-56 24.6 15.7)" d="M22.6 14.6h1.7m.6 0h1.7m-4 1.1h1.7m.6 0h1.7m-4 1.1h1.7m.6 0h1.7" />
      </g>
    </>}
    {language === "zh-CN" && <>
      <path fill="#de2910" d="M0 0h30v20H0z" />
      <g fill="#ffde00">
        <path d="M0-1 .235-.324 .951-.309 .38.124 .588.809 0 .4-.588.809-.38.124-.951-.309-.235-.324Z" transform="translate(5 5) scale(3)" />
        <path d="m9.2 1.4.48.53.63-.22-.31.61.42.5-.68-.1-.37.59-.08-.68-.67-.18.63-.28zM12 3.5l.13.7.68.16-.6.35.04.68-.51-.45-.65.24.3-.61-.44-.5.68.08zM12.3 6.75l-.08.72.6.36-.7.07-.24.65-.24-.64-.69-.02.55-.43-.11-.67.57.34zM9.76 8.34l.3.61.69.01-.49.46.2.65-.57-.35-.55.4.16-.66-.58-.41.71-.07z" />
      </g>
    </>}
    {language === "ja" && <>
      <path fill="#fff" d="M0 0h30v20H0z" />
      <circle cx="15" cy="10" r="6" fill="#bc002d" />
    </>}
  </svg>;
}

export function WebLanguageSelect({ language, setLanguage, t }: ReturnType<typeof useWebLanguage>) {
  const disclosure = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  useEffect(() => {
    function dismiss(event: Event) {
      const menu = disclosure.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);

  function closeMenu() {
    if (disclosure.current) disclosure.current.open = false;
    trigger.current?.focus();
  }

  return <details className="web-language" ref={disclosure} onKeyDown={event => {
    if (event.key === "Escape" && disclosure.current?.open) {
      event.preventDefault();
      closeMenu();
    }
  }}>
    <summary ref={trigger} aria-label={`${t("Idioma")}: ${languages[language].name}`}>
      <Flag language={language} /><span>{languages[language].short}</span>
      <span className="web-language-chevron" aria-hidden="true" />
    </summary>
    <ul className="web-language-options" aria-label={t("Idioma")}>
      {languageCodes.map(code => <li key={code}>
        <button type="button" lang={code} aria-pressed={code === language} onClick={() => {
          setLanguage(code);
          closeMenu();
        }}>
          <Flag language={code} /><span>{languages[code].name}</span>
          {code === language && <span className="web-language-check" aria-hidden="true">✓</span>}
        </button>
      </li>)}
    </ul>
  </details>;
}
