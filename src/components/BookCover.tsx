import {memo, useState} from 'react';
import {BookOpen} from 'lucide-react';
import type {Book} from '../types';
import {toWebpUrl} from '../utils/storage';

interface BookCoverProps {
  book: Book;
  className?: string;
  priority?: boolean;
}

export const BookCover = memo(function BookCover({
  book,
  className = '',
  priority = false,
}: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (book.coverImage && !imgFailed) {
    const webpSrc = toWebpUrl(book.coverImage);
    return (
      <div className={`relative overflow-hidden bg-[#ECE7DE] aspect-[3/4] ${className}`}>
        <picture>
          {webpSrc && <source srcSet={webpSrc} type="image/webp" />}
          <img
            src={book.coverImage}
            alt={`Cover of ${book.title} by ${book.author}`}
            width={640}
            height={853}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            fetchPriority={priority ? 'high' : 'auto'}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </picture>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-4 pt-10">
          <p className="text-[11px] tracking-wide text-white/85 truncate">{book.language}</p>
          <p className="font-serif text-base font-medium leading-snug text-white line-clamp-2">
            {book.title}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative flex aspect-[3/4] flex-col justify-between overflow-hidden p-5 ${className}`}
      style={{
        backgroundColor: book.coverTone || '#1F4A3E',
        color: book.coverInk || '#FAF8F4',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/25 via-black/10 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 border opacity-35"
        style={{borderColor: book.coverAccent || '#C59A5A'}}
      />

      <div className="relative z-10 flex items-center justify-between text-[11px] tracking-wide opacity-80">
        <span className="truncate">{book.language}</span>
        <span className="shrink-0">{book.genre}</span>
      </div>

      <div className="relative z-10 my-auto py-4 text-center">
        <BookOpen
          aria-hidden="true"
          className="mx-auto mb-3 h-4 w-4 opacity-50"
          style={{color: book.coverAccent || '#C59A5A'}}
        />
        <p className="font-serif text-xl font-medium leading-tight tracking-tight line-clamp-3">
          {book.title}
        </p>
        <div
          aria-hidden="true"
          className="mx-auto my-3 h-px w-10 opacity-60"
          style={{backgroundColor: book.coverAccent || '#C59A5A'}}
        />
        <p className="text-xs opacity-85 line-clamp-1">{book.author}</p>
      </div>

      <div className="relative z-10 flex items-center justify-between text-[10px] opacity-65">
        <span>Amorahaven</span>
        <span className="tabular-nums">{book.year}</span>
      </div>
    </div>
  );
});
