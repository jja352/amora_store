import {useEffect, useMemo, useState} from 'react';
import {
  BookOpen,
  Check,
  Coffee,
  Flower2,
  Gift,
  HeartHandshake,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {AVAILABLE_GENRES, AVAILABLE_LANGUAGES} from '../data/seedData';
import type {
  Book,
  CoffeeProduct,
  DealBundle,
  FlowerProduct,
  GiftCategory,
  GiftItem,
  MessageTemplateKey,
  Order,
  OrderStatus,
  PairedBundle,
  WriterSubmission,
} from '../types';
import {formatUsd} from '../utils/storage';
import {AdminCoffeeTab, AdminFlowersTab, AdminPairedTab} from './AdminLifestyleTabs';
import {AdminOrdersTab} from './AdminOrdersTab';
import {AdminSupportHub} from './AdminSupportHub';

interface AdminDashboardProps {
  adminToken: string | null;
  adminEmail: string | null;
  onAuthenticated: (token: string, email: string) => void;
  onSignOut: () => void;
  books: Book[];
  gifts: GiftItem[];
  bundles: DealBundle[];
  orders: Order[];
  submissions: WriterSubmission[];
  onAddBook: (book: Book) => void;
  onUpdateBook: (book: Book) => void;
  onDeleteBook: (id: string) => void;
  onUpdateOrderStatus: (id: string, status: OrderStatus) => void;
  onUpdateOrder: (order: Order, notifyTemplate?: MessageTemplateKey | null) => void;
  onDeleteOrder: (id: string) => void;
  onAddGift: (gift: GiftItem) => void;
  onUpdateGift: (gift: GiftItem) => void;
  onDeleteGift: (id: string) => void;
  onToggleBundle: (id: string) => void;
  onAddBundle: (bundle: DealBundle) => void;
  onDeleteBundle: (id: string) => void;
  onReviewSubmission: (id: string, status: 'approved' | 'rejected', addToCatalog?: boolean) => void;
  onDeleteSubmission: (id: string) => void;
  flowers: FlowerProduct[];
  onAddFlower: (item: FlowerProduct) => void;
  onUpdateFlower: (item: FlowerProduct) => void;
  onDeleteFlower: (id: string) => void;
  coffeeItems: CoffeeProduct[];
  onAddCoffee: (item: CoffeeProduct) => void;
  onUpdateCoffee: (item: CoffeeProduct) => void;
  onDeleteCoffee: (id: string) => void;
  pairedBundles: PairedBundle[];
  onAddPaired: (bundle: PairedBundle) => void;
  onUpdatePaired: (bundle: PairedBundle) => void;
  onDeletePaired: (id: string) => void;
  onNotifyToast: (msg: string, tone?: 'default' | 'success' | 'error') => void;
}

type AdminTab =
  | 'books'
  | 'flowers'
  | 'coffee'
  | 'paired'
  | 'orders'
  | 'support'
  | 'gifts'
  | 'deals'
  | 'submissions';

const BOOK_PALETTES = [
  {tone: '#1F4A3E', ink: '#FAF8F4', accent: '#C59A5A'},
  {tone: '#314154', ink: '#F5F3EE', accent: '#D1B380'},
  {tone: '#5C3A2E', ink: '#FAF8F4', accent: '#DFBE8C'},
  {tone: '#E8E6DC', ink: '#1F3A31', accent: '#9A6B2F'},
  {tone: '#4A433D', ink: '#FAF8F4', accent: '#D4B483'},
];

const GIFT_CATEGORIES: GiftCategory[] = ['Gift Box', 'Bookmark', 'Candle', 'Journal', 'Reading Tool'];
const BOOK_FORMATS = ['Paperback', 'Hardcover', 'Ebook', 'Hardcover Edition', 'Community Chapbook'];
const BOOK_TRADITIONS = [
  'Pakistani & Urdu',
  'British',
  'American',
  'Russian',
  'French',
  'German',
  'Japanese',
  'International',
  'Philosophy & Psychology',
  'Self-Development',
  'Islamic & Spiritual',
];
const ADMIN_BOOKS_PER_PAGE = 25;

export function AdminDashboard({
  adminToken,
  adminEmail,
  onAuthenticated,
  onSignOut,
  books,
  gifts,
  bundles,
  orders,
  submissions,
  onAddBook,
  onUpdateBook,
  onDeleteBook,
  onUpdateOrder,
  onDeleteOrder,
  onAddGift,
  onUpdateGift,
  onDeleteGift,
  onToggleBundle,
  onAddBundle,
  onDeleteBundle,
  onReviewSubmission,
  onDeleteSubmission,
  flowers,
  onAddFlower,
  onUpdateFlower,
  onDeleteFlower,
  coffeeItems,
  onAddCoffee,
  onUpdateCoffee,
  onDeleteCoffee,
  pairedBundles,
  onAddPaired,
  onUpdatePaired,
  onDeletePaired,
  onNotifyToast,
}: AdminDashboardProps) {
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    envConfigured: boolean;
    claimed: boolean;
    adminEmail: string;
  }>({
    loading: true,
    envConfigured: false,
    claimed: false,
    adminEmail: 'javeriajabeen443@gmail.com',
  });

  const [emailInput, setEmailInput] = useState('javeriajabeen443@gmail.com');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [tab, setTab] = useState<AdminTab>('books');
  const [whatsappMode, setWhatsappMode] = useState<'live' | 'demo'>('demo');
  const [supportPreview, setSupportPreview] = useState<{
    order: Order;
    templateKey: MessageTemplateKey;
  } | null>(null);

  // New Book Form
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookLanguage, setBookLanguage] = useState('English');
  const [bookOriginalLanguage, setBookOriginalLanguage] = useState('');
  const [bookTranslation, setBookTranslation] = useState('');
  const [bookTradition, setBookTradition] = useState('International');
  const [bookGenre, setBookGenre] = useState('Urdu Novels');
  const [bookFormat, setBookFormat] = useState('Paperback');
  const [bookCoverImage, setBookCoverImage] = useState('');
  const [bookPrice, setBookPrice] = useState('16');
  const [bookDealPrice, setBookDealPrice] = useState('');
  const [bookStock, setBookStock] = useState('20');
  const [bookPages, setBookPages] = useState('220');
  const [bookDescription, setBookDescription] = useState('');
  const [bookChapterText, setBookChapterText] = useState('');
  const [bookPublicDomain, setBookPublicDomain] = useState(false);
  const [bookFreeDownload, setBookFreeDownload] = useState(false);
  const [bookAudiobook, setBookAudiobook] = useState(false);
  const [bookFeatured, setBookFeatured] = useState(false);

  // Admin Books search / filter / pagination / edit state
  const [adminBookQuery, setAdminBookQuery] = useState('');
  const [adminBookGenre, setAdminBookGenre] = useState('All');
  const [adminBookPage, setAdminBookPage] = useState(1);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [editDealInput, setEditDealInput] = useState('');

  // New Gift Form
  const [giftName, setGiftName] = useState('');
  const [giftCategory, setGiftCategory] = useState<GiftCategory>('Gift Box');
  const [giftPrice, setGiftPrice] = useState('34');
  const [giftDealPrice, setGiftDealPrice] = useState('');
  const [giftStock, setGiftStock] = useState('15');
  const [giftDescription, setGiftDescription] = useState('');

  // New Bundle Form
  const [bundleTitle, setBundleTitle] = useState('');
  const [bundleTagline, setBundleTagline] = useState('');
  const [bundlePrice, setBundlePrice] = useState('42');
  const [bundleRegularPrice, setBundleRegularPrice] = useState('58');
  const [bundleBookIds, setBundleBookIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setAuthStatus({
          loading: false,
          envConfigured: Boolean(data.envConfigured),
          claimed: Boolean(data.claimed),
          adminEmail: typeof data.adminEmail === 'string' ? data.adminEmail : 'javeriajabeen443@gmail.com',
        });
        if (typeof data.adminEmail === 'string') {
          setEmailInput(data.adminEmail);
        }
      })
      .catch(() => {
        if (!active) return;
        setAuthStatus((prev) => ({...prev, loading: false}));
      });
    return () => {
      active = false;
    };
  }, [adminToken]);

  useEffect(() => {
    if (!adminToken) return;
    fetch('/api/support/overview', {
      headers: {Authorization: `Bearer ${adminToken}`},
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.apiStatus?.mode) setWhatsappMode(data.apiStatus.mode);
      })
      .catch(() => {});
  }, [adminToken]);

  const filteredAdminBooks = useMemo(() => {
    const q = adminBookQuery.trim().toLowerCase();
    return books.filter((b) => {
      if (adminBookGenre !== 'All' && b.genre !== adminBookGenre) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.language.toLowerCase().includes(q) ||
        b.genre.toLowerCase().includes(q)
      );
    });
  }, [books, adminBookQuery, adminBookGenre]);

  const totalAdminBookPages = Math.max(1, Math.ceil(filteredAdminBooks.length / ADMIN_BOOKS_PER_PAGE));
  const safeAdminBookPage = Math.min(adminBookPage, totalAdminBookPages);
  const paginatedAdminBooks = useMemo(() => {
    const start = (safeAdminBookPage - 1) * ADMIN_BOOKS_PER_PAGE;
    return filteredAdminBooks.slice(start, start + ADMIN_BOOKS_PER_PAGE);
  }, [filteredAdminBooks, safeAdminBookPage]);

  useEffect(() => {
    if (!editingBook) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditingBook(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingBook]);

  const openEditBook = (book: Book) => {
    setEditingBook({...book});
    setEditDealInput(book.dealPriceUsd ? String(book.dealPriceUsd) : '');
  };

  const handleSaveEditBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook || !editingBook.title.trim() || !editingBook.author.trim()) return;
    const price = Math.max(1, Number(editingBook.priceUsd) || 15);
    const dealNum = editDealInput.trim() ? Number(editDealInput) : undefined;
    const safeCover = editingBook.coverImage?.trim() || undefined;
    onUpdateBook({
      ...editingBook,
      title: editingBook.title.trim(),
      author: editingBook.author.trim(),
      originalLanguage: editingBook.originalLanguage?.trim() || undefined,
      translationAvailable: editingBook.translationAvailable?.trim() || undefined,
      tradition: editingBook.tradition?.trim() || undefined,
      coverImage: safeCover,
      priceUsd: price,
      dealPriceUsd: dealNum && dealNum > 0 && dealNum < price ? dealNum : undefined,
      stock: Math.max(0, Number(editingBook.stock) || 0),
      pages: Math.max(1, Number(editingBook.pages) || 180),
      hasFreeDownload: editingBook.isPublicDomain ? editingBook.hasFreeDownload : false,
    });
    setEditingBook(null);
  };

  const needsSetup = !authStatus.loading && !authStatus.envConfigured && !authStatus.claimed;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (needsSetup && passwordInput !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }

    setSubmittingAuth(true);
    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email: emailInput.trim(), password: passwordInput}),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        if (data.needsSetup) {
          setAuthStatus((prev) => ({...prev, envConfigured: false, claimed: false}));
        }
        return;
      }
      setPasswordInput('');
      setConfirmPassword('');
      onAuthenticated(data.token, data.email);
    } catch {
      setAuthError('Unable to reach the server. Please try again.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  if (!adminToken) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="border border-[#E5E0D8] bg-white p-8">
          <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-md bg-[#1F4A3E]/10 text-[#1F4A3E]">
            <Lock className="h-5 w-5" />
          </div>

          <h1 className="font-serif text-3xl font-medium text-[#1C1917]">
            {needsSetup ? 'Set Admin Password' : 'Admin Sign In'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
            {needsSetup
              ? 'No ADMIN_PASSWORD secret is configured yet. Create a temporary server session password for this preview, or set ADMIN_PASSWORD in Settings > Secrets.'
              : 'Sign in with your administrator email and server-verified password to manage books, orders, gift items, deals, and writer submissions.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            {authError && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {authError}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-[#44403C]">
                Administrator Email
              </label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                autoComplete="email"
                className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#44403C]">
                {needsSetup ? 'Choose Password (min. 6 characters)' : 'Password'}
              </label>
              <input
                type="password"
                required
                minLength={needsSetup ? 6 : 1}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
              />
            </div>

            {needsSetup && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#44403C]">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submittingAuth || authStatus.loading}
              className="h-11 w-full rounded-md bg-[#1F4A3E] text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#173A30] disabled:opacity-50"
            >
              {submittingAuth
                ? 'Verifying...'
                : needsSetup
                  ? 'Save Password & Enter Admin'
                  : 'Sign In to Admin Panel'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const pendingOrdersCount = orders.filter(
    (o) => o.status !== 'Delivered' && o.status !== 'Cancelled',
  ).length;
  const pendingSubmissionsCount = submissions.filter((s) => s.status === 'pending').length;
  const totalRevenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalUsd, 0);

  const handleCreateBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookTitle.trim() || !bookAuthor.trim()) return;
    const palette = BOOK_PALETTES[books.length % BOOK_PALETTES.length];
    const parsedPrice = Math.max(1, Number(bookPrice) || 20);
    const parsedDeal = bookDealPrice.trim() ? Number(bookDealPrice) : undefined;
    const newBook: Book = {
      id: `bk-${Date.now()}`,
      title: bookTitle.trim(),
      author: bookAuthor.trim(),
      language: bookLanguage,
      originalLanguage: bookOriginalLanguage.trim() || bookLanguage,
      translationAvailable: bookTranslation.trim() || undefined,
      tradition: bookTradition,
      genre: bookGenre,
      description:
        bookDescription.trim() ||
        `Added to the Worldleaf catalog in ${bookLanguage}. Available for print ordering${bookPublicDomain ? ' and public-domain reading' : ''}.`,
      priceUsd: parsedPrice,
      dealPriceUsd: parsedDeal && parsedDeal > 0 && parsedDeal < parsedPrice ? parsedDeal : undefined,
      isPublicDomain: bookPublicDomain,
      hasFreeDownload: bookPublicDomain && bookFreeDownload,
      hasAudiobook: bookPublicDomain && bookAudiobook,
      audioDuration: bookPublicDomain && bookAudiobook ? '2h 00m' : undefined,
      coverImage: bookCoverImage.trim() || undefined,
      coverTone: palette.tone,
      coverInk: palette.ink,
      coverAccent: palette.accent,
      stock: Math.max(0, Number(bookStock) || 0),
      pages: Math.max(10, Number(bookPages) || 180),
      year: new Date().getFullYear(),
      format: bookFormat,
      featured: bookFeatured,
      chapters: [
        {
          title: 'Chapter 1: Opening Pages',
          content:
            bookChapterText.trim() ||
            `Welcome to "${bookTitle.trim()}" by ${bookAuthor.trim()}. Reading notes and bookmarks are saved automatically in your browser.`,
        },
      ],
    };
    onAddBook(newBook);
    setBookTitle('');
    setBookAuthor('');
    setBookOriginalLanguage('');
    setBookTranslation('');
    setBookCoverImage('');
    setBookDescription('');
    setBookChapterText('');
    setBookDealPrice('');
    setBookPublicDomain(false);
    setBookFreeDownload(false);
    setBookAudiobook(false);
    setBookFeatured(false);
    setAdminBookPage(1);
  };

  const handleCreateGift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!giftName.trim()) return;
    const parsedPrice = Math.max(1, Number(giftPrice) || 25);
    const parsedDeal = giftDealPrice.trim() ? Number(giftDealPrice) : undefined;
    onAddGift({
      id: `gift-${Date.now()}`,
      name: giftName.trim(),
      category: giftCategory,
      description: giftDescription.trim() || 'Curated literary gift item wrapped with linen ribbon.',
      priceUsd: parsedPrice,
      dealPriceUsd: parsedDeal && parsedDeal > 0 && parsedDeal < parsedPrice ? parsedDeal : undefined,
      stock: Math.max(0, Number(giftStock) || 0),
      accentTone: '#EAE4DA',
    });
    setGiftName('');
    setGiftDescription('');
    setGiftDealPrice('');
  };

  const handleCreateBundle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bundleTitle.trim() || bundleBookIds.length === 0) return;
    onAddBundle({
      id: `bundle-${Date.now()}`,
      title: bundleTitle.trim(),
      tagline: bundleTagline.trim() || 'Curated multi-book bundle savings.',
      bookIds: bundleBookIds,
      regularPriceUsd: Math.max(1, Number(bundleRegularPrice) || 50),
      bundlePriceUsd: Math.max(1, Number(bundlePrice) || 38),
      active: true,
    });
    setBundleTitle('');
    setBundleTagline('');
    setBundleBookIds([]);
  };

  const toggleBundleBook = (id: string) => {
    setBundleBookIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D8] pb-6">
        <div>
          <p className="text-xs font-medium text-[#1F4A3E]">Store Operations</p>
          <h1 className="mt-1 font-serif text-4xl font-medium text-[#1C1917]">Admin Panel</h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Signed in as <span className="font-medium text-[#1C1917]">{adminEmail}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E0D8] bg-white px-4 text-sm font-medium text-[#1C1917] hover:border-[#1F4A3E]"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Overview Metrics */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="border border-[#E5E0D8] bg-white p-4">
          <p className="text-xs text-[#57534E]">Books</p>
          <p className="mt-1 font-serif text-2xl font-medium tabular-nums text-[#1C1917]">
            {books.length}
          </p>
        </div>
        <div className="border border-[#E5E0D8] bg-white p-4">
          <p className="text-xs text-[#57534E]">Flowers</p>
          <p className="mt-1 font-serif text-2xl font-medium tabular-nums text-[#A45A49]">
            {flowers.length}
          </p>
        </div>
        <div className="border border-[#E5E0D8] bg-white p-4">
          <p className="text-xs text-[#57534E]">Coffee Menu</p>
          <p className="mt-1 font-serif text-2xl font-medium tabular-nums text-[#3E2723]">
            {coffeeItems.length}
          </p>
        </div>
        <div className="border border-[#E5E0D8] bg-white p-4">
          <p className="text-xs text-[#57534E]">Open Orders</p>
          <p className="mt-1 font-serif text-2xl font-medium tabular-nums text-[#1C1917]">
            {pendingOrdersCount}
          </p>
        </div>
        <div className="border border-[#E5E0D8] bg-white p-4">
          <p className="text-xs text-[#57534E]">Writer Queue</p>
          <p className="mt-1 font-serif text-2xl font-medium tabular-nums text-[#9A6B2F]">
            {pendingSubmissionsCount}
          </p>
        </div>
        <div className="border border-[#E5E0D8] bg-white p-4">
          <p className="text-xs text-[#57534E]">Order Volume</p>
          <p className="mt-1 font-serif text-2xl font-medium tabular-nums text-[#1F4A3E]">
            {formatUsd(totalRevenue)}
          </p>
        </div>
      </div>

      {/* Section tabs */}
      <div className="mt-8 flex flex-wrap gap-1 rounded-md bg-[#F2EFE9] p-1">
        {(
          [
            {id: 'books', label: 'Books', icon: BookOpen},
            {id: 'flowers', label: 'Flowers', icon: Flower2},
            {id: 'coffee', label: 'Coffee', icon: Coffee},
            {id: 'paired', label: 'Pairings', icon: HeartHandshake},
            {id: 'orders', label: 'Orders', icon: Package},
            {id: 'support', label: 'WhatsApp & Support', icon: MessageCircle},
            {id: 'gifts', label: 'Gifts', icon: Gift},
            {id: 'deals', label: 'Book Deals', icon: Tag},
            {id: 'submissions', label: `Submissions (${pendingSubmissionsCount})`, icon: Check},
          ] as const
        ).map(({id, label, icon: Icon}) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
              tab === id
                ? 'bg-white text-[#1C1917] shadow-sm'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {tab === 'books' && (
          <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
            <form
              onSubmit={handleCreateBook}
              className="h-fit space-y-3.5 border border-[#E5E0D8] bg-white p-5"
            >
              <h2 className="font-serif text-xl font-medium text-[#1C1917]">Add New Book</h2>
              <input
                type="text"
                required
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                placeholder="Book Title"
                className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm"
              />
              <input
                type="text"
                required
                value={bookAuthor}
                onChange={(e) => setBookAuthor(e.target.value)}
                placeholder="Author Name"
                className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={bookLanguage}
                  onChange={(e) => setBookLanguage(e.target.value)}
                  aria-label="New book language"
                  className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2.5 text-sm"
                >
                  {AVAILABLE_LANGUAGES.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
                <select
                  value={bookGenre}
                  onChange={(e) => setBookGenre(e.target.value)}
                  aria-label="New book category"
                  className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2.5 text-sm"
                >
                  {AVAILABLE_GENRES.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={bookTradition}
                  onChange={(e) => setBookTradition(e.target.value)}
                  aria-label="Literary tradition"
                  className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2.5 text-sm"
                >
                  {BOOK_TRADITIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <select
                  value={bookFormat}
                  onChange={(e) => setBookFormat(e.target.value)}
                  aria-label="Book format"
                  className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2.5 text-sm"
                >
                  {BOOK_FORMATS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={bookOriginalLanguage}
                  onChange={(e) => setBookOriginalLanguage(e.target.value)}
                  placeholder="Original lang (opt.)"
                  className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs"
                />
                <input
                  type="text"
                  value={bookTranslation}
                  onChange={(e) => setBookTranslation(e.target.value)}
                  placeholder="Translation note"
                  className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs"
                />
              </div>
              <input
                type="url"
                value={bookCoverImage}
                onChange={(e) => setBookCoverImage(e.target.value)}
                placeholder="Cover image URL (optional)"
                className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-0.5 block text-[11px] text-[#57534E]">Price (USD)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    required
                    value={bookPrice}
                    onChange={(e) => setBookPrice(e.target.value)}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-0.5 block text-[11px] text-[#57534E]">Deal Price (opt.)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    value={bookDealPrice}
                    onChange={(e) => setBookDealPrice(e.target.value)}
                    placeholder="—"
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-0.5 block text-[11px] text-[#57534E]">Stock</label>
                  <input
                    type="number"
                    min="0"
                    value={bookStock}
                    onChange={(e) => setBookStock(e.target.value)}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-0.5 block text-[11px] text-[#57534E]">Pages</label>
                  <input
                    type="number"
                    min="1"
                    value={bookPages}
                    onChange={(e) => setBookPages(e.target.value)}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm tabular-nums"
                  />
                </div>
              </div>
              <textarea
                rows={2}
                value={bookDescription}
                onChange={(e) => setBookDescription(e.target.value)}
                placeholder="Short synopsis"
                className="w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={bookChapterText}
                onChange={(e) => setBookChapterText(e.target.value)}
                placeholder="Opening note or public-domain chapter text"
                className="w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2 text-xs text-[#44403C]">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={bookPublicDomain}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setBookPublicDomain(next);
                      if (!next) {
                        setBookFreeDownload(false);
                        setBookAudiobook(false);
                      }
                    }}
                    className="accent-[#1F4A3E]"
                  />
                  Public Domain
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={bookFeatured}
                    onChange={(e) => setBookFeatured(e.target.checked)}
                    className="accent-[#1F4A3E]"
                  />
                  Featured
                </label>
                <label className={`flex items-center gap-1.5 ${!bookPublicDomain ? 'opacity-50' : ''}`}>
                  <input
                    type="checkbox"
                    disabled={!bookPublicDomain}
                    checked={bookFreeDownload}
                    onChange={(e) => setBookFreeDownload(e.target.checked)}
                    className="accent-[#1F4A3E]"
                  />
                  Free Download
                </label>
                <label className={`flex items-center gap-1.5 ${!bookPublicDomain ? 'opacity-50' : ''}`}>
                  <input
                    type="checkbox"
                    disabled={!bookPublicDomain}
                    checked={bookAudiobook}
                    onChange={(e) => setBookAudiobook(e.target.checked)}
                    className="accent-[#1F4A3E]"
                  />
                  Audiobook
                </label>
              </div>
              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-[#1F4A3E] text-sm font-medium text-[#FAF8F4] hover:bg-[#173A30]"
              >
                <Plus className="h-4 w-4" />
                Add Book to Catalog
              </button>
            </form>

            <div className="min-w-0 space-y-3">
              {/* Search & Category Filter for Admin Catalog */}
              <div className="flex flex-wrap items-center gap-2 border border-[#E5E0D8] bg-white p-3">
                <div className="flex min-w-[200px] flex-1 items-center rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2.5">
                  <Search className="h-3.5 w-3.5 shrink-0 text-[#57534E]" aria-hidden="true" />
                  <input
                    type="search"
                    value={adminBookQuery}
                    onChange={(e) => {
                      setAdminBookQuery(e.target.value);
                      setAdminBookPage(1);
                    }}
                    placeholder="Filter by title, author, language..."
                    aria-label="Filter admin book list"
                    className="h-9 min-w-0 flex-1 bg-transparent px-2 text-xs text-[#1C1917] placeholder:text-[#57534E] focus:outline-none"
                  />
                </div>
                <select
                  value={adminBookGenre}
                  onChange={(e) => {
                    setAdminBookGenre(e.target.value);
                    setAdminBookPage(1);
                  }}
                  aria-label="Filter admin books by category"
                  className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2.5 text-xs"
                >
                  <option value="All">All Categories</option>
                  {AVAILABLE_GENRES.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <span className="text-xs text-[#57534E] tabular-nums">
                  {filteredAdminBooks.length} {filteredAdminBooks.length === 1 ? 'book' : 'books'}
                </span>
              </div>

              <div className="overflow-x-auto border border-[#E5E0D8] bg-white">
                <table className="w-full min-w-[660px] text-left text-sm">
                  <thead className="border-b border-[#E5E0D8] bg-[#FAF8F4] text-xs text-[#57534E]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Title / Author</th>
                      <th className="px-4 py-3 font-medium">Category &amp; Language</th>
                      <th className="px-4 py-3 font-medium">Price</th>
                      <th className="px-4 py-3 font-medium">Stock</th>
                      <th className="px-4 py-3 font-medium">Rights / Flags</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EBE2]">
                    {paginatedAdminBooks.map((book) => (
                      <tr key={book.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#1C1917]">{book.title}</p>
                          <p className="text-xs text-[#57534E]">{book.author}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#44403C]">
                          <p>{book.genre}</p>
                          <p className="text-[#78716C]">{book.language} · {book.format}</p>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <span className="font-medium text-[#1C1917]">
                            {formatUsd(book.dealPriceUsd ?? book.priceUsd)}
                          </span>
                          {book.dealPriceUsd && (
                            <span className="ml-1.5 text-xs text-[#78716C] line-through">
                              {formatUsd(book.priceUsd)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min="0"
                            value={book.stock}
                            onChange={(e) =>
                              onUpdateBook({...book, stock: Math.max(0, Number(e.target.value) || 0)})
                            }
                            aria-label={`Stock for ${book.title}`}
                            className="h-8 w-16 rounded border border-[#E5E0D8] px-2 text-xs tabular-nums"
                          />
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <div className="flex flex-col gap-0.5">
                            <span className={book.isPublicDomain ? 'text-[#1F4A3E] font-medium' : 'text-[#57534E]'}>
                              {book.isPublicDomain ? 'Public Domain' : 'In Copyright'}
                            </span>
                            {book.featured && (
                              <span className="text-[#8B5E24] font-medium">Featured</span>
                            )}
                            <span className="text-[#78716C]">
                              DL: {book.hasFreeDownload ? 'On' : 'Off'} · Audio: {book.hasAudiobook ? 'On' : 'Off'}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditBook(book)}
                              aria-label={`Edit ${book.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E0D8] text-[#57534E] hover:border-[#1F4A3E] hover:text-[#1F4A3E]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteBook(book.id)}
                              aria-label={`Delete ${book.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E0D8] text-[#78716C] hover:border-red-200 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalAdminBookPages > 1 && (
                <div className="flex items-center justify-between border border-[#E5E0D8] bg-white px-4 py-2.5 text-xs">
                  <span className="text-[#57534E] tabular-nums">
                    Page {safeAdminBookPage} of {totalAdminBookPages}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safeAdminBookPage <= 1}
                      onClick={() => setAdminBookPage((p) => Math.max(1, p - 1))}
                      className="h-8 rounded border border-[#E5E0D8] px-3 font-medium text-[#1C1917] disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={safeAdminBookPage >= totalAdminBookPages}
                      onClick={() => setAdminBookPage((p) => Math.min(totalAdminBookPages, p + 1))}
                      className="h-8 rounded border border-[#E5E0D8] px-3 font-medium text-[#1C1917] disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <AdminOrdersTab
            orders={orders}
            whatsappMode={whatsappMode}
            onUpdateOrder={(updated, notifyTemplate) => {
              onUpdateOrder(updated, notifyTemplate);
              if (notifyTemplate) {
                setSupportPreview({order: updated, templateKey: notifyTemplate});
              }
            }}
            onDeleteOrder={onDeleteOrder}
            onOpenNotificationPreview={(order, templateKey) => {
              setSupportPreview({order, templateKey});
              setTab('support');
            }}
          />
        )}

        {tab === 'support' && adminToken && (
          <AdminSupportHub
            adminToken={adminToken}
            orders={orders}
            books={books}
            flowers={flowers}
            coffeeItems={coffeeItems}
            gifts={gifts}
            bundles={bundles}
            pairedBundles={pairedBundles}
            previewOrder={supportPreview}
            onClearPreviewOrder={() => setSupportPreview(null)}
            onNotifyToast={onNotifyToast}
          />
        )}

        {tab === 'flowers' && (
          <AdminFlowersTab
            flowers={flowers}
            onAdd={onAddFlower}
            onUpdate={onUpdateFlower}
            onDelete={onDeleteFlower}
          />
        )}

        {tab === 'coffee' && (
          <AdminCoffeeTab
            coffeeItems={coffeeItems}
            onAdd={onAddCoffee}
            onUpdate={onUpdateCoffee}
            onDelete={onDeleteCoffee}
          />
        )}

        {tab === 'paired' && (
          <AdminPairedTab
            pairedBundles={pairedBundles}
            flowers={flowers}
            coffeeItems={coffeeItems}
            books={books}
            onAdd={onAddPaired}
            onUpdate={onUpdatePaired}
            onDelete={onDeletePaired}
          />
        )}

        {tab === 'gifts' && (
          <div className="grid gap-8 lg:grid-cols-[340px_1fr]">
            <form
              onSubmit={handleCreateGift}
              className="h-fit space-y-3.5 border border-[#E5E0D8] bg-white p-5"
            >
              <h2 className="font-serif text-xl font-medium text-[#1C1917]">Add Gift Item</h2>
              <input
                type="text"
                required
                value={giftName}
                onChange={(e) => setGiftName(e.target.value)}
                placeholder="Gift Name"
                className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm"
              />
              <select
                value={giftCategory}
                onChange={(e) => setGiftCategory(e.target.value as GiftCategory)}
                className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2.5 text-sm"
              >
                {GIFT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-0.5 block text-[11px] text-[#57534E]">Price</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={giftPrice}
                    onChange={(e) => setGiftPrice(e.target.value)}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-0.5 block text-[11px] text-[#57534E]">Deal</label>
                  <input
                    type="number"
                    min="1"
                    value={giftDealPrice}
                    onChange={(e) => setGiftDealPrice(e.target.value)}
                    placeholder="—"
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-0.5 block text-[11px] text-[#57534E]">Stock</label>
                  <input
                    type="number"
                    min="0"
                    value={giftStock}
                    onChange={(e) => setGiftStock(e.target.value)}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-sm tabular-nums"
                  />
                </div>
              </div>
              <textarea
                rows={3}
                value={giftDescription}
                onChange={(e) => setGiftDescription(e.target.value)}
                placeholder="Describe what makes this gift special"
                className="w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-[#1F4A3E] text-sm font-medium text-[#FAF8F4] hover:bg-[#173A30]"
              >
                <Plus className="h-4 w-4" />
                Add Gift Item
              </button>
            </form>

            <div className="overflow-x-auto border border-[#E5E0D8] bg-white">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead className="border-b border-[#E5E0D8] bg-[#FAF8F4] text-xs text-[#57534E]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Gift Name</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Price</th>
                    <th className="px-4 py-3 font-medium">Stock</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EBE2]">
                  {gifts.map((gift) => (
                    <tr key={gift.id}>
                      <td className="px-4 py-3 font-medium text-[#1C1917]">{gift.name}</td>
                      <td className="px-4 py-3 text-xs text-[#57534E]">{gift.category}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {formatUsd(gift.dealPriceUsd ?? gift.priceUsd)}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min="0"
                          value={gift.stock}
                          onChange={(e) =>
                            onUpdateGift({...gift, stock: Math.max(0, Number(e.target.value) || 0)})
                          }
                          aria-label={`Stock for ${gift.name}`}
                          className="h-8 w-16 rounded border border-[#E5E0D8] px-2 text-xs tabular-nums"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteGift(gift.id)}
                          aria-label={`Delete ${gift.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E0D8] text-[#78716C] hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'deals' && (
          <div className="grid gap-8 lg:grid-cols-[340px_1fr]">
            <form
              onSubmit={handleCreateBundle}
              className="h-fit space-y-3.5 border border-[#E5E0D8] bg-white p-5"
            >
              <h2 className="font-serif text-xl font-medium text-[#1C1917]">Create Bundle Deal</h2>
              <input
                type="text"
                required
                value={bundleTitle}
                onChange={(e) => setBundleTitle(e.target.value)}
                placeholder="Bundle Name"
                className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm"
              />
              <input
                type="text"
                value={bundleTagline}
                onChange={(e) => setBundleTagline(e.target.value)}
                placeholder="Short offer description"
                className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-0.5 block text-[11px] text-[#57534E]">Regular USD</label>
                  <input
                    type="number"
                    min="1"
                    value={bundleRegularPrice}
                    onChange={(e) => setBundleRegularPrice(e.target.value)}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-0.5 block text-[11px] text-[#57534E]">Bundle USD</label>
                  <input
                    type="number"
                    min="1"
                    value={bundlePrice}
                    onChange={(e) => setBundlePrice(e.target.value)}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="max-h-44 space-y-1.5 overflow-y-auto rounded border border-[#E5E0D8] bg-[#FAF8F4] p-2.5 text-xs">
                <p className="font-medium text-[#57534E]">Select Books Included</p>
                {books.map((b) => (
                  <label key={b.id} className="flex items-center gap-2 text-[#1C1917]">
                    <input
                      type="checkbox"
                      checked={bundleBookIds.includes(b.id)}
                      onChange={() => toggleBundleBook(b.id)}
                      className="accent-[#1F4A3E]"
                    />
                    <span className="truncate">{b.title}</span>
                  </label>
                ))}
              </div>
              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-[#1F4A3E] text-sm font-medium text-[#FAF8F4] hover:bg-[#173A30]"
              >
                <Plus className="h-4 w-4" />
                Save Bundle Deal
              </button>
            </form>

            <div className="space-y-4">
              {bundles.map((bundle) => (
                <div
                  key={bundle.id}
                  className="flex flex-wrap items-center justify-between gap-4 border border-[#E5E0D8] bg-white p-5"
                >
                  <div>
                    <h3 className="font-serif text-xl font-medium text-[#1C1917]">{bundle.title}</h3>
                    <p className="text-sm text-[#57534E]">{bundle.tagline}</p>
                    <p className="mt-1 text-xs tabular-nums text-[#44403C]">
                      {formatUsd(bundle.bundlePriceUsd)} (reg {formatUsd(bundle.regularPriceUsd)}) · {bundle.bookIds.length} books
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleBundle(bundle.id)}
                      className={`h-9 rounded-md border px-3 text-xs font-medium ${
                        bundle.active
                          ? 'border-[#1F4A3E] bg-[#1F4A3E]/10 text-[#1F4A3E]'
                          : 'border-[#E5E0D8] text-[#57534E]'
                      }`}
                    >
                      {bundle.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBundle(bundle.id)}
                      aria-label={`Delete ${bundle.title}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E0D8] text-[#78716C] hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'submissions' && (
          <div className="space-y-4">
            {submissions.length === 0 ? (
              <div className="border border-[#E5E0D8] bg-white p-10 text-center text-sm text-[#57534E]">
                No writer submissions yet.
              </div>
            ) : (
              submissions.map((sub) => (
                <article key={sub.id} className="border border-[#E5E0D8] bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#57534E]">
                        {sub.language} · {sub.form} · Status:{' '}
                        <span
                          className={`font-medium capitalize ${
                            sub.status === 'approved'
                              ? 'text-[#1F4A3E]'
                              : sub.status === 'rejected'
                                ? 'text-red-700'
                                : 'text-[#9A6B2F]'
                          }`}
                        >
                          {sub.status}
                        </span>
                      </p>
                      <h3 className="mt-1 font-serif text-xl font-medium text-[#1C1917]">
                        {sub.title}
                      </h3>
                      <p className="text-xs text-[#57534E]">
                        by {sub.penName} · {sub.email}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {sub.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => onReviewSubmission(sub.id, 'approved', true)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#1F4A3E] px-3 text-xs font-medium text-[#FAF8F4] hover:bg-[#173A30]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve &amp; Add to Catalog
                        </button>
                      )}
                      {sub.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => onReviewSubmission(sub.id, 'rejected', false)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E0D8] px-3 text-xs font-medium text-[#44403C]"
                        >
                          <X className="h-3.5 w-3.5" />
                          Decline
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteSubmission(sub.id)}
                        aria-label={`Delete submission ${sub.title}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E0D8] text-[#78716C] hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-4 whitespace-pre-line border-t border-[#F0EBE2] pt-3 font-serif text-sm leading-relaxed text-[#292524]">
                    {sub.content}
                  </p>
                </article>
              ))
            )}
          </div>
        )}
      </div>

      {/* Edit Book Modal */}
      {editingBook && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4 backdrop-blur-[2px]"
          onClick={() => setEditingBook(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Edit ${editingBook.title}`}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#E5E0D8] bg-[#FAF8F4] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#E5E0D8] pb-3">
              <h2 className="font-serif text-2xl font-medium text-[#1C1917]">Edit Book Details</h2>
              <button
                type="button"
                onClick={() => setEditingBook(null)}
                aria-label="Close edit book modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E0D8] text-[#57534E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditBook} className="space-y-3.5 text-sm">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#57534E]">Title</label>
                  <input
                    type="text"
                    required
                    value={editingBook.title}
                    onChange={(e) => setEditingBook({...editingBook, title: e.target.value})}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#57534E]">Author</label>
                  <input
                    type="text"
                    required
                    value={editingBook.author}
                    onChange={(e) => setEditingBook({...editingBook, author: e.target.value})}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-3"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-[#57534E]">Category</label>
                  <select
                    value={editingBook.genre}
                    onChange={(e) => setEditingBook({...editingBook, genre: e.target.value})}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 text-xs"
                  >
                    {AVAILABLE_GENRES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#57534E]">Language</label>
                  <select
                    value={editingBook.language}
                    onChange={(e) => setEditingBook({...editingBook, language: e.target.value})}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 text-xs"
                  >
                    {AVAILABLE_LANGUAGES.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#57534E]">Tradition</label>
                  <select
                    value={editingBook.tradition || 'International'}
                    onChange={(e) => setEditingBook({...editingBook, tradition: e.target.value})}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 text-xs"
                  >
                    {BOOK_TRADITIONS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-[#57534E]">Original Language</label>
                  <input
                    type="text"
                    value={editingBook.originalLanguage || ''}
                    onChange={(e) => setEditingBook({...editingBook, originalLanguage: e.target.value})}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#57534E]">Translation Note</label>
                  <input
                    type="text"
                    value={editingBook.translationAvailable || ''}
                    onChange={(e) => setEditingBook({...editingBook, translationAvailable: e.target.value})}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#57534E]">Format</label>
                  <select
                    value={editingBook.format}
                    onChange={(e) => setEditingBook({...editingBook, format: e.target.value})}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 text-xs"
                  >
                    {BOOK_FORMATS.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs text-[#57534E]">Price (USD)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    required
                    value={editingBook.priceUsd}
                    onChange={(e) => setEditingBook({...editingBook, priceUsd: Number(e.target.value)})}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#57534E]">Deal Price</label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    value={editDealInput}
                    onChange={(e) => setEditDealInput(e.target.value)}
                    placeholder="—"
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#57534E]">Stock</label>
                  <input
                    type="number"
                    min="0"
                    value={editingBook.stock}
                    onChange={(e) => setEditingBook({...editingBook, stock: Number(e.target.value)})}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#57534E]">Pages</label>
                  <input
                    type="number"
                    min="1"
                    value={editingBook.pages}
                    onChange={(e) => setEditingBook({...editingBook, pages: Number(e.target.value)})}
                    className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-2.5 tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#57534E]">Cover Image URL (optional)</label>
                <input
                  type="url"
                  value={editingBook.coverImage || ''}
                  onChange={(e) => setEditingBook({...editingBook, coverImage: e.target.value})}
                  placeholder="Leave blank for typographic cloth cover"
                  className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-3 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#57534E]">Short Description</label>
                <textarea
                  rows={2}
                  value={editingBook.description}
                  onChange={(e) => setEditingBook({...editingBook, description: e.target.value})}
                  className="w-full rounded border border-[#E5E0D8] bg-white px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#57534E]">Full Editorial Description (optional)</label>
                <textarea
                  rows={3}
                  value={editingBook.fullDescription || ''}
                  onChange={(e) => setEditingBook({...editingBook, fullDescription: e.target.value})}
                  className="w-full rounded border border-[#E5E0D8] bg-white px-3 py-2 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 border-t border-[#E5E0D8] pt-3 text-xs text-[#44403C]">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(editingBook.isPublicDomain)}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setEditingBook({
                        ...editingBook,
                        isPublicDomain: next,
                        hasFreeDownload: next ? editingBook.hasFreeDownload : false,
                      });
                    }}
                    className="accent-[#1F4A3E]"
                  />
                  Public Domain
                </label>
                <label className={`flex items-center gap-1.5 ${!editingBook.isPublicDomain ? 'opacity-50' : ''}`}>
                  <input
                    type="checkbox"
                    disabled={!editingBook.isPublicDomain}
                    checked={editingBook.hasFreeDownload}
                    onChange={(e) => setEditingBook({...editingBook, hasFreeDownload: e.target.checked})}
                    className="accent-[#1F4A3E]"
                  />
                  Free Download
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={editingBook.hasAudiobook}
                    onChange={(e) => setEditingBook({...editingBook, hasAudiobook: e.target.checked})}
                    className="accent-[#1F4A3E]"
                  />
                  Audiobook
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={editingBook.featured}
                    onChange={(e) => setEditingBook({...editingBook, featured: e.target.checked})}
                    className="accent-[#1F4A3E]"
                  />
                  Featured
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(editingBook.bestseller)}
                    onChange={(e) => setEditingBook({...editingBook, bestseller: e.target.checked})}
                    className="accent-[#1F4A3E]"
                  />
                  Bestseller
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingBook(null)}
                  className="h-10 rounded-md border border-[#E5E0D8] bg-white px-4 text-xs font-medium text-[#44403C]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-md bg-[#1F4A3E] px-5 text-xs font-medium text-[#FAF8F4] hover:bg-[#173A30]"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
