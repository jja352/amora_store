import {useEffect, useMemo, useState} from 'react';
import {Coffee, Plus, Search, X} from 'lucide-react';
import {
  COFFEE_CATEGORIES,
  COFFEE_FLAVOR_ADDITIONS,
  COFFEE_MILK_OPTIONS,
  COFFEE_SIZES,
  COFFEE_SUGAR_LEVELS,
  LIFESTYLE_MEDIA,
} from '../data/lifestyleData';
import type {CartItem, CoffeeProduct} from '../types';
import {formatUsd} from '../utils/storage';
import {ProductPhotoOrArt} from './DepartmentArt';

interface CoffeeShopViewProps {
  coffeeItems: CoffeeProduct[];
  initialCategory?: string;
  initialQuery?: string;
  onAddToCart: (item: CartItem) => void;
}

function getEffectiveCoffeeBase(item: CoffeeProduct): number {
  return item.dealPriceUsd && item.dealPriceUsd < item.priceUsd
    ? item.dealPriceUsd
    : item.priceUsd;
}

export function CoffeeShopView({
  coffeeItems,
  initialCategory = 'All',
  initialQuery = '',
  onAddToCart,
}: CoffeeShopViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [priceFilter, setPriceFilter] = useState<'all' | 'under6' | '6to15' | 'over15'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'az' | 'priceLow' | 'priceHigh'>('featured');
  const [chip, setChip] = useState<'all' | 'drinks' | 'retail' | 'seasonal' | 'available'>('all');

  // Drink Customization Modal State
  const [selected, setSelected] = useState<CoffeeProduct | null>(null);
  const [temp, setTemp] = useState<'Hot' | 'Iced'>('Hot');
  const [sizeIdx, setSizeIdx] = useState(1); // Medium default
  const [milkIdx, setMilkIdx] = useState(0);
  const [sugarLevel, setSugarLevel] = useState<string>(COFFEE_SUGAR_LEVELS[2]);
  const [extraShot, setExtraShot] = useState(false);
  const [flavorIdx, setFlavorIdx] = useState(0);
  const [whippedCream, setWhippedCream] = useState(false);
  const [instructions, setInstructions] = useState('');

  useEffect(() => {
    setCategoryFilter(initialCategory || 'All');
  }, [initialCategory]);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected]);

  const openCustomizer = (item: CoffeeProduct) => {
    setSelected(item);
    setTemp(item.defaultTemp === 'Iced' ? 'Iced' : 'Hot');
    setSizeIdx(1);
    setMilkIdx(0);
    setSugarLevel(COFFEE_SUGAR_LEVELS[2]);
    setExtraShot(false);
    setFlavorIdx(0);
    setWhippedCream(false);
    setInstructions('');
  };

  const filteredCoffee = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = coffeeItems.filter((item) => {
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q) &&
        !item.tastingNote.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (chip === 'drinks' && !item.isDrink) return false;
      if (chip === 'retail' && item.isDrink) return false;
      if (chip === 'seasonal' && !item.seasonal) return false;
      if (chip === 'available' && (!item.available || item.stock <= 0)) return false;

      const base = getEffectiveCoffeeBase(item);
      if (priceFilter === 'under6' && base >= 6) return false;
      if (priceFilter === '6to15' && (base < 6 || base > 15)) return false;
      if (priceFilter === 'over15' && base <= 15) return false;
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'az') sorted.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === 'priceLow') sorted.sort((a, b) => getEffectiveCoffeeBase(a) - getEffectiveCoffeeBase(b));
    else if (sortBy === 'priceHigh') sorted.sort((a, b) => getEffectiveCoffeeBase(b) - getEffectiveCoffeeBase(a));
    else sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    return sorted;
  }, [coffeeItems, query, categoryFilter, priceFilter, sortBy, chip]);

  const sizeOpt = COFFEE_SIZES[sizeIdx] || COFFEE_SIZES[0];
  const milkOpt = COFFEE_MILK_OPTIONS[milkIdx] || COFFEE_MILK_OPTIONS[0];
  const flavorOpt = COFFEE_FLAVOR_ADDITIONS[flavorIdx] || COFFEE_FLAVOR_ADDITIONS[0];

  const computedTotal = useMemo(() => {
    if (!selected) return 0;
    let total = getEffectiveCoffeeBase(selected);
    if (selected.isDrink) {
      total += sizeOpt.priceDeltaUsd;
      if (selected.allowsMilk) total += milkOpt.priceDeltaUsd;
      if (extraShot) total += 1.25;
      total += flavorOpt.priceDeltaUsd;
      if (selected.allowsWhippedCream && whippedCream) total += 0.5;
    }
    return Number(total.toFixed(2));
  }, [selected, sizeOpt, milkOpt, extraShot, flavorOpt, whippedCream]);

  const summaryLines = useMemo(() => {
    if (!selected) return [];
    if (!selected.isDrink) {
      const lines = [selected.tastingNote];
      if (instructions.trim()) lines.push(`Note: ${instructions.trim()}`);
      return lines;
    }
    const lines: string[] = [`${temp} · ${sizeOpt.label} (${sizeOpt.ozNote})`];
    if (selected.allowsMilk) lines.push(`Milk: ${milkOpt.label}`);
    lines.push(`Sweetness: ${sugarLevel}`);
    if (extraShot) lines.push('Extra Espresso Shot (+Rs. 348)');
    if (flavorOpt.priceDeltaUsd > 0) lines.push(`Flavor: ${flavorOpt.label}`);
    if (selected.allowsWhippedCream && whippedCream) lines.push('Whipped Cream (+Rs. 139)');
    if (instructions.trim()) lines.push(`Note: ${instructions.trim()}`);
    return lines;
  }, [selected, temp, sizeOpt, milkOpt, sugarLevel, extraShot, flavorOpt, whippedCream, instructions]);

  const handleAddCoffee = () => {
    if (!selected || !selected.available || selected.stock <= 0) return;
    onAddToCart({
      id: `ci-coffee-${selected.id}-${Date.now()}`,
      type: 'coffee',
      refId: selected.id,
      title: selected.name,
      subtitle: selected.isDrink
        ? `${selected.category} · ${temp} ${sizeOpt.label}`
        : selected.category,
      unitPriceUsd: computedTotal,
      quantity: 1,
      customizations: summaryLines,
    });
    setSelected(null);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Cozy Autumn Café Hero */}
      <section className="grid items-stretch gap-8 border border-[#E5E0D8] bg-[#EFE6DA] lg:grid-cols-[1.08fr_0.92fr]">
        <div className="flex flex-col justify-center p-7 sm:p-10">
          <p className="text-xs font-medium text-[#8B5A2B]">Amorahaven Café &amp; Pantry</p>
          <h1 className="mt-2 font-serif text-[clamp(2rem,4vw,3.1rem)] font-medium leading-[1.1] tracking-tight text-[#3E2723]">
            Warm cups, quiet pours, and beans roasted for reading.
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#57534E]">
            Enjoy signature cinnamon-caramel lattes, crisp iced coffees, matcha, hot chocolate, whole beans, and stoneware mugs. Customize every drink’s size, temperature, milk, sweetness, and flavors before adding to your bag.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {['Seasonal Coffee', 'Café Latte', 'Cold Brew', 'Coffee Beans', 'Coffee Gift Boxes'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(categoryFilter === cat ? 'All' : cat)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  categoryFilter === cat
                    ? 'border-[#3E2723] bg-[#3E2723] text-[#FAF8F4]'
                    : 'border-[#D9CEBF] bg-white text-[#3E2723] hover:border-[#8B5A2B]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden lg:aspect-auto lg:min-h-[300px]">
          <picture>
            <source srcSet={LIFESTYLE_MEDIA.autumnLatte.webp} type="image/webp" />
            <img
              src={LIFESTYLE_MEDIA.autumnLatte.jpg}
              alt="Handcrafted cinnamon caramel latte with rosetta art in a speckled ceramic mug on dark walnut wood"
              width={960}
              height={720}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </picture>
        </div>
      </section>

      {/* Search & Filter Bar */}
      <div className="mt-8 space-y-4 border border-[#E5E0D8] bg-white p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_210px_145px_155px]">
          <div className="flex items-center rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 focus-within:border-[#8B5A2B]">
            <Search className="h-4 w-4 shrink-0 text-[#57534E]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search coffee, latte, beans, or flavor..."
              aria-label="Search coffee menu"
              className="h-10 min-w-0 flex-1 bg-transparent px-2.5 text-sm text-[#1C1917] placeholder:text-[#57534E] focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by coffee category"
            className="h-10 rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm"
          >
            <option value="All">All Coffee Categories</option>
            {COFFEE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value as typeof priceFilter)}
            aria-label="Filter coffee by price"
            className="h-10 rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm"
          >
            <option value="all">All Prices</option>
            <option value="under6">Under Rs. 1,668</option>
            <option value="6to15">Rs. 1,668 – Rs. 4,170</option>
            <option value="over15">Over Rs. 4,170</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort coffee items"
            className="h-10 rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm"
          >
            <option value="featured">Sort: Featured</option>
            <option value="az">Sort: A–Z</option>
            <option value="priceLow">Price: Low–High</option>
            <option value="priceHigh">Price: High–Low</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-md bg-[#F2EFE9] p-1">
            {(
              [
                {id: 'all', label: 'All Menu'},
                {id: 'drinks', label: 'Café Drinks'},
                {id: 'retail', label: 'Beans & Accessories'},
                {id: 'seasonal', label: 'Seasonal'},
                {id: 'available', label: 'Available'},
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setChip(opt.id)}
                className={`min-h-[34px] rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  chip === opt.id
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-[#57534E] tabular-nums" aria-live="polite">
            {filteredCoffee.length} {filteredCoffee.length === 1 ? 'item' : 'items'}
          </span>
        </div>
      </div>

      {/* Menu Grid */}
      {filteredCoffee.length === 0 ? (
        <div className="mt-10 border border-[#E5E0D8] bg-white p-12 text-center">
          <p className="font-serif text-2xl text-[#3E2723]">No matching coffee items</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategoryFilter('All');
              setPriceFilter('all');
              setSortBy('featured');
              setChip('all');
            }}
            className="mt-5 h-10 rounded-md bg-[#3E2723] px-5 text-sm font-medium text-[#FAF8F4]"
          >
            Reset Coffee Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCoffee.map((item) => {
            const effective = getEffectiveCoffeeBase(item);
            const hasDeal = effective < item.priceUsd;
            const inStock = item.available && item.stock > 0;
            return (
              <article
                key={item.id}
                className="group flex h-full flex-col border border-[#E5E0D8] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => openCustomizer(item)}
                  className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8B5A2B]"
                >
                  <ProductPhotoOrArt
                    image={item.image}
                    alt={`${item.name} — ${item.category}`}
                    title={item.name}
                    subtitle={item.tastingNote}
                    bgColor={item.toneBg}
                    accentColor={item.toneAccent}
                    motif={item.visualMotif}
                  />
                </button>

                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs text-[#57534E]">
                    <span>{item.category}</span>
                    {item.seasonal && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#B86B35]">Seasonal</span>
                      </>
                    )}
                    {!inStock && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#7C2D2E]">Unavailable</span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => openCustomizer(item)}
                    className="text-left focus-visible:outline-none"
                  >
                    <h2 className="font-serif text-lg font-medium text-[#3E2723] group-hover:text-[#8B5A2B]">
                      {item.name}
                    </h2>
                  </button>
                  <p className="mt-1 text-xs text-[#8B5A2B]">{item.tastingNote}</p>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#57534E]">
                    {item.description}
                  </p>

                  <div className="mt-auto pt-4">
                    <div className="mb-3 flex items-baseline justify-between border-t border-[#F0EBE2] pt-3 tabular-nums">
                      <div className="flex items-baseline gap-2">
                        <span className="text-base font-semibold text-[#1C1917]">
                          {formatUsd(effective)}
                        </span>
                        {hasDeal && (
                          <span className="text-xs text-[#78716C] line-through">
                            {formatUsd(item.priceUsd)}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-[#78716C]">
                        {item.isDrink ? `${item.defaultTemp} · Customizable` : `${item.stock} in stock`}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={!inStock}
                      onClick={() => openCustomizer(item)}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#3E2723] px-4 text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#2F1D1A] disabled:opacity-40"
                    >
                      <Coffee className="h-4 w-4" />
                      <span>{!inStock ? 'Out of Stock' : item.isDrink ? 'Customize Drink' : 'View & Add'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Drink Customization & Order Summary Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Customize ${selected.name}`}
          onClick={() => setSelected(null)}
        >
          <div
            className="grid max-h-[92vh] w-full max-w-4xl overflow-y-auto border border-[#E5E0D8] bg-[#FAF8F4] shadow-2xl md:grid-cols-[0.9fr_1.1fr]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col border-b border-[#E5E0D8] bg-[#EFE6DA] md:border-b-0 md:border-r">
              <ProductPhotoOrArt
                image={selected.image}
                alt={selected.name}
                title={selected.name}
                subtitle={selected.tastingNote}
                bgColor={selected.toneBg}
                accentColor={selected.toneAccent}
                motif={selected.visualMotif}
                aspectClass="aspect-[4/3]"
              />
              <div className="space-y-3 p-6">
                <p className="text-xs font-medium text-[#8B5A2B]">Order Summary</p>
                <p className="font-serif text-xl font-medium text-[#3E2723]">{selected.name}</p>
                <ul className="space-y-1 text-xs text-[#44403C]">
                  {summaryLines.map((line, i) => (
                    <li key={i}>• {line}</li>
                  ))}
                </ul>
                <div className="border-t border-[#D8CCBC] pt-3 text-sm tabular-nums">
                  <div className="flex items-center justify-between font-semibold text-[#3E2723]">
                    <span>Item Total</span>
                    <span>{formatUsd(computedTotal)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#8B5A2B]">{selected.category}</p>
                  <h2 className="mt-1 font-serif text-3xl font-medium text-[#3E2723]">{selected.name}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#57534E]">{selected.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close coffee customizer"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E5E0D8] bg-white text-[#1C1917]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {selected.isDrink ? (
                <div className="mt-5 space-y-4 text-sm">
                  {selected.allowsIced && (
                    <div>
                      <p className="mb-1.5 text-xs font-medium text-[#44403C]">Preparation</p>
                      <div className="grid grid-cols-2 gap-2">
                        {(['Hot', 'Iced'] as const).map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setTemp(option)}
                            className={`h-10 rounded-md border text-xs font-medium transition-colors ${
                              temp === option
                                ? 'border-[#3E2723] bg-[#3E2723] text-[#FAF8F4]'
                                : 'border-[#E5E0D8] bg-white text-[#44403C]'
                            }`}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="mb-1.5 text-xs font-medium text-[#44403C]">Cup Size</p>
                    <div className="grid grid-cols-3 gap-2">
                      {COFFEE_SIZES.map((sz, idx) => (
                        <button
                          key={sz.label}
                          type="button"
                          onClick={() => setSizeIdx(idx)}
                          className={`rounded-md border px-2.5 py-2 text-left text-xs transition-colors ${
                            sizeIdx === idx
                              ? 'border-[#8B5A2B] bg-[#8B5A2B]/10 text-[#1C1917]'
                              : 'border-[#E5E0D8] bg-white text-[#57534E]'
                          }`}
                        >
                          <p className="font-medium text-[#1C1917]">{sz.label} ({sz.ozNote})</p>
                          <p className="text-[11px] tabular-nums">
                            {sz.priceDeltaUsd > 0 ? `+${formatUsd(sz.priceDeltaUsd)}` : 'Base'}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {selected.allowsMilk && (
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[#44403C]">Milk Option</label>
                        <select
                          value={milkIdx}
                          onChange={(e) => setMilkIdx(Number(e.target.value))}
                          className="h-10 w-full rounded-md border border-[#E5E0D8] bg-white px-2.5 text-xs"
                        >
                          {COFFEE_MILK_OPTIONS.map((m, idx) => (
                            <option key={m.label} value={idx}>
                              {m.label}{m.priceDeltaUsd > 0 ? ` (+${formatUsd(m.priceDeltaUsd)})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#44403C]">Sugar Level</label>
                      <select
                        value={sugarLevel}
                        onChange={(e) => setSugarLevel(e.target.value)}
                        className="h-10 w-full rounded-md border border-[#E5E0D8] bg-white px-2.5 text-xs"
                      >
                        {COFFEE_SUGAR_LEVELS.map((lv) => (
                          <option key={lv} value={lv}>{lv}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#44403C]">Flavor Addition</label>
                    <select
                      value={flavorIdx}
                      onChange={(e) => setFlavorIdx(Number(e.target.value))}
                      className="h-10 w-full rounded-md border border-[#E5E0D8] bg-white px-2.5 text-xs"
                    >
                      {COFFEE_FLAVOR_ADDITIONS.map((fl, idx) => (
                        <option key={fl.label} value={idx}>
                          {fl.label}{fl.priceDeltaUsd > 0 ? ` (+${formatUsd(fl.priceDeltaUsd)})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-[#44403C]">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={extraShot}
                        onChange={(e) => setExtraShot(e.target.checked)}
                        className="accent-[#3E2723]"
                      />
                      Extra Espresso Shot (+Rs. 348)
                    </label>
                    {selected.allowsWhippedCream && (
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={whippedCream}
                          onChange={(e) => setWhippedCream(e.target.checked)}
                          className="accent-[#3E2723]"
                        />
                        Whipped Cream (+Rs. 139)
                      </label>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-5 border border-[#E5E0D8] bg-white p-4 text-xs leading-relaxed text-[#57534E]">
                  <p className="font-medium text-[#3E2723]">Packaged Café Selection</p>
                  <p className="mt-1">{selected.tastingNote}. Ready for worldwide parcel shipping with your books or gifts.</p>
                </div>
              )}

              <div className="mt-4">
                <label className="mb-1 block text-xs font-medium text-[#44403C]">Special Instructions (opt.)</label>
                <input
                  type="text"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Light ice, extra hot, gift note..."
                  className="h-9 w-full rounded-md border border-[#E5E0D8] bg-white px-3 text-xs focus:border-[#8B5A2B] focus:outline-none"
                />
              </div>

              <div className="mt-6 border-t border-[#E5E0D8] pt-4">
                <button
                  type="button"
                  disabled={!selected.available || selected.stock <= 0}
                  onClick={handleAddCoffee}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#3E2723] text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#2F1D1A] disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add to Bag — {formatUsd(computedTotal)}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
