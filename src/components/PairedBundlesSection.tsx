import {useEffect, useState} from 'react';
import {AlertCircle, Gift, Plus, X} from 'lucide-react';
import {isPairedBundleAvailable} from '../data/lifestyleData';
import type {Book, CartItem, CoffeeProduct, FlowerProduct, PairedBundle} from '../types';
import {formatUsd} from '../utils/storage';
import {ProductPhotoOrArt} from './DepartmentArt';

interface PairedBundlesSectionProps {
  bundles: PairedBundle[];
  flowers: FlowerProduct[];
  coffee: CoffeeProduct[];
  books: Book[];
  limit?: number;
  heading?: string;
  onAddToCart: (item: CartItem) => void;
  onViewAll?: () => void;
}

export function PairedBundlesSection({
  bundles,
  flowers,
  coffee,
  books,
  limit,
  heading = 'Thoughtfully Paired',
  onAddToCart,
  onViewAll,
}: PairedBundlesSectionProps) {
  const [selected, setSelected] = useState<PairedBundle | null>(null);
  const [giftNote, setGiftNote] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected]);

  const visible = limit ? bundles.slice(0, limit) : bundles;

  const handleAddBundle = (bundle: PairedBundle, note?: string, date?: string) => {
    const status = isPairedBundleAvailable(bundle, flowers, coffee, books);
    if (!status.available) return;
    onAddToCart({
      id: `ci-paired-${bundle.id}-${Date.now()}`,
      type: 'paired',
      refId: bundle.id,
      title: bundle.title,
      subtitle: `${bundle.occasion} Pairing · ${bundle.includesSummary.length} pieces`,
      unitPriceUsd: bundle.bundlePriceUsd,
      quantity: 1,
      customizations: bundle.includesSummary,
      giftNote: note?.trim() || undefined,
      deliveryDate: date || undefined,
    });
    setSelected(null);
    setGiftNote('');
    setDeliveryDate('');
  };

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D8] pb-3">
        <div>
          <p className="text-xs font-medium text-[#8B5A2B]">Flowers · Coffee · Books</p>
          <h2 className="mt-1 font-serif text-3xl font-medium text-[#1C1917]">{heading}</h2>
        </div>
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-sm font-medium text-[#1F4A3E] hover:underline"
          >
            View all {bundles.length} gift pairings →
          </button>
        )}
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((bundle) => {
          const status = isPairedBundleAvailable(bundle, flowers, coffee, books);
          const savings = Math.max(0, bundle.regularPriceUsd - bundle.bundlePriceUsd);

          return (
            <article
              key={bundle.id}
              className="group flex h-full flex-col border border-[#E5E0D8] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => {
                  setSelected(bundle);
                  setGiftNote('');
                  setDeliveryDate('');
                }}
                className="block w-full text-left"
              >
                <ProductPhotoOrArt
                  image={bundle.image}
                  alt={bundle.title}
                  title={bundle.title}
                  subtitle={`${bundle.occasion} Collection`}
                  bgColor={bundle.toneBg}
                  accentColor={bundle.toneAccent}
                  motif="paired"
                />
              </button>

              <div className="flex flex-1 flex-col p-5">
                <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs text-[#57534E]">
                  <span>{bundle.occasion}</span>
                  {savings > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#8B5A2B]">Save {formatUsd(savings)}</span>
                    </>
                  )}
                  {bundle.seasonal && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#B86B35]">Seasonal</span>
                    </>
                  )}
                </div>

                <h3 className="font-serif text-lg font-medium text-[#1C1917]">{bundle.title}</h3>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#57534E]">
                  {bundle.description}
                </p>

                <ul className="mt-3 space-y-1 border-t border-[#F0EBE2] pt-3 text-xs text-[#44403C]">
                  {bundle.includesSummary.map((line) => (
                    <li key={line}>• {line}</li>
                  ))}
                </ul>

                {!status.available && (
                  <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#7C2D2E]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>Unavailable: {status.missing.join(', ')}</span>
                  </p>
                )}

                <div className="mt-auto pt-4">
                  <div className="mb-3 flex items-baseline gap-2 border-t border-[#F0EBE2] pt-3 tabular-nums">
                    <span className="text-base font-semibold text-[#1C1917]">
                      {formatUsd(bundle.bundlePriceUsd)}
                    </span>
                    <span className="text-xs text-[#78716C] line-through">
                      {formatUsd(bundle.regularPriceUsd)}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={!status.available}
                    onClick={() => {
                      setSelected(bundle);
                      setGiftNote('');
                      setDeliveryDate('');
                    }}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#1F4A3E] px-4 text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#173A30] disabled:opacity-45"
                  >
                    <Gift className="h-4 w-4" />
                    <span>{status.available ? 'Personalize & Add' : 'Currently Unavailable'}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Bundle Gift Note Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Personalize ${selected.title}`}
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-lg border border-[#E5E0D8] bg-[#FAF8F4] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E0D8] pb-3">
              <div>
                <p className="text-xs font-medium text-[#8B5A2B]">Thoughtfully Paired · {selected.occasion}</p>
                <h3 className="mt-1 font-serif text-2xl font-medium text-[#1C1917]">{selected.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close bundle modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E0D8] bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#57534E]">{selected.description}</p>
            <ul className="mt-3 space-y-1 border-t border-[#E5E0D8] pt-3 text-xs text-[#44403C]">
              {selected.includesSummary.map((line) => (
                <li key={line}>• {line}</li>
              ))}
            </ul>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium text-[#44403C]">Preferred Delivery Date (optional)</label>
                <input
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#E5E0D8] bg-white px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-[#44403C]">Gift Card Message (optional)</label>
                <textarea
                  rows={3}
                  value={giftNote}
                  onChange={(e) => setGiftNote(e.target.value)}
                  placeholder="Write a personal note to tuck inside the gift box..."
                  className="w-full rounded-md border border-[#E5E0D8] bg-white px-3 py-2 focus:border-[#1F4A3E] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#E5E0D8] pt-4">
              <div className="tabular-nums">
                <p className="text-lg font-semibold text-[#1C1917]">{formatUsd(selected.bundlePriceUsd)}</p>
                <p className="text-xs text-[#78716C] line-through">{formatUsd(selected.regularPriceUsd)}</p>
              </div>
              <button
                type="button"
                disabled={!isPairedBundleAvailable(selected, flowers, coffee, books).available}
                onClick={() => handleAddBundle(selected, giftNote, deliveryDate)}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#1F4A3E] px-5 text-sm font-medium text-[#FAF8F4] hover:bg-[#173A30] disabled:opacity-45"
              >
                <Plus className="h-4 w-4" />
                <span>Add Pairing to Bag</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
