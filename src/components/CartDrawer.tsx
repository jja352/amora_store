import {useEffect} from 'react';
import {Lock, Minus, Plus, ShoppingBag, Trash2, X} from 'lucide-react';
import {SHIPPING_OPTIONS} from '../data/seedData';
import type {CartItem} from '../types';
import {formatUsd} from '../utils/storage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onProceedToCheckout,
}: CartDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const subtotalUsd = items.reduce((sum, item) => sum + item.unitPriceUsd * item.quantity, 0);
  const standardShipping = SHIPPING_OPTIONS[0];
  const qualifiesFreeStandard =
    typeof standardShipping.freeThreshold === 'number' &&
    subtotalUsd >= standardShipping.freeThreshold;
  const shippingCostUsd = items.length === 0 || qualifiesFreeStandard ? 0 : standardShipping.costUsd;
  const totalUsd = subtotalUsd + shippingCostUsd;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1C1917]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#E5E0D8] bg-[#FAF8F4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5E0D8] px-6 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[#1F4A3E]" />
            <h2 className="font-serif text-xl font-medium text-[#1C1917]">
              Your Bag ({items.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E0D8] bg-white text-[#1C1917]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <ShoppingBag className="mb-3 h-8 w-8 text-[#A8A29E]" />
              <p className="font-serif text-xl text-[#1C1917]">Your bag is empty</p>
              <p className="mt-1 max-w-xs text-sm text-[#57534E]">
                Add print editions, flowers, coffee, curated bundles, or thoughtful gifts to start an order.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {subtotalUsd < 60 && (
                <div className="border border-[#E5E0D8] bg-[#F2EFE9] px-3.5 py-2.5 text-xs text-[#44403C]">
                  Add <span className="font-semibold tabular-nums">{formatUsd(60 - subtotalUsd)}</span> more for free Standard Global shipping.
                </div>
              )}
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 border-b border-[#E5E0D8] pb-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-base font-medium leading-snug text-[#1C1917]">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#57534E]">{item.subtitle}</p>
                    {item.customizations && item.customizations.length > 0 && (
                      <p className="mt-1 text-[11px] leading-relaxed text-[#78716C]">
                        {item.customizations.join(' · ')}
                      </p>
                    )}
                    {item.deliveryDate && (
                      <p className="mt-0.5 text-[11px] font-medium text-[#8B5A2B]">
                        Preferred delivery: {item.deliveryDate}
                      </p>
                    )}
                    {item.giftNote && (
                      <p className="mt-0.5 text-[11px] italic text-[#57534E]">
                        Card note: &ldquo;{item.giftNote}&rdquo;
                      </p>
                    )}
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, -1)}
                        aria-label={`Decrease quantity of ${item.title}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#E5E0D8] bg-white text-[#1C1917]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, 1)}
                        aria-label={`Increase quantity of ${item.title}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#E5E0D8] bg-white text-[#1C1917]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        aria-label={`Remove ${item.title}`}
                        className="ml-2 inline-flex h-7 w-7 items-center justify-center text-[#78716C] hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums text-[#1C1917]">
                    {formatUsd(item.unitPriceUsd * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#E5E0D8] bg-white px-6 py-4">
            <div className="mb-3 space-y-1 text-sm tabular-nums">
              <div className="flex justify-between text-[#57534E]">
                <span>Subtotal</span>
                <span>{formatUsd(subtotalUsd)}</span>
              </div>
              <div className="flex justify-between text-[#57534E]">
                <span>{standardShipping.label}</span>
                <span>{shippingCostUsd === 0 ? 'Free' : formatUsd(shippingCostUsd)}</span>
              </div>
              <div className="flex justify-between border-t border-[#F0EBE2] pt-2 text-base font-semibold text-[#1C1917]">
                <span>Estimated Total (PKR)</span>
                <span>{formatUsd(totalUsd)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedToCheckout}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#1F4A3E] text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#173A30]"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Proceed to Checkout</span>
            </button>
            <p className="mt-2 text-center text-[11px] text-[#78716C]">
              Sign in required at checkout. Your bag stays saved.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
