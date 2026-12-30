import {useEffect} from 'react';
import {BookOpen, Download, Headphones, Heart, ShoppingBag, X} from 'lucide-react';
import type {Book, ReadingProgress} from '../types';
import {formatUsd, getEffectiveBookPrice} from '../utils/storage';
import {BookCover} from './BookCover';

interface BookDetailModalProps {
  book: Book | null;
  relatedBooks?: Book[];
  progress?: ReadingProgress;
  wishlisted?: boolean;
  onToggleWishlist?: (bookId: string) => void;
  onSelectAuthor?: (author: string) => void;
  onSelectRelated?: (book: Book) => void;
  onClose: () => void;
  onRead: (book: Book) => void;
  onListen: (book: Book) => void;
  onDownload: (book: Book) => void;
  onAddToCart: (book: Book) => void;
  onBuyNow?: (book: Book) => void;
}

export function BookDetailModal({
  book,
  relatedBooks = [],
  progress,
  wishlisted = false,
  onToggleWishlist,
  onSelectAuthor,
  onSelectRelated,
  onClose,
  onRead,
  onListen,
  onDownload,
  onAddToCart,
  onBuyNow,
}: BookDetailModalProps) {
  useEffect(() => {
    if (!book) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [book, onClose]);

  if (!book) return null;

  const effectivePrice = getEffectiveBookPrice(book);
  const hasDeal = effectivePrice < book.priceUsd;
  const outOfStock = book.stock <= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={book.title}
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto border border-[#E5E0D8] bg-[#FAF8F4] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close book details"
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E0D8] bg-white text-[#1C1917] transition-colors hover:border-[#1F4A3E]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid gap-8 p-6 sm:grid-cols-[240px_1fr] sm:p-8">
          <div>
            <BookCover book={book} className="border border-[#E5E0D8]" />
            <div className="mt-4 space-y-1.5 text-xs text-[#57534E]">
              <p className="flex justify-between gap-2">
                <span>Format</span>
                <span className="font-medium text-[#1C1917]">{book.format}</span>
              </p>
              <p className="flex justify-between gap-2">
                <span>Original Language</span>
                <span className="font-medium text-[#1C1917]">
                  {book.originalLanguage || book.language}
                </span>
              </p>
              {book.translationAvailable && (
                <p className="flex justify-between gap-2">
                  <span>Translations</span>
                  <span className="text-right font-medium text-[#1C1917]">
                    {book.translationAvailable}
                  </span>
                </p>
              )}
              {book.year && (
                <p className="flex justify-between gap-2">
                  <span>Published</span>
                  <span className="tabular-nums font-medium text-[#1C1917]">{book.year}</span>
                </p>
              )}
              {book.publisher && (
                <p className="flex justify-between gap-2">
                  <span>Publisher</span>
                  <span className="text-right font-medium text-[#1C1917]">{book.publisher}</span>
                </p>
              )}
              <p className="flex justify-between gap-2">
                <span>Availability</span>
                <span className="tabular-nums font-medium text-[#1C1917]">
                  {outOfStock ? 'Out of stock' : `${book.stock} in stock`}
                </span>
              </p>
              <p className="flex justify-between gap-2">
                <span>Rights</span>
                <span className="font-medium text-[#1C1917]">
                  {book.isPublicDomain ? 'Public Domain' : 'In-Copyright Edition'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
              {book.tradition && (
                <>
                  <span>{book.tradition}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>{book.genre}</span>
              {book.bestseller && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#1F4A3E]">Popular</span>
                </>
              )}
              {hasDeal && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#8B5E24]">Limited Deal</span>
                </>
              )}
            </div>

            <h2 className="mt-2 pr-8 font-serif text-3xl font-medium leading-tight text-[#1C1917]">
              {book.title}
            </h2>
            <p className="mt-1 text-base text-[#57534E]">
              by{' '}
              {onSelectAuthor ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectAuthor(book.author);
                  }}
                  className="font-medium text-[#1F4A3E] hover:underline"
                >
                  {book.author}
                </button>
              ) : (
                book.author
              )}
            </p>

            <div className="mt-5 flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-semibold text-[#1C1917]">
                {formatUsd(effectivePrice)}
              </span>
              {hasDeal && (
                <>
                  <span className="text-sm text-[#57534E] line-through">
                    {formatUsd(book.priceUsd)}
                  </span>
                  <span className="text-xs font-medium text-[#8B5E24]">
                    Save {formatUsd(book.priceUsd - effectivePrice)}
                  </span>
                </>
              )}
            </div>

            <p className="mt-5 text-[15px] leading-relaxed text-[#44403C]">
              {book.fullDescription || book.description}
            </p>

            {progress && (
              <div className="mt-5 border border-[#E5E0D8] bg-white p-4">
                <div className="flex items-center justify-between text-xs text-[#1F4A3E]">
                  <span>
                    Saved reading spot: Page {progress.currentPage} of {progress.totalPages}
                  </span>
                  <span className="tabular-nums font-medium">{progress.percent}%</span>
                </div>
                <div className="mt-2 h-1.5 w-full bg-[#ECE7DE]">
                  <div
                    className="h-full bg-[#1F4A3E]"
                    style={{width: `${Math.max(4, progress.percent)}%`}}
                  />
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => onAddToCart(book)}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-[#1F4A3E] px-5 text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#173A30] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>{outOfStock ? 'Out of Stock' : 'Order Print Edition'}</span>
              </button>

              {onBuyNow && !outOfStock && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onBuyNow(book);
                  }}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#1F4A3E] bg-[#1F4A3E]/10 px-5 text-sm font-medium text-[#1F4A3E] transition-colors hover:bg-[#1F4A3E] hover:text-[#FAF8F4]"
                >
                  <span>Buy Now</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRead(book);
                }}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#E5E0D8] bg-white px-5 text-sm font-medium text-[#1C1917] transition-colors hover:border-[#1F4A3E] hover:text-[#1F4A3E]"
              >
                <BookOpen className="h-4 w-4" />
                <span>
                  {progress ? 'Resume Reading' : book.isPublicDomain ? 'Read Online' : 'Open Preview'}
                </span>
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2.5">
              {onToggleWishlist && (
                <button
                  type="button"
                  onClick={() => onToggleWishlist(book.id)}
                  className={`inline-flex h-10 items-center gap-2 rounded-md border px-4 text-xs font-medium transition-colors ${
                    wishlisted
                      ? 'border-[#8B5E24] bg-[#8B5E24]/10 text-[#8B5E24]'
                      : 'border-[#E5E0D8] bg-white text-[#1C1917] hover:border-[#1F4A3E]'
                  }`}
                >
                  <Heart className="h-3.5 w-3.5" fill={wishlisted ? 'currentColor' : 'none'} />
                  <span>{wishlisted ? 'Saved to Wishlist' : 'Add to Wishlist'}</span>
                </button>
              )}

              {book.hasFreeDownload && (
                <button
                  type="button"
                  onClick={() => onDownload(book)}
                  className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E0D8] bg-[#F2EFE9] px-4 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#1F4A3E] hover:text-[#1F4A3E]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Free Public-Domain Download</span>
                </button>
              )}

              {book.hasAudiobook && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onListen(book);
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E0D8] bg-[#F2EFE9] px-4 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#1F4A3E] hover:text-[#1F4A3E]"
                >
                  <Headphones className="h-3.5 w-3.5" />
                  <span>Listen to Audiobook</span>
                </button>
              )}
            </div>

            {!book.isPublicDomain && (
              <p className="mt-4 text-xs leading-relaxed text-[#57534E]">
                Copyright Notice: Free digital downloads are disabled for this contemporary copyrighted edition. Order the print copy above or save it to your wishlist.
              </p>
            )}
          </div>
        </div>

        {/* Related Books Recommendations */}
        {relatedBooks.length > 0 && onSelectRelated && (
          <div className="border-t border-[#E5E0D8] bg-[#F2EFE9] px-6 py-5 sm:px-8">
            <h3 className="mb-3 font-serif text-lg font-medium text-[#1C1917]">
              Related Reads
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              {relatedBooks.slice(0, 3).map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onSelectRelated(rel)}
                  className="flex flex-col border border-[#E5E0D8] bg-white p-3 text-left transition-colors hover:border-[#1F4A3E]"
                >
                  <p className="text-[11px] text-[#57534E] truncate">{rel.genre}</p>
                  <p className="mt-0.5 font-serif text-sm font-medium text-[#1C1917] line-clamp-1">
                    {rel.title}
                  </p>
                  <p className="text-xs text-[#57534E] truncate">{rel.author}</p>
                  <p className="mt-2 text-xs font-semibold tabular-nums text-[#1F4A3E]">
                    {formatUsd(getEffectiveBookPrice(rel))}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
