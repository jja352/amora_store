import {useEffect, useMemo} from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  Headphones,
  X,
} from 'lucide-react';
import type {Book, ReadingProgress} from '../types';

interface ReadingRoomProps {
  book: Book;
  progress: ReadingProgress;
  onUpdateProgress: (next: ReadingProgress) => void;
  onClose: () => void;
  onDownload: (book: Book) => void;
  onListen: (book: Book, chapterIndex: number) => void;
}

const FONT_SIZE_CLASS: Record<ReadingProgress['fontSize'], string> = {
  sm: 'text-[15px] leading-[1.8]',
  md: 'text-[17px] leading-[1.85]',
  lg: 'text-[20px] leading-[1.85]',
};

const TONE_CLASS: Record<ReadingProgress['paperTone'], {bg: string; surface: string; ink: string; border: string; muted: string}> = {
  paper: {
    bg: 'bg-[#FAF8F4]',
    surface: 'bg-white',
    ink: 'text-[#1C1917]',
    border: 'border-[#E5E0D8]',
    muted: 'text-[#57534E]',
  },
  sepia: {
    bg: 'bg-[#F4ECD8]',
    surface: 'bg-[#EFE4CA]',
    ink: 'text-[#3A2E20]',
    border: 'border-[#DECFA9]',
    muted: 'text-[#6B5A44]',
  },
  charcoal: {
    bg: 'bg-[#1B1A18]',
    surface: 'bg-[#252320]',
    ink: 'text-[#EAE5DC]',
    border: 'border-[#38342E]',
    muted: 'text-[#A8A095]',
  },
};

