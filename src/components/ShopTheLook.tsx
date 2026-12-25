import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Plus } from 'lucide-react';
import { formatPrice } from '../lib/format.ts';
import { useStore } from '../store/useStore.ts';
import type { ProductDTO } from '../types/store.ts';
import { SafeImage } from './SafeImage.tsx';

interface ShopTheLookProps {
  items: ProductDTO[];
}

export function ShopTheLook({ items }: ShopTheLookProps) {
  const navigate = useStore((s) => s.navigate);
  const addToCart = useStore((s) => s.addToCart);
  const showToast = useStore((s) => s.showToast);

  const outfitItems = useMemo(
    () => items.filter((p) => p.totalStock > 0).slice(0, 3),
    [items],
  );

  const [selectedIds, setSelectedIds] = useState<number[]>(() => outfitItems.map((p) => p.id));
  const [pickedVariantIds, setPickedVariantIds] = useState<Record<number, number>>(() => {
    const map: Record<number, number> = {};
    for (const p of outfitItems) {
      const avail = p.variants.find((v) => v.stock > 0);
      if (avail) map[p.id] = avail.id;
    }
    return map;
  });

  if (outfitItems.length < 2) return null;

  const activeItems = outfitItems.filter((p) => selectedIds.includes(p.id));
  const totalPrice = activeItems.reduce((sum, p) => sum + p.price, 0);

  const toggleItem = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleAddOutfit = () => {
    if (activeItems.length === 0) {
      showToast('حداقل یک کالا برای افزودن انتخاب کنید.', 'info');
      return;
    }
    let addedCount = 0;
    for (const p of activeItems) {
      const vid = pickedVariantIds[p.id];
      const variant =
        p.variants.find((v) => v.id === vid && v.stock > 0) ??
        p.variants.find((v) => v.stock > 0);
      if (!variant) continue;
      addToCart({
        variantId: variant.id,
        productId: p.id,
        slug: p.slug,
        titleFa: p.titleFa,
        titleEn: p.titleEn,
        colorName: variant.colorName,
        colorHex: variant.colorHex,
        size: variant.size,
        unitPrice: p.price,
        quantity: 1,
        maxStock: variant.stock,
        imageUrl: variant.imageUrl || p.images[0] || '',
      });
      addedCount += 1;
    }
    if (addedCount > 0) {
      showToast(
        `${addedCount.toLocaleString('fa-IR')} قلم از ست پیشنهادی به سبد خرید اضافه شد.`,
        'success',
      );
    }
  };

  return (
    <section className="mt-16 pt-12 border-t border-[#E3DBCC]">
      <div className="bg-[#F6F3ED] border border-[#D7CEC0] p-4 sm:p-8 space-y-5 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs text-[#765836]">هماهنگی مینیمال</div>
            <h2 className="text-xl font-semibold text-[#1C211D]">
              این استایل را کامل کنید
            </h2>
          </div>
          <p className="text-xs text-[#4E5249]">
            اقلام دلخواه را انتخاب و یک‌جا به سبد خرید اضافه کنید.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            {outfitItems.map((p, idx) => {
              const checked = selectedIds.includes(p.id);
              const availVariants = p.variants.filter((v) => v.stock > 0);
              const currentVid = pickedVariantIds[p.id] ?? availVariants[0]?.id;
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-3 sm:gap-4 p-3 sm:p-3.5 bg-[#FCFBF8] border transition-all duration-150 active:bg-[#F6F3ED] ${
                    checked ? 'border-[#1C211D]' : 'border-[#D7CEC0] opacity-75'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleItem(p.id)}
                    aria-label={checked ? `حذف ${p.titleFa} از ست` : `افزودن ${p.titleFa} به ست`}
                    className={`w-7 h-7 sm:w-6 sm:h-6 shrink-0 border flex items-center justify-center transition-all duration-150 active:scale-90 ${
                      checked
                        ? 'bg-[#1C211D] border-[#1C211D] text-white'
                        : 'border-[#B9AC98] bg-[#FCFBF8]'
                    }`}
                  >
                    <AnimatePresence initial={false}>
                      {checked && (
                        <motion.span
                          key="check"
                          initial={{ scale: 0.4, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.4, opacity: 0 }}
                          transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                          className="flex items-center justify-center"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate({ page: 'product', slug: p.slug })}
                    className="w-14 h-[72px] bg-[#ECE6DB] shrink-0 overflow-hidden"
                  >
                    <SafeImage
                      src={p.images[0] ?? ''}
                      alt={p.titleFa}
                      variant="thumb"
                      className="w-full h-full object-cover object-top"
                    />
                  </button>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="text-[11px] text-[#765836]">
                      {idx === 0 ? 'قطعه اصلی' : p.categoryNameFa}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'product', slug: p.slug })}
                      className="text-xs sm:text-sm font-medium text-[#1C211D] hover:underline truncate block text-right w-full"
                    >
                      {p.titleFa}
                    </button>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <select
                        value={currentVid}
                        aria-label={`انتخاب رنگ و سایز ${p.titleFa}`}
                        onChange={(e) =>
                          setPickedVariantIds((prev) => ({
                            ...prev,
                            [p.id]: Number(e.target.value),
                          }))
                        }
                        className="h-10 sm:h-8 px-2.5 sm:px-2 bg-[#ECE6DB] border border-[#C5B9A7] text-xs sm:text-[11px] text-[#1C211D]"
                      >
                        {availVariants.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.colorName} — سایز {v.size}
                          </option>
                        ))}
                      </select>
                      <span className="text-xs font-semibold text-[#1C211D] tabular-nums sm:hidden">
                        {formatPrice(p.price)}
                      </span>
                    </div>
                  </div>

                  <div className="hidden sm:block text-sm font-semibold text-[#1C211D] tabular-nums whitespace-nowrap">
                    {formatPrice(p.price)}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-4 bg-[#FCFBF8] border border-[#D7CEC0] p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-[#4E5249]">
              <span>اقلام انتخاب‌شده</span>
              <span className="tabular-nums font-medium text-[#1C211D]">
                {activeItems.length.toLocaleString('fa-IR')} مورد
              </span>
            </div>
            <div className="flex items-baseline justify-between pt-3 border-t border-[#E3DBCC]">
              <span className="text-xs text-[#4E5249]">مجموع قیمت ست</span>
              <motion.span
                key={totalPrice}
                initial={{ opacity: 0.35, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="text-lg font-semibold text-[#1C211D] tabular-nums"
              >
                {formatPrice(totalPrice)}
              </motion.span>
            </div>
            <button
              type="button"
              disabled={activeItems.length === 0}
              onClick={handleAddOutfit}
              className="w-full min-h-[48px] sm:h-11 bg-[#1C211D] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#2D4739] active:scale-[0.985] transition-all duration-150 disabled:bg-[#B9AC98]"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن ست به سبد خرید</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
