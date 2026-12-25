import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, X } from 'lucide-react';
import { formatPrice } from '../lib/format.ts';
import { useStore } from '../store/useStore.ts';
import type { ProductDTO } from '../types/store.ts';
import { SafeImage } from './SafeImage.tsx';

interface QuickViewModalProps {
  product: ProductDTO;
  isOpen: boolean;
  onClose: () => void;
}

export function QuickViewModal({ product, isOpen, onClose }: QuickViewModalProps) {
  const navigate = useStore((s) => s.navigate);
  const addToCart = useStore((s) => s.addToCart);
  const showToast = useStore((s) => s.showToast);

  const firstVariant =
    product.variants.find((v) => v.stock > 0) ?? product.variants[0] ?? null;

  const [selectedColor, setSelectedColor] = useState(firstVariant?.colorName ?? '');
  const [selectedSize, setSelectedSize] = useState(firstVariant?.size ?? '');
  const [activeImage, setActiveImage] = useState(
    firstVariant?.imageUrl || product.images[0] || '',
  );

  const colors = useMemo(() => {
    const map = new Map<string, { name: string; hex: string; imageUrl: string }>();
    for (const v of product.variants) {
      if (!map.has(v.colorName)) {
        map.set(v.colorName, { name: v.colorName, hex: v.colorHex, imageUrl: v.imageUrl });
      }
    }
    return Array.from(map.values());
  }, [product.variants]);

  const sizesForColor = useMemo(() => {
    const order = ['S', 'M', 'L', 'XL', 'XXL'];
    return product.variants
      .filter((v) => v.colorName === selectedColor)
      .sort((a, b) => order.indexOf(a.size) - order.indexOf(b.size));
  }, [product.variants, selectedColor]);

  const activeVariant =
    product.variants.find((v) => v.colorName === selectedColor && v.size === selectedSize) ??
    sizesForColor[0] ??
    null;

  const handleSelectColor = (name: string, imgUrl: string) => {
    setSelectedColor(name);
    if (imgUrl) setActiveImage(imgUrl);
    const match = product.variants.find((v) => v.colorName === name && v.size === selectedSize);
    if (!match) {
      const avail =
        product.variants.find((v) => v.colorName === name && v.stock > 0) ??
        product.variants.find((v) => v.colorName === name);
      if (avail) setSelectedSize(avail.size);
    }
  };

  const handleAdd = () => {
    if (!activeVariant || activeVariant.stock <= 0) {
      showToast('این رنگ و سایز در حال حاضر موجود نیست.', 'info');
      return;
    }
    addToCart({
      variantId: activeVariant.id,
      productId: product.id,
      slug: product.slug,
      titleFa: product.titleFa,
      titleEn: product.titleEn,
      colorName: activeVariant.colorName,
      colorHex: activeVariant.colorHex,
      size: activeVariant.size,
      unitPrice: product.price,
      quantity: 1,
      maxStock: activeVariant.stock,
      imageUrl: activeVariant.imageUrl || product.images[0] || '',
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print"
          onClick={(e) => e.stopPropagation()}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`مشاهده سریع ${product.titleFa}`}
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-3xl bg-[#FCFBF8] border border-[#D7CEC0] grid grid-cols-1 md:grid-cols-12 overflow-hidden max-h-[90dvh] z-10"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن مشاهده سریع"
              className="absolute top-3 left-3 z-20 min-w-[40px] min-h-[40px] bg-[#FCFBF8]/94 flex items-center justify-center text-[#1C211D] hover:bg-[#FCFBF8] transition-colors"
            >
              <X className="w-4 h-4 stroke-[1.5]" />
            </button>

            <div className="md:col-span-6 bg-[#ECE6DB] aspect-[3/4] md:aspect-auto md:min-h-[440px] overflow-hidden relative">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeImage}
                  initial={{ opacity: 0.25, scale: 1.02 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.25 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full h-full"
                >
                  <SafeImage
                    src={activeImage}
                    alt={product.titleFa}
                    variant="detail"
                    className="w-full h-full object-cover object-top"
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6 overflow-y-auto">
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#69675E] pl-8">
                    <span>{product.categoryNameFa}</span>
                    <span className="font-display tracking-[0.14em] truncate max-w-[160px]">
                      {product.titleEn}
                    </span>
                  </div>
                  <h2 className="text-xl font-semibold text-[#1C211D] leading-snug">
                    {product.titleFa}
                  </h2>
                  <div className="flex items-baseline gap-2.5 pt-1 tabular-nums">
                    <span className="text-lg font-semibold text-[#1C211D]">
                      {formatPrice(product.price)}
                    </span>
                    {product.compareAtPrice && product.compareAtPrice > product.price && (
                      <span className="text-xs text-[#827F74] line-through">
                        {formatPrice(product.compareAtPrice)}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs text-[#4E5249] leading-6 line-clamp-3">
                  {product.description}
                </p>

                {/* Color selection */}
                <div className="space-y-2">
                  <div className="text-xs text-[#4E5249]">
                    رنگ: <strong className="text-[#1C211D]">{selectedColor}</strong>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {colors.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => handleSelectColor(c.name, c.imageUrl)}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 border text-xs transition-colors ${
                          selectedColor === c.name
                            ? 'border-[#1C211D] text-[#1C211D] font-medium'
                            : 'border-[#C5B9A7] text-[#4E5249] hover:border-[#8B6A44]'
                        }`}
                      >
                        <span
                          className="w-3 h-3 border border-black/15"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span>{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Size selection */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#4E5249]">
                    <span>
                      سایز: <strong className="text-[#1C211D]" dir="ltr">{selectedSize}</strong>
                    </span>
                    {activeVariant && (
                      <span className="tabular-nums text-[11px]">
                        {activeVariant.stock === 0
                          ? 'ناموجود'
                          : activeVariant.stock <= 3
                            ? `تنها ${activeVariant.stock.toLocaleString('fa-IR')} عدد باقی مانده`
                            : 'آماده ارسال'}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5" dir="ltr">
                    {sizesForColor.map((v) => {
                      const out = v.stock <= 0;
                      const selected = v.size === selectedSize;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={out}
                          onClick={() => setSelectedSize(v.size)}
                          className={`min-w-[46px] h-10 px-2.5 text-xs font-medium border transition-colors ${
                            out
                              ? 'border-[#E3DBCC] text-[#9E998E] line-through cursor-not-allowed'
                              : selected
                                ? 'bg-[#1C211D] text-white border-[#1C211D]'
                                : 'bg-[#FCFBF8] text-[#1C211D] border-[#C5B9A7] hover:border-[#1C211D]'
                          }`}
                        >
                          {v.size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-[#E3DBCC]">
                <button
                  type="button"
                  disabled={!activeVariant || activeVariant.stock <= 0}
                  onClick={handleAdd}
                  className="w-full h-11 bg-[#1C211D] text-white text-xs font-medium hover:bg-[#2D4739] transition-colors disabled:bg-[#B9AC98] disabled:cursor-not-allowed"
                >
                  {!activeVariant || activeVariant.stock <= 0 ? 'ناموجود' : 'افزودن به سبد خرید'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate({ page: 'product', slug: product.slug });
                  }}
                  className="w-full h-10 border border-[#C5B9A7] text-xs font-medium text-[#1C211D] hover:border-[#1C211D] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>مشاهده صفحه کامل محصول</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
