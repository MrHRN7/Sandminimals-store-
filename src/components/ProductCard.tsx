import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, Heart } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { formatPrice } from '../lib/format.ts';
import { useStore } from '../store/useStore.ts';
import type { ProductDTO } from '../types/store.ts';
import { QuickViewModal } from './QuickViewModal.tsx';
import { SafeImage } from './SafeImage.tsx';

interface ProductCardProps {
  product: ProductDTO;
}

export function ProductCard({ product }: ProductCardProps) {
  const navigate = useStore((s) => s.navigate);
  const addToCart = useStore((s) => s.addToCart);
  const wishlistIds = useStore((s) => s.wishlistIds);
  const setWishlistIds = useStore((s) => s.setWishlistIds);
  const userProfile = useStore((s) => s.userProfile);
  const setAuthModalOpen = useStore((s) => s.setAuthModalOpen);
  const showToast = useStore((s) => s.showToast);

  const [hovered, setHovered] = useState(false);
  const [hoveredOnce, setHoveredOnce] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const isWished = wishlistIds.includes(product.id);

  const uniqueSizes = useMemo(() => {
    const order = ['S', 'M', 'L', 'XL', 'XXL'];
    const map = new Map<string, boolean>();
    for (const v of product.variants) {
      map.set(v.size, Boolean(map.get(v.size)) || v.stock > 0);
    }
    return order
      .filter((s) => map.has(s))
      .map((size) => ({ size, inStock: Boolean(map.get(size)) }));
  }, [product.variants]);

  const uniqueColors = useMemo(() => {
    const seen = new Set<string>();
    const list: { name: string; hex: string }[] = [];
    for (const v of product.variants) {
      if (!seen.has(v.colorName)) {
        seen.add(v.colorName);
        list.push({ name: v.colorName, hex: v.colorHex });
      }
    }
    return list;
  }, [product.variants]);

  const primaryImage = product.images[0] ?? '';
  const secondaryImage = product.images[1] ?? primaryImage;

  const handleQuickAdd = (e: React.MouseEvent, size: string) => {
    e.stopPropagation();
    const variant =
      product.variants.find((v) => v.size === size && v.stock > 0) ??
      product.variants.find((v) => v.size === size);
    if (!variant || variant.stock <= 0) {
      showToast('این سایز در حال حاضر ناموجود است.', 'info');
      return;
    }
    addToCart({
      variantId: variant.id,
      productId: product.id,
      slug: product.slug,
      titleFa: product.titleFa,
      titleEn: product.titleEn,
      colorName: variant.colorName,
      colorHex: variant.colorHex,
      size: variant.size,
      unitPrice: product.price,
      quantity: 1,
      maxStock: variant.stock,
      imageUrl: variant.imageUrl || primaryImage,
    });
  };

  const handleWishlist = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!userProfile) {
      setAuthModalOpen(true);
      showToast('برای ذخیره در لیست علاقه‌مندی‌ها وارد شوید.', 'info');
      return;
    }
    try {
      const res = await authFetch('/api/wishlist/toggle', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id }),
      });
      const data = (await res.json()) as { added?: boolean; wishlistIds?: number[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'خطا در به‌روزرسانی علاقه‌مندی‌ها');
      }
      if (data.wishlistIds) setWishlistIds(data.wishlistIds);
      showToast(
        data.added ? 'به لیست علاقه‌مندی‌ها اضافه شد.' : 'از لیست علاقه‌مندی‌ها حذف شد.',
        'success',
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطا در ارتباط با سرور';
      showToast(msg, 'error');
    }
  };

  return (
    <article
      className="group flex flex-col cursor-pointer select-none [contain:layout_style] transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.985]"
      onMouseEnter={() => {
        setHovered(true);
        if (!hoveredOnce) setHoveredOnce(true);
      }}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => {
        if (!hoveredOnce) setHoveredOnce(true);
      }}
      onClick={() => navigate({ page: 'product', slug: product.slug })}
    >
      {/* Image frame */}
      <div className="relative aspect-[3/4] w-full bg-[#ECE6DB] overflow-hidden mb-2.5 sm:mb-3.5">
        <SafeImage
          src={primaryImage}
          alt={`${product.titleFa} مردانه مینیمال سند مینیمالز`}
          variant="card"
          className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
        />
        {hoveredOnce && secondaryImage && secondaryImage !== primaryImage && (
          <SafeImage
            src={secondaryImage}
            alt={`${product.titleFa} نمای دوم`}
            variant="card"
            loading="eager"
            className={`absolute inset-0 w-full h-full object-cover object-top transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              hovered ? 'opacity-100 scale-[1.04]' : 'opacity-0 scale-100 pointer-events-none'
            }`}
          />
        )}

        {/* Maximum 1 subtle text marker */}
        {(() => {
          const discountPct =
            product.compareAtPrice && product.compareAtPrice > product.price
              ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
              : 0;
          if (product.totalStock === 0) {
            return (
              <span className="absolute top-3 right-3 text-[11px] font-medium text-[#4E5249] bg-[#FCFBF8]/95 border border-[#D7CEC0] px-2 py-0.5">
                ناموجود
              </span>
            );
          }
          if (discountPct > 0) {
            return (
              <span className="absolute top-3 right-3 text-[11px] font-medium text-[#FCFBF8] bg-[#2D4739]/95 px-2.5 py-0.5 tabular-nums">
                {discountPct.toLocaleString('fa-IR')}٪ تخفیف
              </span>
            );
          }
          if (product.isNew) {
            return (
              <span className="absolute top-3 right-3 text-[11px] font-medium text-[#765836] bg-[#FCFBF8]/95 border border-[#D7CEC0] px-2 py-0.5">
                جدید
              </span>
            );
          }
          return null;
        })()}

        {/* Wishlist & Quick View controls */}
        <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleWishlist}
            aria-label={isWished ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
            className="min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center bg-[#FCFBF8]/92 text-[#1C211D] hover:bg-[#FCFBF8] active:scale-90 transition-all duration-150"
          >
            <motion.span
              key={isWished ? 'wished' : 'unwished'}
              initial={{ scale: 0.72 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 520, damping: 20 }}
              className="flex items-center justify-center"
            >
              <Heart
                className={`w-4 h-4 stroke-[1.5] transition-colors ${
                  isWished ? 'fill-[#7F2D28] stroke-[#7F2D28]' : ''
                }`}
              />
            </motion.span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setQuickViewOpen(true);
            }}
            aria-label="مشاهده سریع محصول"
            className="hidden sm:flex min-w-[40px] min-h-[40px] items-center justify-center bg-[#FCFBF8]/92 text-[#1C211D] hover:bg-[#FCFBF8] active:scale-90 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-200"
          >
            <Eye className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>

        {/* Quick add size bar on hover */}
        {product.totalStock > 0 && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-0 bottom-0 bg-[#FCFBF8]/96 border-t border-[#D7CEC0] px-2.5 py-2.5 translate-y-full group-hover:translate-y-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hidden sm:block"
          >
            <div className="text-[11px] text-[#69675E] text-center mb-1.5">افزودن سریع سایز</div>
            <div className="flex items-center justify-center gap-1.5" dir="ltr">
              {uniqueSizes.map(({ size, inStock }) => (
                <button
                  key={size}
                  type="button"
                  disabled={!inStock}
                  onClick={(e) => handleQuickAdd(e, size)}
                  className={`min-w-[34px] h-8 text-xs font-medium transition-colors border ${
                    inStock
                      ? 'border-[#C5B9A7] text-[#1C211D] hover:bg-[#2D4739] hover:text-[#FCFBF8] hover:border-[#2D4739]'
                      : 'border-[#E6DFD3] text-[#9E998E] line-through cursor-not-allowed'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Metadata (Zero-pill discipline) */}
      <div className="flex-1 flex flex-col justify-between gap-1.5 px-0.5 sm:px-0">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs text-[#69675E]">
            <span>{product.categoryNameFa}</span>
            <div className="flex items-center gap-1" aria-label="رنگ‌های موجود">
              {uniqueColors.slice(0, 4).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="w-2.5 h-2.5 border border-[#1C211D]/15"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>
          <h3 className="text-sm font-medium text-[#1C211D] leading-6 group-hover:text-[#2D4739] group-hover:underline underline-offset-4 decoration-[#8B6A44]/60 transition-colors">
            {product.titleFa}
          </h3>
        </div>

        <div className="flex items-center gap-2 pt-0.5 tabular-nums">
          <span className="text-sm font-semibold text-[#1C211D]">{formatPrice(product.price)}</span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-xs text-[#8E8A7E] line-through">
              {product.compareAtPrice.toLocaleString('fa-IR')}
            </span>
          )}
        </div>
      </div>

      {quickViewOpen && (
        <QuickViewModal
          product={product}
          isOpen={quickViewOpen}
          onClose={() => setQuickViewOpen(false)}
        />
      )}
    </article>
  );
}
