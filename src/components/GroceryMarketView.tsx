import { useMemo, useState } from 'react';
import {
  Check,
  Minus,
  Package,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Tag,
  Zap,
} from 'lucide-react';
import type {
  CartItem,
  DietaryType,
  OrderRecord,
  PantryAisle,
  Recipe,
  Region,
} from '../types';
import { PANTRY_ITEMS } from '../data/pantry';
import { ALL_RECIPES, getRecipeImage } from '../data/recipes';
import { formatINR, getCartItemPricing, getMealKitPricing } from '../utils/scaling';
import { useLanguage } from '../context/LanguageContext';
import {
  UI_TEXT,
  localizeAisle,
  localizeCategory,
  localizeDeliverySlot,
  localizePersons,
  localizeRegion,
} from '../i18n/translations';
import {
  getLocalizedPantryItem,
  getLocalizedRecipeMeta,
  matchesRecipeSearch,
} from '../i18n/recipeTelugu';

interface GroceryMarketViewProps {
  activeTab: 'items' | 'kits' | 'orders';
  onChangeTab: (tab: 'items' | 'kits' | 'orders') => void;
  ownedPantryIds: Set<string>;
  orders: OrderRecord[];
  onToggleOwned: (pantryId: string) => void;
  onAddItemsToCart: (items: CartItem[], toastMsg?: string) => void;
  onDirectBuyItems: (items: CartItem[], sourceLabel: string) => void;
  onOpenRecipe: (recipe: Recipe, servings?: number) => void;
}

const AISLES: Array<'All' | PantryAisle> = [
  'All',
  'Fresh Produce',
  'Grains & Dals',
  'Spices & Tempering',
  'Meat & Dairy',
  'Oils & Sweeteners',
];

