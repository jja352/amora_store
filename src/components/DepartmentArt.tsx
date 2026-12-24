import {useState} from 'react';
import {LIFESTYLE_MEDIA} from '../data/lifestyleData';
import type {CoffeeVisualMotif, FlowerVisualMotif} from '../types';

function resolveWebpForJpg(src: string): string | null {
  for (const asset of Object.values(LIFESTYLE_MEDIA)) {
    if (asset.jpg === src) return asset.webp;
  }
  return null;
}

interface ProductPhotoOrArtProps {
  image?: string;
  alt: string;
  title: string;
  subtitle: string;
  bgColor: string;
  accentColor: string;
  motif: FlowerVisualMotif | CoffeeVisualMotif | 'paired';
  aspectClass?: string;
}

function MotifIllustration({
  motif,
  color,
}: {
  motif: FlowerVisualMotif | CoffeeVisualMotif | 'paired';
  color: string;
}) {
  if (motif === 'latte' || motif === 'mocha' || motif === 'matcha') {
    return (
      <svg viewBox="0 0 120 120" className="h-20 w-20 opacity-80" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M28 52h52v18c0 16-12 28-26 28s-26-12-26-28V52Z" />
        <path d="M80 58h10a9 9 0 0 1 0 18h-11" />
        <path d="M18 98h72" />
        <path d="M44 40c0-6 4-6 4-12" />
        <path d="M56 38c0-6 4-6 4-12" />
        <path d="M68 40c0-6 4-6 4-12" />
      </svg>
    );
  }
  if (motif === 'espresso') {
    return (
      <svg viewBox="0 0 120 120" className="h-20 w-20 opacity-80" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M36 58h36v14c0 12-8 20-18 20s-18-8-18-20V58Z" />
        <path d="M72 62h8a7 7 0 0 1 0 14h-9" />
        <path d="M26 94h56" />
        <ellipse cx="54" cy="58" rx="18" ry="4" />
        <path d="M48 44c0-5 4-5 4-10" />
        <path d="M60 44c0-5 4-5 4-10" />
      </svg>
    );
  }
  if (motif === 'iced') {
    return (
      <svg viewBox="0 0 120 120" className="h-20 w-20 opacity-80" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M38 30h44l-7 66H45L38 30Z" />
        <path d="M64 16l-6 44" />
        <rect x="47" y="46" width="12" height="12" rx="2" />
        <rect x="61" y="54" width="12" height="12" rx="2" />
        <path d="M41 44h38" strokeDasharray="3 3" />
      </svg>
    );
  }
  if (motif === 'beans') {
    return (
      <svg viewBox="0 0 120 120" className="h-20 w-20 opacity-80" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M36 30h48l6 66H30l6-66Z" />
        <path d="M42 30l4-10h28l4 10" />
        <circle cx="60" cy="64" r="14" />
        <path d="M55 52c4 8 6 16 10 24" />
      </svg>
    );
  }
  if (motif === 'accessory') {
    return (
      <svg viewBox="0 0 120 120" className="h-20 w-20 opacity-80" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M30 48h46v22c0 14-10 24-23 24S30 84 30 70V48Z" />
        <path d="M76 54h10a8 8 0 0 1 0 16H76" />
        <path d="M22 96h64" />
        <path d="M90 24v64" />
        <ellipse cx="90" cy="22" rx="6" ry="8" />
      </svg>
    );
  }
  if (motif === 'box' || motif === 'paired') {
    return (
      <svg viewBox="0 0 120 120" className="h-20 w-20 opacity-80" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="26" y="48" width="68" height="46" rx="2" />
        <rect x="22" y="36" width="76" height="12" rx="2" />
        <path d="M60 36v58" />
        <path d="M60 36c-8-14-24-12-20 0 4 0 14 0 20 0Z" />
        <path d="M60 36c8-14 24-12 20 0-4 0-14 0-20 0Z" />
      </svg>
    );
  }
  if (motif === 'sunflowers') {
    return (
      <svg viewBox="0 0 120 120" className="h-20 w-20 opacity-80" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="60" cy="46" r="11" />
        <path d="M60 20v12M60 60v12M34 46h12M74 46h12M42 28l8 8M70 56l8 8M78 28l-8 8M50 56l-8 8" />
        <path d="M60 58v42" />
        <path d="M60 80c-12-4-16-14-16-14s10 0 16 14Z" />
        <path d="M60 86c12-4 16-14 16-14s-10 0-16 14Z" />
      </svg>
    );
  }
  if (motif === 'tulips' || motif === 'peonies' || motif === 'lilies' || motif === 'orchids') {
    return (
      <svg viewBox="0 0 120 120" className="h-20 w-20 opacity-80" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M60 58V98" />
        <path d="M60 58c-14 0-22-12-18-30 8 4 14 10 18 18 4-8 10-14 18-18 4 18-4 30-18 30Z" />
        <path d="M60 82c-12-2-20-12-22-22 10 2 18 8 22 22Z" />
        <path d="M60 88c12-2 20-12 22-22-10 2-18 8-22 22Z" />
      </svg>
    );
  }
  if (motif === 'dried' || motif === 'lavender') {
    return (
      <svg viewBox="0 0 120 120" className="h-20 w-20 opacity-80" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M60 22v78" />
        <path d="M60 32l-10-8M60 32l10-8M60 46l-12-9M60 46l12-9M60 60l-12-9M60 60l12-9M60 74l-10-8M60 74l10-8" />
        <path d="M44 98h32" />
      </svg>
    );
  }
  // roses / mixed default botanical stem
  return (
    <svg viewBox="0 0 120 120" className="h-20 w-20 opacity-80" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="60" cy="42" r="14" />
      <path d="M52 42c0-6 10-8 12-1 2 6-6 10-10 6" />
      <path d="M46 38c-6 10 0 22 14 22s20-12 14-22" />
      <path d="M60 60v38" />
      <path d="M60 76c-12-2-18-10-18-10s10 0 18 10Z" />
      <path d="M60 84c12-2 18-10 18-10s-10 0-18 10Z" />
    </svg>
  );
}

export function ProductPhotoOrArt({
  image,
  alt,
  title,
  subtitle,
  bgColor,
  accentColor,
  motif,
  aspectClass = 'aspect-[4/3]',
}: ProductPhotoOrArtProps) {
  const [imgError, setImgError] = useState(false);
  const webp = image ? resolveWebpForJpg(image) : null;

  if (image && !imgError) {
    return (
      <div className={`relative w-full overflow-hidden ${aspectClass}`} style={{backgroundColor: bgColor}}>
        <picture>
          {webp && <source srcSet={webp} type="image/webp" />}
          <img
            src={image}
            alt={alt}
            width={960}
            height={720}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </picture>
      </div>
    );
  }

  return (
    <div
      className={`relative flex w-full flex-col items-center justify-center overflow-hidden p-6 text-center ${aspectClass}`}
      style={{backgroundColor: bgColor}}
    >
      <div
        className="pointer-events-none absolute inset-3 border opacity-25"
        style={{borderColor: accentColor}}
      />
      <MotifIllustration motif={motif} color={accentColor} />
      <p
        className="mt-2 max-w-[85%] font-serif text-base font-medium leading-snug line-clamp-1"
        style={{color: '#1C1917'}}
      >
        {title}
      </p>
      <p className="mt-0.5 text-[11px] font-medium tracking-wide" style={{color: accentColor}}>
        {subtitle}
      </p>
    </div>
  );
}
