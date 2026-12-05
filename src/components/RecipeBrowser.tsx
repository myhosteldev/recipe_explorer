import { useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Volume2,
  Clock,
  ShoppingBag,
  X,
  UtensilsCrossed,
  ArrowUpRight,
} from 'lucide-react';
import type {
  DietaryType,
  Recipe,
  RecipeCategory,
  Region,
  SpiceLevel,
} from '../types';
import {
  ALL_RECIPES,
  HERO_IMAGE,
  LOGO_IMAGE,
  RECIPE_CATEGORIES,
  RECIPE_MAP,
  getRecipeImage,
} from '../data/recipes';
import { formatINR, getMealKitPrice } from '../utils/scaling';
import { useLanguage } from '../context/LanguageContext';
import {
  UI_TEXT,
  localizeCategory,
  localizeDietary,
  localizeRegion,
  localizeSpice,
} from '../i18n/translations';
import { getLocalizedRecipeMeta, matchesRecipeSearch } from '../i18n/recipeTelugu';

interface RecipeBrowserProps {
  onSelectRecipe: (recipe: Recipe) => void;
  onAddMealKit: (recipe: Recipe, servings: number) => void;
  onOpenVoiceChef: (recipe: Recipe) => void;
}

type SortOption = 'featured' | 'quickest' | 'low-cal' | 'high-protein' | 'low-price';
type TimeFilter = 'all' | 'under30' | '30to45' | 'over45';
type CalorieFilter = 'all' | 'under200' | '200to350' | 'over350';

