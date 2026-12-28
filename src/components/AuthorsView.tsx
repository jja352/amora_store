import {useMemo, useState} from 'react';
import {ArrowLeft, Search} from 'lucide-react';
import type {Book, ReadingProgress} from '../types';
import {BookCard} from './BookCard';

interface AuthorsViewProps {
  books: Book[];
  selectedAuthor: string | null;
  onSelectAuthor: (author: string | null) => void;
  readingMap: Record<string, ReadingProgress>;
  wishlistIds: Set<string>;
  onToggleWishlist: (bookId: string) => void;
  onSelectBook: (book: Book) => void;
  onRead: (book: Book) => void;
  onListen: (book: Book) => void;
  onDownload: (book: Book) => void;
  onAddToCart: (book: Book) => void;
}

interface AuthorSummary {
  name: string;
  count: number;
  tradition: string;
  languages: string[];
  genres: string[];
}

export function AuthorsView({
  books,
  selectedAuthor,
  onSelectAuthor,
  readingMap,
  wishlistIds,
  onToggleWishlist,
  onSelectBook,
  onRead,
  onListen,
  onDownload,
  onAddToCart,
}: AuthorsViewProps) {
  const [query, setQuery] = useState('');
  const [traditionFilter, setTraditionFilter] = useState('All');

  const authors = useMemo<AuthorSummary[]>(() => {
    const map = new Map<
      string,
      {count: number; tradition: string; languages: Set<string>; genres: Set<string>}
    >();
    for (const book of books) {
      const existing = map.get(book.author);
      if (existing) {
        existing.count += 1;
        existing.languages.add(book.language);
        existing.genres.add(book.genre);
      } else {
        map.set(book.author, {
          count: 1,
          tradition: book.tradition || 'International',
          languages: new Set([book.language]),
          genres: new Set([book.genre]),
        });
      }
    }
    return Array.from(map.entries())
      .map(([name, info]) => ({
        name,
        count: info.count,
        tradition: info.tradition,
        languages: Array.from(info.languages),
        genres: Array.from(info.genres),
      }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [books]);

  const traditions = useMemo(
    () => ['All', ...Array.from(new Set(authors.map((a) => a.tradition))).sort()],
    [authors],
  );

  if (selectedAuthor) {
    const authorBooks = books.filter((b) => b.author === selectedAuthor);
    const meta = authors.find((a) => a.name === selectedAuthor);

    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onSelectAuthor(null)}
          className="mb-6 inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E0D8] bg-white px-4 text-sm font-medium text-[#1C1917] transition-colors hover:border-[#1F4A3E] hover:text-[#1F4A3E]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Authors</span>
        </button>

        <div className="border-b border-[#E5E0D8] pb-6">
          <p className="text-xs font-medium text-[#1F4A3E]">
            {meta?.tradition || 'World Literature'}
            {meta?.languages.length ? ` · ${meta.languages.join(', ')}` : ''}
          </p>
          <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight text-[#1C1917]">
            {selectedAuthor}
          </h1>
          <p className="mt-2 text-sm text-[#57534E]">
            {authorBooks.length} {authorBooks.length === 1 ? 'title' : 'titles'} available in the Amorahaven catalog
            {meta?.genres.length ? ` · ${meta.genres.slice(0, 4).join(', ')}` : ''}
          </p>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {authorBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              progress={readingMap[book.id]}
              wishlisted={wishlistIds.has(book.id)}
              onToggleWishlist={onToggleWishlist}
              onSelect={onSelectBook}
              onRead={onRead}
              onListen={onListen}
              onDownload={onDownload}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      </div>
    );
  }

  const filteredAuthors = authors.filter((author) => {
    if (traditionFilter !== 'All' && author.tradition !== traditionFilter) return false;
    if (query.trim() && !author.name.toLowerCase().includes(query.trim().toLowerCase())) {
      return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-[#1F4A3E]">World Literary Directory</p>
        <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight text-[#1C1917]">
          Authors Across Borders &amp; Eras
        </h1>
        <p className="mt-2 text-[15px] text-[#57534E]">
          Explore {authors.length} curated writers from Pakistani and Urdu literary traditions, Russian, French, British, American, German, Japanese, Islamic, and global classics.
        </p>
      </div>

      <div className="mt-8 space-y-4 border border-[#E5E0D8] bg-white p-4 sm:p-5">
        <div className="flex items-center rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 focus-within:border-[#1F4A3E]">
          <Search className="h-4 w-4 shrink-0 text-[#57534E]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search author name (e.g., Nimra Ahmed, Dostoevsky, Kafka, Murakami)..."
            aria-label="Search authors"
            className="h-10 w-full bg-transparent px-2.5 text-sm text-[#1C1917] placeholder:text-[#57534E] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-md bg-[#F2EFE9] p-1">
          {traditions.map((trad) => (
            <button
              key={trad}
              type="button"
              onClick={() => setTraditionFilter(trad)}
              className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                traditionFilter === trad
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {trad}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredAuthors.map((author) => (
          <button
            key={author.name}
            type="button"
            onClick={() => onSelectAuthor(author.name)}
            className="flex flex-col border border-[#E5E0D8] bg-white p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1F4A3E] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E]"
          >
            <p className="text-xs text-[#57534E]">{author.tradition}</p>
            <h2 className="mt-1 font-serif text-xl font-medium text-[#1C1917]">{author.name}</h2>
            <p className="mt-2 text-xs text-[#57534E] line-clamp-1">
              {author.genres.slice(0, 2).join(' · ')}
            </p>
            <p className="mt-auto pt-4 text-xs font-medium text-[#1F4A3E] tabular-nums">
              {author.count} {author.count === 1 ? 'book' : 'books'} in catalog
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
