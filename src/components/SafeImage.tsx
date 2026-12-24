import { useState } from 'react';
import { Shirt } from 'lucide-react';

export type ImageVariant = 'hero' | 'card' | 'thumb' | 'detail';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
  variant?: ImageVariant;
  sizes?: string;
}

const LOCAL_HERO_ASSET = 'hero_sand_collection_1797965920786';

const LOCAL_PRODUCT_ASSETS = new Set([
  'product_autumn_coat_1797965922972',
  'product_heavy_tshirt_1797965921945',
  'product_linen_shirt_1797965921441',
  'product_merino_knitwear_1797965922563',
  'product_tailored_trousers_1797965923376',
  'winter_cashmere_coat_1797967082445',
  'winter_flannel_overshirt_1797967083564',
  'winter_puffer_jacket_1797967081465',
  'winter_wool_cardigan_1797967083830',
]);

const DEFAULT_SIZES: Record<ImageVariant, string> = {
  hero: '100vw',
  card: '(max-width: 640px) 48vw, (max-width: 1024px) 32vw, 24vw',
  thumb: '(max-width: 640px) 76px, 92px',
  detail: '(max-width: 1024px) 100vw, 55vw',
};

function getWebpSrcSet(src: string, variant: ImageVariant): string | null {
  const match = src.match(/^\/src\/assets\/images\/([a-z0-9_]+)\.jpg$/i);
  if (!match) return null;
  const base = match[1];
  const prefix = `/src/assets/images/${base}`;

  if (base === LOCAL_HERO_ASSET) {
    if (variant === 'thumb') {
      return `${prefix}-240w.webp 240w, ${prefix}-768w.webp 768w`;
    }
    return `${prefix}-768w.webp 768w, ${prefix}-1376w.webp 1376w`;
  }

  if (!LOCAL_PRODUCT_ASSETS.has(base)) {
    return null;
  }

  if (variant === 'thumb') {
    return `${prefix}-240w.webp 240w, ${prefix}-480w.webp 480w`;
  }
  if (variant === 'detail') {
    return `${prefix}-480w.webp 480w, ${prefix}-896w.webp 896w`;
  }
  return `${prefix}-240w.webp 240w, ${prefix}-480w.webp 480w, ${prefix}-896w.webp 896w`;
}

export function SafeImage({
  src,
  alt,
  className = '',
  loading = 'eager',
  fetchPriority,
  variant = 'card',
  sizes,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F7F5F2] via-[#EFECE6] to-[#E5DED4] text-[#8C7A6B] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Shirt className="w-8 h-8 stroke-[1.2] mb-2 opacity-70" />
        <span className="font-display text-xs tracking-[0.2em] text-[#5A5550]">SAND</span>
      </div>
    );
  }

  const webpSrcSet = getWebpSrcSet(src, variant);
  const resolvedSizes = sizes ?? DEFAULT_SIZES[variant];

  const imgElement = (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );

  if (!webpSrcSet) {
    return imgElement;
  }

  return (
    <picture className="contents">
      <source type="image/webp" srcSet={webpSrcSet} sizes={resolvedSizes} />
      {imgElement}
    </picture>
  );
}
