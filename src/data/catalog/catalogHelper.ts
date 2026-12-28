import type {Book} from '../../types';

export interface CompactBookEntry {
  title: string;
  author: string;
  language: string;
  originalLanguage?: string;
  translationAvailable?: string;
  tradition: string;
  genre: string;
  description: string;
  fullDescription?: string;
  priceUsd: number;
  dealPriceUsd?: number;
  year?: number;
  pages?: number;
  publisher?: string;
  format?: 'Paperback' | 'Hardcover' | 'Ebook' | string;
  isPublicDomain?: boolean;
  hasAudiobook?: boolean;
  featured?: boolean;
  bestseller?: boolean;
}

const TRADITION_PALETTES: Record<string, {tone: string; ink: string; accent: string}[]> = {
  'Pakistani & Urdu': [
    {tone: '#1F4A3E', ink: '#FAF8F4', accent: '#D8B678'},
    {tone: '#5C3A2E', ink: '#FAF8F4', accent: '#E2C391'},
    {tone: '#2A403D', ink: '#FAF8F4', accent: '#C8A568'},
    {tone: '#4A3440', ink: '#FAF8F4', accent: '#DFBE8C'},
    {tone: '#3B4D3E', ink: '#FAF8F4', accent: '#D4B483'},
  ],
  Russian: [
    {tone: '#2E333B', ink: '#F5F2EB', accent: '#C59A5A'},
    {tone: '#472B2E', ink: '#FAF8F4', accent: '#DFC191'},
    {tone: '#263845', ink: '#F5F2EB', accent: '#C9B18A'},
  ],
  French: [
    {tone: '#2B3A42', ink: '#FAF8F4', accent: '#D9BD8B'},
    {tone: '#4A433D', ink: '#FAF8F4', accent: '#D4B483'},
    {tone: '#E7E2D8', ink: '#1F3A31', accent: '#8E632B'},
  ],
  British: [
    {tone: '#1E3C35', ink: '#FAF8F4', accent: '#C59A5A'},
    {tone: '#3D352E', ink: '#FAF8F4', accent: '#DFC191'},
    {tone: '#2F3D4B', ink: '#F5F2EB', accent: '#D1B380'},
  ],
  American: [
    {tone: '#383C42', ink: '#FAF8F4', accent: '#D4B483'},
    {tone: '#4F3D31', ink: '#FAF8F4', accent: '#E2C391'},
    {tone: '#DDD6CA', ink: '#1C1917', accent: '#1F4A3E'},
  ],
  German: [
    {tone: '#2C3136', ink: '#FAF8F4', accent: '#C9A96E'},
    {tone: '#3E463F', ink: '#FAF8F4', accent: '#D9BE8C'},
  ],
  Japanese: [
    {tone: '#E6E1D6', ink: '#1C1917', accent: '#1F4A3E'},
    {tone: '#344149', ink: '#FAF8F4', accent: '#D8BE8E'},
    {tone: '#554A41', ink: '#FAF8F4', accent: '#E0C89B'},
  ],
  'Islamic & Spiritual': [
    {tone: '#1C3F36', ink: '#FAF8F4', accent: '#D7B575'},
    {tone: '#27433E', ink: '#FAF8F4', accent: '#DFC191'},
    {tone: '#4B3B2B', ink: '#FAF8F4', accent: '#E2C692'},
  ],
  'Philosophy & Psychology': [
    {tone: '#2E343B', ink: '#FAF8F4', accent: '#C5A060'},
    {tone: '#DFD9CE', ink: '#1C1917', accent: '#1F4A3E'},
    {tone: '#3B4249', ink: '#FAF8F4', accent: '#D2B581'},
  ],
  'Self-Development': [
    {tone: '#2B4C43', ink: '#FAF8F4', accent: '#DFC191'},
    {tone: '#ECE7DC', ink: '#1C1917', accent: '#1F4A3E'},
  ],
  International: [
    {tone: '#3B5249', ink: '#FAF8F4', accent: '#E0C08E'},
    {tone: '#5A3E36', ink: '#FAF8F4', accent: '#DEC190'},
    {tone: '#33404B', ink: '#F5F2EB', accent: '#C9AD79'},
  ],
};

function hashIndex(input: string, modulo: number): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash % modulo;
}

export function slugifyId(title: string, author: string): string {
  const base = `${title}-${author}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return `bk-${base}`;
}

export function buildBookFromEntry(entry: CompactBookEntry): Book {
  const paletteGroup =
    TRADITION_PALETTES[entry.tradition] || TRADITION_PALETTES.International;
  const palette = paletteGroup[hashIndex(`${entry.title}|${entry.author}`, paletteGroup.length)];
  const publicDomain = Boolean(entry.isPublicDomain);

  return {
    id: slugifyId(entry.title, entry.author),
    title: entry.title,
    author: entry.author,
    language: entry.language,
    originalLanguage: entry.originalLanguage || entry.language,
    translationAvailable: entry.translationAvailable,
    tradition: entry.tradition,
    genre: entry.genre,
    description: entry.description,
    fullDescription:
      entry.fullDescription ||
      `${entry.description} Available through Amorahaven in ${entry.format || 'Paperback'} edition${
        entry.translationAvailable ? `, with ${entry.translationAvailable} options` : ''
      }.`,
    priceUsd: entry.priceUsd,
    dealPriceUsd: entry.dealPriceUsd,
    hasFreeDownload: publicDomain,
    hasAudiobook: Boolean(entry.hasAudiobook && publicDomain),
    isPublicDomain: publicDomain,
    audioDuration: entry.hasAudiobook && publicDomain ? 'Classic Audio Guide' : undefined,
    coverTone: palette.tone,
    coverInk: palette.ink,
    coverAccent: palette.accent,
    stock: 15 + hashIndex(entry.title, 35),
    pages: entry.pages || 240 + hashIndex(entry.title + entry.author, 220),
    year: entry.year,
    publisher: entry.publisher,
    format: entry.format || 'Paperback',
    featured: Boolean(entry.featured),
    bestseller: Boolean(entry.bestseller),
    chapters: [
      {
        title: publicDomain ? 'Edition Note & Opening Overview' : 'Editorial Overview & Reading Guide',
        content: [
          `${entry.title} by ${entry.author} (${entry.genre} · ${entry.language}${entry.year ? ` · ${entry.year}` : ''}).`,
          entry.description,
          publicDomain
            ? 'This work is in the public domain in many jurisdictions. Amorahaven provides this clean digital edition note alongside print ordering options—download the reference guide or order a bound copy for your library.'
            : 'To respect author copyright, full text files are not distributed for free download for this contemporary edition. Order the print edition through Amorahaven or bookmark this title while exploring our catalog.',
        ].join('\n\n'),
      },
    ],
  };
}
