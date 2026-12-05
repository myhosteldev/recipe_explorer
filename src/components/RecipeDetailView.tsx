import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Clock,
  Minus,
  Plus,
  ShoppingBag,
  Users,
  Zap,
  MessageSquare,
} from 'lucide-react';
import type { CartItem, DayOfWeek, MealSlot, Recipe } from '../types';
import { getRecipeImage } from '../data/recipes';
import { DEFAULT_OWNED_STAPLE_IDS, PANTRY_MAP } from '../data/pantry';
import {
  calculatePackCount,
  formatINR,
  getMealKitPrice,
  getScaledIngredientDisplay,
} from '../utils/scaling';
import { getStepTiming } from '../utils/recipeBot';
import { useLanguage } from '../context/LanguageContext';
import {
  UI_TEXT,
  localizeCategory,
  localizeDay,
  localizeDietary,
  localizeMealSlot,
  localizePersonWord,
  localizePersons,
  localizeRegion,
  localizeSpice,
  localizeStepTimingLabel,
} from '../i18n/translations';
import {
  getLocalizedPantryItem,
  getLocalizedRecipeMeta,
  getLocalizedScaledSteps,
  localizeIngredientName,
  localizeIngredientNote,
  localizeUnitText,
} from '../i18n/recipeTelugu';
import { NutritionChart } from './NutritionChart';
import { TimedRecipeBotPlayer } from './TimedRecipeBotPlayer';

interface RecipeDetailViewProps {
  recipe: Recipe;
  servings: number;
  onChangeServings: (n: number) => void;
  ownedPantryIds: Set<string>;
  onToggleOwned: (pantryId: string) => void;
  onSetOwnedBulk: (ids: string[], owned: boolean) => void;
  onAddMealKit: (recipe: Recipe, servings: number) => void;
  onDirectBuyMealKit: (recipe: Recipe, servings: number) => void;
  onAddIngredientItems: (items: CartItem[], message?: string) => void;
  onDirectBuyItems: (items: CartItem[], sourceLabel: string) => void;
  onAddToMealPlan: (day: DayOfWeek, slot: MealSlot, recipeId: string, servings: number) => void;
  onAskChef: (recipe: Recipe, servings: number) => void;
  onBack: () => void;
}

const PERSON_PRESETS = [1, 2, 4, 6, 8, 12];
const DAYS: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];
const MEAL_SLOTS: MealSlot[] = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];

