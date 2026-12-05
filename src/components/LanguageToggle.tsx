import { useLanguage } from '../context/LanguageContext';

interface LanguageToggleProps {
  compact?: boolean;
}

export function LanguageToggle({ compact = false }: LanguageToggleProps) {
  const { lang, setLang } = useLanguage();
  const isTelugu = lang === 'te';

  return (
    <div
      role="group"
      aria-label="Language switch"
      className="inline-flex items-center p-0.5 rounded-lg bg-[#F3F2EE] border border-[#E5E2DC] shrink-0"
    >
      <button
        type="button"
        aria-pressed={!isTelugu}
        onClick={() => setLang('en')}
        className={`${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
        } font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
          !isTelugu
            ? 'bg-[#1C1510] text-white shadow-xs'
            : 'text-[#63584F] hover:text-[#1C1510]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        aria-pressed={isTelugu}
        onClick={() => setLang('te')}
        className={`${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
        } font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
          isTelugu
            ? 'bg-[#C84B14] text-white shadow-xs'
            : 'text-[#63584F] hover:text-[#1C1510]'
        }`}
      >
        తెలుగు
      </button>
    </div>
  );
}
