import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { formatPrice } from '../lib/format.ts';
import type { CategoryDTO, ProductDTO } from '../types/store.ts';
import { SafeImage } from './SafeImage.tsx';

export interface DesktopNavItem {
  label: string;
  category: string;
  enSubtitle: string;
  fallbackDesc: string;
}

interface DesktopMegaMenuProps {
  activeItem: DesktopNavItem | null;
  categories: CategoryDTO[];
  products: ProductDTO[];
  loading: boolean;
  onNavigateCategory: (category: string, sort?: string) => void;
  onNavigateProduct: (slug: string) => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

const LUXE_CURVE = [0.16, 1, 0.3, 1] as const;

export function DesktopMegaMenu({
  activeItem,
  categories,
  products,
  loading,
  onNavigateCategory,
  onNavigateProduct,
  onMouseEnter,
  onMouseLeave,
}: DesktopMegaMenuProps) {
  const matchedCategory = activeItem
    ? categories.find((c) => c.slug === activeItem.category)
    : undefined;

  const previewProducts = activeItem
    ? products
        .filter((p) => {
          if (activeItem.category === 'new') return p.isNew;
          return p.categorySlug === activeItem.category;
        })
        .slice(0, 3)
    : [];

  const displayProducts =
    previewProducts.length > 0 ? previewProducts : products.slice(0, 3);

  const description = matchedCategory?.description?.trim() || activeItem?.fallbackDesc || '';

  return (
    <AnimatePresence>
      {activeItem && (
        <motion.div
          key="mega-panel"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: LUXE_CURVE }}
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
          role="region"
          aria-label={`پیش‌نمایش دسته ${activeItem.label}`}
          className="hidden md:block absolute top-full right-0 left-0 z-30 pt-2.5 px-6 lg:px-10 pointer-events-none no-print"
        >
            <div className="pointer-events-auto max-w-[1360px] mx-auto bg-[#FCFBF8]/98 backdrop-blur-2xl border border-[#D7CEC0] shadow-[0_28px_64px_-24px_rgba(20,25,21,0.3)] overflow-hidden">
              <div className="grid grid-cols-12 divide-x divide-x-reverse divide-[#E3DBCC]">
                {/* Right Editorial Column */}
                <div className="col-span-4 lg:col-span-3 p-7 lg:p-8 bg-[#EFEAE0] flex flex-col justify-between gap-6">
                  <div className="space-y-3">
                    <div className="font-display text-[11px] tracking-[0.26em] text-[#8B6A44]">
                      {activeItem.enSubtitle}
                    </div>
                    <h3 className="text-2xl font-semibold text-[#1C211D] leading-tight">
                      {activeItem.label}
                    </h3>
                    <p className="text-[13px] text-[#4E5249] leading-7">
                      {description}
                    </p>
                  </div>

                  <div className="space-y-5">
                    <div className="border-t border-[#D7CEC0] pt-4 flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => onNavigateCategory(activeItem.category, 'newest')}
                        className="group flex items-center justify-between py-1.5 text-[13px] text-[#4E5249] hover:text-[#2D4739] transition-colors"
                      >
                        <span>جدیدترین مدل‌ها</span>
                        <ArrowLeft className="w-3.5 h-3.5 stroke-[1.5] text-[#8B6A44] group-hover:text-[#2D4739] group-hover:-translate-x-0.5 transition-all" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateCategory(activeItem.category, 'best_seller')}
                        className="group flex items-center justify-between py-1.5 text-[13px] text-[#4E5249] hover:text-[#2D4739] transition-colors"
                      >
                        <span>پرفروش‌ترین‌ها</span>
                        <ArrowLeft className="w-3.5 h-3.5 stroke-[1.5] text-[#8B6A44] group-hover:text-[#2D4739] group-hover:-translate-x-0.5 transition-all" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateCategory('all')}
                        className="group flex items-center justify-between py-1.5 text-[13px] text-[#4E5249] hover:text-[#2D4739] transition-colors"
                      >
                        <span>مشاهده کل فروشگاه</span>
                        <ArrowLeft className="w-3.5 h-3.5 stroke-[1.5] text-[#8B6A44] group-hover:text-[#2D4739] group-hover:-translate-x-0.5 transition-all" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigateCategory(activeItem.category)}
                      className="w-full h-11 bg-[#2D4739] text-[#FCFBF8] text-[13px] font-medium flex items-center justify-center gap-2 hover:bg-[#22372C] transition-colors"
                    >
                      <span>مشاهده همه {activeItem.label}</span>
                      <ArrowLeft className="w-4 h-4 stroke-[1.5]" />
                    </button>
                  </div>
                </div>

                {/* Left Curated Products Grid */}
                <div className="col-span-8 lg:col-span-9 p-6 lg:p-8">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E3DBCC]">
                    <span className="text-xs text-[#69675E]">
                      منتخب {activeItem.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigateCategory(activeItem.category)}
                      className="text-xs text-[#2D4739] hover:text-[#8B6A44] transition-colors inline-flex items-center gap-1.5"
                    >
                      <span>مشاهده آرشیو</span>
                      <ArrowLeft className="w-3.5 h-3.5 stroke-[1.5]" />
                    </button>
                  </div>

                  {loading && displayProducts.length === 0 ? (
                    <div className="grid grid-cols-3 gap-5">
                      {[0, 1, 2].map((i) => (
                        <div key={i} className="space-y-3">
                          <div className="aspect-[4/5] skeleton-shimmer" />
                          <div className="h-3.5 w-2/3 skeleton-shimmer" />
                          <div className="h-3 w-1/3 skeleton-shimmer" />
                        </div>
                      ))}
                    </div>
                  ) : displayProducts.length === 0 ? (
                    <div className="py-16 text-center text-sm text-[#69675E]">
                      محصولات این دسته‌بندی به‌زودی نمایش داده می‌شوند.
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-5">
                      {displayProducts.map((product, idx) => (
                        <motion.button
                          key={product.id}
                          type="button"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.22,
                            delay: idx * 0.04,
                            ease: LUXE_CURVE,
                          }}
                          onClick={() => onNavigateProduct(product.slug)}
                          className="group text-right flex flex-col focus-visible:outline-offset-4"
                        >
                          <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#ECE6DB]">
                            <SafeImage
                              src={product.images[0] || ''}
                              alt={product.titleFa}
                              variant="card"
                              className="w-full h-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                            />
                          </div>
                          <div className="pt-3 space-y-1">
                            <div className="text-[13px] font-medium text-[#1C211D] truncate group-hover:text-[#2D4739] transition-colors">
                              {product.titleFa}
                            </div>
                            <div className="flex items-center justify-between gap-2 text-xs text-[#69675E] tabular-nums">
                              <span>{formatPrice(product.price)}</span>
                              <span className="font-display text-[10px] tracking-[0.14em] text-[#8B6A44] truncate">
                                {product.categoryNameFa}
                              </span>
                            </div>
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
      )}
    </AnimatePresence>
  );
}