export function ReadingRoom({
  book,
  progress,
  onUpdateProgress,
  onClose,
  onDownload,
  onListen,
}: ReadingRoomProps) {
  const totalChapters = Math.max(1, book.chapters.length);
  const safeChapterIdx = Math.min(progress.currentChapter, totalChapters - 1);
  const chapter = book.chapters[safeChapterIdx] || {
    title: 'Chapter 1',
    content: book.description,
  };

  // Virtual pagination mapped cleanly to the book's chapters for natural resume tracking
  const pagesPerChapter = Math.max(1, Math.round(book.pages / totalChapters));
  const chapterStartPage = safeChapterIdx * pagesPerChapter + 1;
  const pageInChapter = Math.max(
    1,
    Math.min(pagesPerChapter, progress.currentPage - chapterStartPage + 1),
  );

  const paragraphs = useMemo(
    () => chapter.content.split(/\n\s*\n/).filter(Boolean),
    [chapter.content],
  );

  const tone = TONE_CLASS[progress.paperTone] || TONE_CLASS.paper;
  const isBookmarked = progress.bookmarks.includes(progress.currentPage);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const setChapter = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(totalChapters - 1, nextIdx));
    const nextPage = clamped * pagesPerChapter + 1;
    const pct = Math.min(100, Math.round((nextPage / Math.max(1, book.pages)) * 100));
    onUpdateProgress({
      ...progress,
      currentChapter: clamped,
      currentPage: nextPage,
      totalPages: book.pages,
      percent: pct,
      lastReadAt: new Date().toISOString(),
    });
  };

  const setPage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(book.pages, nextPage));
    const derivedChapter = Math.min(
      totalChapters - 1,
      Math.floor((clamped - 1) / pagesPerChapter),
    );
    const pct = Math.min(100, Math.round((clamped / Math.max(1, book.pages)) * 100));
    onUpdateProgress({
      ...progress,
      currentChapter: derivedChapter,
      currentPage: clamped,
      totalPages: book.pages,
      percent: pct,
      lastReadAt: new Date().toISOString(),
    });
  };

  const toggleBookmark = () => {
    const exists = progress.bookmarks.includes(progress.currentPage);
    const nextBookmarks = exists
      ? progress.bookmarks.filter((p) => p !== progress.currentPage)
      : [...progress.bookmarks, progress.currentPage].sort((a, b) => a - b);
    onUpdateProgress({
      ...progress,
      bookmarks: nextBookmarks,
      lastReadAt: new Date().toISOString(),
    });
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col ${tone.bg} ${tone.ink}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Reading ${book.title}`}
    >
      {/* Top reader toolbar */}
      <div className={`flex flex-wrap items-center justify-between gap-3 border-b ${tone.border} px-4 py-3 sm:px-6`}>
        <div className="min-w-0">
          <p className={`text-xs ${tone.muted} truncate`}>
            {book.author} · {book.language} · Auto-saved on page {progress.currentPage}
          </p>
          <h2 className="font-serif text-lg font-medium truncate">{book.title}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Paper tone selector */}
          <div className={`inline-flex items-center rounded-md border ${tone.border} p-0.5 text-xs`}>
            {(['paper', 'sepia', 'charcoal'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdateProgress({...progress, paperTone: mode})}
                className={`rounded px-2.5 py-1 capitalize transition-colors ${
                  progress.paperTone === mode
                    ? 'bg-[#1F4A3E] text-[#FAF8F4]'
                    : `${tone.muted} hover:opacity-80`
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          {/* Font size selector */}
          <div className={`inline-flex items-center rounded-md border ${tone.border} p-0.5 text-xs`}>
            {(['sm', 'md', 'lg'] as const).map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => onUpdateProgress({...progress, fontSize: size})}
                className={`rounded px-2 py-1 uppercase transition-colors ${
                  progress.fontSize === size
                    ? 'bg-[#1F4A3E] text-[#FAF8F4]'
                    : `${tone.muted} hover:opacity-80`
                }`}
              >
                {size === 'sm' ? 'A-' : size === 'md' ? 'A' : 'A+'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleBookmark}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark this page'}
            className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors ${
              isBookmarked
                ? 'border-[#9A6B2F] bg-[#9A6B2F]/15 text-[#9A6B2F]'
                : `${tone.border} ${tone.ink}`
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
            <span className="hidden sm:inline">{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
          </button>

          {book.hasAudiobook && (
            <button
              type="button"
              onClick={() => onListen(book, safeChapterIdx)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border ${tone.border} px-3 text-xs font-medium`}
            >
              <Headphones className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Listen</span>
            </button>
          )}

          {book.hasFreeDownload && (
            <button
              type="button"
              onClick={() => onDownload(book)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border ${tone.border} px-3 text-xs font-medium`}
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Download</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Reading Room"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-md border ${tone.border}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main reading canvas */}
      <div className="flex flex-1 overflow-hidden">
        {/* Chapter sidebar (desktop) */}
        <aside className={`hidden w-64 shrink-0 overflow-y-auto border-r ${tone.border} p-5 lg:block`}>
          <p className={`mb-3 text-xs font-medium ${tone.muted}`}>Contents</p>
          <ul className="space-y-1">
            {book.chapters.map((ch, idx) => (
              <li key={ch.title || idx}>
                <button
                  type="button"
                  onClick={() => setChapter(idx)}
                  className={`w-full rounded-md px-3 py-2 text-left text-sm transition-colors ${
                    idx === safeChapterIdx
                      ? 'bg-[#1F4A3E] text-[#FAF8F4]'
                      : `${tone.muted} hover:opacity-100`
                  }`}
                >
                  {ch.title}
                </button>
              </li>
            ))}
          </ul>

          {progress.bookmarks.length > 0 && (
            <div className={`mt-8 border-t ${tone.border} pt-5`}>
              <p className={`mb-2 text-xs font-medium ${tone.muted}`}>Saved Bookmarks</p>
              <div className="flex flex-wrap gap-1.5">
                {progress.bookmarks.map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setPage(page)}
                    className={`rounded border ${tone.border} px-2 py-1 text-xs tabular-nums transition-colors hover:border-[#1F4A3E]`}
                  >
                    p. {page}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Scrollable prose area */}
        <div className="flex-1 overflow-y-auto px-5 py-10 sm:px-10 sm:py-14">
          <div className="mx-auto max-w-[65ch]">
            <p className={`mb-2 text-xs ${tone.muted}`}>
              Section {safeChapterIdx + 1} of {totalChapters} · Page {pageInChapter} in chapter
            </p>
            <h3 className="mb-8 font-serif text-3xl font-medium leading-tight">
              {chapter.title}
            </h3>

            <div className={`space-y-6 font-serif ${FONT_SIZE_CLASS[progress.fontSize]}`}>
              {paragraphs.map((para, i) => (
                <p key={i} className="whitespace-pre-line">
                  {para}
                </p>
              ))}
            </div>

            {/* Chapter footer note */}
            <div className={`mt-12 border-t ${tone.border} pt-6 flex items-center justify-between gap-4`}>
              <button
                type="button"
                disabled={safeChapterIdx === 0}
                onClick={() => setChapter(safeChapterIdx - 1)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-md border ${tone.border} px-4 text-sm font-medium disabled:opacity-40`}
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous Chapter</span>
              </button>
              <button
                type="button"
                disabled={safeChapterIdx >= totalChapters - 1}
                onClick={() => setChapter(safeChapterIdx + 1)}
                className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[#1F4A3E] px-4 text-sm font-medium text-[#FAF8F4] disabled:opacity-40"
              >
                <span>Next Chapter</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom page-save scrubber */}
      <div className={`border-t ${tone.border} ${tone.surface} px-4 py-3 sm:px-6`}>
        <div className="mx-auto flex max-w-4xl items-center gap-4">
          <span className={`text-xs tabular-nums whitespace-nowrap ${tone.muted}`}>
            Page {progress.currentPage} / {book.pages}
          </span>
          <input
            type="range"
            min={1}
            max={book.pages}
            value={progress.currentPage}
            onChange={(e) => setPage(Number(e.target.value))}
            aria-label="Jump to saved page"
            className="h-1.5 flex-1 accent-[#1F4A3E]"
          />
          <span className={`text-xs tabular-nums whitespace-nowrap font-medium ${tone.muted}`}>
            {progress.percent}% saved
          </span>
        </div>
      </div>
    </div>
  );
}
