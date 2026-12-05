import { useState } from 'react';
import type { NutritionInfo } from '../types';
import { scaleNutrition } from '../utils/scaling';
import { useLanguage } from '../context/LanguageContext';
import { UI_TEXT, localizePersons } from '../i18n/translations';

interface NutritionChartProps {
  nutritionPerServing: NutritionInfo;
  servings: number;
  dishName: string;
}

const DAILY_VALUES = {
  calories: 2000,
  protein: 50,
  carbs: 275,
  fat: 78,
  fiber: 28,
  sodium: 2300,
};

export function NutritionChart({
  nutritionPerServing,
  servings,
  dishName,
}: NutritionChartProps) {
  const { lang, isTelugu } = useLanguage();
  const t = UI_TEXT[lang];
  const [mode, setMode] = useState<'per-person' | 'total'>('per-person');

  const multiplier = mode === 'per-person' ? 1 : servings;
  const active = scaleNutrition(nutritionPerServing, multiplier);

  // Macro calorie distribution (4 kcal/g protein, 4 kcal/g carbs, 9 kcal/g fat)
  const proteinCals = nutritionPerServing.protein * 4;
  const carbCals = nutritionPerServing.carbs * 4;
  const fatCals = nutritionPerServing.fat * 9;
  const totalMacroCals = Math.max(1, proteinCals + carbCals + fatCals);

  const proteinPct = Math.round((proteinCals / totalMacroCals) * 100);
  const carbsPct = Math.round((carbCals / totalMacroCals) * 100);
  const fatPct = Math.max(0, 100 - proteinPct - carbsPct);

  // SVG Donut math
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const proteinDash = (proteinPct / 100) * circumference;
  const carbsDash = (carbsPct / 100) * circumference;
  const fatDash = (fatPct / 100) * circumference;

  const gUnit = isTelugu ? ' గ్రా.' : ' g';
  const mgUnit = isTelugu ? ' మి.గ్రా.' : ' mg';

  const nutrientRows = [
    {
      label: t.proteinLabel,
      value: `${active.protein}${gUnit}`,
      dv: Math.round((active.protein / DAILY_VALUES.protein) * 100),
      barColor: 'bg-[#1E6B43]',
    },
    {
      label: t.carbsLabel,
      value: `${active.carbs}${gUnit}`,
      dv: Math.round((active.carbs / DAILY_VALUES.carbs) * 100),
      barColor: 'bg-[#A92F14]',
    },
    {
      label: t.fatLabel,
      value: `${active.fat}${gUnit}`,
      dv: Math.round((active.fat / DAILY_VALUES.fat) * 100),
      barColor: 'bg-[#B7791F]',
    },
    {
      label: t.fiberLabel,
      value: `${active.fiber}${gUnit}`,
      dv: Math.round((active.fiber / DAILY_VALUES.fiber) * 100),
      barColor: 'bg-[#2D7A52]',
    },
    {
      label: t.sodiumLabel,
      value: `${active.sodium}${mgUnit}`,
      dv: Math.round((active.sodium / DAILY_VALUES.sodium) * 100),
      barColor: 'bg-[#6E727E]',
    },
  ];

  return (
    <section
      aria-label={`Nutrition chart for ${dishName}`}
      className="bg-white border border-[#E4E5EA] rounded-xl p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E5EA]">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#18191D]">
            {t.nutritionChart}
          </h3>
          <p className="text-xs text-[#5B5E68] mt-0.5">
            {mode === 'per-person'
              ? t.perPersonSub
              : `${t.totalBatchSub} ${localizePersons(servings, lang)}`}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Nutrition serving display"
          className="inline-flex items-center p-1 bg-[#F1F2F6] rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'per-person'}
            onClick={() => setMode('per-person')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'per-person'
                ? 'bg-white text-[#18191D] shadow-xs font-semibold'
                : 'text-[#5B5E68] hover:text-[#18191D]'
            }`}
          >
            {t.perPersonTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'total'}
            onClick={() => setMode('total')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'total'
                ? 'bg-white text-[#18191D] shadow-xs font-semibold'
                : 'text-[#5B5E68] hover:text-[#18191D]'
            }`}
          >
            {t.totalTab} ({localizePersons(servings, lang)})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 pt-5 items-center">
        {/* Macro Donut Chart */}
        <div className="sm:col-span-5 flex flex-col items-center">
          <div className="relative w-32 h-32">
            <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
              <circle
                cx="55"
                cy="55"
                r={radius}
                fill="none"
                stroke="#F1F2F6"
                strokeWidth="12"
              />
              {/* Carbs arc */}
              <circle
                cx="55"
                cy="55"
                r={radius}
                fill="none"
                stroke="#A92F14"
                strokeWidth="12"
                strokeDasharray={`${carbsDash} ${circumference}`}
                strokeDashoffset={0}
              />
              {/* Protein arc */}
              <circle
                cx="55"
                cy="55"
                r={radius}
                fill="none"
                stroke="#1E6B43"
                strokeWidth="12"
                strokeDasharray={`${proteinDash} ${circumference}`}
                strokeDashoffset={-carbsDash}
              />
              {/* Fat arc */}
              <circle
                cx="55"
                cy="55"
                r={radius}
                fill="none"
                stroke="#B7791F"
                strokeWidth="12"
                strokeDasharray={`${fatDash} ${circumference}`}
                strokeDashoffset={-(carbsDash + proteinDash)}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono tabular-nums text-xl font-semibold text-[#18191D] leading-none">
                {active.calories}
              </span>
              <span className="text-[11px] text-[#5B5E68] mt-1">
                {isTelugu ? 'కేలరీలు' : 'kcal'}
              </span>
            </div>
          </div>

          <div className="w-full grid grid-cols-3 gap-2 mt-4 text-center border-t border-[#F1F2F6] pt-3">
            <div>
              <p className="text-[11px] text-[#5B5E68]">{t.carbsShort}</p>
              <p className="font-mono tabular-nums text-xs font-semibold text-[#A92F14]">
                {carbsPct}%
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#5B5E68]">{t.proteinLabel}</p>
              <p className="font-mono tabular-nums text-xs font-semibold text-[#1E6B43]">
                {proteinPct}%
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#5B5E68]">{t.fatShort}</p>
              <p className="font-mono tabular-nums text-xs font-semibold text-[#B7791F]">
                {fatPct}%
              </p>
            </div>
          </div>
        </div>

        {/* Nutrient Progress Table */}
        <div className="sm:col-span-7 space-y-3">
          {nutrientRows.map((row) => {
            const clampedBar = Math.min(100, Math.max(4, row.dv));
            return (
              <div key={row.label}>
                <div className="flex items-baseline justify-between text-xs mb-1">
                  <span className="font-medium text-[#18191D]">{row.label}</span>
                  <div className="flex items-center gap-3 font-mono tabular-nums">
                    <span className="font-semibold text-[#18191D]">{row.value}</span>
                    <span className="text-[#5B5E68] w-14 text-right">
                      {row.dv}% {isTelugu ? 'రోజువారీ' : 'DV'}
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full bg-[#F1F2F6] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${row.barColor}`}
                    style={{ width: `${clampedBar}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
