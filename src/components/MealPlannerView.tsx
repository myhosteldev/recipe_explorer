import { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type {
  CartItem,
  DayOfWeek,
  MealSlot,
  Recipe,
  WeeklyMealPlan,
} from '../types';
import { ALL_RECIPES, RECIPE_MAP } from '../data/recipes';
import { PANTRY_MAP } from '../data/pantry';
import {
  calculatePackCount,
  formatINR,
  getCartItemPricing,
  getMealKitPrice,
  summarizeCartPricing,
} from '../utils/scaling';
import { useLanguage } from '../context/LanguageContext';
import {
  UI_TEXT,
  localizeAisle,
  localizeCategory,
  localizeDay,
  localizeMealSlot,
  localizeRegion,
} from '../i18n/translations';
import {
  getLocalizedPantryItem,
  getLocalizedRecipeMeta,
  matchesRecipeSearch,
} from '../i18n/recipeTelugu';

interface MealPlannerViewProps {
  mealPlan: WeeklyMealPlan;
  ownedPantryIds: Set<string>;
  onToggleOwned: (pantryId: string) => void;
  onAssignMeal: (day: DayOfWeek, slot: MealSlot, recipeId: string, servings: number) => void;
  onRemoveMeal: (day: DayOfWeek, slot: MealSlot) => void;
  onLoadStarterWeek: () => void;
  onClearWeek: () => void;
  onOpenRecipe: (recipe: Recipe, servings?: number) => void;
  onAddItemsToCart: (items: CartItem[], toastMsg?: string) => void;
  onDirectBuyItems: (items: CartItem[], sourceLabel: string) => void;
}

const DAYS: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const SLOTS: MealSlot[] = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];

