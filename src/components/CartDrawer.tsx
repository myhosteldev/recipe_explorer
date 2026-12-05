import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import type { CartItem } from '../types';
import { formatINR, getCartItemPricing, summarizeCartPricing } from '../utils/scaling';
import { useLanguage } from '../context/LanguageContext';
import { UI_TEXT } from '../i18n/translations';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onProceedToCheckout: () => void;
}

const FREE_DELIVERY_THRESHOLD = 499;
const DELIVERY_FEE = 35;

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onProceedToCheckout,
}: CartDrawerProps) {
  const { lang, isTelugu } = useLanguage();
  const t = UI_TEXT[lang];

  if (!open) return null;

  const kits = items.filter((i) => i.kind === 'meal-kit');
  const ingredients = items.filter((i) => i.kind === 'ingredient');

  const { originalSubtotal, finalSubtotal: subtotal, totalSavings } = summarizeCartPricing(items);
  const deliveryFee = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + deliveryFee + tax;
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const freeProgress = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));

  const renderGroup = (title: string, groupItems: CartItem[]) => {
    if (groupItems.length === 0) return null;
    return (
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold text-[#5B5E68] pb-1 border-b border-[#F1F2F6]">
          {title} ({groupItems.length})
        </h3>
        <ul className="space-y-3">
          {groupItems.map((item) => {
            const pricing = getCartItemPricing(item.unitPrice, item.quantity);
            return (
              <li
                key={item.key}
                className="flex items-start justify-between gap-3 bg-[#F8F8FA] border border-[#E4E5EA] rounded-xl p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#18191D] leading-snug">{item.name}</p>
                  <p className="text-xs text-[#5B5E68] mt-0.5">{item.subtitle}</p>
                  <div className="flex flex-wrap items-center gap-3 mt-2">
                    <div className="inline-flex items-center gap-1 bg-white border border-[#E4E5EA] rounded-lg p-0.5">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name} quantity`}
                        onClick={() => onUpdateQuantity(item.key, -1)}
                        className="w-6 h-6 flex items-center justify-center rounded hover:bg-[#F1F2F6] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-mono tabular-nums text-xs font-semibold px-2">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${item.name} quantity`}
                        onClick={() => onUpdateQuantity(item.key, 1)}
                        className="w-6 h-6 flex items-center justify-center rounded hover:bg-[#F1F2F6] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.key)}
                      aria-label={`Remove ${item.name}`}
                      className="text-xs text-[#6E727E] hover:text-[#A92F14] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t.removeWord}</span>
                    </button>
                  </div>

                  {pricing.discountPercent > 0 ? (
                    <p className="text-[11px] font-medium text-[#1E6B43] mt-1.5">
                      {isTelugu
                        ? `${pricing.discountPercent}% ఆదా · ${formatINR(pricing.savings)} తగ్గింపు`
                        : `${pricing.discountPercent}% bulk offer · Save ${formatINR(pricing.savings)}`}
                      {pricing.nextTier && (
                        <span className="text-[#5B5E68] font-normal">
                          {' '}
                          ·{' '}
                          {isTelugu
                            ? `${pricing.nextTier.minQty}+ తీసుకుంటే ${pricing.nextTier.discountPercent}% ఆదా`
                            : `Add ${pricing.nextTier.minQty - item.quantity} more for ${pricing.nextTier.discountPercent}% off`}
                        </span>
                      )}
                    </p>
                  ) : (
                    pricing.nextTier && (
                      <p className="text-[11px] text-[#5B5E68] mt-1.5">
                        {isTelugu
                          ? `మరో ${pricing.nextTier.minQty - item.quantity} జతచేస్తే ${pricing.nextTier.discountPercent}% తగ్గింపు`
                          : `Add ${pricing.nextTier.minQty - item.quantity} more for ${pricing.nextTier.discountPercent}% off`}
                      </p>
                    )
                  )}
                </div>

                <div className="text-right font-mono tabular-nums shrink-0">
                  <div className="flex items-baseline justify-end gap-1.5">
                    {pricing.savings > 0 && (
                      <span className="text-[11px] text-[#6E727E] line-through">
                        {formatINR(pricing.originalLineTotal)}
                      </span>
                    )}
                    <p className="text-sm font-semibold text-[#18191D]">
                      {formatINR(pricing.finalLineTotal)}
                    </p>
                  </div>
                  {item.quantity > 1 && (
                    <p className="text-[11px] text-[#5B5E68]">
                      {formatINR(pricing.effectiveUnitPrice)} {t.eachWord}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#E4E5EA]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E4E5EA] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#A92F14]" />
            <h2 className="font-display text-xl font-semibold text-[#18191D]">{t.yourBasket}</h2>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="text-xs text-[#5B5E68] hover:text-[#A92F14] px-2 py-1 cursor-pointer"
              >
                {t.clearWord}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close basket"
              className="p-2 rounded-lg text-[#5B5E68] hover:text-[#18191D] hover:bg-[#F1F2F6] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Free Delivery Progress */}
        {items.length > 0 && (
          <div className="px-6 py-3 bg-[#F8F8FA] border-b border-[#E4E5EA] space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-[#18191D]">
              <Truck className="w-4 h-4 text-[#1E6B43] shrink-0" />
              {remainingForFree === 0 ? (
                <span className="font-medium text-[#1E6B43]">{t.freeDeliveryUnlocked}</span>
              ) : (
                <span>
                  {t.addMoreForFreePrefix}{' '}
                  <strong className="font-mono tabular-nums">
                    {formatINR(remainingForFree)}
                  </strong>{' '}
                  {t.addMoreForFreeSuffix}
                </span>
              )}
            </div>
            <div className="h-1.5 w-full bg-[#E4E5EA] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1E6B43] transition-all duration-200"
                style={{ width: `${freeProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Line Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-3 py-12">
              <ShoppingBag className="w-10 h-10 text-[#D1D3DC]" />
              <h3 className="font-display text-lg font-semibold text-[#18191D]">
                {t.basketEmptyTitle}
              </h3>
              <p className="text-sm text-[#5B5E68] max-w-xs">{t.basketEmptySub}</p>
            </div>
          ) : (
            <>
              {renderGroup(t.groupMealKits, kits)}
              {renderGroup(t.groupPantryItems, ingredients)}
            </>
          )}
        </div>

        {/* Footer Totals & Checkout CTA */}
        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-[#E4E5EA] bg-white space-y-4">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#5B5E68]">
                <span>{t.itemsSubtotal}</span>
                <span className="font-mono tabular-nums text-[#18191D]">
                  {formatINR(originalSubtotal)}
                </span>
              </div>
              {totalSavings > 0 && (
                <div className="flex justify-between text-[#1E6B43] font-medium">
                  <span>{t.bulkOfferSavings}</span>
                  <span className="font-mono tabular-nums">-{formatINR(totalSavings)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5B5E68]">
                <span>{t.doorstepDelivery}</span>
                <span className="font-mono tabular-nums text-[#1E6B43] font-medium">
                  {deliveryFee === 0 ? t.freeWord : formatINR(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-[#5B5E68]">
                <span>{t.estimatedGst}</span>
                <span className="font-mono tabular-nums text-[#18191D]">{formatINR(tax)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#18191D] pt-2 border-t border-[#F1F2F6]">
                <span>{t.totalPayable}</span>
                <span className="font-mono tabular-nums">{formatINR(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full py-3 text-sm font-semibold text-white bg-[#A92F14] hover:bg-[#8D2610] rounded-xl transition-colors cursor-pointer"
            >
              {t.proceedToCheckout} · {formatINR(total)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
