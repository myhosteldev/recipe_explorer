import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Language = 'en' | 'te';

interface LanguageContextValue {
  lang: Language;
  isTelugu: boolean;
  setLang: (next: Language) => void;
  toggleLang: () => void;
}

const LANG_STORAGE_KEY = 're_language_v1';

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  isTelugu: false,
  setLang: () => {},
  toggleLang: () => {},
});

function readInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'te' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(readInitialLanguage);

  const setLang = (next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const toggleLang = () => {
    setLang(lang === 'en' ? 'te' : 'en');
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isTelugu: lang === 'te',
        setLang,
        toggleLang,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
