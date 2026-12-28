import type {
  AudioProgress,
  Book,
  CartItem,
  CoffeeProduct,
  DealBundle,
  FlowerProduct,
  GiftItem,
  Order,
  PairedBundle,
  ReadingProgress,
  WriterSubmission,
} from '../types';

export const STORAGE_KEYS = {
  books: 'worldleaf_books_v1',
  catalogVersion: 'worldleaf_catalog_version',
  wishlist: 'worldleaf_wishlist_v1',
  flowers: 'worldleaf_flowers_v1',
  coffee: 'worldleaf_coffee_v1',
  pairedBundles: 'worldleaf_paired_bundles_v1',
  gifts: 'worldleaf_gifts_v1',
  bundles: 'worldleaf_bundles_v1',
  orders: 'worldleaf_orders_v1',
  submissions: 'worldleaf_submissions_v1',
  cart: 'worldleaf_cart_v1',
  reading: 'worldleaf_reading_progress_v1',
  audio: 'worldleaf_audio_progress_v1',
} as const;

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues safely
  }
}

export const USD_TO_PKR = 278;

export function formatUsd(amount: number): string {
  const pkr = Math.round((Number(amount) || 0) * USD_TO_PKR);
  return `Rs. ${pkr.toLocaleString('en-PK')}`;
}

export function normalizePhoneDigits(raw: string): string {
  return (raw || '').replace(/[^\d]/g, '');
}

