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
      className="inline-flex items-center p-0.5 rounded-lg bg-[#F1F2F6] border border-[#E4E5EA] shrink-0"
    >
      <button
        type="button"
        aria-pressed={!isTelugu}
        onClick={() => setLang('en')}
        className={`${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
        } font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
          !isTelugu
            ? 'bg-[#18191D] text-white shadow-xs'
            : 'text-[#5B5E68] hover:text-[#18191D]'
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
            ? 'bg-[#A92F14] text-white shadow-xs'
            : 'text-[#5B5E68] hover:text-[#18191D]'
        }`}
      >
        తెలుగు
      </button>
    </div>
  );
}
