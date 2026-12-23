import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Lang, T } from './content/chapters';

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (s: T) => string };

const LangContext = createContext<Ctx>({ lang: 'en', setLang: () => {}, t: (s) => s.en });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('lang') === 'ru' ? 'ru' : 'en'));
  useEffect(() => {
    localStorage.setItem('lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);
  const t = useCallback((s: T) => s[lang], [lang]);
  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

export function LangToggle({ className = '' }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <div className={`flex shrink-0 overflow-hidden rounded-full border border-line bg-panel text-sm font-semibold ${className}`}>
      {(['en', 'ru'] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={`cursor-pointer px-3 py-1.5 uppercase transition-colors ${lang === l ? 'bg-accent text-onaccent' : 'text-muted hover:text-text'}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