export function GroceryMarketView({
  activeTab: tab,
  onChangeTab: setTab,
  ownedPantryIds,
  orders,
  onToggleOwned,
  onAddItemsToCart,
  onDirectBuyItems,
  onOpenRecipe,
}: GroceryMarketViewProps) {
  const { lang, isTelugu } = useLanguage();
  const t = UI_TEXT[lang];

  const [search, setSearch] = useState('');
  const [aisle, setAisle] = useState<'All' | PantryAisle>('All');
  const [kitRegion, setKitRegion] = useState<'All' | Region>('All');
  const [kitDietary, setKitDietary] = useState<'All' | DietaryType>('All');
  const [kitServings, setKitServings] = useState(4);
  const [itemQtyMap, setItemQtyMap] = useState<Record<string, number>>({});

  const getPackQty = (id: string) => itemQtyMap[id] ?? 1;
  const adjustPackQty = (id: string, delta: number) => {
    setItemQtyMap((prev) => ({
      ...prev,
      [id]: Math.max(1, Math.min(20, (prev[id] ?? 1) + delta)),
    }));
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PANTRY_ITEMS.filter((item) => {
      if (aisle !== 'All' && item.aisle !== aisle) return false;
      if (q) {
        const localized = getLocalizedPantryItem(item, 'te');
        const matchesEn =
          item.name.toLowerCase().includes(q) || item.originNote.toLowerCase().includes(q);
        const matchesTe =
          localized.name.toLowerCase().includes(q) ||
          localized.originNote.toLowerCase().includes(q);
        if (!matchesEn && !matchesTe) return false;
      }
      return true;
    }).map((item) => getLocalizedPantryItem(item, lang));
  }, [search, aisle, lang]);

  const filteredKits = useMemo(() => {
    return ALL_RECIPES.filter((r) => {
      if (kitRegion !== 'All' && r.region !== kitRegion) return false;
      if (kitDietary !== 'All' && r.dietary !== kitDietary) return false;
      if (search.trim() && !matchesRecipeSearch(r, search)) return false;
      return true;
    });
  }, [search, kitRegion, kitDietary]);

  return (
    <div className="space-y-8">
      {/* Market Header & Segmented View Switcher */}
      <div className="bg-white border border-[#E4E5EA] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#18191D]">
              {t.marketTitle}
            </h1>
            <p className="text-sm text-[#5B5E68] mt-1">{t.marketSub}</p>
          </div>

          <div className="inline-flex items-center p-1 bg-[#F1F2F6] rounded-lg shrink-0 self-start">
            <button
              type="button"
              onClick={() => setTab('items')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'items'
                  ? 'bg-white text-[#18191D] shadow-xs'
                  : 'text-[#5B5E68] hover:text-[#18191D]'
              }`}
            >
              {t.tabIndividualItems} ({PANTRY_ITEMS.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('kits')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'kits'
                  ? 'bg-white text-[#18191D] shadow-xs'
                  : 'text-[#5B5E68] hover:text-[#18191D]'
              }`}
            >
              {t.tabFullMealKits}
            </button>
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'orders'
                  ? 'bg-white text-[#18191D] shadow-xs'
                  : 'text-[#5B5E68] hover:text-[#18191D]'
              }`}
            >
              {t.tabOrders} ({orders.length})
            </button>
          </div>
        </div>

        {tab !== 'orders' && (
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between pt-3 border-t border-[#E4E5EA]">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#5B5E68] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tab === 'items' ? t.searchItemsPlaceholder : t.searchKitsPlaceholder}
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F8F8FA] border border-[#E4E5EA] rounded-lg focus:outline-none focus:border-[#A92F14] focus:bg-white"
              />
            </div>

            {tab === 'items' ? (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {AISLES.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAisle(a)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      aisle === a
                        ? 'bg-[#A92F14] text-white font-semibold'
                        : 'bg-[#F1F2F6] text-[#5B5E68] hover:text-[#18191D]'
                    }`}
                  >
                    {a === 'All' ? t.allWord : localizeAisle(a, lang)}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center p-1 bg-[#F1F2F6] rounded-lg">
                  {(['All', 'Veg', 'Non-Veg'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setKitDietary(d)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        kitDietary === d
                          ? d === 'Veg'
                            ? 'bg-white text-[#1E6B43] font-semibold shadow-xs'
                            : d === 'Non-Veg'
                            ? 'bg-white text-[#B83227] font-semibold shadow-xs'
                            : 'bg-white text-[#18191D] font-semibold shadow-xs'
                          : 'text-[#5B5E68]'
                      }`}
                    >
                      {d === 'All'
                        ? t.allDiets
                        : d === 'Veg'
                        ? t.vegOption
                        : t.nonVegOption}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center p-1 bg-[#F1F2F6] rounded-lg">
                  {(['All', 'Andhra', 'Telangana'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setKitRegion(r)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        kitRegion === r
                          ? 'bg-white text-[#18191D] font-semibold shadow-xs'
                          : 'text-[#5B5E68]'
                      }`}
                    >
                      {r === 'All' ? t.allWord : localizeRegion(r, lang)}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center gap-1.5 text-xs">
                  <span className="text-[#5B5E68] font-medium">{t.packForLabel}</span>
                  {[2, 4, 6, 8, 12].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setKitServings(n)}
                      className={`px-2.5 py-1.5 font-mono tabular-nums font-semibold rounded-md transition-colors cursor-pointer ${
                        kitServings === n
                          ? 'bg-[#18191D] text-white'
                          : 'bg-[#F1F2F6] text-[#18191D] hover:bg-[#E4E5EA]'
                      }`}
                    >
                      {isTelugu ? `${n} మంది` : `${n}p`}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab !== 'orders' && (
          <div className="flex items-center gap-2 bg-[#ECF6F0] border border-[#1E6B43]/20 rounded-xl px-4 py-2.5 text-xs text-[#1E6B43] font-medium">
            <Tag className="w-3.5 h-3.5 shrink-0" />
            <span>{t.quantityOfferBanner}</span>
          </div>
        )}
      </div>

      {/* Individual Pantry & Fresh Items Grid */}
      {tab === 'items' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item) => {
            const owned = ownedPantryIds.has(item.id);
            const localizedAisle = localizeAisle(item.aisle, lang);
            const qty = getPackQty(item.id);
            const pricing = getCartItemPricing(item.price, qty);
            const cartEntry: CartItem = {
              key: `ing:${item.id}`,
              kind: 'ingredient',
              id: item.id,
              name: item.name,
              subtitle: `${item.packSize} · ${localizedAisle}`,
              unitPrice: item.price,
              quantity: qty,
              aisle: item.aisle,
            };

            return (
              <article
                key={item.id}
                className="bg-white border border-[#E4E5EA] rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#D1D3DC] transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#5B5E68]">
                    <span>{localizedAisle}</span>
                    <button
                      type="button"
                      onClick={() => onToggleOwned(item.id)}
                      className={`inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer ${
                        owned ? 'text-[#1E6B43]' : 'text-[#6E727E] hover:text-[#18191D]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{owned ? t.inKitchenBadge : t.markOwned}</span>
                    </button>
                  </div>

                  <h3 className="font-display text-lg font-semibold text-[#18191D] leading-snug">
                    {item.name}
                  </h3>
                  <p className="text-xs text-[#5B5E68]">
                    {item.originNote} · <span className="font-mono">{item.packSize}</span>
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-[#F1F2F6]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-mono tabular-nums text-lg font-semibold text-[#18191D]">
                          {formatINR(pricing.finalLineTotal)}
                        </span>
                        {pricing.savings > 0 && (
                          <span className="font-mono tabular-nums text-xs text-[#6E727E] line-through">
                            {formatINR(pricing.originalLineTotal)}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-medium text-[#1E6B43]">
                        {pricing.discountPercent > 0
                          ? isTelugu
                            ? `${formatINR(pricing.effectiveUnitPrice)}/ప్యాక్ · ${pricing.discountPercent}% ఆఫర్`
                            : `${formatINR(pricing.effectiveUnitPrice)}/pack · ${pricing.discountPercent}% off`
                          : isTelugu
                          ? '2+ తీసుకుంటే 5% · 5+ పై 15% తగ్గింపు'
                          : '2+ save 5% · 5+ save 15%'}
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1 bg-[#F8F8FA] border border-[#E4E5EA] rounded-lg p-0.5">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name} quantity`}
                        onClick={() => adjustPackQty(item.id, -1)}
                        disabled={qty <= 1}
                        className="w-7 h-7 flex items-center justify-center rounded hover:bg-white disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-mono tabular-nums text-xs font-semibold px-1.5 min-w-[20px] text-center">
                        {qty}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${item.name} quantity`}
                        onClick={() => adjustPackQty(item.id, 1)}
                        className="w-7 h-7 flex items-center justify-center rounded hover:bg-white cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onAddItemsToCart(
                          [cartEntry],
                          isTelugu
                            ? `${qty} × ${item.name} కార్ట్‌లో జతచేయబడింది`
                            : `Added ${qty} × ${item.name} to cart`
                        )
                      }
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-[#18191D] bg-[#F1F2F6] hover:bg-[#E4E5EA] rounded-lg transition-colors cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{t.addCartShort}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onDirectBuyItems(
                          [cartEntry],
                          qty > 1 ? `${qty} × ${item.name}` : item.name
                        )
                      }
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-[#A92F14] hover:bg-[#8D2610] rounded-lg transition-colors cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>{t.buyNow}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Pre-Portioned Meal Kits Grid */}
      {tab === 'kits' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredKits.map((recipe) => {
            const meta = getLocalizedRecipeMeta(recipe, lang);
            const kitPricing = getMealKitPricing(recipe, kitServings);
            const kitEntry: CartItem = {
              key: `kit:${recipe.id}:${kitServings}`,
              kind: 'meal-kit',
              id: recipe.id,
              name: `${meta.name} ${t.mealKitSuffix}`,
              subtitle: isTelugu
                ? `${localizeRegion(recipe.region, lang)} · ${localizePersons(kitServings, lang)}`
                : `${recipe.region} · Serves ${kitServings} persons`,
              unitPrice: kitPricing.finalTotal,
              quantity: 1,
              servings: kitServings,
              region: recipe.region,
              category: recipe.category,
            };

            return (
              <article
                key={recipe.id}
                className="bg-white border border-[#E4E5EA] rounded-xl overflow-hidden flex flex-col hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
              >
                <div className="aspect-[4/3] w-full bg-[#F1F2F6]">
                  <img
                    src={getRecipeImage(recipe)}
                    alt={`${meta.name} ${t.mealKitSuffix}`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs text-[#5B5E68]">
                      {localizeRegion(recipe.region, lang)} ·{' '}
                      {localizeCategory(recipe.category, lang)} ·{' '}
                      <span className="font-mono tabular-nums">
                        {recipe.ingredients.length} {t.preMeasuredItems}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenRecipe(recipe, kitServings)}
                      className="block text-left font-display text-lg font-semibold text-[#18191D] hover:text-[#A92F14] transition-colors cursor-pointer"
                    >
                      {meta.name} {t.mealKitSuffix}
                    </button>
                    <p className="text-xs text-[#5B5E68]">
                      {t.portionedFor}{' '}
                      <strong className="text-[#18191D]">
                        {localizePersons(kitServings, lang)}
                      </strong>{' '}
                      · {t.includesFreshNote}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#F1F2F6] flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-baseline gap-1.5">
                        <p className="font-mono tabular-nums text-lg font-semibold text-[#18191D]">
                          {formatINR(kitPricing.finalTotal)}
                        </p>
                        {kitPricing.savings > 0 && (
                          <span className="font-mono tabular-nums text-xs text-[#6E727E] line-through">
                            {formatINR(kitPricing.originalTotal)}
                          </span>
                        )}
                      </div>
                      <p className="font-mono tabular-nums text-[11px] text-[#1E6B43]">
                        {formatINR(kitPricing.perPersonFinal)}
                        {t.perPersonSuffix}
                        {kitPricing.discountPercent > 0 && (
                          <span className="font-sans font-semibold ml-1">
                            · {kitPricing.discountPercent}% {isTelugu ? 'ఆదా' : 'off'}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onAddItemsToCart(
                            [kitEntry],
                            isTelugu
                              ? `${meta.name} కిట్ కార్ట్‌లో జతచేయబడింది`
                              : `Added ${recipe.name} Kit (${kitServings}p) to cart`
                          )
                        }
                        className="px-3 py-2 text-xs font-semibold text-[#18191D] bg-[#F1F2F6] hover:bg-[#E4E5EA] rounded-lg transition-colors cursor-pointer"
                      >
                        {t.addCartShort}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onDirectBuyItems(
                            [kitEntry],
                            `${meta.name} ${t.mealKitSuffix} (${localizePersons(kitServings, lang)})`
                          )
                        }
                        className="px-3 py-2 text-xs font-semibold text-white bg-[#A92F14] hover:bg-[#8D2610] rounded-lg transition-colors cursor-pointer"
                      >
                        {t.buyNow}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Confirmed Doorstep Orders History */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white border border-[#E4E5EA] rounded-2xl p-12 text-center space-y-3">
              <Package className="w-8 h-8 text-[#5B5E68] mx-auto" />
              <h2 className="font-display text-xl font-semibold text-[#18191D]">
                {t.noOrdersTitle}
              </h2>
              <p className="text-sm text-[#5B5E68] max-w-md mx-auto">{t.noOrdersSub}</p>
            </div>
          ) : (
            orders.map((order) => (
              <article
                key={order.orderId}
                className="bg-white border border-[#E4E5EA] rounded-2xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E4E5EA]">
                  <div>
                    <div className="flex items-center gap-2">
                      <Receipt className="w-4 h-4 text-[#1E6B43]" />
                      <h3 className="font-mono tabular-nums text-base font-semibold text-[#18191D]">
                        {t.orderWord} {order.orderId}
                      </h3>
                    </div>
                    <p className="text-xs text-[#5B5E68] mt-1">
                      {new Date(order.createdAt).toLocaleString(isTelugu ? 'te-IN' : 'en-IN')} ·{' '}
                      {isTelugu ? 'రెఫ్:' : 'Ref:'}{' '}
                      <span className="font-mono">{order.transactionRef}</span>
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs font-semibold text-[#1E6B43]">
                      {isTelugu && order.status === 'Confirmed'
                        ? 'నిర్ధారించబడింది'
                        : isTelugu && order.status.startsWith('Order Placed')
                        ? 'ఆర్డర్ ప్లేస్ అయింది'
                        : order.status}
                    </p>
                    <p className="text-xs text-[#5B5E68] mt-0.5">
                      {localizeDeliverySlot(order.deliverySlot, lang)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 text-sm">
                  <div className="md:col-span-7 space-y-2">
                    {order.items.map((item) => {
                      const p = getCartItemPricing(item.unitPrice, item.quantity);
                      return (
                        <div
                          key={item.key}
                          className="flex items-baseline justify-between gap-2 text-xs"
                        >
                          <span className="text-[#18191D] font-medium">
                            {item.quantity} × {item.name}
                            <span className="text-[#5B5E68] font-normal ml-1.5">
                              ({item.subtitle})
                            </span>
                          </span>
                          <span className="font-mono tabular-nums text-[#18191D] shrink-0">
                            {p.savings > 0 && (
                              <span className="text-[#6E727E] line-through mr-1">
                                {formatINR(p.originalLineTotal)}
                              </span>
                            )}
                            {formatINR(p.finalLineTotal)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="md:col-span-5 bg-[#F8F8FA] border border-[#E4E5EA] rounded-xl p-4 space-y-1.5 text-xs">
                    <p className="font-semibold text-[#18191D]">{order.customer.name}</p>
                    <p className="text-[#5B5E68]">
                      {order.customer.address}, {order.customer.city} – {order.customer.pincode}
                    </p>
                    <p className="text-[#5B5E68] font-mono">
                      {t.phoneWord}: {order.customer.phone}
                    </p>
                    <div className="pt-2 mt-2 border-t border-[#E4E5EA] flex items-center justify-between">
                      <span className="text-[#5B5E68]">{order.paymentSummary}</span>
                      <span className="font-mono tabular-nums text-sm font-semibold text-[#18191D]">
                        {formatINR(order.total)}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
}