export function buildWhatsAppLink(phone: string, message: string): string | null {
  const digits = normalizePhoneDigits(phone);
  if (digits.length < 7) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function getEffectiveBookPrice(book: Book): number {
  return typeof book.dealPriceUsd === 'number' && book.dealPriceUsd > 0 && book.dealPriceUsd < book.priceUsd
    ? book.dealPriceUsd
    : book.priceUsd;
}

export function getEffectiveGiftPrice(gift: GiftItem): number {
  return typeof gift.dealPriceUsd === 'number' && gift.dealPriceUsd > 0 && gift.dealPriceUsd < gift.priceUsd
    ? gift.dealPriceUsd
    : gift.priceUsd;
}

export function downloadBookAsText(book: Book): void {
  const divider = '='.repeat(56);
  const body = book.chapters
    .map((ch, idx) => `\n${ch.title || `Chapter ${idx + 1}`}\n${'-'.repeat(36)}\n\n${ch.content}\n`)
    .join('\n');

  const metaLine = [
    `Language: ${book.language}`,
    `Genre: ${book.genre}`,
    book.year ? String(book.year) : null,
  ]
    .filter(Boolean)
    .join('  |  ');

  const editionLine = book.isPublicDomain
    ? 'Public Domain Free Digital Edition — Amorahaven Literary Commons'
    : 'Editorial Preview Notes — Print Edition Available at Amorahaven';

  const content = [
    divider,
    book.title.toUpperCase(),
    `By ${book.author}`,
    metaLine,
    editionLine,
    divider,
    '',
    book.description,
    body,
    '',
    divider,
    'Thank you for reading with Amorahaven. Visit anytime to resume your saved page.',
    divider,
  ].join('\n');

  const blob = new Blob([content], {type: 'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = book.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'worldleaf-book';
  a.href = url;
  a.download = `${safeName}-${book.isPublicDomain ? 'free-edition' : 'preview'}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSubmissionAsText(submission: WriterSubmission): void {
  const content = [
    submission.title,
    `By ${submission.penName}`,
    `${submission.language} · ${submission.form}`,
    'Published via Amorahaven Community Anthology',
    '',
    submission.content,
  ].join('\n');

  const blob = new Blob([content], {type: 'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = submission.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'worldleaf-work';
  a.href = url;
  a.download = `${safeName}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toWebpUrl(src: string): string | null {
  if (!src.startsWith('/src/assets/images/') || !/\.jpe?g$/i.test(src)) {
    return null;
  }
  return src.replace(/\.jpe?g$/i, '.webp');
}

export function buildCatalogContext(
  books: Book[],
  gifts: GiftItem[],
  bundles: DealBundle[],
  query = '',
  flowers: FlowerProduct[] = [],
  coffeeItems: CoffeeProduct[] = [],
  pairedBundles: PairedBundle[] = [],
): string {
  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3);

  const scoreText = (haystack: string, boost = 0) => {
    const lower = haystack.toLowerCase();
    let score = boost;
    for (const term of terms) {
      if (lower.includes(term)) score += 3;
    }
    return score;
  };

  const selectedBooks = [...books]
    .map((b) => ({
      b,
      score: scoreText(
        `${b.title} ${b.author} ${b.genre} ${b.language} ${b.tradition || ''}`,
        (b.featured ? 1 : 0) + (b.bestseller ? 1 : 0),
      ),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map((x) => x.b);

  const selectedFlowers = [...flowers]
    .map((f) => ({
      f,
      score: scoreText(
        `${f.name} ${f.category} ${f.flowerType} ${f.occasions.join(' ')}`,
        f.available && f.stock > 0 ? 1 : 0,
      ),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((x) => x.f);

  const selectedCoffee = [...coffeeItems]
    .map((c) => ({
      c,
      score: scoreText(
        `${c.name} ${c.category} ${c.tastingNote} ${c.description}`,
        c.available && c.stock > 0 ? 1 : 0,
      ),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((x) => x.c);

  const bookLines = selectedBooks
    .map(
      (b) =>
        `${b.title} by ${b.author} (${b.language}/${b.genre}, ${formatUsd(getEffectiveBookPrice(b))}` +
        `${b.stock > 0 ? `, ${b.stock} in stock` : ', out of stock'}` +
        `${b.hasFreeDownload ? ', free PD DL' : ''}${b.hasAudiobook ? ', audio' : ''})`,
    )
    .join('; ');

  const flowerLines = selectedFlowers
    .map(
      (f) =>
        `${f.name} (${f.category}, ${formatUsd(f.dealPriceUsd ?? f.priceUsd)}, ${
          f.available && f.stock > 0 ? `${f.stock} avail` : 'unavailable/seasonal'
        })`,
    )
    .join('; ');

  const coffeeLines = selectedCoffee
    .map(
      (c) =>
        `${c.name} (${c.category}, ${formatUsd(c.dealPriceUsd ?? c.priceUsd)}, ${
          c.available && c.stock > 0 ? `${c.stock} avail` : 'out of stock'
        })`,
    )
    .join('; ');

  const giftLines = gifts
    .slice(0, 6)
    .map((g) => `${g.name} (${formatUsd(getEffectiveGiftPrice(g))}, ${g.stock > 0 ? `${g.stock} in stock` : 'out of stock'})`)
    .join('; ');

  const bundleLines = bundles
    .filter((d) => d.active)
    .slice(0, 4)
    .map((d) => `${d.title} ${formatUsd(d.bundlePriceUsd)}`)
    .join('; ');

  const pairedLines = pairedBundles
    .filter((p) => p.active)
    .slice(0, 6)
    .map((p) => `${p.title} (${p.occasion}, ${formatUsd(p.bundlePriceUsd)})`)
    .join('; ');

  return [
    `Departments: Books (${books.length}), Flowers (${flowers.length}), Coffee (${coffeeItems.length}), Gifts (${gifts.length}), Thoughtfully Paired (${pairedBundles.length}).`,
    `Books: ${bookLines}`,
    flowerLines ? `Flowers: ${flowerLines}` : '',
    coffeeLines ? `Coffee: ${coffeeLines}` : '',
    `Gifts: ${giftLines}`,
    pairedLines ? `Thoughtfully Paired Combos: ${pairedLines}` : '',
    `Book Bundles: ${bundleLines}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export type PersistedState = {
  books: Book[];
  gifts: GiftItem[];
  bundles: DealBundle[];
  orders: Order[];
  submissions: WriterSubmission[];
  cart: CartItem[];
  reading: Record<string, ReadingProgress>;
  audio: Record<string, AudioProgress>;
};
