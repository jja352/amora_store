import type {Book} from '../../types';
import {buildBookFromEntry} from './catalogHelper';
import {NONFICTION_AND_SACRED_ENTRIES} from './nonfictionAndSacred';
import {PAKISTANI_URDU_ENTRIES} from './pakistaniUrdu';
import {WORLD_CLASSICS_ENTRIES} from './worldClassics';

export const CATALOG_VERSION = 'v2-international-200plus';

export function buildExpandedCatalog(existingSeedBooks: Book[]): Book[] {
  const seen = new Set<string>();
  const result: Book[] = [];

  const pushUnique = (book: Book) => {
    const key = `${book.title.trim().toLowerCase()}|${book.author.trim().toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    result.push(book);
  };

  for (const base of existingSeedBooks) {
    pushUnique({
      ...base,
      originalLanguage: base.originalLanguage || base.language,
      isPublicDomain: base.isPublicDomain ?? base.hasFreeDownload,
    });
  }

  for (const entry of PAKISTANI_URDU_ENTRIES) {
    pushUnique(buildBookFromEntry(entry));
  }
  for (const entry of WORLD_CLASSICS_ENTRIES) {
    pushUnique(buildBookFromEntry(entry));
  }
  for (const entry of NONFICTION_AND_SACRED_ENTRIES) {
    pushUnique(buildBookFromEntry(entry));
  }

  return result;
}

export function mergeCatalogWithStored(stored: Book[], fullSeed: Book[]): Book[] {
  const byId = new Set(stored.map((b) => b.id));
  const byKey = new Set(
    stored.map((b) => `${b.title.trim().toLowerCase()}|${b.author.trim().toLowerCase()}`),
  );
  const additions: Book[] = [];
  for (const book of fullSeed) {
    const key = `${book.title.trim().toLowerCase()}|${book.author.trim().toLowerCase()}`;
    if (!byId.has(book.id) && !byKey.has(key)) {
      additions.push(book);
    }
  }
  return [...stored, ...additions];
}
