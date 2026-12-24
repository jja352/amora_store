import {memo} from 'react';
import {BookOpen, Download, Headphones, Heart, Plus} from 'lucide-react';
import type {Book, ReadingProgress} from '../types';
import {formatUsd, getEffectiveBookPrice} from '../utils/storage';
import {BookCover} from './BookCover';

interface BookCardProps {
  book: Book;
  progress?: ReadingProgress;
  wishlisted?: boolean;
  onToggleWishlist?: (bookId: string) => void;
  onSelect: (book: Book) => void;
  onRead: (book: Book) => void;
  onListen: (book: Book) => void;
  onDownload: (book: Book) => void;
  onAddToCart: (book: Book) => void;
}

export const BookCard = memo(function BookCard({
  book,
  progress,
  wishlisted = false,
  onToggleWishlist,
  onSelect,
  onRead,
  onListen,
  onDownload,
  onAddToCart,
}: BookCardProps) {
  const effectivePrice = getEffectiveBookPrice(book);
  const hasDeal = effectivePrice < book.priceUsd;
  const outOfStock = book.stock <= 0;

  return (
    <article className="group flex h-full flex-col border border-[#E5E0D8] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative">
        <button
          type="button"
          onClick={() => onSelect(book)}
          aria-label={`View details for ${book.title} by ${book.author}`}
          className="relative block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1F4A3E]"
        >
          <BookCover book={book} />
        </button>

        {onToggleWishlist && (
          <button
            type="button"
            onClick={() => onToggleWishlist(book.id)}
            aria-label={wishlisted ? `Remove ${book.title} from wishlist` : `Save ${book.title} to wishlist`}
            aria-pressed={wishlisted}
            className={`absolute right-2.5 top-2.5 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border bg-white/95 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E] ${
              wishlisted
                ? 'border-[#8B5E24] text-[#8B5E24]'
                : 'border-[#E5E0D8] text-[#57534E] hover:text-[#1F4A3E]'
            }`}
          >
            <Heart className="h-3.5 w-3.5" fill={wishlisted ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-1.5 flex items-center gap-1.5 text-xs text-[#57534E]">
          <span className="truncate">{book.language}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{book.genre}</span>
          {hasDeal && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#8B5E24]">Deal</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(book)}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E]"
        >
          <h3 className="font-serif text-lg font-medium leading-snug text-[#1C1917] line-clamp-2 group-hover:text-[#1F4A3E] transition-colors">
            {book.title}
          </h3>
        </button>

        <p className="mt-1 text-sm text-[#57534E] line-clamp-1">{book.author}</p>

        {progress && (
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between text-xs text-[#1F4A3E]">
              <span>Saved on page {progress.currentPage}</span>
              <span className="tabular-nums">{progress.percent}%</span>
            </div>
            <div
              className="h-1 w-full bg-[#ECE7DE]"
              role="progressbar"
              aria-valuenow={progress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full bg-[#1F4A3E] transition-all duration-200"
                style={{width: `${Math.max(4, progress.percent)}%`}}
              />
            </div>
          </div>
        )}

        <div className="mt-auto pt-4">
          <div className="mb-3 flex items-baseline justify-between gap-2 border-t border-[#F0EBE2] pt-3">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-base font-semibold text-[#1C1917]">
                {formatUsd(effectivePrice)}
              </span>
              {hasDeal && (
                <span className="text-xs text-[#57534E] line-through">
                  {formatUsd(book.priceUsd)}
                </span>
              )}
            </div>
            <span className="text-xs text-[#57534E]">
              {outOfStock ? 'Out of stock' : book.isPublicDomain ? 'Public domain' : book.format}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onRead(book)}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-2.5 text-xs font-medium text-[#1C1917] whitespace-nowrap transition-colors hover:border-[#1F4A3E] hover:text-[#1F4A3E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E]"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>{progress ? 'Resume' : book.isPublicDomain ? 'Read' : 'Preview'}</span>
            </button>

            {book.hasAudiobook && (
              <button
                type="button"
                onClick={() => onListen(book)}
                title="Listen to audiobook"
                aria-label={`Listen to ${book.title}`}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#E5E0D8] bg-[#FAF8F4] text-[#1C1917] transition-colors hover:border-[#1F4A3E] hover:text-[#1F4A3E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E]"
              >
                <Headphones className="h-3.5 w-3.5" />
              </button>
            )}

            {book.hasFreeDownload && (
              <button
                type="button"
                onClick={() => onDownload(book)}
                title="Download free public-domain edition"
                aria-label={`Download free edition of ${book.title}`}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#E5E0D8] bg-[#FAF8F4] text-[#1C1917] transition-colors hover:border-[#1F4A3E] hover:text-[#1F4A3E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E]"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onAddToCart(book)}
              title={outOfStock ? 'Out of stock' : 'Add print edition to bag'}
              aria-label={`Add ${book.title} to bag`}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#1F4A3E] text-[#FAF8F4] transition-colors hover:bg-[#173A30] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E] focus-visible:ring-offset-1"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
});
