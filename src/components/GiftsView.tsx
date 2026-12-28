import {useState} from 'react';
import {Gift, Plus, Tag} from 'lucide-react';
import type {Book, CartItem, CoffeeProduct, DealBundle, FlowerProduct, GiftItem, PairedBundle} from '../types';
import {formatUsd, getEffectiveGiftPrice} from '../utils/storage';
import {PairedBundlesSection} from './PairedBundlesSection';

interface GiftsViewProps {
  gifts: GiftItem[];
  bundles: DealBundle[];
  pairedBundles: PairedBundle[];
  flowers: FlowerProduct[];
  coffee: CoffeeProduct[];
  books: Book[];
  onAddGift: (gift: GiftItem) => void;
  onAddBundle: (bundle: DealBundle) => void;
  onAddCartItem: (item: CartItem) => void;
}

export function GiftsView({
  gifts,
  bundles,
  pairedBundles,
  flowers,
  coffee,
  books,
  onAddGift,
  onAddBundle,
  onAddCartItem,
}: GiftsViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const categories = ['All', 'Gift Box', 'Bookmark', 'Candle', 'Journal', 'Reading Tool'];
  const visibleGifts =
    selectedCategory === 'All'
      ? gifts
      : gifts.filter((g) => g.category === selectedCategory);

  const activeBundles = bundles.filter((b) => b.active);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-[#9A6B2F]">Deals &amp; Thoughtful Gifting</p>
        <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight text-[#1C1917]">
          Curated Book Bundles &amp; Gift Ideas
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#57534E]">
          Every gift order includes complimentary linen ribbon wrapping and an optional handwritten card at checkout. All prices in PKR (Rs.) with worldwide shipping.
        </p>
      </div>

      {/* Thoughtfully Paired: Flowers + Coffee + Books */}
      <div className="mt-12">
        <PairedBundlesSection
          bundles={pairedBundles}
          flowers={flowers}
          coffee={coffee}
          books={books}
          onAddToCart={onAddCartItem}
        />
      </div>

      {/* Bundle Deals section */}
      {activeBundles.length > 0 && (
        <section className="mt-16">
          <div className="mb-6 flex items-baseline justify-between border-b border-[#E5E0D8] pb-3">
            <h2 className="font-serif text-2xl font-medium text-[#1C1917]">Seasonal Bundle Deals</h2>
            <span className="text-xs text-[#57534E] tabular-nums">{activeBundles.length} active offers</span>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {activeBundles.map((bundle) => {
              const savings = bundle.regularPriceUsd - bundle.bundlePriceUsd;
              const bundleBooks = bundle.bookIds
                .map((id) => books.find((b) => b.id === id))
                .filter((b): b is Book => Boolean(b));

              return (
                <article
                  key={bundle.id}
                  className="flex flex-col border border-[#E5E0D8] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="mb-3 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#9A6B2F]">
                      <Tag className="h-3.5 w-3.5" />
                      Save {formatUsd(savings)}
                    </span>
                    <span className="text-[#57534E] tabular-nums">
                      {bundleBooks.length || bundle.bookIds.length} books
                    </span>
                  </div>
                  <h3 className="font-serif text-xl font-medium text-[#1C1917]">{bundle.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#57534E]">{bundle.tagline}</p>

                  {bundleBooks.length > 0 && (
                    <ul className="mt-4 space-y-1 border-t border-[#F0EBE2] pt-3 text-xs text-[#44403C]">
                      {bundleBooks.map((b) => (
                        <li key={b.id} className="truncate">
                          {b.title} <span className="text-[#78716C]">— {b.language}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-auto pt-5">
                    <div className="mb-3 flex items-baseline gap-2 tabular-nums">
                      <span className="text-xl font-semibold text-[#1C1917]">
                        {formatUsd(bundle.bundlePriceUsd)}
                      </span>
                      <span className="text-sm text-[#78716C] line-through">
                        {formatUsd(bundle.regularPriceUsd)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddBundle(bundle)}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#1F4A3E] px-4 text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#173A30]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Bundle to Bag</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Gifts section */}
      <section className="mt-16">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E0D8] pb-3">
          <h2 className="font-serif text-2xl font-medium text-[#1C1917]">Gift Ideas for Readers</h2>
          <div className="flex flex-wrap items-center gap-1 rounded-md bg-[#F2EFE9] p-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleGifts.map((gift) => {
            const effective = getEffectiveGiftPrice(gift);
            const hasDeal = effective < gift.priceUsd;
            const showImg = gift.image && !failedImages[gift.id];

            return (
              <article
                key={gift.id}
                className="group flex flex-col border border-[#E5E0D8] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div
                  className="relative aspect-[4/3] overflow-hidden"
                  style={{backgroundColor: gift.accentTone || '#ECE7DE'}}
                >
                  {showImg && gift.image ? (
                    <picture>
                      {gift.image.startsWith('/src/assets/images/') && (
                        <source
                          srcSet={gift.image.replace(/\.jpe?g$/i, '.webp')}
                          type="image/webp"
                        />
                      )}
                      <img
                        src={gift.image}
                        alt={gift.name}
                        width={900}
                        height={675}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({...prev, [gift.id]: true}))
                        }
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </picture>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                      <Gift className="mb-3 h-7 w-7 text-[#1F4A3E]/60" />
                      <p className="font-serif text-lg font-medium text-[#1C1917]">{gift.name}</p>
                      <p className="mt-1 text-xs text-[#57534E]">{gift.category}</p>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-1 flex items-center gap-1.5 text-xs text-[#57534E]">
                    <span>{gift.category}</span>
                    {gift.badgeText && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#9A6B2F]">{gift.badgeText}</span>
                      </>
                    )}
                  </div>

                  <h3 className="font-serif text-lg font-medium text-[#1C1917]">{gift.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#57534E] line-clamp-3">
                    {gift.description}
                  </p>

                  <div className="mt-auto pt-4">
                    <div className="mb-3 flex items-baseline justify-between border-t border-[#F0EBE2] pt-3 tabular-nums">
                      <div className="flex items-baseline gap-2">
                        <span className="text-base font-semibold text-[#1C1917]">
                          {formatUsd(effective)}
                        </span>
                        {hasDeal && (
                          <span className="text-xs text-[#78716C] line-through">
                            {formatUsd(gift.priceUsd)}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-[#78716C]">
                        {gift.stock > 0 ? `${gift.stock} left` : 'Out of stock'}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={gift.stock <= 0}
                      onClick={() => onAddGift(gift)}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#1F4A3E] px-4 text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#173A30] disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{gift.stock > 0 ? 'Add Gift to Bag' : 'Out of Stock'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