export function MealPlannerView({
  mealPlan,
  ownedPantryIds,
  onToggleOwned,
  onAssignMeal,
  onRemoveMeal,
  onLoadStarterWeek,
  onClearWeek,
  onOpenRecipe,
  onAddItemsToCart,
  onDirectBuyItems,
}: MealPlannerViewProps) {
  const { lang, isTelugu } = useLanguage();
  const t = UI_TEXT[lang];

  const [pickerTarget, setPickerTarget] = useState<{
    day: DayOfWeek;
    slot: MealSlot;
  } | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerServings, setPickerServings] = useState(4);

  const plannedEntries = useMemo(() => {
    const list: Array<{
      day: DayOfWeek;
      slot: MealSlot;
      recipe: Recipe;
      servings: number;
    }> = [];
    for (const day of DAYS) {
      for (const slot of SLOTS) {
        const entry = mealPlan[day]?.[slot];
        if (entry && RECIPE_MAP[entry.recipeId]) {
          list.push({
            day,
            slot,
            recipe: RECIPE_MAP[entry.recipeId],
            servings: entry.servings,
          });
        }
      }
    }
    return list;
  }, [mealPlan]);

  // Consolidate ingredients across all planned meals
  const consolidatedIngredients = useMemo(() => {
    const map = new Map<
      string,
      {
        pantryId: string;
        packsNeeded: number;
        usedInCount: number;
      }
    >();

    for (const { recipe, servings } of plannedEntries) {
      for (const ing of recipe.ingredients) {
        if (!PANTRY_MAP[ing.pantryId]) continue;
        const packs = calculatePackCount(
          ing.baseAmount,
          ing.unit,
          recipe.baseServings,
          servings
        );
        const existing = map.get(ing.pantryId);
        if (existing) {
          existing.packsNeeded = Math.min(8, existing.packsNeeded + (packs > 1 ? 1 : 0));
          existing.usedInCount += 1;
        } else {
          map.set(ing.pantryId, {
            pantryId: ing.pantryId,
            packsNeeded: packs,
            usedInCount: 1,
          });
        }
      }
    }

    return Array.from(map.values())
      .map((entry) => {
        const pantry = getLocalizedPantryItem(PANTRY_MAP[entry.pantryId], lang);
        return {
          ...entry,
          pantry,
          owned: ownedPantryIds.has(entry.pantryId),
        };
      })
      .sort((a, b) => Number(a.owned) - Number(b.owned) || a.pantry.name.localeCompare(b.pantry.name));
  }, [plannedEntries, ownedPantryIds, lang]);

  const missingWeeklyCartItems = useMemo<CartItem[]>(() => {
    return consolidatedIngredients
      .filter((i) => !i.owned)
      .map((i) => ({
        key: `ing:${i.pantry.id}`,
        kind: 'ingredient',
        id: i.pantry.id,
        name: i.pantry.name,
        subtitle: `${i.pantry.packSize} · ${localizeAisle(i.pantry.aisle, lang)}`,
        unitPrice: i.pantry.price,
        quantity: i.packsNeeded,
        aisle: i.pantry.aisle,
      }));
  }, [consolidatedIngredients, lang]);

  const missingWeeklyPricing = useMemo(
    () => summarizeCartPricing(missingWeeklyCartItems),
    [missingWeeklyCartItems]
  );
  const missingWeeklyTotal = missingWeeklyPricing.finalSubtotal;

  const weeklyMealKitItems = useMemo<CartItem[]>(() => {
    return plannedEntries.map(({ recipe, servings }) => {
      const meta = getLocalizedRecipeMeta(recipe, lang);
      return {
        key: `kit:${recipe.id}:${servings}`,
        kind: 'meal-kit',
        id: recipe.id,
        name: `${meta.name} ${t.mealKitSuffix}`,
        subtitle: isTelugu
          ? `${servings} మందికి సరిపడా`
          : `${recipe.region} · Serves ${servings} ${servings === 1 ? 'person' : 'persons'}`,
        unitPrice: getMealKitPrice(recipe, servings),
        quantity: 1,
        servings,
        region: recipe.region,
        category: recipe.category,
      };
    });
  }, [plannedEntries, lang, isTelugu, t.mealKitSuffix]);

  const weeklyKitsTotal = useMemo(
    () => weeklyMealKitItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    [weeklyMealKitItems]
  );

  const pickerRecipes = useMemo(() => {
    if (!pickerSearch.trim()) return ALL_RECIPES;
    return ALL_RECIPES.filter((r) => matchesRecipeSearch(r, pickerSearch));
  }, [pickerSearch]);

  return (
    <div className="space-y-8">
      {/* Header Bar */}
      <div className="bg-white border border-[#E4E5EA] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold text-[#18191D]">
            {t.plannerTitle}
          </h1>
          <p className="text-sm text-[#5B5E68]">{t.plannerSub}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onLoadStarterWeek}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#18191D] bg-[#F1F2F6] hover:bg-[#E4E5EA] rounded-lg transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#A92F14]" />
            <span>{t.loadCuratedWeek}</span>
          </button>
          {plannedEntries.length > 0 && (
            <button
              type="button"
              onClick={onClearWeek}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#5B5E68] hover:text-[#A92F14] border border-[#E4E5EA] rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.clearWord}</span>
            </button>
          )}
        </div>
      </div>

      {/* 7-Day Schedule Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {DAYS.map((day) => {
          const dayMeals = SLOTS.map((slot) => {
            const entry = mealPlan[day]?.[slot];
            return {
              slot,
              entry,
              recipe: entry ? RECIPE_MAP[entry.recipeId] : undefined,
            };
          });

          const dayNutrition = dayMeals.reduce(
            (acc, m) => {
              if (!m.recipe) return acc;
              return {
                calories: acc.calories + m.recipe.nutrition.calories,
                protein: acc.protein + m.recipe.nutrition.protein,
                carbs: acc.carbs + m.recipe.nutrition.carbs,
                fat: acc.fat + m.recipe.nutrition.fat,
              };
            },
            { calories: 0, protein: 0, carbs: 0, fat: 0 }
          );

          return (
            <section
              key={day}
              className="bg-white border border-[#E4E5EA] rounded-xl p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-baseline justify-between pb-2.5 border-b border-[#E4E5EA]">
                  <h2 className="font-display text-lg font-semibold text-[#18191D]">
                    {localizeDay(day, lang)}
                  </h2>
                  <span className="font-mono tabular-nums text-xs text-[#5B5E68]">
                    {dayNutrition.calories > 0
                      ? `${dayNutrition.calories} ${isTelugu ? 'కేలరీలు/వ్యక్తి' : 'kcal/p'}`
                      : t.openWord}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {dayMeals.map(({ slot, entry, recipe }) => {
                    const recipeMeta = recipe ? getLocalizedRecipeMeta(recipe, lang) : null;
                    return (
                      <div
                        key={slot}
                        className="rounded-lg border border-[#F1F2F6] bg-[#F8F8FA] p-2.5"
                      >
                        <div className="flex items-center justify-between text-[11px] text-[#5B5E68] mb-1">
                          <span className="font-medium">{localizeMealSlot(slot, lang)}</span>
                          {recipe && entry && (
                            <button
                              type="button"
                              onClick={() => onRemoveMeal(day, slot)}
                              aria-label={`Remove ${recipe.name}`}
                              className="text-[#6E727E] hover:text-[#A92F14] cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {recipe && entry && recipeMeta ? (
                          <div className="space-y-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenRecipe(recipe, entry.servings)}
                              className="block text-left text-sm font-semibold text-[#18191D] hover:text-[#A92F14] transition-colors leading-snug cursor-pointer"
                            >
                              {recipeMeta.name}
                            </button>
                            <div className="flex items-center justify-between text-[11px] text-[#5B5E68] font-mono tabular-nums">
                              <span>
                                {recipe.nutrition.calories} {isTelugu ? 'కేలరీలు' : 'kcal'} ·{' '}
                                {recipe.nutrition.protein}
                                {isTelugu ? ' గ్రా.' : 'g'} {isTelugu ? 'ప్రో' : 'P'}
                              </span>
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label="Decrease servings"
                                  onClick={() =>
                                    onAssignMeal(
                                      day,
                                      slot,
                                      recipe.id,
                                      Math.max(1, entry.servings - 1)
                                    )
                                  }
                                  className="w-5 h-5 rounded bg-white border border-[#E4E5EA] flex items-center justify-center hover:bg-[#F1F2F6] cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="px-1 text-[#18191D] font-semibold">
                                  {isTelugu ? `${entry.servings} మంది` : `${entry.servings}p`}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Increase servings"
                                  onClick={() =>
                                    onAssignMeal(
                                      day,
                                      slot,
                                      recipe.id,
                                      Math.min(16, entry.servings + 1)
                                    )
                                  }
                                  className="w-5 h-5 rounded bg-white border border-[#E4E5EA] flex items-center justify-center hover:bg-[#F1F2F6] cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setPickerTarget({ day, slot });
                              setPickerSearch('');
                              setPickerServings(4);
                            }}
                            className="w-full py-1.5 text-xs text-[#5B5E68] hover:text-[#A92F14] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{t.addDish}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {dayNutrition.calories > 0 && (
                <div className="pt-2.5 border-t border-[#F1F2F6] grid grid-cols-3 gap-1 text-center text-[11px] font-mono tabular-nums text-[#5B5E68]">
                  <div>
                    <span className="text-[#1E6B43] font-semibold">
                      {Math.round(dayNutrition.protein)}
                      {isTelugu ? ' గ్రా.' : 'g'}
                    </span>{' '}
                    {isTelugu ? 'ప్రో' : 'P'}
                  </div>
                  <div>
                    <span className="text-[#A92F14] font-semibold">
                      {Math.round(dayNutrition.carbs)}
                      {isTelugu ? ' గ్రా.' : 'g'}
                    </span>{' '}
                    {isTelugu ? 'కార్బ్స్' : 'C'}
                  </div>
                  <div>
                    <span className="text-[#B7791F] font-semibold">
                      {Math.round(dayNutrition.fat)}
                      {isTelugu ? ' గ్రా.' : 'g'}
                    </span>{' '}
                    {isTelugu ? 'కొవ్వు' : 'F'}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Consolidated Weekly Ingredient Check & Direct Order Section */}
      <section className="bg-white border border-[#E4E5EA] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E4E5EA]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#18191D]">
              {t.weeklyCheckoutTitle}
            </h2>
            <p className="text-sm text-[#5B5E68] mt-0.5">
              {plannedEntries.length === 0
                ? t.weeklyEmptyHint
                : `${plannedEntries.length} ${t.plannedMealsWord} · ${consolidatedIngredients.length} ${t.uniqueItemsWord} (${missingWeeklyCartItems.length} ${t.missingWord}).`}
            </p>
          </div>

          {plannedEntries.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              {missingWeeklyCartItems.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onAddItemsToCart(
                        missingWeeklyCartItems,
                        isTelugu
                          ? `${missingWeeklyCartItems.length} లేని వారపు సరుకులు కార్ట్‌లో జతచేయబడ్డాయి`
                          : `Added ${missingWeeklyCartItems.length} missing weekly ingredients to cart`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#18191D] bg-[#F1F2F6] hover:bg-[#E4E5EA] rounded-lg transition-colors cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>
                      {t.addMissingItems} ({formatINR(missingWeeklyTotal)})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onDirectBuyItems(
                        missingWeeklyCartItems,
                        isTelugu
                          ? `వారపు లేని సరుకులు (${missingWeeklyCartItems.length})`
                          : `Weekly Missing Ingredients (${missingWeeklyCartItems.length} items)`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#A92F14] hover:bg-[#8D2610] rounded-lg transition-colors cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>
                      {t.buyMissingNow} ({formatINR(missingWeeklyTotal)})
                    </span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() =>
                  onAddItemsToCart(
                    weeklyMealKitItems,
                    isTelugu
                      ? `${weeklyMealKitItems.length} వారపు మీల్ కిట్లు కార్ట్‌లో జతచేయబడ్డాయి`
                      : `Added ${weeklyMealKitItems.length} weekly meal kits to cart`
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#1E6B43] hover:bg-[#175535] rounded-lg transition-colors cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>
                  {t.addAllMealKits} ({formatINR(weeklyKitsTotal)})
                </span>
              </button>
            </div>
          )}
        </div>

        {plannedEntries.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {consolidatedIngredients.map((item) => (
              <label
                key={item.pantryId}
                className={`p-3 rounded-xl border flex items-start justify-between gap-3 cursor-pointer transition-colors ${
                  item.owned
                    ? 'bg-[#F8F8FA] border-[#E4E5EA]'
                    : 'bg-white border-[#E4E5EA] hover:border-[#A92F14]'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={item.owned}
                    onChange={() => onToggleOwned(item.pantryId)}
                    className="mt-0.5 w-4 h-4 accent-[#1E6B43] shrink-0 cursor-pointer"
                  />
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        item.owned ? 'line-through text-[#6E727E]' : 'text-[#18191D]'
                      }`}
                    >
                      {item.pantry.name}
                    </p>
                    <p className="text-[11px] text-[#5B5E68] mt-0.5">
                      {item.owned ? (
                        <span className="text-[#1E6B43] font-medium inline-flex items-center gap-1">
                          <Check className="w-3 h-3" /> {t.inKitchenShort}
                        </span>
                      ) : (
                        <span className="text-[#A92F14] font-semibold">{t.missingWord}</span>
                      )}{' '}
                      · {t.usedInWord} {item.usedInCount}{' '}
                      {item.usedInCount === 1 ? t.mealWord : t.mealsWord}
                    </p>
                  </div>
                </div>
                {!item.owned && (() => {
                  const packPricing = getCartItemPricing(item.pantry.price, item.packsNeeded);
                  return (
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <p className="text-xs font-semibold text-[#18191D]">
                        {packPricing.savings > 0 && (
                          <span className="text-[#6E727E] font-normal line-through mr-1">
                            {formatINR(packPricing.originalLineTotal)}
                          </span>
                        )}
                        {formatINR(packPricing.finalLineTotal)}
                      </p>
                      <p className="text-[10px] text-[#5B5E68]">
                        {item.packsNeeded} × {item.pantry.packSize}
                        {packPricing.discountPercent > 0 && (
                          <span className="text-[#1E6B43] font-semibold ml-1">
                            ({packPricing.discountPercent}% {isTelugu ? 'ఆదా' : 'off'})
                          </span>
                        )}
                      </p>
                    </div>
                  );
                })()}
              </label>
            ))}
          </div>
        )}
      </section>

      {/* Recipe Picker Modal for Adding to Slot */}
      {pickerTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Choose recipe for ${pickerTarget.day} ${pickerTarget.slot}`}
        >
          <div className="bg-white border border-[#E4E5EA] rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
            <div className="p-5 border-b border-[#E4E5EA] flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#18191D]">
                  {t.selectDishTitle} · {localizeDay(pickerTarget.day, lang)}{' '}
                  {localizeMealSlot(pickerTarget.slot, lang)}
                </h3>
                <p className="text-xs text-[#5B5E68] mt-0.5">{t.chooseFrom60}</p>
              </div>
              <button
                type="button"
                onClick={() => setPickerTarget(null)}
                aria-label="Close dish selector"
                className="p-2 text-[#5B5E68] hover:text-[#18191D] rounded-lg hover:bg-[#F1F2F6] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-[#E4E5EA] flex flex-wrap items-center gap-3 bg-[#F8F8FA]">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-[#5B5E68] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder={t.filterDishesPlaceholder}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E4E5EA] rounded-lg focus:outline-none focus:border-[#A92F14]"
                />
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#5B5E68] font-medium">{t.personsLabel}</span>
                <div className="inline-flex items-center gap-1 bg-white border border-[#E4E5EA] rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => setPickerServings((s) => Math.max(1, s - 1))}
                    className="w-6 h-6 flex items-center justify-center hover:bg-[#F1F2F6] rounded cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="font-mono tabular-nums font-semibold px-2">
                    {pickerServings}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickerServings((s) => Math.min(16, s + 1))}
                    className="w-6 h-6 flex items-center justify-center hover:bg-[#F1F2F6] rounded cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-y-auto p-4 divide-y divide-[#F1F2F6]">
              {pickerRecipes.map((r) => {
                const rm = getLocalizedRecipeMeta(r, lang);
                return (
                  <div
                    key={r.id}
                    className="py-3 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#18191D]">
                        {rm.name}{' '}
                        {rm.subtitle && (
                          <span className="text-xs font-normal text-[#5B5E68]">
                            · {rm.subtitle}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[#5B5E68] mt-0.5 font-mono tabular-nums">
                        <span className="font-sans">
                          {localizeRegion(r.region, lang)} · {localizeCategory(r.category, lang)}
                        </span>{' '}
                        · {r.nutrition.calories} {isTelugu ? 'కేలరీలు' : 'kcal'} ·{' '}
                        {r.nutrition.protein}
                        {isTelugu ? ' గ్రా.' : 'g'} {t.proteinShort}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onAssignMeal(pickerTarget.day, pickerTarget.slot, r.id, pickerServings);
                        setPickerTarget(null);
                      }}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#A92F14] hover:bg-[#8D2610] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {t.selectBtn}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
