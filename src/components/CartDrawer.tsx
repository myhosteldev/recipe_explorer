import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import type { CartItem } from '../types';
import { formatINR } from '../utils/scaling';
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
  const { lang } = useLanguage();
  const t = UI_TEXT[lang];

  if (!open) return null;

  const kits = items.filter((i) => i.kind === 'meal-kit');
  const ingredients = items.filter((i) => i.kind === 'ingredient');

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const deliveryFee = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + deliveryFee + tax;
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const freeProgress = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));

  const renderGroup = (title: string, groupItems: CartItem[]) => {
    if (groupItems.length === 0) return null;
    return (
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold text-[#63584F] pb-1 border-b border-[#F3F2EE]">
          {title} ({groupItems.length})
        </h3>
        <ul className="space-y-3">
          {groupItems.map((item) => (
            <li
              key={item.key}
              className="flex items-start justify-between gap-3 bg-[#FAFAF9] border border-[#E5E2DC] rounded-xl p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#1C1510] leading-snug">{item.name}</p>
                <p className="text-xs text-[#63584F] mt-0.5">{item.subtitle}</p>
                <div className="flex items-center gap-3 mt-2">
                  <div className="inline-flex items-center gap-1 bg-white border border-[#E5E2DC] rounded-lg p-0.5">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.name} quantity`}
                      onClick={() => onUpdateQuantity(item.key, -1)}
                      className="w-6 h-6 flex items-center justify-center rounded hover:bg-[#F3F2EE] cursor-pointer"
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
                      className="w-6 h-6 flex items-center justify-center rounded hover:bg-[#F3F2EE] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.key)}
                    aria-label={`Remove ${item.name}`}
                    className="text-xs text-[#8A7E74] hover:text-[#C84B14] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.removeWord}</span>
                  </button>
                </div>
              </div>

              <div className="text-right font-mono tabular-nums shrink-0">
                <p className="text-sm font-semibold text-[#1C1510]">
                  {formatINR(item.unitPrice * item.quantity)}
                </p>
                {item.quantity > 1 && (
                  <p className="text-[11px] text-[#63584F]">
                    {formatINR(item.unitPrice)} {t.eachWord}
                  </p>
                )}
              </div>
            </li>
          ))}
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
      <div className="relative w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#E5E2DC]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E5E2DC] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#C84B14]" />
            <h2 className="font-display text-xl font-semibold text-[#1C1510]">{t.yourBasket}</h2>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="text-xs text-[#63584F] hover:text-[#C84B14] px-2 py-1 cursor-pointer"
              >
                {t.clearWord}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close basket"
              className="p-2 rounded-lg text-[#63584F] hover:text-[#1C1510] hover:bg-[#F3F2EE] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Free Delivery Progress */}
        {items.length > 0 && (
          <div className="px-6 py-3 bg-[#FAFAF9] border-b border-[#E5E2DC] space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-[#1C1510]">
              <Truck className="w-4 h-4 text-[#2E5E36] shrink-0" />
              {remainingForFree === 0 ? (
                <span className="font-medium text-[#2E5E36]">{t.freeDeliveryUnlocked}</span>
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
            <div className="h-1.5 w-full bg-[#E5E2DC] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#2E5E36] transition-all duration-200"
                style={{ width: `${freeProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Line Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-3 py-12">
              <ShoppingBag className="w-10 h-10 text-[#CFCAC2]" />
              <h3 className="font-display text-lg font-semibold text-[#1C1510]">
                {t.basketEmptyTitle}
              </h3>
              <p className="text-sm text-[#63584F] max-w-xs">{t.basketEmptySub}</p>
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
          <div className="px-6 py-5 border-t border-[#E5E2DC] bg-white space-y-4">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#63584F]">
                <span>{t.itemsSubtotal}</span>
                <span className="font-mono tabular-nums text-[#1C1510]">
                  {formatINR(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#63584F]">
                <span>{t.doorstepDelivery}</span>
                <span className="font-mono tabular-nums text-[#2E5E36] font-medium">
                  {deliveryFee === 0 ? t.freeWord : formatINR(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-[#63584F]">
                <span>{t.estimatedGst}</span>
                <span className="font-mono tabular-nums text-[#1C1510]">{formatINR(tax)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#1C1510] pt-2 border-t border-[#F3F2EE]">
                <span>{t.totalPayable}</span>
                <span className="font-mono tabular-nums">{formatINR(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full py-3 text-sm font-semibold text-white bg-[#C84B14] hover:bg-[#AD3E0E] rounded-xl transition-colors cursor-pointer"
            >
              {t.proceedToCheckout} · {formatINR(total)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