function DietaryMark({ type }: { type: DietaryType }) {
  const isVeg = type === 'Veg';
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border shrink-0 ${
        isVeg ? 'border-[#1E6B43]' : 'border-[#B83227]'
      }`}
    >
      {isVeg ? (
        <span className="w-1.5 h-1.5 rounded-full bg-[#1E6B43]" />
      ) : (
        <span className="w-0 h-0 border-l-[3.5px] border-r-[3.5px] border-b-[6px] border-l-transparent border-r-transparent border-b-[#B83227]" />
      )}
    </span>
  );
}

const SPOTLIGHT_IDS = [
  'telangana-32-hyderabadi-dum-biryani',
  'andhra-32-gongura-mutton',
  'andhra-33-nellore-chepala-pulusu',
];

export function RecipeBrowser({
  onSelectRecipe,
  onAddMealKit,
  onOpenVoiceChef,
}: RecipeBrowserProps) {
  const { lang, isTelugu } = useLanguage();
  const t = UI_TEXT[lang];

  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<'All' | Region>('All');
  const [category, setCategory] = useState<'All' | RecipeCategory>('All');
  const [dietary, setDietary] = useState<'All' | DietaryType>('All');
  const [spice, setSpice] = useState<'All' | SpiceLevel>('All');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [calorieFilter, setCalorieFilter] = useState<CalorieFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const hasActiveFilters =
    query.trim() !== '' ||
    region !== 'All' ||
    category !== 'All' ||
    dietary !== 'All' ||
    spice !== 'All' ||
    timeFilter !== 'all' ||
    calorieFilter !== 'all';

  const resetFilters = () => {
    setQuery('');
    setRegion('All');
    setCategory('All');
    setDietary('All');
    setSpice('All');
    setTimeFilter('all');
    setCalorieFilter('all');
    setSortBy('featured');
  };

  const spotlightRecipes = useMemo(
    () => SPOTLIGHT_IDS.map((id) => RECIPE_MAP[id]).filter(Boolean),
    []
  );

  const filteredRecipes = useMemo(() => {
    const list = ALL_RECIPES.filter((r) => {
      if (region !== 'All' && r.region !== region) return false;
      if (category !== 'All' && r.category !== category) return false;
      if (dietary !== 'All' && r.dietary !== dietary) return false;
      if (spice !== 'All' && r.spiceLevel !== spice) return false;

      const totalMin = r.prepMinutes + r.cookMinutes;
      if (timeFilter === 'under30' && totalMin >= 30) return false;
      if (timeFilter === '30to45' && (totalMin < 30 || totalMin > 45)) return false;
      if (timeFilter === 'over45' && totalMin <= 45) return false;

      const cal = r.nutrition.calories;
      if (calorieFilter === 'under200' && cal >= 200) return false;
      if (calorieFilter === '200to350' && (cal < 200 || cal > 350)) return false;
      if (calorieFilter === 'over350' && cal <= 350) return false;

      if (query.trim() && !matchesRecipeSearch(r, query)) return false;
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'quickest') {
      sorted.sort((a, b) => a.prepMinutes + a.cookMinutes - (b.prepMinutes + b.cookMinutes));
    } else if (sortBy === 'low-cal') {
      sorted.sort((a, b) => a.nutrition.calories - b.nutrition.calories);
    } else if (sortBy === 'high-protein') {
      sorted.sort((a, b) => b.nutrition.protein - a.nutrition.protein);
    } else if (sortBy === 'low-price') {
      sorted.sort((a, b) => a.kitPricePerServing - b.kitPricePerServing);
    }
    return sorted;
  }, [query, region, category, dietary, spice, timeFilter, calorieFilter, sortBy]);

  return (
    <div className="space-y-10">
      {/* Rich Editorial Storefront Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 items-stretch bg-[#18191D] text-white rounded-2xl overflow-hidden shadow-lg shadow-[#18191D]/10">
        <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-7">
          <div className="space-y-5">
            <div className="flex items-center gap-3.5">
              <img
                src={LOGO_IMAGE}
                alt="Recipe Explorer — Andhra & Telangana Recipes"
                referrerPolicy="no-referrer"
                className="w-13 h-13 rounded-full object-cover border-2 border-[#F5B971]/40 shrink-0"
              />
              <div>
                <p className="text-xs font-medium text-[#D4D6DE]">{t.heroDiscover}</p>
                <p className="text-sm font-semibold text-[#F5B971]">{t.heroKitchen}</p>
              </div>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold tracking-tight text-white leading-[1.15] [text-wrap:balance]">
              {t.heroTitle}
            </h1>

            <p className="text-[15px] text-[#D8DCE4] leading-relaxed max-w-xl">{t.heroBody}</p>
          </div>

          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#catalog"
                className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-white bg-[#A92F14] hover:bg-[#BF391B] rounded-xl transition-colors whitespace-nowrap"
              >
                {t.heroExploreBtn}
              </a>
              <button
                type="button"
                onClick={() => onOpenVoiceChef(ALL_RECIPES[0])}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-white/10 hover:bg-white/18 border border-white/15 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Volume2 className="w-4 h-4 text-[#F5B971]" />
                <span>{t.heroBotBtn}</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/12 text-left">
              <div>
                <p className="font-mono tabular-nums text-lg font-semibold text-white">100%</p>
                <p className="text-xs text-[#D4D6DE]">{t.statDishes}</p>
              </div>
              <div>
                <p className="font-mono tabular-nums text-lg font-semibold text-white">1–12+</p>
                <p className="text-xs text-[#D4D6DE]">{t.statScaling}</p>
              </div>
              <div>
                <p className="font-mono tabular-nums text-lg font-semibold text-white">
                  {isTelugu ? '20 నిమి. లోపు' : '< 20 min'}
                </p>
                <p className="text-xs text-[#D4D6DE]">{t.statDelivery}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[300px] lg:min-h-full bg-[#25272E]">
          <img
            src={HERO_IMAGE}
            alt="Traditional Andhra and Telangana feast served on a banana leaf"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#18191D]/45 via-transparent to-transparent hidden lg:block"
          />
        </div>
      </section>

      {/* Kitchen Spotlight Row (New Additions & Regional Favorites) */}
      {spotlightRecipes.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#18191D]">
                {isTelugu ? 'వంటశాల ప్రత్యేకతలు' : 'Kitchen Spotlights'}
              </h2>
              <p className="text-sm text-[#5B5E68] mt-0.5">
                {isTelugu
                  ? 'తాజాగా చేర్చిన హైదరాబాదీ దమ్ బిర్యానీ, గోంగూర మటన్ మరియు నెల్లూరు చేపల పులుసు'
                  : 'Freshly added Hyderabadi Dum Biryani, Gongura Mutton, and Nellore Chepala Pulusu'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {spotlightRecipes.map((recipe) => {
              const meta = getLocalizedRecipeMeta(recipe, lang);
              return (
                <button
                  key={recipe.id}
                  type="button"
                  onClick={() => onSelectRecipe(recipe)}
                  className="group relative aspect-[16/10] rounded-2xl overflow-hidden text-left bg-[#18191D] shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                >
                  <img
                    src={getRecipeImage(recipe)}
                    alt={meta.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#18191D]/90 via-[#18191D]/35 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#E6E8EE] flex items-center gap-1.5">
                        <span>{localizeRegion(recipe.region, lang)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{localizeDietary(recipe.dietary, lang)}</span>
                      </p>
                      <h3 className="font-display text-lg font-semibold text-white truncate mt-0.5">
                        {meta.name}
                      </h3>
                    </div>
                    <span className="w-8 h-8 rounded-full bg-white/15 backdrop-blur-xs text-white flex items-center justify-center shrink-0 group-hover:bg-[#A92F14] transition-colors">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Search, Veg / Non-Veg Toggle & Multi-Facet Filter Workspace */}
      <section id="catalog" className="space-y-6 scroll-mt-20">
        <div className="bg-white border border-[#E4E5EA] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
          {/* Primary Row: Search + Prominent Veg/Non-Veg + Region + Advanced */}
          <div className="flex flex-col xl:flex-row gap-3 items-stretch xl:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#5B5E68] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#F8F8FA] border border-[#E4E5EA] rounded-xl text-[#18191D] placeholder:text-[#6E727E] focus:outline-none focus:border-[#A92F14] focus:bg-white transition-colors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5B5E68] hover:text-[#18191D] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Prominent Veg / Non-Veg Segmented Filter */}
              <div
                role="group"
                aria-label={t.dietaryLabel}
                className="inline-flex items-center p-1 bg-[#F1F2F6] border border-[#E4E5EA] rounded-xl shrink-0"
              >
                <button
                  type="button"
                  onClick={() => setDietary('All')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    dietary === 'All'
                      ? 'bg-white text-[#18191D] font-semibold shadow-xs'
                      : 'text-[#5B5E68] hover:text-[#18191D]'
                  }`}
                >
                  {t.allDiets}
                </button>
                <button
                  type="button"
                  onClick={() => setDietary('Veg')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    dietary === 'Veg'
                      ? 'bg-white text-[#1E6B43] font-semibold shadow-xs'
                      : 'text-[#5B5E68] hover:text-[#1E6B43]'
                  }`}
                >
                  <DietaryMark type="Veg" />
                  <span>{t.vegOption}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDietary('Non-Veg')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    dietary === 'Non-Veg'
                      ? 'bg-white text-[#B83227] font-semibold shadow-xs'
                      : 'text-[#5B5E68] hover:text-[#B83227]'
                  }`}
                >
                  <DietaryMark type="Non-Veg" />
                  <span>{t.nonVegOption}</span>
                </button>
              </div>

              {/* Region Segmented Control */}
              <div className="inline-flex items-center p-1 bg-[#F1F2F6] border border-[#E4E5EA] rounded-xl shrink-0">
                {(['All', 'Andhra', 'Telangana'] as const).map((reg) => {
                  const active = region === reg;
                  return (
                    <button
                      key={reg}
                      type="button"
                      onClick={() => setRegion(reg)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-white text-[#18191D] font-semibold shadow-xs'
                          : 'text-[#5B5E68] hover:text-[#18191D]'
                      }`}
                    >
                      {reg === 'All' ? t.allRegions : localizeRegion(reg, lang)}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showAdvanced
                    ? 'bg-[#18191D] text-white border-[#18191D]'
                    : 'bg-white text-[#18191D] border-[#E4E5EA] hover:bg-[#F1F2F6]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{t.filtersBtn}</span>
              </button>
            </div>
          </div>

          {/* Category Filter Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCategory('All')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === 'All'
                  ? 'bg-[#A92F14] text-white font-semibold'
                  : 'bg-[#F1F2F6] text-[#5B5E68] hover:text-[#18191D]'
              }`}
            >
              {t.allCategories}
            </button>
            {RECIPE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-[#A92F14] text-white font-semibold'
                    : 'bg-[#F1F2F6] text-[#5B5E68] hover:text-[#18191D]'
                }`}
              >
                {localizeCategory(cat, lang)}
              </button>
            ))}
          </div>

          {/* Expandable Advanced Filters */}
          {showAdvanced && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-[#E4E5EA]">
              <div>
                <label className="block text-xs font-medium text-[#5B5E68] mb-1">
                  {t.spiceLevelLabel}
                </label>
                <select
                  value={spice}
                  onChange={(e) => setSpice(e.target.value as 'All' | SpiceLevel)}
                  className="w-full px-3 py-2 text-xs bg-[#F8F8FA] border border-[#E4E5EA] rounded-lg text-[#18191D] focus:outline-none focus:border-[#A92F14]"
                >
                  <option value="All">{t.anySpice}</option>
                  <option value="Mild">{localizeSpice('Mild', lang)}</option>
                  <option value="Medium">{localizeSpice('Medium', lang)}</option>
                  <option value="Spicy">{localizeSpice('Spicy', lang)}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5B5E68] mb-1">
                  {t.totalTimeLabel}
                </label>
                <select
                  value={timeFilter}
                  onChange={(e) => setTimeFilter(e.target.value as TimeFilter)}
                  className="w-full px-3 py-2 text-xs bg-[#F8F8FA] border border-[#E4E5EA] rounded-lg text-[#18191D] focus:outline-none focus:border-[#A92F14]"
                >
                  <option value="all">{t.anyTime}</option>
                  <option value="under30">{t.quickTime}</option>
                  <option value="30to45">{t.standardTime}</option>
                  <option value="over45">{t.slowTime}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5B5E68] mb-1">
                  {t.calPerPersonLabel}
                </label>
                <select
                  value={calorieFilter}
                  onChange={(e) => setCalorieFilter(e.target.value as CalorieFilter)}
                  className="w-full px-3 py-2 text-xs bg-[#F8F8FA] border border-[#E4E5EA] rounded-lg text-[#18191D] focus:outline-none focus:border-[#A92F14]"
                >
                  <option value="all">{t.anyCalories}</option>
                  <option value="under200">{t.lightCal}</option>
                  <option value="200to350">{t.balancedCal}</option>
                  <option value="over350">{t.heartyCal}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5B5E68] mb-1">
                  {t.sortByLabel}
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="w-full px-3 py-2 text-xs bg-[#F8F8FA] border border-[#E4E5EA] rounded-lg text-[#18191D] focus:outline-none focus:border-[#A92F14]"
                >
                  <option value="featured">{t.sortFeatured}</option>
                  <option value="quickest">{t.sortQuickest}</option>
                  <option value="low-cal">{t.sortLowCal}</option>
                  <option value="high-protein">{t.sortHighProtein}</option>
                  <option value="low-price">{t.sortLowPrice}</option>
                </select>
              </div>
            </div>
          )}

          {/* Active Results Summary */}
          <div className="flex items-center justify-between text-xs text-[#5B5E68] pt-1">
            <span>
              {hasActiveFilters ? (
                isTelugu ? (
                  <>
                    సరిపోయే వంటకాలు:{' '}
                    <strong className="font-mono tabular-nums text-[#18191D]">
                      {filteredRecipes.length}
                    </strong>
                  </>
                ) : (
                  <>
                    {t.showingLabel}{' '}
                    <strong className="font-mono tabular-nums text-[#18191D]">
                      {filteredRecipes.length}
                    </strong>{' '}
                    matching recipes
                  </>
                )
              ) : isTelugu ? (
                'అసలైన ఆంధ్ర & తెలంగాణ వంటకాలు'
              ) : (
                'Authentic Andhra & Telangana recipes'
              )}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[#A92F14] hover:underline font-semibold cursor-pointer"
              >
                {t.resetFilters}
              </button>
            )}
          </div>
        </div>

        {/* Empty State */}
        {filteredRecipes.length === 0 ? (
          <div className="bg-white border border-[#E4E5EA] rounded-2xl p-12 text-center space-y-3">
            <UtensilsCrossed className="w-8 h-8 text-[#5B5E68] mx-auto" />
            <h3 className="font-display text-xl font-semibold text-[#18191D]">
              {t.noRecipesTitle}
            </h3>
            <p className="text-sm text-[#5B5E68] max-w-md mx-auto">{t.noRecipesBody}</p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#A92F14] hover:bg-[#8D2610] rounded-xl transition-colors cursor-pointer"
            >
              {t.showAll60}
            </button>
          </div>
        ) : (
          /* Uniform 3-Column Storefront Recipe Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRecipes.map((recipe) => {
              const meta = getLocalizedRecipeMeta(recipe, lang);
              const totalMinutes = recipe.prepMinutes + recipe.cookMinutes;
              const kitForTwo = getMealKitPrice(recipe, 2);

              return (
                <article
                  key={recipe.id}
                  className="group bg-white border border-[#E4E5EA] rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#18191D]/8"
                >
                  <button
                    type="button"
                    onClick={() => onSelectRecipe(recipe)}
                    className="block text-left w-full focus-visible:outline-2 focus-visible:outline-[#A92F14] cursor-pointer"
                  >
                    <div className="aspect-[4/3] w-full bg-[#F1F2F6] overflow-hidden relative">
                      <img
                        src={getRecipeImage(recipe)}
                        alt={meta.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    </div>
                  </button>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      {/* Clean unboxed metadata with authentic Veg / Non-Veg symbol */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5B5E68]">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <DietaryMark type={recipe.dietary} />
                          <span
                            className={
                              recipe.dietary === 'Veg' ? 'text-[#1E6B43]' : 'text-[#B83227]'
                            }
                          >
                            {localizeDietary(recipe.dietary, lang)}
                          </span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#18191D]">
                          {localizeRegion(recipe.region, lang)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{localizeCategory(recipe.category, lang)}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectRecipe(recipe)}
                        className="block text-left w-full cursor-pointer"
                      >
                        <h3 className="font-display text-[1.15rem] font-semibold text-[#18191D] group-hover:text-[#A92F14] transition-colors leading-snug">
                          {meta.name}
                        </h3>
                        {meta.subtitle && (
                          <p className="text-xs text-[#5B5E68] mt-0.5 line-clamp-1">
                            {meta.subtitle}
                          </p>
                        )}
                      </button>

                      <p className="text-sm text-[#5B5E68] line-clamp-2 leading-relaxed">
                        {meta.description}
                      </p>

                      {/* Quiet single-line nutrition & time stats */}
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 text-xs text-[#5B5E68] font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#A92F14]" />
                          {isTelugu ? `${totalMinutes} నిమి.` : `${totalMinutes}m`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {recipe.nutrition.calories} {isTelugu ? 'కేలరీలు' : 'kcal'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {recipe.nutrition.protein}
                          {isTelugu ? ' గ్రా.' : 'g'} {t.proteinShort}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">
                          {localizeSpice(recipe.spiceLevel, lang)}
                        </span>
                      </div>
                    </div>

                    <div className="pt-3.5 border-t border-[#F1F2F6] flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] text-[#5B5E68]">{t.mealKit2p}</p>
                        <p className="font-mono tabular-nums text-base font-semibold text-[#18191D]">
                          {formatINR(kitForTwo)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onAddMealKit(recipe, 2)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#18191D] bg-[#F1F2F6] hover:bg-[#E4E5EA] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{t.addKitShort}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectRecipe(recipe)}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#A92F14] hover:bg-[#8D2610] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {t.cookAndScale}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
