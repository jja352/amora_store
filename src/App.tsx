import {lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  BookOpen,
  Feather,
  Gift,
  Headphones,
  MessageCircle,
  Search,
  Tag,
} from 'lucide-react';
import {BookCard} from './components/BookCard';
import {Navbar} from './components/Navbar';
import heroJpgAsset from './assets/images/hero_editorial_bookstore_1798107758943.jpg';
import heroWebpAsset from './assets/images/hero_editorial_bookstore_1798107758943.webp';
import {
  AVAILABLE_GENRES,
  AVAILABLE_LANGUAGES,
  GIFT_BOX_IMAGE,
  SEED_BOOKS,
  SEED_BUNDLES,
  SEED_GIFTS,
  SEED_ORDERS,
  SEED_SUBMISSIONS,
} from './data/seedData';
import {
  CATALOG_VERSION,
  buildExpandedCatalog,
  mergeCatalogWithStored,
} from './data/catalog/buildCatalog';
import {
  LIFESTYLE_MEDIA,
  SEED_COFFEE,
  SEED_FLOWERS,
  SEED_PAIRED_BUNDLES,
} from './data/lifestyleData';
import type {
  AppView,
  AudioProgress,
  Book,
  CartItem,
  CoffeeProduct,
  DealBundle,
  FlowerProduct,
  GiftItem,
  MessageTemplateKey,
  Order,
  OrderStatus,
  PairedBundle,
  ReadingProgress,
  ToastNotice,
  WriterSubmission,
} from './types';
import {
  STORAGE_KEYS,
  downloadBookAsText,
  formatUsd,
  getEffectiveBookPrice,
  getEffectiveGiftPrice,
  loadFromStorage,
  saveToStorage,
  toWebpUrl,
} from './utils/storage';
import {buildAuthPath, getSafeRedirect} from './lib/clerkConfig';

// Code-split secondary views and heavy overlays so the initial landing load stays lightweight.
const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({default: m.AdminDashboard})),
);
const AudioDeck = lazy(() =>
  import('./components/AudioDeck').then((m) => ({default: m.AudioDeck})),
);
const BookDetailModal = lazy(() =>
  import('./components/BookDetailModal').then((m) => ({default: m.BookDetailModal})),
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({default: m.CartDrawer})),
);
const GiftsView = lazy(() =>
  import('./components/GiftsView').then((m) => ({default: m.GiftsView})),
);
const ReadingRoom = lazy(() =>
  import('./components/ReadingRoom').then((m) => ({default: m.ReadingRoom})),
);
const WriterStudio = lazy(() =>
  import('./components/WriterStudio').then((m) => ({default: m.WriterStudio})),
);
const AuthorsView = lazy(() =>
  import('./components/AuthorsView').then((m) => ({default: m.AuthorsView})),
);
const FlowerShopView = lazy(() =>
  import('./components/FlowerShopView').then((m) => ({default: m.FlowerShopView})),
);
const CoffeeShopView = lazy(() =>
  import('./components/CoffeeShopView').then((m) => ({default: m.CoffeeShopView})),
);
const PairedBundlesSection = lazy(() =>
  import('./components/PairedBundlesSection').then((m) => ({default: m.PairedBundlesSection})),
);
const AboutView = lazy(() =>
  import('./components/InfoPagesView').then((m) => ({default: m.AboutView})),
);
const ContactView = lazy(() =>
  import('./components/InfoPagesView').then((m) => ({default: m.ContactView})),
);
const ConciergeChat = lazy(() => import('./components/ConciergeChat'));
const ClerkSignInView = lazy(() =>
  import('./components/ClerkAuthUI').then((m) => ({default: m.ClerkSignInView})),
);
const ClerkSignUpView = lazy(() =>
  import('./components/ClerkAuthUI').then((m) => ({default: m.ClerkSignUpView})),
);
const ClerkAccountView = lazy(() =>
  import('./components/ClerkAuthUI').then((m) => ({default: m.ClerkAccountView})),
);
const ClerkSSOCallbackView = lazy(() =>
  import('./components/ClerkAuthUI').then((m) => ({default: m.ClerkSSOCallbackView})),
);
const CheckoutView = lazy(() =>
  import('./components/CheckoutView').then((m) => ({default: m.CheckoutView})),
);

const CATALOG_PAGE_SIZE = 24;
const FULL_SEED_BOOKS = buildExpandedCatalog(SEED_BOOKS);

const VIEW_TITLES: Record<AppView, string> = {
  home: 'Amorahaven – Books, Flower Shop, Coffee & Curated Gifts',
  catalog: 'Books Catalog – Search by Title, Author & Language | Amorahaven',
  authors: 'Authors – World Literary Directory | Amorahaven',
  audiobooks: 'Audiobooks – Listen Across Languages | Amorahaven',
  flowers: 'Flower Shop – Fresh Bouquets, Roses & Gift Boxes | Amorahaven',
  coffee: 'Coffee Shop – Lattes, Cold Brew, Beans & Mugs | Amorahaven',
  gifts: 'Gift Collections & Thoughtfully Paired Bundles | Amorahaven',
  publish: 'Publish – Share Poems, Stories & Chapters | Amorahaven',
  about: 'About Us – Amorahaven Books, Blooms & Café',
  contact: 'Contact – Amorahaven Customer Care & Custom Gifts',
  admin: 'Admin Panel – Store Management | Amorahaven',
  'sign-in': 'Sign In | Amorahaven',
  'sign-up': 'Create Account | Amorahaven',
  'sso-callback': 'Completing Sign In | Amorahaven',
  checkout: 'Protected Checkout | Amorahaven',
  account: 'My Account & Orders | Amorahaven',
};

function getInitialRoute(): {view: AppView; redirect: string; reason: string | null} {
  if (typeof window === 'undefined') return {view: 'home', redirect: '/checkout', reason: null};
  const pathname = window.location.pathname;
  const params = new URLSearchParams(window.location.search);
  const rawRedirect = params.get('redirect_url') || params.get('redirect');
  const redirect = getSafeRedirect(rawRedirect, '/checkout');
  const reason = params.get('reason');
  if (pathname.includes('/sso-callback')) return {view: 'sso-callback', redirect, reason};
  if (pathname.startsWith('/sign-in')) return {view: 'sign-in', redirect, reason};
  if (pathname.startsWith('/sign-up')) return {view: 'sign-up', redirect, reason};
  if (pathname.startsWith('/checkout')) return {view: 'checkout', redirect: '/checkout', reason};
  if (pathname.startsWith('/account')) return {view: 'account', redirect: '/account', reason};
  return {view: 'home', redirect: '/checkout', reason: null};
}

function ViewFallback({label}: {label: string}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex min-h-[40vh] max-w-6xl items-center justify-center px-4 py-16 text-sm text-[#57534E]"
    >
      Loading {label}...
    </div>
  );
}