export function RecipeDetailView({
  recipe,
  servings,
  onChangeServings,
  ownedPantryIds,
  onToggleOwned,
  onSetOwnedBulk,
  onAddMealKit,
  onDirectBuyMealKit,
  onAddIngredientItems,
  onDirectBuyItems,
  onAddToMealPlan,
  onAskChef,
  onBack,
}: RecipeDetailViewProps) {
  const { lang, isTelugu } = useLanguage();
  const t = UI_TEXT[lang];
  const meta = useMemo(() => getLocalizedRecipeMeta(recipe, lang), [recipe, lang]);

  const [planDay, setPlanDay] = useState<DayOfWeek>('Monday');
  const [planSlot, setPlanSlot] = useState<MealSlot>(
    recipe.category === 'Breakfast & Tiffins'
      ? 'Breakfast'
      : recipe.category === 'Snacks & Sweets'
        ? 'Snack'
        : 'Lunch'
  );
  const [showPlanPicker, setShowPlanPicker] = useState(false);

  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());

  const scaledSteps = useMemo(
    () => getLocalizedScaledSteps(recipe, servings, lang),
    [recipe, servings, lang]
  );
  const kitPrice = useMemo(() => getMealKitPrice(recipe, servings), [recipe, servings]);
  const totalMinutes = recipe.prepMinutes + recipe.cookMinutes;

  useEffect(() => {
    setActiveStepIndex(0);
    setCompletedSteps(new Set());
  }, [recipe.id]);

  const ingredientRows = useMemo(() => {
    return recipe.ingredients.map((ing) => {
      const rawPantry = PANTRY_MAP[ing.pantryId];
      const pantry = rawPantry ? getLocalizedPantryItem(rawPantry, lang) : undefined;
      const owned = ownedPantryIds.has(ing.pantryId);
      const rawQty = getScaledIngredientDisplay(
        ing.baseAmount,
        ing.unit,
        recipe.baseServings,
        servings
      );
      const displayQty = localizeUnitText(rawQty, lang);
      const packsNeeded = calculatePackCount(
        ing.baseAmount,
        ing.unit,
        recipe.baseServings,
        servings
      );
      return {
        ...ing,
        displayName: localizeIngredientName(ing.name, ing.pantryId, lang),
        displayNote: localizeIngredientNote(ing.note, lang),
        pantry,
        owned,
        displayQty,
        packsNeeded,
        estimatedCost: (pantry?.price ?? 45) * packsNeeded,
      };
    });
  }, [recipe, servings, ownedPantryIds, lang]);

  const missingRows = useMemo(
    () => ingredientRows.filter((row) => !row.owned && row.pantry),
    [ingredientRows]
  );

  const missingCartItems = useMemo<CartItem[]>(() => {
    const byId = new Map<string, CartItem>();
    for (const row of missingRows) {
      if (!row.pantry) continue;
      const existing = byId.get(row.pantry.id);
      if (existing) {
        existing.quantity = Math.max(existing.quantity, row.packsNeeded);
      } else {
        byId.set(row.pantry.id, {
          key: `ing:${row.pantry.id}`,
          kind: 'ingredient',
          id: row.pantry.id,
          name: row.pantry.name,
          subtitle: `${row.pantry.packSize} · ${row.pantry.aisle}`,
          unitPrice: row.pantry.price,
          quantity: row.packsNeeded,
          aisle: row.pantry.aisle,
        });
      }
    }
    return Array.from(byId.values());
  }, [missingRows]);

  const missingSubtotal = useMemo(
    () => missingCartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [missingCartItems]
  );

  const toggleStepCompleted = (idx: number) => {
    setCompletedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  return (
    <div className="space-y-8">
      {/* Breadcrumb Back Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#63584F] hover:text-[#1C1510] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backToAll}</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-[#63584F]">
          <span className="font-medium text-[#1C1510]">
            {localizeRegion(recipe.region, lang)} {t.cuisineSuffix}
          </span>
          <span aria-hidden="true">·</span>
          <span>{localizeCategory(recipe.category, lang)}</span>
          <span aria-hidden="true">·</span>
          <span
            className={
              recipe.dietary === 'Veg'
                ? 'text-[#2E5E36] font-semibold'
                : 'text-[#C84B14] font-semibold'
            }
          >
            {localizeDietary(recipe.dietary, lang)}
          </span>
        </div>
      </div>

      {/* Top Split: Visual + Nutrition on Left, Contiguous Scaler & Buy Module on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E5E2DC] rounded-2xl overflow-hidden">
            <div className="aspect-[16/10] w-full bg-[#F3F2EE]">
              <img
                src={getRecipeImage(recipe)}
                alt={meta.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 space-y-3">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1510] [text-wrap:balance]">
                  {meta.name}
                </h1>
                {meta.subtitle && (
                  <span className="text-base text-[#63584F] font-medium">{meta.subtitle}</span>
                )}
              </div>
              <p className="text-[15px] text-[#63584F] leading-relaxed">{meta.description}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-xs text-[#63584F] font-mono tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-sans">
                  <Clock className="w-3.5 h-3.5 text-[#1C1510]" />
                  {t.prepLabel} {recipe.prepMinutes}
                  {isTelugu ? ' నిమి.' : 'm'} · {t.cookLabel} {recipe.cookMinutes}
                  {isTelugu ? ' నిమి.' : 'm'} ({totalMinutes}
                  {isTelugu ? ' నిమి. ' : 'm '}
                  {t.totalLabel})
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-sans">
                  {t.spicePrefix}: {localizeSpice(recipe.spiceLevel, lang)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-sans">
                  {scaledSteps.length} {t.stepsWord}
                </span>
              </div>
            </div>
          </div>

          <NutritionChart
            nutritionPerServing={recipe.nutrition}
            servings={servings}
            dishName={meta.name}
          />
        </div>

        {/* Right Sticky Contiguous Scaling & Meal Kit Purchase Module */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-5">
          <div className="bg-white border border-[#E5E2DC] rounded-2xl p-6 space-y-5">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-[#1C1510] flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#C84B14]" />
                  <span>{t.cookForHowMany}</span>
                </h2>
                <span className="font-mono tabular-nums text-xs text-[#63584F]">
                  {t.baseLabel}: {recipe.baseServings}
                </span>
              </div>
              <p className="text-xs text-[#63584F]">{t.scalingHint}</p>
            </div>

            <div className="flex items-center justify-between gap-4 bg-[#FAFAF9] border border-[#E5E2DC] rounded-xl p-3">
              <button
                type="button"
                aria-label="Decrease persons"
                onClick={() => onChangeServings(Math.max(1, servings - 1))}
                disabled={servings <= 1}
                className="w-10 h-10 rounded-lg bg-white border border-[#E5E2DC] flex items-center justify-center text-[#1C1510] hover:bg-[#F3F2EE] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>

              <div className="text-center">
                <div className="font-mono tabular-nums text-2xl font-semibold text-[#1C1510] leading-none">
                  {servings}
                </div>
                <div className="text-xs text-[#63584F] mt-1">
                  {localizePersonWord(servings, lang)}
                </div>
              </div>

              <button
                type="button"
                aria-label="Increase persons"
                onClick={() => onChangeServings(Math.min(24, servings + 1))}
                disabled={servings >= 24}
                className="w-10 h-10 rounded-lg bg-white border border-[#E5E2DC] flex items-center justify-center text-[#1C1510] hover:bg-[#F3F2EE] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-6 gap-1.5">
              {PERSON_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChangeServings(preset)}
                  className={`py-2 text-xs font-mono tabular-nums font-semibold rounded-lg transition-colors cursor-pointer ${
                    servings === preset
                      ? 'bg-[#1C1510] text-white'
                      : 'bg-[#F3F2EE] text-[#1C1510] hover:bg-[#E5E2DC]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="pt-5 border-t border-[#E5E2DC] space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#1C1510]">{t.prePortionedKit}</p>
                  <p className="text-xs text-[#63584F]">
                    {t.kitDescPrefix} {localizePersons(servings, lang)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono tabular-nums text-xl font-semibold text-[#1C1510]">
                    {formatINR(kitPrice)}
                  </p>
                  <p className="font-mono tabular-nums text-[11px] text-[#2E5E36]">
                    {formatINR(Math.round(kitPrice / servings))}
                    {t.perPersonSuffix}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onAddMealKit(recipe, servings)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#1C1510] bg-[#F3F2EE] hover:bg-[#E5E2DC] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{t.addKit}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDirectBuyMealKit(recipe, servings)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#C84B14] hover:bg-[#AD3E0E] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Zap className="w-4 h-4" />
                  <span>{t.buyKitNow}</span>
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E2DC] space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowPlanPicker((v) => !v)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1C1510] border border-[#E5E2DC] hover:bg-[#F3F2EE] rounded-lg transition-colors cursor-pointer"
                >
                  <CalendarPlus className="w-3.5 h-3.5 text-[#2E5E36]" />
                  <span>{t.addToMealPlan}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAskChef(recipe, servings)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1C1510] border border-[#E5E2DC] hover:bg-[#F3F2EE] rounded-lg transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#C84B14]" />
                  <span>{t.heroBotBtn}</span>
                </button>
              </div>

              {showPlanPicker && (
                <div className="bg-[#FAFAF9] border border-[#E5E2DC] rounded-xl p-3 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={planDay}
                      onChange={(e) => setPlanDay(e.target.value as DayOfWeek)}
                      className="px-2.5 py-2 text-xs bg-white border border-[#E5E2DC] rounded-lg text-[#1C1510]"
                    >
                      {DAYS.map((d) => (
                        <option key={d} value={d}>
                          {localizeDay(d, lang)}
                        </option>
                      ))}
                    </select>
                    <select
                      value={planSlot}
                      onChange={(e) => setPlanSlot(e.target.value as MealSlot)}
                      className="px-2.5 py-2 text-xs bg-white border border-[#E5E2DC] rounded-lg text-[#1C1510]"
                    >
                      {MEAL_SLOTS.map((s) => (
                        <option key={s} value={s}>
                          {localizeMealSlot(s, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onAddToMealPlan(planDay, planSlot, recipe.id, servings);
                      setShowPlanPicker(false);
                    }}
                    className="w-full py-2 text-xs font-semibold text-white bg-[#2E5E36] hover:bg-[#234A2A] rounded-lg transition-colors cursor-pointer"
                  >
                    {t.saveToSlotPrefix} {localizeDay(planDay, lang)} {localizeMealSlot(planSlot, lang)}{' '}
                    ({localizePersons(servings, lang)})
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Split: Interactive Ingredient Check & Timed Recipe Bot + Preparation Method */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-5 bg-white border border-[#E5E2DC] rounded-2xl p-6 space-y-5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-semibold text-[#1C1510]">
                {t.ingredientCheck}
              </h2>
              <span className="font-mono tabular-nums text-xs text-[#63584F]">
                {t.forLabel} {localizePersons(servings, lang)}
              </span>
            </div>
            <p className="text-xs text-[#63584F] leading-relaxed">
              {t.ingredientCheckHintStart}{' '}
              <strong className="text-[#C84B14]">{t.missingWord}</strong> {t.ingredientCheckHintEnd}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs pb-3 border-b border-[#E5E2DC]">
            <button
              type="button"
              onClick={() =>
                onSetOwnedBulk(
                  recipe.ingredients
                    .map((i) => i.pantryId)
                    .filter((id) => DEFAULT_OWNED_STAPLE_IDS.includes(id)),
                  true
                )
              }
              className="px-2.5 py-1.5 bg-[#F3F2EE] hover:bg-[#E5E2DC] text-[#1C1510] font-medium rounded-md transition-colors cursor-pointer"
            >
              {t.haveStaples}
            </button>
            <button
              type="button"
              onClick={() =>
                onSetOwnedBulk(
                  recipe.ingredients.map((i) => i.pantryId),
                  true
                )
              }
              className="px-2.5 py-1.5 bg-[#F3F2EE] hover:bg-[#E5E2DC] text-[#1C1510] font-medium rounded-md transition-colors cursor-pointer"
            >
              {t.haveAll}
            </button>
            <button
              type="button"
              onClick={() =>
                onSetOwnedBulk(
                  recipe.ingredients.map((i) => i.pantryId),
                  false
                )
              }
              className="px-2.5 py-1.5 bg-[#F3F2EE] hover:bg-[#E5E2DC] text-[#1C1510] font-medium rounded-md transition-colors cursor-pointer"
            >
              {t.uncheckAll}
            </button>
          </div>

          <ul className="divide-y divide-[#F3F2EE]">
            {ingredientRows.map((row, index) => (
              <li
                key={`${row.pantryId}-${index}`}
                className="py-3 flex items-start justify-between gap-3"
              >
                <label className="flex items-start gap-3 flex-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={row.owned}
                    onChange={() => onToggleOwned(row.pantryId)}
                    className="mt-0.5 w-4 h-4 rounded accent-[#2E5E36] cursor-pointer shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span
                        className={`text-sm font-medium ${
                          row.owned ? 'line-through text-[#8A7E74]' : 'text-[#1C1510]'
                        }`}
                      >
                        {row.displayName}
                      </span>
                      <span className="font-mono tabular-nums text-xs font-semibold text-[#C84B14]">
                        {row.displayQty}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[#63584F] mt-0.5">
                      {row.owned ? (
                        <span className="text-[#2E5E36] font-medium">{t.inYourKitchen}</span>
                      ) : (
                        <>
                          <span className="text-[#C84B14] font-semibold">{t.missingWord}</span>
                          <span aria-hidden="true">·</span>
                          {row.pantry && (
                            <span className="font-mono tabular-nums">
                              {row.packsNeeded} × {row.pantry.packSize} (
                              {formatINR(row.estimatedCost)})
                            </span>
                          )}
                        </>
                      )}
                      {row.displayNote && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{row.displayNote}</span>
                        </>
                      )}
                    </div>
                  </div>
                </label>

                {!row.owned && row.pantry && (
                  <button
                    type="button"
                    onClick={() =>
                      onAddIngredientItems(
                        [
                          {
                            key: `ing:${row.pantry!.id}`,
                            kind: 'ingredient',
                            id: row.pantry!.id,
                            name: row.pantry!.name,
                            subtitle: `${row.pantry!.packSize} · ${row.pantry!.aisle}`,
                            unitPrice: row.pantry!.price,
                            quantity: row.packsNeeded,
                            aisle: row.pantry!.aisle,
                          },
                        ],
                        isTelugu
                          ? `${row.pantry!.name} కార్ట్‌లో జతచేయబడింది`
                          : `Added ${row.pantry!.name} to cart`
                      )
                    }
                    className="px-2.5 py-1 text-xs font-semibold text-[#1C1510] bg-[#F3F2EE] hover:bg-[#E5E2DC] rounded-md transition-colors shrink-0 cursor-pointer"
                  >
                    {t.addShort}
                  </button>
                )}
              </li>
            ))}
          </ul>

          <div className="pt-4 border-t border-[#E5E2DC]">
            {missingCartItems.length === 0 ? (
              <div className="bg-[#EDF4EE] border border-[#2E5E36]/20 rounded-xl p-4 flex items-center gap-3">
                <Check className="w-5 h-5 text-[#2E5E36] shrink-0" />
                <div className="text-xs text-[#1C1510]">
                  <p className="font-semibold text-[#2E5E36]">{t.allIngAvailable}</p>
                  <p className="text-[#63584F] mt-0.5">
                    {t.allIngAvailableBody} {meta.name} ({localizePersons(servings, lang)}).
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-[#FAFAF9] border border-[#E5E2DC] rounded-xl p-4 space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#1C1510]">
                      {missingCartItems.length}/{recipe.ingredients.length} {t.ingredientsMissing}
                    </p>
                    <p className="text-xs text-[#63584F]">
                      {t.scaledPacksFor} {localizePersons(servings, lang)}
                    </p>
                  </div>
                  <p className="font-mono tabular-nums text-lg font-semibold text-[#1C1510]">
                    {formatINR(missingSubtotal)}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onAddIngredientItems(
                        missingCartItems,
                        isTelugu
                          ? `${missingCartItems.length} లేని పదార్థాలు కార్ట్‌లో జతచేయబడ్డాయి`
                          : `Added ${missingCartItems.length} missing ingredients to cart`
                      )
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#1C1510] bg-white border border-[#E5E2DC] hover:bg-[#F3F2EE] rounded-lg transition-colors cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>{t.addMissingToCart}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onDirectBuyItems(
                        missingCartItems,
                        isTelugu
                          ? `${meta.name} లేని పదార్థాలు (${localizePersons(servings, lang)})`
                          : `Missing items for ${recipe.name} (${localizePersons(servings, lang)})`
                      )
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-white bg-[#C84B14] hover:bg-[#AD3E0E] rounded-lg transition-colors cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>{t.buyMissingNow}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Timed Recipe Bot Player + Numbered Method */}
        <section className="lg:col-span-7 space-y-5">
          <TimedRecipeBotPlayer
            recipe={recipe}
            servings={servings}
            scaledSteps={scaledSteps}
            activeStepIndex={activeStepIndex}
            onChangeActiveStep={setActiveStepIndex}
            onStepCompleted={(idx) =>
              setCompletedSteps((prev) => new Set(prev).add(idx))
            }
            completedStepsCount={completedSteps.size}
            onResetCompleted={() => setCompletedSteps(new Set())}
          />

          <div className="bg-white border border-[#E5E2DC] rounded-2xl p-6 space-y-4">
            <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[#E5E2DC]">
              <h2 className="font-display text-2xl font-semibold text-[#1C1510]">
                {t.prepMethod}
              </h2>
              <div className="flex items-center gap-3">
                <span className="text-xs text-[#63584F] font-mono tabular-nums">
                  {completedSteps.size}/{scaledSteps.length} {t.doneWord}
                </span>
                {completedSteps.size > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCompletedSteps(new Set());
                      setActiveStepIndex(0);
                    }}
                    className="text-xs font-semibold text-[#C84B14] hover:underline cursor-pointer"
                  >
                    {t.resetWord}
                  </button>
                )}
              </div>
            </div>

            <ol className="space-y-3">
              {scaledSteps.map((step, idx) => {
                const isActive = idx === activeStepIndex;
                const isDone = completedSteps.has(idx);
                const timing = getStepTiming(step);
                return (
                  <li
                    key={idx}
                    onClick={() => setActiveStepIndex(idx)}
                    className={`p-4 rounded-xl border transition-colors flex items-start gap-3.5 cursor-pointer ${
                      isActive
                        ? 'bg-[#FAFAF9] border-[#C84B14]'
                        : 'bg-white border-[#E5E2DC] hover:border-[#CFCAC2]'
                    }`}
                  >
                    <button
                      type="button"
                      aria-label={`Mark step ${idx + 1} complete`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleStepCompleted(idx);
                      }}
                      className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono font-semibold shrink-0 transition-colors cursor-pointer ${
                        isDone
                          ? 'bg-[#2E5E36] text-white'
                          : isActive
                            ? 'bg-[#C84B14] text-white'
                            : 'bg-[#F3F2EE] text-[#1C1510]'
                      }`}
                    >
                      {isDone ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                    </button>

                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-[15px] leading-relaxed ${
                          isDone ? 'line-through text-[#8A7E74]' : 'text-[#1C1510]'
                        }`}
                      >
                        {step}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-[#63584F] mt-1">
                        {t.stepTimeLabel}: {localizeStepTimingLabel(timing.label, lang)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      </div>
    </div>
  );
}
