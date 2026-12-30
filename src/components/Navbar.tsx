import {useEffect, useRef, useState} from 'react';
import {ChevronDown, Menu, ShieldCheck, ShoppingBag, X} from 'lucide-react';
import type {AppView} from '../types';
import {NavbarAuthControls} from './ClerkAuthUI';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onSelectFlowerCategory: (category: string) => void;
  onSelectCoffeeCategory: (category: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  isAdminAuthenticated: boolean;
}

const FLOWER_QUICK_CATS = [
  'Red Roses',
  'Pink Roses',
  'White Roses',
  'Tulips',
  'Sunflowers',
  'Lilies',
  'Orchids',
  'Dried Flowers',
  'Flower Boxes',
  'Wedding Flowers',
  'Birthday Flowers',
  'Anniversary Flowers',
];

const COFFEE_QUICK_CATS = [
  'Seasonal Coffee',
  'Café Latte',
  'Cappuccino',
  'Espresso',
  'Mocha',
  'Caramel Macchiato',
  'Cold Brew',
  'Iced Latte',
  'Matcha Latte',
  'Hot Chocolate',
  'Coffee Beans',
  'Coffee Gift Boxes',
];

export function Navbar({
  activeView,
  onNavigate,
  onSelectFlowerCategory,
  onSelectCoffeeCategory,
  cartCount,
  onOpenCart,
  isAdminAuthenticated,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'flowers' | 'coffee' | 'books' | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setOpenMenu(null);
    setMobileMenuOpen(false);
  };

  const isBooksActive = ['catalog', 'authors', 'audiobooks', 'publish'].includes(activeView);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E0D8] bg-[#FAF8F4]/95 backdrop-blur-sm">
      <div
        ref={navRef}
        className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-6 lg:px-8"
      >
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="shrink-0 whitespace-nowrap font-serif text-2xl font-semibold tracking-tight text-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F4]"
        >
          Amorahaven
        </button>

        {/* Zone 2: Department Navigation with Category Dropdowns */}
        <nav className="hidden items-center gap-4 lg:flex xl:gap-5" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`whitespace-nowrap text-[13px] font-medium transition-colors ${
              activeView === 'home' ? 'text-[#1F4A3E]' : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            Home
          </button>

          {/* Flowers dropdown */}
          <div className="relative">
            <button
              type="button"
              aria-expanded={openMenu === 'flowers'}
              onClick={() => setOpenMenu((m) => (m === 'flowers' ? null : 'flowers'))}
              className={`inline-flex items-center gap-1 whitespace-nowrap text-[13px] font-medium transition-colors ${
                activeView === 'flowers' ? 'text-[#A45A49]' : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <span>Flowers</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-75" />
            </button>
            {openMenu === 'flowers' && (
              <div className="absolute left-0 top-full mt-3 w-72 border border-[#E5E0D8] bg-[#FAF8F4] p-3 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    onSelectFlowerCategory('All');
                    setOpenMenu(null);
                  }}
                  className="mb-2 block w-full rounded bg-[#F2EFE9] px-3 py-2 text-left text-xs font-medium text-[#1C1917] hover:bg-[#E8E2D8]"
                >
                  All Flowers &amp; Arrangements →
                </button>
                <div className="grid grid-cols-2 gap-1">
                  {FLOWER_QUICK_CATS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        onSelectFlowerCategory(cat);
                        setOpenMenu(null);
                      }}
                      className="rounded px-2.5 py-1.5 text-left text-xs text-[#44403C] hover:bg-[#F2EFE9] hover:text-[#A45A49]"
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Coffee dropdown */}
          <div className="relative">
            <button
              type="button"
              aria-expanded={openMenu === 'coffee'}
              onClick={() => setOpenMenu((m) => (m === 'coffee' ? null : 'coffee'))}
              className={`inline-flex items-center gap-1 whitespace-nowrap text-[13px] font-medium transition-colors ${
                activeView === 'coffee' ? 'text-[#8B5A2B]' : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <span>Coffee</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-75" />
            </button>
            {openMenu === 'coffee' && (
              <div className="absolute left-0 top-full mt-3 w-72 border border-[#E5E0D8] bg-[#FAF8F4] p-3 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    onSelectCoffeeCategory('All');
                    setOpenMenu(null);
                  }}
                  className="mb-2 block w-full rounded bg-[#EFE6DA] px-3 py-2 text-left text-xs font-medium text-[#3E2723] hover:bg-[#E4D7C6]"
                >
                  Full Café Menu &amp; Beans →
                </button>
                <div className="grid grid-cols-2 gap-1">
                  {COFFEE_QUICK_CATS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        onSelectCoffeeCategory(cat);
                        setOpenMenu(null);
                      }}
                      className="rounded px-2.5 py-1.5 text-left text-xs text-[#44403C] hover:bg-[#EFE6DA] hover:text-[#3E2723]"
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Books dropdown */}
          <div className="relative">
            <button
              type="button"
              aria-expanded={openMenu === 'books'}
              onClick={() => setOpenMenu((m) => (m === 'books' ? null : 'books'))}
              className={`inline-flex items-center gap-1 whitespace-nowrap text-[13px] font-medium transition-colors ${
                isBooksActive ? 'text-[#1F4A3E]' : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <span>Books</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-75" />
            </button>
            {openMenu === 'books' && (
              <div className="absolute left-0 top-full mt-3 w-52 border border-[#E5E0D8] bg-[#FAF8F4] p-2 shadow-xl">
                {(
                  [
                    {view: 'catalog', label: 'All Books & Search'},
                    {view: 'authors', label: 'Authors Directory'},
                    {view: 'audiobooks', label: 'Audiobooks'},
                    {view: 'publish', label: 'Publish Your Writing'},
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.view}
                    type="button"
                    onClick={() => handleNav(sub.view)}
                    className="block w-full rounded px-3 py-2 text-left text-xs text-[#44403C] hover:bg-[#F2EFE9] hover:text-[#1F4A3E]"
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleNav('gifts')}
            className={`whitespace-nowrap text-[13px] font-medium transition-colors ${
              activeView === 'gifts' ? 'text-[#1F4A3E]' : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            Gift Collections
          </button>

          <button
            type="button"
            onClick={() => handleNav('about')}
            className={`whitespace-nowrap text-[13px] font-medium transition-colors ${
              activeView === 'about' ? 'text-[#1F4A3E]' : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            About Us
          </button>

          <button
            type="button"
            onClick={() => handleNav('contact')}
            className={`whitespace-nowrap text-[13px] font-medium transition-colors ${
              activeView === 'contact' ? 'text-[#1F4A3E]' : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            Contact
          </button>
        </nav>

        {/* Zone 3: Clerk Auth + Admin Icon + Bag CTA */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="hidden md:flex">
            <NavbarAuthControls onNavigate={handleNav} />
          </div>

          <button
            type="button"
            onClick={() => handleNav('admin')}
            aria-current={activeView === 'admin' ? 'page' : undefined}
            aria-label={isAdminAuthenticated ? 'Open Admin Panel (signed in)' : 'Admin Login'}
            title={isAdminAuthenticated ? 'Admin Panel' : 'Admin Sign In'}
            className={`inline-flex h-10 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E] ${
              activeView === 'admin'
                ? 'border-[#1F4A3E] bg-[#1F4A3E]/10 text-[#1F4A3E]'
                : 'border-[#E5E0D8] bg-white text-[#1C1917] hover:border-[#1F4A3E]/40 hover:text-[#1F4A3E]'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Admin</span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping bag, ${cartCount} items`}
            className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[#1F4A3E] px-3 sm:px-3.5 text-xs font-medium text-[#FAF8F4] whitespace-nowrap transition-colors hover:bg-[#173A30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E]"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" />
            <span className="hidden min-[380px]:inline">Bag</span>
            <span className="tabular-nums opacity-90">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E5E0D8] text-[#1C1917] lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div id="mobile-nav-drawer" className="max-h-[80vh] overflow-y-auto border-t border-[#E5E0D8] bg-[#FAF8F4] px-4 py-3 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {(
              [
                {view: 'home', label: 'Home'},
                {view: 'flowers', label: 'Flower Shop'},
                {view: 'coffee', label: 'Coffee Shop'},
                {view: 'catalog', label: 'Books Catalog'},
                {view: 'authors', label: 'Authors Directory'},
                {view: 'audiobooks', label: 'Audiobooks'},
                {view: 'gifts', label: 'Gift Collections & Pairings'},
                {view: 'publish', label: 'Publish Your Writing'},
                {view: 'about', label: 'About Us'},
                {view: 'contact', label: 'Contact'},
              ] as const
            ).map((item) => (
              <button
                key={item.view}
                type="button"
                aria-current={activeView === item.view ? 'page' : undefined}
                onClick={() => handleNav(item.view)}
                className={`rounded-md px-3 py-2.5 text-left text-sm font-medium ${
                  activeView === item.view
                    ? 'bg-[#1F4A3E]/10 text-[#1F4A3E]'
                    : 'text-[#1C1917] hover:bg-[#F2EFE9]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="mt-2 border-t border-[#E5E0D8] pt-2 md:hidden">
              <NavbarAuthControls onNavigate={handleNav} mobile />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