export default function App() {
  const initialRoute = useMemo(() => getInitialRoute(), []);
  const [activeView, setActiveView] = useState<AppView>(initialRoute.view);
  const [authRedirect, setAuthRedirect] = useState<string>(initialRoute.redirect);
  const [authReason, setAuthReason] = useState<string | null>(initialRoute.reason);
  const [books, setBooks] = useState<Book[]>(() => {
    const stored = loadFromStorage<Book[] | null>(STORAGE_KEYS.books, null);
    if (!stored || stored.length === 0) {
      saveToStorage(STORAGE_KEYS.catalogVersion, CATALOG_VERSION);
      return FULL_SEED_BOOKS;
    }
    const storedVersion = loadFromStorage<string>(STORAGE_KEYS.catalogVersion, '');
    if (storedVersion !== CATALOG_VERSION) {
      const merged = mergeCatalogWithStored(stored, FULL_SEED_BOOKS);
      saveToStorage(STORAGE_KEYS.catalogVersion, CATALOG_VERSION);
      saveToStorage(STORAGE_KEYS.books, merged);
      return merged;
    }
    return stored;
  });
  const [wishlist, setWishlist] = useState<string[]>(() =>
    loadFromStorage<string[]>(STORAGE_KEYS.wishlist, []),
  );
  const [flowers, setFlowers] = useState<FlowerProduct[]>(() =>
    loadFromStorage<FlowerProduct[]>(STORAGE_KEYS.flowers, SEED_FLOWERS),
  );
  const [coffeeItems, setCoffeeItems] = useState<CoffeeProduct[]>(() =>
    loadFromStorage<CoffeeProduct[]>(STORAGE_KEYS.coffee, SEED_COFFEE),
  );
  const [pairedBundles, setPairedBundles] = useState<PairedBundle[]>(() =>
    loadFromStorage<PairedBundle[]>(STORAGE_KEYS.pairedBundles, SEED_PAIRED_BUNDLES),
  );
  const [flowerNavCategory, setFlowerNavCategory] = useState('All');
  const [coffeeNavCategory, setCoffeeNavCategory] = useState('All');
  const [flowerNavQuery, setFlowerNavQuery] = useState('');
  const [coffeeNavQuery, setCoffeeNavQuery] = useState('');
  const [gifts, setGifts] = useState<GiftItem[]>(() =>
    loadFromStorage<GiftItem[]>(STORAGE_KEYS.gifts, SEED_GIFTS),
  );
  const [bundles, setBundles] = useState<DealBundle[]>(() =>
    loadFromStorage<DealBundle[]>(STORAGE_KEYS.bundles, SEED_BUNDLES),
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    loadFromStorage<Order[]>(STORAGE_KEYS.orders, SEED_ORDERS),
  );
  const [submissions, setSubmissions] = useState<WriterSubmission[]>(() =>
    loadFromStorage<WriterSubmission[]>(STORAGE_KEYS.submissions, SEED_SUBMISSIONS),
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    loadFromStorage<CartItem[]>(STORAGE_KEYS.cart, []),
  );
  const [readingMap, setReadingMap] = useState<Record<string, ReadingProgress>>(() =>
    loadFromStorage<Record<string, ReadingProgress>>(STORAGE_KEYS.reading, {}),
  );
  const [audioMap, setAudioMap] = useState<Record<string, AudioProgress>>(() =>
    loadFromStorage<Record<string, AudioProgress>>(STORAGE_KEYS.audio, {}),
  );

  // Admin auth token stays strictly in React memory (never persisted in localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [languageFilter, setLanguageFilter] = useState('All');
  const [genreFilter, setGenreFilter] = useState('All');
  const [priceFilter, setPriceFilter] = useState<'all' | 'under15' | '15to20' | 'over20'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'az' | 'newest' | 'priceLow' | 'priceHigh'>('featured');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'free' | 'audio' | 'deal' | 'wishlist'>('all');
  const [catalogLimit, setCatalogLimit] = useState(CATALOG_PAGE_SIZE);
  const [selectedAuthor, setSelectedAuthor] = useState<string | null>(null);

  // Interactive modals & drawers
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [readingBook, setReadingBook] = useState<Book | null>(null);
  const [audioBook, setAudioBook] = useState<{book: Book; chapter?: number} | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [chatMounted, setChatMounted] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [heroVideoFailed, setHeroVideoFailed] = useState(false);
  const [giftImgFailed, setGiftImgFailed] = useState(false);
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Dynamic document title & canonical link for SPA SEO
  useEffect(() => {
    document.title = VIEW_TITLES[activeView];
  }, [activeView]);

  // Play full-screen hero video with peaceful autumn ambience automatically;
  // if browser blocks unmuted autoplay, keep video moving silently and unmute on first interaction.
  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video || activeView !== 'home' || heroVideoFailed) return;

    video.volume = 0.65;
    video.muted = false;

    let unlocked = false;
    const cleanup = () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };

    const unlockAudio = () => {
      if (unlocked) return;
      unlocked = true;
      const el = heroVideoRef.current;
      if (el) {
        el.muted = false;
        el.volume = 0.65;
        el.play().catch(() => {});
      }
      cleanup();
    };

    video
      .play()
      .then(() => {
        unlocked = true;
      })
      .catch(() => {
        // Browser policy blocked unmuted autoplay: play video smoothly muted, then unmute seamlessly on first touch/click/key.
        video.muted = true;
        video.play().catch(() => {});
        window.addEventListener('pointerdown', unlockAudio, {passive: true});
        window.addEventListener('keydown', unlockAudio, {passive: true});
        window.addEventListener('touchstart', unlockAudio, {passive: true});
      });

    return cleanup;
  }, [activeView, heroVideoFailed]);

  useEffect(() => {
    const canonicalHref = `${window.location.origin}${window.location.pathname}`;
    let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = canonicalHref;

    // Support URL search parameter (?q=...) referenced in SearchAction JSON-LD
    const initialQ = new URLSearchParams(window.location.search).get('q');
    if (initialQ) {
      setSearchQuery(initialQ);
      setActiveView('catalog');
    }
  }, []);

  // Persist core collections to localStorage
  useEffect(() => saveToStorage(STORAGE_KEYS.books, books), [books]);
  useEffect(() => saveToStorage(STORAGE_KEYS.wishlist, wishlist), [wishlist]);
  useEffect(() => saveToStorage(STORAGE_KEYS.flowers, flowers), [flowers]);
  useEffect(() => saveToStorage(STORAGE_KEYS.coffee, coffeeItems), [coffeeItems]);
  useEffect(() => saveToStorage(STORAGE_KEYS.pairedBundles, pairedBundles), [pairedBundles]);
  useEffect(() => saveToStorage(STORAGE_KEYS.gifts, gifts), [gifts]);
  useEffect(() => saveToStorage(STORAGE_KEYS.bundles, bundles), [bundles]);
  useEffect(() => saveToStorage(STORAGE_KEYS.orders, orders), [orders]);
  useEffect(() => saveToStorage(STORAGE_KEYS.submissions, submissions), [submissions]);
  useEffect(() => saveToStorage(STORAGE_KEYS.cart, cart), [cart]);

  // Reset pagination whenever catalog filters change
  useEffect(() => {
    setCatalogLimit(CATALOG_PAGE_SIZE);
  }, [searchQuery, languageFilter, genreFilter, priceFilter, sortBy, availabilityFilter]);

  // Debounce high-frequency reading & audio progress writes to protect main-thread responsiveness
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveToStorage(STORAGE_KEYS.reading, readingMap);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [readingMap]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveToStorage(STORAGE_KEYS.audio, audioMap);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [audioMap]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string, tone: ToastNotice['tone'] = 'default') => {
    const id = `t-${Date.now()}`;
    setToast({id, message, tone});
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  const navigate = useCallback(
    (view: AppView, opts?: {redirect?: string; reason?: string}) => {
      setActiveView(view);
      const nextRedirect = opts?.redirect !== undefined ? getSafeRedirect(opts.redirect, '/checkout') : undefined;
      if (nextRedirect !== undefined) setAuthRedirect(nextRedirect);
      if (opts?.reason !== undefined) setAuthReason(opts.reason);
      const pathMap: Partial<Record<AppView, string>> = {
        home: '/',
        'sign-in': buildAuthPath('sign-in', nextRedirect, opts?.reason),
        'sign-up': buildAuthPath('sign-up', nextRedirect, opts?.reason),
        'sso-callback': `/sso-callback${nextRedirect ? `?redirect_url=${encodeURIComponent(nextRedirect)}` : ''}`,
        checkout: '/checkout',
        account: '/account',
      };
      const targetUrl = pathMap[view] || '/';
      if (window.location.pathname + window.location.search !== targetUrl) {
        window.history.pushState({}, '', targetUrl);
      }
      window.scrollTo({top: 0, behavior: 'smooth'});
    },
    [],
  );

  useEffect(() => {
    const onPopState = () => {
      const r = getInitialRoute();
      setActiveView(r.view);
      setAuthRedirect(r.redirect);
      setAuthReason(r.reason);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const wishlistIds = useMemo(() => new Set(wishlist), [wishlist]);

  const toggleWishlist = useCallback(
    (bookId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(bookId);
        showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
        return exists ? prev.filter((id) => id !== bookId) : [bookId, ...prev];
      });
    },
    [showToast],
  );

  const openAuthorPage = useCallback((author: string) => {
    setSelectedAuthor(author);
    setSelectedBook(null);
    setActiveView('authors');
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  // Search filtering matches book title, author name, language, genre, or tradition
  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = books.filter((book) => {
      if (
        q &&
        !book.title.toLowerCase().includes(q) &&
        !book.author.toLowerCase().includes(q) &&
        !book.language.toLowerCase().includes(q) &&
        !book.genre.toLowerCase().includes(q) &&
        !(book.tradition || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      if (languageFilter !== 'All' && book.language !== languageFilter) return false;
      if (genreFilter !== 'All' && book.genre !== genreFilter) return false;
      if (availabilityFilter === 'free' && !book.hasFreeDownload) return false;
      if (availabilityFilter === 'audio' && !book.hasAudiobook) return false;
      if (availabilityFilter === 'deal' && !(book.dealPriceUsd && book.dealPriceUsd < book.priceUsd)) return false;
      if (availabilityFilter === 'wishlist' && !wishlistIds.has(book.id)) return false;

      const effective = getEffectiveBookPrice(book);
      if (priceFilter === 'under15' && effective >= 15) return false;
      if (priceFilter === '15to20' && (effective < 15 || effective > 20)) return false;
      if (priceFilter === 'over20' && effective <= 20) return false;
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'az') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'newest') {
      sorted.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    } else if (sortBy === 'priceLow') {
      sorted.sort((a, b) => getEffectiveBookPrice(a) - getEffectiveBookPrice(b));
    } else if (sortBy === 'priceHigh') {
      sorted.sort((a, b) => getEffectiveBookPrice(b) - getEffectiveBookPrice(a));
    } else {
      sorted.sort((a, b) => {
        const scoreA = (a.featured ? 4 : 0) + (a.bestseller ? 2 : 0) + (a.dealPriceUsd ? 1 : 0);
        const scoreB = (b.featured ? 4 : 0) + (b.bestseller ? 2 : 0) + (b.dealPriceUsd ? 1 : 0);
        return scoreB - scoreA;
      });
    }
    return sorted;
  }, [books, searchQuery, languageFilter, genreFilter, availabilityFilter, priceFilter, sortBy, wishlistIds]);

  const visibleCatalogBooks = useMemo(
    () => filteredBooks.slice(0, catalogLimit),
    [filteredBooks, catalogLimit],
  );

  const popularAuthors = useMemo(() => {
    const counts = new Map<string, {count: number; tradition: string}>();
    for (const book of books) {
      const existing = counts.get(book.author);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(book.author, {count: 1, tradition: book.tradition || 'International'});
      }
    }
    return Array.from(counts.entries())
      .map(([name, info]) => ({name, ...info}))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 8);
  }, [books]);

  const relatedBooks = useMemo(() => {
    if (!selectedBook) return [];
    const sameAuthor = books.filter((b) => b.id !== selectedBook.id && b.author === selectedBook.author);
    const sameGenre = books.filter(
      (b) => b.id !== selectedBook.id && b.author !== selectedBook.author && b.genre === selectedBook.genre,
    );
    return [...sameAuthor, ...sameGenre].slice(0, 4);
  }, [books, selectedBook]);

  const lastReadEntry = useMemo(() => {
    const entries = Object.values(readingMap);
    if (entries.length === 0) return null;
    entries.sort((a, b) => new Date(b.lastReadAt).getTime() - new Date(a.lastReadAt).getTime());
    const top = entries[0];
    const book = books.find((b) => b.id === top.bookId);
    return book ? {book, progress: top} : null;
  }, [readingMap, books]);

  const ensureProgress = useCallback(
    (book: Book): ReadingProgress =>
      readingMap[book.id] || {
        bookId: book.id,
        currentChapter: 0,
        currentPage: 1,
        totalPages: book.pages,
        percent: Math.max(1, Math.round((1 / Math.max(1, book.pages)) * 100)),
        bookmarks: [],
        lastReadAt: new Date().toISOString(),
        fontSize: 'md',
        paperTone: 'paper',
      },
    [readingMap],
  );

  const openReader = useCallback(
    (book: Book) => {
      setReadingMap((prev) => {
        const existing = prev[book.id];
        const next: ReadingProgress = existing
          ? {...existing, lastReadAt: new Date().toISOString()}
          : {
              bookId: book.id,
              currentChapter: 0,
              currentPage: 1,
              totalPages: book.pages,
              percent: Math.max(1, Math.round((1 / Math.max(1, book.pages)) * 100)),
              bookmarks: [],
              lastReadAt: new Date().toISOString(),
              fontSize: 'md',
              paperTone: 'paper',
            };
        return {...prev, [book.id]: next};
      });
      setReadingBook(book);
    },
    [],
  );

  const handleUpdateProgress = useCallback((next: ReadingProgress) => {
    setReadingMap((prev) => ({...prev, [next.bookId]: next}));
  }, []);

  const openAudio = useCallback((book: Book, chapter?: number) => {
    setAudioBook({book, chapter});
  }, []);

  const handleSaveAudioProgress = useCallback((progress: AudioProgress) => {
    setAudioMap((prev) => {
      const existing = prev[progress.bookId];
      if (
        existing &&
        existing.chapterIndex === progress.chapterIndex &&
        existing.rate === progress.rate
      ) {
        return prev;
      }
      return {...prev, [progress.bookId]: progress};
    });
  }, []);

  const handleDownload = useCallback(
    (book: Book) => {
      downloadBookAsText(book);
      showToast(`Downloaded free edition of "${book.title}"`, 'success');
    },
    [showToast],
  );

  const addBookToCart = useCallback(
    (book: Book) => {
      if (book.stock <= 0) return;
      const unitPrice = getEffectiveBookPrice(book);
      setCart((prev) => {
        const existing = prev.find((i) => i.type === 'book' && i.refId === book.id);
        if (existing) {
          return prev.map((i) =>
            i.id === existing.id ? {...i, quantity: i.quantity + 1} : i,
          );
        }
        return [
          ...prev,
          {
            id: `ci-book-${book.id}`,
            type: 'book',
            refId: book.id,
            title: book.title,
            subtitle: `${book.language} · ${book.format}`,
            unitPriceUsd: unitPrice,
            quantity: 1,
          },
        ];
      });
      showToast(`Added "${book.title}" to bag`, 'success');
    },
    [showToast],
  );

  const addGiftToCart = useCallback(
    (gift: GiftItem) => {
      if (gift.stock <= 0) return;
      const unitPrice = getEffectiveGiftPrice(gift);
      setCart((prev) => {
        const existing = prev.find((i) => i.type === 'gift' && i.refId === gift.id);
        if (existing) {
          return prev.map((i) =>
            i.id === existing.id ? {...i, quantity: i.quantity + 1} : i,
          );
        }
        return [
          ...prev,
          {
            id: `ci-gift-${gift.id}`,
            type: 'gift',
            refId: gift.id,
            title: gift.name,
            subtitle: gift.category,
            unitPriceUsd: unitPrice,
            quantity: 1,
          },
        ];
      });
      showToast(`Added "${gift.name}" to bag`, 'success');
    },
    [showToast],
  );

  const addBundleToCart = useCallback(
    (bundle: DealBundle) => {
      setCart((prev) => {
        const existing = prev.find((i) => i.type === 'bundle' && i.refId === bundle.id);
        if (existing) {
          return prev.map((i) =>
            i.id === existing.id ? {...i, quantity: i.quantity + 1} : i,
          );
        }
        return [
          ...prev,
          {
            id: `ci-bundle-${bundle.id}`,
            type: 'bundle',
            refId: bundle.id,
            title: bundle.title,
            subtitle: `${bundle.bookIds.length}-Book Deal Bundle`,
            unitPriceUsd: bundle.bundlePriceUsd,
            quantity: 1,
          },
        ];
      });
      showToast(`Added "${bundle.title}" bundle to bag`, 'success');
    },
    [showToast],
  );

  const addCustomCartItem = useCallback(
    (item: CartItem) => {
      setCart((prev) => [item, ...prev]);
      showToast(`Added "${item.title}" to bag`, 'success');
    },
    [showToast],
  );

  const updateCartQty = useCallback((id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? {...item, quantity: item.quantity + delta} : item))
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const removeCartItem = useCallback((id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleBuyNowBook = useCallback(
    (book: Book) => {
      if (book.stock <= 0) return;
      addBookToCart(book);
      navigate('checkout');
    },
    [addBookToCart, navigate],
  );

  const handleSubmitWriterWork = useCallback(
    (payload: Omit<WriterSubmission, 'id' | 'status' | 'submittedAt'>) => {
      const entry: WriterSubmission = {
        ...payload,
        id: `sub-${Date.now()}`,
        status: 'pending',
        submittedAt: new Date().toISOString(),
      };
      setSubmissions((prev) => [entry, ...prev]);
      showToast('Your writing was submitted for review.', 'success');
    },
    [showToast],
  );

  const handleReviewSubmission = useCallback(
    (id: string, status: 'approved' | 'rejected', addToCatalog = false) => {
      const target = submissions.find((s) => s.id === id);
      setSubmissions((prev) => prev.map((s) => (s.id === id ? {...s, status} : s)));
      if (status === 'approved' && addToCatalog && target) {
        const alreadyExists = books.some(
          (b) => b.title.toLowerCase() === target.title.toLowerCase() && b.author === target.penName,
        );
        if (!alreadyExists) {
          const communityBook: Book = {
            id: `bk-comm-${Date.now()}`,
            title: target.title,
            author: target.penName,
            language: target.language,
            genre: target.form === 'Poem' ? 'Poetry' : 'Fiction',
            description: `Community-published ${target.form.toLowerCase()} in ${target.language} via Amorahaven Open Publishing.`,
            priceUsd: 9,
            hasFreeDownload: target.allowFreeDownload,
            hasAudiobook: true,
            coverTone: '#2E3B36',
            coverInk: '#FAF8F4',
            coverAccent: '#D1B380',
            stock: 15,
            pages: Math.max(12, Math.ceil(target.content.length / 180)),
            year: new Date().getFullYear(),
            format: 'Community Chapbook',
            featured: false,
            isCommunityWork: true,
            chapters: [{title: target.title, content: target.content}],
          };
          setBooks((prev) => [communityBook, ...prev]);
        }
        showToast(`Approved and published "${target.title}"`, 'success');
      }
    },
    [books, showToast, submissions],
  );

  const handleAdminSignOut = useCallback(() => {
    if (adminToken) {
      fetch('/api/admin/logout', {
        method: 'POST',
        headers: {Authorization: `Bearer ${adminToken}`},
      }).catch(() => {});
    }
    setAdminToken(null);
    setAdminEmail(null);
    showToast('Signed out of Admin Panel');
  }, [adminToken, showToast]);

  const handleOpenChat = useCallback(() => {
    setChatMounted(true);
    setChatOpen(true);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, i) => sum + i.quantity, 0),
    [cart],
  );
  const featuredBooks = useMemo(
    () => books.filter((b) => b.featured).slice(0, 6),
    [books],
  );
  const audioBooks = useMemo(
    () => books.filter((b) => b.hasAudiobook),
    [books],
  );
  const activeBundles = useMemo(
    () => bundles.filter((b) => b.active),
    [bundles],
  );

  const crossDepartmentMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return null;
    const bookCount = books.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.language.toLowerCase().includes(q) ||
        b.genre.toLowerCase().includes(q) ||
        (b.tradition || '').toLowerCase().includes(q),
    ).length;
    const flowerCount = flowers.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.flowerType.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.occasions.some((o) => o.toLowerCase().includes(q)),
    ).length;
    const coffeeCount = coffeeItems.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.tastingNote.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q),
    ).length;
    const pairedCount = pairedBundles.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.occasion.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.includesSummary.some((item) => item.toLowerCase().includes(q)),
    ).length;
    return {
      query: searchQuery.trim(),
      bookCount,
      flowerCount,
      coffeeCount,
      pairedCount,
      total: bookCount + flowerCount + coffeeCount + pairedCount,
    };
  }, [books, coffeeItems, flowers, pairedBundles, searchQuery]);

  const giftWebp = toWebpUrl(GIFT_BOX_IMAGE);

  return (
    <div
      className={`flex min-h-screen flex-col overflow-x-clip bg-[#FAF8F4] text-[#1C1917] ${audioBook ? 'pb-20' : ''}`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-[#1F4A3E] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[#FAF8F4]"
      >
        Skip to main content
      </a>

      <Navbar
        activeView={activeView}
        onNavigate={navigate}
        onSelectFlowerCategory={(cat) => {
          setFlowerNavCategory(cat);
          setFlowerNavQuery('');
          navigate('flowers');
        }}
        onSelectCoffeeCategory={(cat) => {
          setCoffeeNavCategory(cat);
          setCoffeeNavQuery('');
          navigate('coffee');
        }}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        isAdminAuthenticated={Boolean(adminToken)}
      />

      <main id="main-content" className="flex-1">
        {activeView === 'home' && (
          <>
            {/* Section 1: Full-Screen Edge-to-Edge Video Hero */}
            <section className="relative flex min-h-[68svh] sm:min-h-[80svh] lg:min-h-[calc(100svh-4rem)] max-h-[880px] w-full flex-col justify-end overflow-hidden border-b border-[#E5E0D8] bg-[#1C1917]">
              {!heroVideoFailed ? (
                <video
                  ref={heroVideoRef}
                  src="/assets/aistudio/Coffee_flower_and_bookstore_inte__4236d3ca_c756b8af.mp4"
                  width={1280}
                  height={720}
                  autoPlay
                  loop
                  playsInline
                  controls={false}
                  disablePictureInPicture
                  preload="auto"
                  onError={() => setHeroVideoFailed(true)}
                  aria-label="Amorahaven coffee, flowers, and bookstore storefront transitioning into a cozy wooden reading table with a steaming latte and fresh flowers"
                  className="absolute inset-0 h-full w-full object-cover object-[50%_28%]"
                />
              ) : !heroImgFailed ? (
                <picture className="absolute inset-0 h-full w-full">
                  <source srcSet={heroWebpAsset} type="image/webp" />
                  <img
                    src={heroJpgAsset}
                    alt="Sunlit Amorahaven independent bookstore reading room with wooden tables and tall bookshelves"
                    width={1200}
                    height={670}
                    loading="eager"
                    decoding="sync"
                    fetchPriority="high"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                </picture>
              ) : null}

              {/* Bottom-edge readability scrim only — keeps upper/center video crisp & unblurred */}
              <div className="relative z-10 w-full bg-gradient-to-t from-[#1C1917]/88 via-[#1C1917]/48 to-transparent pb-7 pt-24 sm:pb-10 sm:pt-32 lg:pb-12">
                <div className="mx-auto grid max-w-6xl items-end gap-6 px-4 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10 lg:px-8">
                  <div>
                    <p className="text-xs font-medium tracking-wide text-[#F5EFE6]">
                      Books · Flower Atelier · Autumn Café · Thoughtful Gifts
                    </p>
                    <h1 className="mt-2 font-serif text-[clamp(2rem,4vw,3.15rem)] font-medium leading-[1.08] tracking-tight text-white">
                      Every kind of book, fresh flowers, and warm coffee.
                    </h1>
                    <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#FAF8F4]">
                      <button
                        type="button"
                        onClick={() => navigate('catalog')}
                        className="inline-flex min-h-[38px] items-center gap-1.5 font-medium text-white underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        <span>Browse All Languages</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('publish')}
                        className="inline-flex min-h-[38px] items-center gap-1.5 text-[#F5EFE6] underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        <Feather className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Publish a Poem or Story</span>
                      </button>
                    </div>
                  </div>

                  <div className="w-full lg:justify-self-end">
                    {/* Live Cross-Department Search Bar */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const q = searchQuery.trim();
                        if (!q) {
                          navigate('catalog');
                          return;
                        }
                        if (crossDepartmentMatches) {
                          if (
                            crossDepartmentMatches.bookCount === 0 &&
                            crossDepartmentMatches.flowerCount > 0 &&
                            crossDepartmentMatches.coffeeCount === 0
                          ) {
                            setFlowerNavCategory('All');
                            setFlowerNavQuery(q);
                            navigate('flowers');
                            return;
                          }
                          if (
                            crossDepartmentMatches.bookCount === 0 &&
                            crossDepartmentMatches.coffeeCount > 0 &&
                            crossDepartmentMatches.flowerCount === 0
                          ) {
                            setCoffeeNavCategory('All');
                            setCoffeeNavQuery(q);
                            navigate('coffee');
                            return;
                          }
                          if (
                            crossDepartmentMatches.bookCount === 0 &&
                            crossDepartmentMatches.flowerCount === 0 &&
                            crossDepartmentMatches.coffeeCount === 0 &&
                            crossDepartmentMatches.pairedCount > 0
                          ) {
                            navigate('gifts');
                            return;
                          }
                        }
                        navigate('catalog');
                      }}
                      role="search"
                      className="flex w-full items-center gap-2 rounded-md border border-[#E5E0D8] bg-white p-1.5 shadow-md focus-within:border-[#1F4A3E]"
                    >
                      <Search className="ml-2.5 h-4 w-4 shrink-0 text-[#57534E]" aria-hidden="true" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search books, authors, flowers, or coffee..."
                        aria-label="Search books, authors, flowers, or coffee"
                        className="h-10 min-w-0 flex-1 bg-transparent px-1 text-sm text-[#1C1917] placeholder:text-[#57534E] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="h-10 shrink-0 rounded bg-[#1F4A3E] px-4 text-xs font-medium text-[#FAF8F4] whitespace-nowrap transition-colors hover:bg-[#173A30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E]"
                      >
                        Search
                      </button>
                    </form>

                    {/* Live Cross-Department Match Strip */}
                    {crossDepartmentMatches && (
                      <div
                        className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#FAF8F4]"
                        aria-live="polite"
                      >
                        {crossDepartmentMatches.total === 0 ? (
                          <span>No matches found for &ldquo;{crossDepartmentMatches.query}&rdquo; across departments.</span>
                        ) : (
                          <>
                            {crossDepartmentMatches.bookCount > 0 && (
                              <button
                                type="button"
                                onClick={() => navigate('catalog')}
                                className="font-medium text-white underline-offset-4 hover:underline tabular-nums"
                              >
                                {crossDepartmentMatches.bookCount} {crossDepartmentMatches.bookCount === 1 ? 'book' : 'books'}
                              </button>
                            )}
                            {crossDepartmentMatches.flowerCount > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFlowerNavCategory('All');
                                  setFlowerNavQuery(crossDepartmentMatches.query);
                                  navigate('flowers');
                                }}
                                className="font-medium text-[#F5D6CE] underline-offset-4 hover:underline tabular-nums"
                              >
                                {crossDepartmentMatches.flowerCount} {crossDepartmentMatches.flowerCount === 1 ? 'flower' : 'flowers'}
                              </button>
                            )}
                            {crossDepartmentMatches.coffeeCount > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCoffeeNavCategory('All');
                                  setCoffeeNavQuery(crossDepartmentMatches.query);
                                  navigate('coffee');
                                }}
                                className="font-medium text-[#F3DFC1] underline-offset-4 hover:underline tabular-nums"
                              >
                                {crossDepartmentMatches.coffeeCount} coffee {crossDepartmentMatches.coffeeCount === 1 ? 'item' : 'items'}
                              </button>
                            )}
                            {crossDepartmentMatches.pairedCount > 0 && (
                              <button
                                type="button"
                                onClick={() => navigate('gifts')}
                                className="font-medium text-[#FDE68A] underline-offset-4 hover:underline tabular-nums"
                              >
                                {crossDepartmentMatches.pairedCount} {crossDepartmentMatches.pairedCount === 1 ? 'gift pairing' : 'gift pairings'}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Continue Reading Resume Strip */}
            {lastReadEntry && (
              <section className="border-b border-[#E5E0D8] bg-[#F2EFE9]" aria-label="Resume reading">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#1F4A3E]">Pick Up Where You Left Off</p>
                    <p className="mt-0.5 font-serif text-xl font-medium text-[#1C1917]">
                      {lastReadEntry.book.title}{' '}
                      <span className="font-sans text-sm font-normal text-[#57534E]">
                        — Page {lastReadEntry.progress.currentPage} of {lastReadEntry.progress.totalPages} ({lastReadEntry.progress.percent}%)
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openReader(lastReadEntry.book)}
                    className="inline-flex h-10 items-center gap-2 rounded-md bg-[#1F4A3E] px-5 text-sm font-medium text-[#FAF8F4] whitespace-nowrap hover:bg-[#173A30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E]"
                  >
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    <span>Resume Page {lastReadEntry.progress.currentPage}</span>
                  </button>
                </div>
              </section>
            )}

            {/* Section 2: Featured Multilingual Collection */}
            <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D8] pb-4">
                <div>
                  <p className="text-xs font-medium text-[#57534E]">Free Downloads · Audiobooks · Print</p>
                  <h2 className="mt-1 font-serif text-3xl font-medium text-[#1C1917]">
                    Featured Across Languages
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('catalog')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#1F4A3E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E]"
                >
                  <span>View all {books.length} books</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {featuredBooks.map((book) => (
                  <BookCard
                    key={book.id}
                    book={book}
                    progress={readingMap[book.id]}
                    wishlisted={wishlistIds.has(book.id)}
                    onToggleWishlist={toggleWishlist}
                    onSelect={setSelectedBook}
                    onRead={openReader}
                    onListen={openAudio}
                    onDownload={handleDownload}
                    onAddToCart={addBookToCart}
                  />
                ))}
              </div>
            </section>

            {/* Section 2b: Popular Authors Showcase */}
            <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 lg:px-8">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D8] pb-3">
                <div>
                  <p className="text-xs font-medium text-[#57534E]">World Literary Traditions</p>
                  <h2 className="mt-1 font-serif text-2xl font-medium text-[#1C1917]">
                    Popular Authors
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAuthor(null);
                    navigate('authors');
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-medium text-[#1F4A3E] hover:underline"
                >
                  <span>Explore Authors Directory</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {popularAuthors.map((author) => (
                  <button
                    key={author.name}
                    type="button"
                    onClick={() => openAuthorPage(author.name)}
                    className="flex flex-col items-start border border-[#E5E0D8] bg-white p-4 text-left transition-colors hover:border-[#1F4A3E]"
                  >
                    <p className="text-[11px] font-medium text-[#8B5E24]">{author.tradition}</p>
                    <p className="mt-1 font-serif text-base font-medium text-[#1C1917]">{author.name}</p>
                    <p className="mt-1 text-xs text-[#57534E] tabular-nums">
                      {author.count} {author.count === 1 ? 'title' : 'titles'}
                    </p>
                  </button>
                ))}
              </div>
            </section>

            {/* Section 2c: Flower Atelier & Autumn Coffee Shop Departments */}
            <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 lg:px-8">
              <div className="grid gap-6 md:grid-cols-2">
                <article className="group flex flex-col overflow-hidden border border-[#E5E0D8] bg-[#F5EFE9]">
                  <button
                    type="button"
                    onClick={() => {
                      setFlowerNavCategory('All');
                      setFlowerNavQuery('');
                      navigate('flowers');
                    }}
                    className="relative aspect-[16/10] w-full overflow-hidden text-left"
                  >
                    <picture>
                      <source srcSet={LIFESTYLE_MEDIA.roses.webp} type="image/webp" />
                      <img
                        src={LIFESTYLE_MEDIA.roses.jpg}
                        alt="Amorahaven Flower Shop red and blush rose bouquet wrapped in linen paper"
                        width={960}
                        height={720}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </picture>
                  </button>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-xs font-medium text-[#A45A49]">Flower Shop · {flowers.length} Arrangements</p>
                    <h2 className="mt-1 font-serif text-2xl font-medium text-[#1C1917]">Fresh Bouquets &amp; Gift Boxes</h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                      Roses, lilies, tulips, sunflowers, orchids, preserved boxes, and dried autumn stems — customizable with wrapping, satin ribbons, and message cards.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setFlowerNavCategory('All');
                        setFlowerNavQuery('');
                        navigate('flowers');
                      }}
                      className="mt-5 inline-flex w-fit items-center gap-1.5 text-sm font-medium text-[#A45A49] hover:underline"
                    >
                      <span>Explore Flower Shop</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>

                <article className="group flex flex-col overflow-hidden border border-[#E5E0D8] bg-[#EFE6DA]">
                  <button
                    type="button"
                    onClick={() => {
                      setCoffeeNavCategory('All');
                      setCoffeeNavQuery('');
                      navigate('coffee');
                    }}
                    className="relative aspect-[16/10] w-full overflow-hidden text-left"
                  >
                    <picture>
                      <source srcSet={LIFESTYLE_MEDIA.autumnLatte.webp} type="image/webp" />
                      <img
                        src={LIFESTYLE_MEDIA.autumnLatte.jpg}
                        alt="Amorahaven Coffee Shop cinnamon caramel latte in ceramic mug"
                        width={960}
                        height={720}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </picture>
                  </button>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-xs font-medium text-[#8B5A2B]">Coffee Shop · {coffeeItems.length} Menu &amp; Pantry Items</p>
                    <h2 className="mt-1 font-serif text-2xl font-medium text-[#3E2723]">Cozy Café &amp; Roasted Beans</h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                      Cinnamon-caramel lattes, velvety cappuccinos, iced cold brew, matcha, cocoa, whole beans, and ceramic mugs — tailored to your taste.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCoffeeNavCategory('All');
                        setCoffeeNavQuery('');
                        navigate('coffee');
                      }}
                      className="mt-5 inline-flex w-fit items-center gap-1.5 text-sm font-medium text-[#3E2723] hover:underline"
                    >
                      <span>Visit Coffee Shop</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              </div>
            </section>

            {/* Section 2d: Thoughtfully Paired Preview */}
            <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
              <Suspense fallback={null}>
                <PairedBundlesSection
                  bundles={pairedBundles}
                  flowers={flowers}
                  coffee={coffeeItems}
                  books={books}
                  limit={3}
                  onAddToCart={addCustomCartItem}
                  onViewAll={() => navigate('gifts')}
                />
              </Suspense>
            </section>

            {/* Section 3: Curated Gifts & Bundle Deals Split */}
            <section className="border-y border-[#E5E0D8] bg-[#F2EFE9]">
              <div className="mx-auto grid max-w-6xl items-stretch gap-8 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-2 lg:gap-12 lg:px-8">
                <div className="relative aspect-[4/3] overflow-hidden border border-[#E5E0D8] bg-[#E8E3DA] lg:aspect-auto lg:min-h-[300px]">
                  {!giftImgFailed ? (
                    <picture>
                      {giftWebp && <source srcSet={giftWebp} type="image/webp" />}
                      <img
                        src={GIFT_BOX_IMAGE}
                        alt="Curated literary gift box with clothbound books, brass bookmark, mug, and candle"
                        width={900}
                        height={672}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => setGiftImgFailed(true)}
                        className="h-full w-full object-cover"
                      />
                    </picture>
                  ) : (
                    <div className="flex h-full min-h-[260px] flex-col items-center justify-center p-8 text-center">
                      <Gift className="mb-3 h-10 w-10 text-[#1F4A3E]/50" />
                      <p className="font-serif text-2xl text-[#1C1917]">Curated Literary Gifts</p>
                    </div>
                  )}
                </div>

                <div className="flex flex-col justify-center">
                  <p className="text-xs font-medium text-[#8B5E24]">Gift Boxes &amp; Bundle Deals</p>
                  <h2 className="mt-2 font-serif text-3xl font-medium leading-tight text-[#1C1917]">
                    Send a story wrapped in linen, with your own note inside.
                  </h2>
                  <p className="mt-3 text-[15px] leading-relaxed text-[#57534E]">
                    Pair beloved editions with brass bookmarks, small-batch reading candles, and handwritten gift cards. Free Standard Global shipping on PKR orders over Rs. 16,680.
                  </p>

                  {activeBundles.length > 0 && (
                    <div className="mt-6 space-y-2.5 border-t border-[#DED8CE] pt-5">
                      {activeBundles.slice(0, 2).map((bundle) => (
                        <div
                          key={bundle.id}
                          className="flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="inline-flex items-center gap-1.5 font-medium text-[#1C1917]">
                              <Tag className="h-3.5 w-3.5 shrink-0 text-[#8B5E24]" aria-hidden="true" />
                              <span className="truncate">{bundle.title}</span>
                            </p>
                            <p className="text-xs text-[#57534E] tabular-nums">
                              {formatUsd(bundle.bundlePriceUsd)} instead of {formatUsd(bundle.regularPriceUsd)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => addBundleToCart(bundle)}
                            className="min-h-[38px] shrink-0 rounded-md border border-[#1F4A3E] px-3 py-1.5 text-xs font-medium text-[#1F4A3E] transition-colors hover:bg-[#1F4A3E] hover:text-[#FAF8F4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E]"
                          >
                            Add Deal
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-7">
                    <button
                      type="button"
                      onClick={() => navigate('gifts')}
                      className="inline-flex h-11 items-center gap-2 rounded-md bg-[#1F4A3E] px-5 text-sm font-medium text-[#FAF8F4] hover:bg-[#173A30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E]"
                    >
                      <span>Explore Gifts &amp; Deals</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 4: Open Writer Publishing Invite */}
            <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
              <div className="flex flex-col items-start justify-between gap-6 border border-[#E5E0D8] bg-white p-6 sm:flex-row sm:items-center sm:p-10">
                <div className="max-w-xl">
                  <p className="text-xs font-medium text-[#1F4A3E]">Community Publishing</p>
                  <h2 className="mt-2 font-serif text-3xl font-medium text-[#1C1917]">
                    Start small. Publish a single poem or story today.
                  </h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#57534E]">
                    Amorahaven welcomes first-time writers across every tongue. Submit a verse, essay, or opening chapter directly for editorial review and share it with readers worldwide.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('publish')}
                  className="inline-flex h-11 shrink-0 items-center gap-2 rounded-md bg-[#1F4A3E] px-6 text-sm font-medium text-[#FAF8F4] whitespace-nowrap hover:bg-[#173A30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E]"
                >
                  <Feather className="h-4 w-4" aria-hidden="true" />
                  <span>Open Writer Desk</span>
                </button>
              </div>
            </section>
          </>
        )}

        {activeView === 'catalog' && (
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#1F4A3E]">Multilingual Library &amp; Store</p>
              <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight text-[#1C1917]">
                Search Every Book &amp; Language
              </h1>
              <p className="mt-2 text-[15px] text-[#57534E]">
                Find books by title or author name, download free digital copies, resume saved pages, listen to audiobooks, or order print editions in PKR.
              </p>
            </div>

            <div className="mt-8 space-y-4 border border-[#E5E0D8] bg-white p-4 sm:p-5">
              <div className="grid gap-3 md:grid-cols-[1fr_160px_200px_140px_165px]">
                <div className="flex items-center rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 focus-within:border-[#1F4A3E]">
                  <Search className="h-4 w-4 shrink-0 text-[#57534E]" aria-hidden="true" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search title, author, language..."
                    aria-label="Filter catalog by book title or author"
                    className="h-10 min-w-0 flex-1 bg-transparent px-2.5 text-sm text-[#1C1917] placeholder:text-[#57534E] focus:outline-none"
                  />
                </div>

                <select
                  value={languageFilter}
                  onChange={(e) => setLanguageFilter(e.target.value)}
                  aria-label="Filter by language"
                  className="h-10 rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm"
                >
                  <option value="All">All Languages</option>
                  {AVAILABLE_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>

                <select
                  value={genreFilter}
                  onChange={(e) => setGenreFilter(e.target.value)}
                  aria-label="Filter by category"
                  className="h-10 rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm"
                >
                  <option value="All">All Categories</option>
                  {AVAILABLE_GENRES.map((genre) => (
                    <option key={genre} value={genre}>
                      {genre}
                    </option>
                  ))}
                </select>

                <select
                  value={priceFilter}
                  onChange={(e) => setPriceFilter(e.target.value as typeof priceFilter)}
                  aria-label="Filter by price range"
                  className="h-10 rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm"
                >
                  <option value="all">All Prices</option>
                  <option value="under15">Under Rs. 4,170</option>
                  <option value="15to20">Rs. 4,170 – Rs. 5,560</option>
                  <option value="over20">Over Rs. 5,560</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Sort books"
                  className="h-10 rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="az">Sort: A–Z</option>
                  <option value="newest">Sort: Newest</option>
                  <option value="priceLow">Price: Low–High</option>
                  <option value="priceHigh">Price: High–Low</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 rounded-md bg-[#F2EFE9] p-1">
                  {(
                    [
                      {id: 'all', label: 'All Titles'},
                      {id: 'free', label: 'Public Domain / Free DL'},
                      {id: 'audio', label: 'Audiobooks'},
                      {id: 'deal', label: 'Deals'},
                      {id: 'wishlist', label: `Wishlist (${wishlist.length})`},
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAvailabilityFilter(opt.id)}
                      className={`min-h-[34px] rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                        availabilityFilter === opt.id
                          ? 'bg-white text-[#1C1917] shadow-sm'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <span className="text-xs text-[#57534E] tabular-nums" aria-live="polite">
                  Showing {visibleCatalogBooks.length} of {filteredBooks.length}{' '}
                  {filteredBooks.length === 1 ? 'book' : 'books'}
                </span>
              </div>
            </div>

            {filteredBooks.length === 0 ? (
              <div className="mt-10 border border-[#E5E0D8] bg-white p-12 text-center">
                <p className="font-serif text-2xl text-[#1C1917]">No matching books found</p>
                <p className="mt-2 text-sm text-[#57534E]">
                  Try clearing a filter or searching with another author or title.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setLanguageFilter('All');
                    setGenreFilter('All');
                    setPriceFilter('all');
                    setSortBy('featured');
                    setAvailabilityFilter('all');
                  }}
                  className="mt-5 h-10 rounded-md bg-[#1F4A3E] px-5 text-sm font-medium text-[#FAF8F4]"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleCatalogBooks.map((book) => (
                    <BookCard
                      key={book.id}
                      book={book}
                      progress={readingMap[book.id]}
                      wishlisted={wishlistIds.has(book.id)}
                      onToggleWishlist={toggleWishlist}
                      onSelect={setSelectedBook}
                      onRead={openReader}
                      onListen={openAudio}
                      onDownload={handleDownload}
                      onAddToCart={addBookToCart}
                    />
                  ))}
                </div>

                {visibleCatalogBooks.length < filteredBooks.length && (
                  <div className="mt-10 text-center">
                    <button
                      type="button"
                      onClick={() => setCatalogLimit((prev) => prev + CATALOG_PAGE_SIZE)}
                      className="inline-flex h-11 items-center gap-2 rounded-md border border-[#1F4A3E] bg-white px-6 text-sm font-medium text-[#1F4A3E] transition-colors hover:bg-[#1F4A3E] hover:text-[#FAF8F4]"
                    >
                      <span>
                        Load More Books ({filteredBooks.length - visibleCatalogBooks.length} remaining)
                      </span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeView === 'authors' && (
          <Suspense fallback={<ViewFallback label="authors directory" />}>
            <AuthorsView
              books={books}
              selectedAuthor={selectedAuthor}
              onSelectAuthor={setSelectedAuthor}
              readingMap={readingMap}
              wishlistIds={wishlistIds}
              onToggleWishlist={toggleWishlist}
              onSelectBook={setSelectedBook}
              onRead={openReader}
              onListen={openAudio}
              onDownload={handleDownload}
              onAddToCart={addBookToCart}
            />
          </Suspense>
        )}

        {activeView === 'audiobooks' && (
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#1F4A3E]">Audio Listening Library</p>
              <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight text-[#1C1917]">
                Audiobooks Ready to Play Anywhere
              </h1>
              <p className="mt-3 text-[15px] leading-relaxed text-[#57534E]">
                Press listen on any title to launch the docked audio player across chapters with playback speed control. Your chapter position saves automatically as you browse.
              </p>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-2">
              {audioBooks.map((book) => {
                const saved = audioMap[book.id];
                const isActive = audioBook?.book.id === book.id;
                return (
                  <article
                    key={book.id}
                    className={`flex flex-col justify-between gap-4 border bg-white p-6 transition-colors sm:flex-row sm:items-start ${
                      isActive ? 'border-[#1F4A3E]' : 'border-[#E5E0D8]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-[#57534E]">
                        {book.language} · {book.genre}
                        {book.audioDuration ? ` · ${book.audioDuration}` : ''}
                      </p>
                      <h2 className="mt-1 font-serif text-xl font-medium text-[#1C1917]">
                        {book.title}
                      </h2>
                      <p className="text-sm text-[#57534E]">{book.author}</p>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#44403C] line-clamp-2">
                        {book.description}
                      </p>
                      {saved && (
                        <p className="mt-2 text-xs text-[#1F4A3E] tabular-nums">
                          Saved at Chapter {saved.chapterIndex + 1} · {saved.rate}x speed
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => openAudio(book, saved?.chapterIndex)}
                      className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-md bg-[#1F4A3E] px-4 text-xs font-medium text-[#FAF8F4] whitespace-nowrap hover:bg-[#173A30] sm:w-auto"
                    >
                      <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{saved ? 'Resume Audio' : 'Listen'}</span>
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {activeView === 'flowers' && (
          <Suspense fallback={<ViewFallback label="flower shop" />}>
            <FlowerShopView
              flowers={flowers}
              initialCategory={flowerNavCategory}
              initialQuery={flowerNavQuery}
              onAddToCart={addCustomCartItem}
            />
          </Suspense>
        )}

        {activeView === 'coffee' && (
          <Suspense fallback={<ViewFallback label="coffee shop" />}>
            <CoffeeShopView
              coffeeItems={coffeeItems}
              initialCategory={coffeeNavCategory}
              initialQuery={coffeeNavQuery}
              onAddToCart={addCustomCartItem}
            />
          </Suspense>
        )}

        {activeView === 'gifts' && (
          <Suspense fallback={<ViewFallback label="gifts & pairings" />}>
            <GiftsView
              gifts={gifts}
              bundles={bundles}
              pairedBundles={pairedBundles}
              flowers={flowers}
              coffee={coffeeItems}
              books={books}
              onAddGift={addGiftToCart}
              onAddBundle={addBundleToCart}
              onAddCartItem={addCustomCartItem}
            />
          </Suspense>
        )}

        {activeView === 'publish' && (
          <Suspense fallback={<ViewFallback label="writer studio" />}>
            <WriterStudio
              submissions={submissions}
              onSubmitWork={handleSubmitWriterWork}
            />
          </Suspense>
        )}

        {activeView === 'about' && (
          <Suspense fallback={<ViewFallback label="about us" />}>
            <AboutView onNavigateShop={(view) => navigate(view)} />
          </Suspense>
        )}

        {activeView === 'contact' && (
          <Suspense fallback={<ViewFallback label="contact" />}>
            <ContactView />
          </Suspense>
        )}

        {activeView === 'sign-in' && (
          <Suspense fallback={<ViewFallback label="sign in" />}>
            <ClerkSignInView
              onNavigate={navigate}
              redirectPath={authRedirect}
              reason={authReason}
            />
          </Suspense>
        )}

        {activeView === 'sign-up' && (
          <Suspense fallback={<ViewFallback label="create account" />}>
            <ClerkSignUpView
              onNavigate={navigate}
              redirectPath={authRedirect}
              reason={authReason}
            />
          </Suspense>
        )}

        {activeView === 'sso-callback' && (
          <Suspense fallback={<ViewFallback label="sign in" />}>
            <ClerkSSOCallbackView
              onNavigate={navigate}
              redirectPath={authRedirect}
            />
          </Suspense>
        )}

        {activeView === 'checkout' && (
          <Suspense fallback={<ViewFallback label="checkout" />}>
            <CheckoutView
              items={cart}
              onNavigate={navigate}
              onOrderCreated={(verifiedOrder) => {
                setOrders((prev) => [verifiedOrder, ...prev.filter((o) => o.id !== verifiedOrder.id)]);
                setCart([]);
                showToast(`Order ${verifiedOrder.orderNumber} awaiting WhatsApp confirmation`, 'success');
              }}
            />
          </Suspense>
        )}

        {activeView === 'account' && (
          <Suspense fallback={<ViewFallback label="account" />}>
            <ClerkAccountView onNavigate={navigate} />
          </Suspense>
        )}

        {activeView === 'admin' && (
          <Suspense fallback={<ViewFallback label="admin panel" />}>
            <AdminDashboard
              adminToken={adminToken}
              adminEmail={adminEmail}
              onAuthenticated={(token, email) => {
                setAdminToken(token);
                setAdminEmail(email);
                showToast('Signed in to Admin Panel', 'success');
              }}
              onSignOut={handleAdminSignOut}
              books={books}
              gifts={gifts}
              bundles={bundles}
              orders={orders}
              submissions={submissions}
              onAddBook={(b) => {
                setBooks((prev) => [b, ...prev]);
                showToast(`Added "${b.title}" to catalog`, 'success');
              }}
              onUpdateBook={(updated) => {
                setBooks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
              }}
              onDeleteBook={(id) => {
                setBooks((prev) => prev.filter((b) => b.id !== id));
                showToast('Removed book from catalog');
              }}
              onUpdateOrderStatus={(id, status: OrderStatus) => {
                setOrders((prev) => prev.map((o) => (o.id === id ? {...o, status} : o)));
                showToast(`Updated order status to ${status}`);
              }}
              onUpdateOrder={(updated, notifyTemplate: MessageTemplateKey | null | undefined) => {
                setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
                if (adminToken) {
                  fetch(`/api/support/orders/${updated.id}`, {
                    method: 'PATCH',
                    headers: {
                      'Content-Type': 'application/json',
                      Authorization: `Bearer ${adminToken}`,
                    },
                    body: JSON.stringify({order: updated}),
                  }).catch(() => {});
                }
                showToast(
                  notifyTemplate
                    ? `Updated ${updated.orderNumber}. Open WhatsApp & Support tab to preview/send notification.`
                    : `Saved updates to ${updated.orderNumber}`,
                  'success',
                );
              }}
              onDeleteOrder={(id) => {
                setOrders((prev) => prev.filter((o) => o.id !== id));
                showToast('Deleted order record');
              }}
              onNotifyToast={showToast}
              onAddGift={(g) => {
                setGifts((prev) => [g, ...prev]);
                showToast(`Added "${g.name}" to gifts`, 'success');
              }}
              onUpdateGift={(updated) => {
                setGifts((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
              }}
              onDeleteGift={(id) => {
                setGifts((prev) => prev.filter((g) => g.id !== id));
                showToast('Removed gift item');
              }}
              onToggleBundle={(id) => {
                setBundles((prev) =>
                  prev.map((d) => (d.id === id ? {...d, active: !d.active} : d)),
                );
              }}
              onAddBundle={(bundle) => {
                setBundles((prev) => [bundle, ...prev]);
                showToast(`Created "${bundle.title}" bundle`, 'success');
              }}
              onDeleteBundle={(id) => {
                setBundles((prev) => prev.filter((d) => d.id !== id));
                showToast('Removed bundle deal');
              }}
              onReviewSubmission={handleReviewSubmission}
              onDeleteSubmission={(id) => {
                setSubmissions((prev) => prev.filter((s) => s.id !== id));
                showToast('Deleted writer submission');
              }}
              flowers={flowers}
              onAddFlower={(item) => {
                setFlowers((prev) => [item, ...prev]);
                showToast(`Added "${item.name}" to Flower Shop`, 'success');
              }}
              onUpdateFlower={(updated) => {
                setFlowers((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
              }}
              onDeleteFlower={(id) => {
                setFlowers((prev) => prev.filter((f) => f.id !== id));
                showToast('Removed flower product');
              }}
              coffeeItems={coffeeItems}
              onAddCoffee={(item) => {
                setCoffeeItems((prev) => [item, ...prev]);
                showToast(`Added "${item.name}" to Coffee Shop`, 'success');
              }}
              onUpdateCoffee={(updated) => {
                setCoffeeItems((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
              }}
              onDeleteCoffee={(id) => {
                setCoffeeItems((prev) => prev.filter((c) => c.id !== id));
                showToast('Removed coffee product');
              }}
              pairedBundles={pairedBundles}
              onAddPaired={(bundle) => {
                setPairedBundles((prev) => [bundle, ...prev]);
                showToast(`Created "${bundle.title}" pairing`, 'success');
              }}
              onUpdatePaired={(updated) => {
                setPairedBundles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
              }}
              onDeletePaired={(id) => {
                setPairedBundles((prev) => prev.filter((p) => p.id !== id));
                showToast('Removed gift pairing');
              }}
            />
          </Suspense>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E5E0D8] bg-[#F2EFE9]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-serif text-xl font-medium text-[#1C1917]">Amorahaven</p>
            <p className="mt-1 text-xs text-[#57534E]">
              Books, fresh flowers, warm café drinks, thoughtfully paired gifts, and open writer publishing.
            </p>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5 text-xs text-[#57534E]">
            <button type="button" onClick={() => navigate('flowers')} className="hover:text-[#1C1917]">
              Flowers
            </button>
            <button type="button" onClick={() => navigate('coffee')} className="hover:text-[#1C1917]">
              Coffee
            </button>
            <button type="button" onClick={() => navigate('catalog')} className="hover:text-[#1C1917]">
              Books
            </button>
            <button type="button" onClick={() => navigate('gifts')} className="hover:text-[#1C1917]">
              Gift Collections
            </button>
            <button type="button" onClick={() => navigate('publish')} className="hover:text-[#1C1917]">
              Publish
            </button>
            <button type="button" onClick={() => navigate('about')} className="hover:text-[#1C1917]">
              About
            </button>
            <button type="button" onClick={() => navigate('contact')} className="hover:text-[#1C1917]">
              Contact
            </button>
            <button type="button" onClick={() => navigate('admin')} className="hover:text-[#1C1917]">
              Admin
            </button>
          </nav>
        </div>
      </footer>

      {/* Lazily mounted overlays */}
      {selectedBook && (
        <Suspense fallback={null}>
          <BookDetailModal
            book={selectedBook}
            relatedBooks={relatedBooks}
            progress={readingMap[selectedBook.id]}
            wishlisted={wishlistIds.has(selectedBook.id)}
            onToggleWishlist={toggleWishlist}
            onSelectAuthor={openAuthorPage}
            onSelectRelated={(b) => setSelectedBook(b)}
            onClose={() => setSelectedBook(null)}
            onRead={openReader}
            onListen={openAudio}
            onDownload={handleDownload}
            onAddToCart={addBookToCart}
            onBuyNow={handleBuyNowBook}
          />
        </Suspense>
      )}

      {readingBook && (
        <Suspense fallback={null}>
          <ReadingRoom
            book={readingBook}
            progress={ensureProgress(readingBook)}
            onUpdateProgress={handleUpdateProgress}
            onClose={() => setReadingBook(null)}
            onDownload={handleDownload}
            onListen={(b, chIdx) => {
              setReadingBook(null);
              openAudio(b, chIdx);
            }}
          />
        </Suspense>
      )}

      {audioBook && (
        <Suspense fallback={null}>
          <AudioDeck
            book={audioBook.book}
            initialChapter={audioBook.chapter}
            savedProgress={audioMap[audioBook.book.id]}
            onSaveProgress={handleSaveAudioProgress}
            onClose={() => setAudioBook(null)}
          />
        </Suspense>
      )}

      {cartOpen && (
        <Suspense fallback={null}>
          <CartDrawer
            open={cartOpen}
            items={cart}
            onClose={() => setCartOpen(false)}
            onUpdateQty={updateCartQty}
            onRemove={removeCartItem}
            onProceedToCheckout={() => {
              setCartOpen(false);
              navigate('checkout');
            }}
          />
        </Suspense>
      )}

      {/* Chatbot stays lazy until first click so it adds zero initial JS cost */}
      {!chatMounted ? (
        <button
          type="button"
          onClick={handleOpenChat}
          aria-label="Open Amorahaven assistant chat"
          className={`fixed right-5 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-[#1F4A3E] px-5 text-sm font-medium text-[#FAF8F4] shadow-lg transition-all duration-200 hover:bg-[#173A30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E] focus-visible:ring-offset-2 ${
            audioBook ? 'bottom-20' : 'bottom-5'
          }`}
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>Ask Amorahaven</span>
        </button>
      ) : (
        <Suspense fallback={null}>
          <ConciergeChat
            books={books}
            gifts={gifts}
            bundles={bundles}
            flowers={flowers}
            coffeeItems={coffeeItems}
            pairedBundles={pairedBundles}
            audioDeckVisible={Boolean(audioBook)}
            initialOpen={chatOpen}
            onRequestClose={() => setChatOpen(false)}
          />
        </Suspense>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 z-50 -translate-x-1/2 rounded-md px-4 py-2.5 text-xs font-medium shadow-lg transition-all ${
            audioBook ? 'bottom-20' : 'bottom-5'
          } ${
            toast.tone === 'success'
              ? 'bg-[#1F4A3E] text-[#FAF8F4]'
              : toast.tone === 'error'
                ? 'bg-red-800 text-white'
                : 'bg-[#1C1917] text-[#FAF8F4]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
