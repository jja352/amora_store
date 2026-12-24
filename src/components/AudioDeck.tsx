import {useEffect, useRef, useState} from 'react';
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import type {AudioProgress, Book} from '../types';

interface AudioDeckProps {
  book: Book;
  initialChapter?: number;
  savedProgress?: AudioProgress;
  onSaveProgress: (progress: AudioProgress) => void;
  onClose: () => void;
}

const RATES = [0.75, 1, 1.25, 1.5, 1.75];

export function AudioDeck({
  book,
  initialChapter,
  savedProgress,
  onSaveProgress,
  onClose,
}: AudioDeckProps) {
  const [chapterIndex, setChapterIndex] = useState(
    Math.min(
      Math.max(0, initialChapter ?? savedProgress?.chapterIndex ?? 0),
      Math.max(0, book.chapters.length - 1),
    ),
  );
  const [rate, setRate] = useState(savedProgress?.rate ?? 1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [supported, setSupported] = useState(true);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const chapter = book.chapters[chapterIndex] || {
    title: 'Chapter 1',
    content: book.description,
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSupported(false);
      return;
    }
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    setChapterIndex(
      Math.min(
        Math.max(0, initialChapter ?? savedProgress?.chapterIndex ?? 0),
        Math.max(0, book.chapters.length - 1),
      ),
    );
    window.speechSynthesis?.cancel();
    setIsPlaying(false);
  }, [book.id, initialChapter, savedProgress?.chapterIndex, book.chapters.length]);

  useEffect(() => {
    onSaveProgress({
      bookId: book.id,
      chapterIndex,
      rate,
      lastListenedAt: new Date().toISOString(),
    });
  }, [book.id, chapterIndex, rate, onSaveProgress]);

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
  };

  const playChapter = (targetIdx = chapterIndex, targetRate = rate) => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    const targetChapter = book.chapters[targetIdx];
    if (!targetChapter) return;

    const utterance = new SpeechSynthesisUtterance(
      `${book.title}. ${targetChapter.title}. ${targetChapter.content}`,
    );
    utterance.rate = targetRate;
    utterance.onend = () => {
      if (targetIdx < book.chapters.length - 1) {
        const nextIdx = targetIdx + 1;
        setChapterIndex(nextIdx);
        playChapter(nextIdx, targetRate);
      } else {
        setIsPlaying(false);
      }
    };
    utterance.onerror = () => setIsPlaying(false);
    utteranceRef.current = utterance;
    setIsPlaying(true);
    window.speechSynthesis.speak(utterance);
  };

  const togglePlay = () => {
    if (!supported) return;
    if (isPlaying) {
      stopSpeech();
    } else {
      playChapter(chapterIndex, rate);
    }
  };

  const jumpChapter = (delta: number) => {
    const next = Math.max(0, Math.min(book.chapters.length - 1, chapterIndex + delta));
    setChapterIndex(next);
    if (isPlaying) {
      playChapter(next, rate);
    }
  };

  const cycleRate = () => {
    const currentIdx = RATES.indexOf(rate);
    const nextRate = RATES[(currentIdx + 1) % RATES.length];
    setRate(nextRate);
    if (isPlaying) {
      playChapter(chapterIndex, nextRate);
    }
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E0D8] bg-[#1C1917] text-[#FAF8F4] shadow-2xl"
      role="region"
      aria-label="Audiobook Player"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#1F4A3E] text-[#FAF8F4]">
            <Volume2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-serif text-sm font-medium">{book.title}</p>
            <p className="truncate text-xs text-[#C7C0B6]">
              {supported ? chapter.title : 'Audio narration unavailable in this browser'}
              {book.audioDuration ? ` · ${book.audioDuration}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => jumpChapter(-1)}
            disabled={chapterIndex === 0}
            aria-label="Previous chapter"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#3E3934] text-[#FAF8F4] disabled:opacity-35"
          >
            <SkipBack className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            disabled={!supported}
            aria-label={isPlaying ? 'Pause narration' : 'Play narration'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-[#FAF8F4] text-[#1C1917] transition-colors hover:bg-[#E7E1D7] disabled:opacity-40"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={() => jumpChapter(1)}
            disabled={chapterIndex >= book.chapters.length - 1}
            aria-label="Next chapter"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#3E3934] text-[#FAF8F4] disabled:opacity-35"
          >
            <SkipForward className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={cycleRate}
            aria-label="Change playback speed"
            className="inline-flex h-9 min-w-[52px] items-center justify-center rounded-md border border-[#3E3934] px-2 text-xs font-medium tabular-nums text-[#FAF8F4] hover:border-[#FAF8F4]/50"
          >
            {rate}x
          </button>

          <span className="hidden text-xs tabular-nums text-[#C7C0B6] sm:inline">
            Ch {chapterIndex + 1}/{book.chapters.length}
          </span>

          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onClose();
            }}
            aria-label="Close audiobook player"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#C7C0B6] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
