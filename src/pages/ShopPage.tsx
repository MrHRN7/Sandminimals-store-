import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { LUXE_EASE, Reveal, StaggerGroup, StaggerItem } from '../components/MotionPrimitives.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductSkeletonGrid } from '../components/ProductSkeleton.tsx';
import { CATEGORY_SEO_CONTENT, usePageSeo } from '../lib/seo.ts';
import { useStore } from '../store/useStore.ts';
import type { CategoryDTO, ProductDTO } from '../types/store.ts';

const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const COLOR_OPTIONS = [
  { name: 'شنی', hex: '#CFC2B0' },
  { name: 'کرم', hex: '#ECE5D8' },
  { name: 'سفید عاجی', hex: '#F2EFE9' },
  { name: 'مشکی مات', hex: '#1A1A1A' },
  { name: 'ذغالی', hex: '#2F3133' },
  { name: 'سرمه‌ای تیره', hex: '#1E2A3A' },
  { name: 'طوسی سنگی', hex: '#8E8A84' },
];

export function ShopPage() {
  const route = useStore((s) => s.route);
  const navigate = useStore((s) => s.navigate);
  const initialCat = route.page === 'shop' ? route.category || 'all' : 'all';
  const initialQuery = route.page === 'shop' ? route.query || '' : '';
  const initialSort = route.page === 'shop' ? route.sort || 'newest' : 'newest';

  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [category, setCategory] = useState(initialCat);
  const [query, setQuery] = useState(initialQuery);
  const [size, setSize] = useState('all');
  const [color, setColor] = useState('all');
  const [maxPrice, setMaxPrice] = useState(7000000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState(initialSort);

  useEffect(() => {
    if (route.page === 'shop') {
      setCategory(route.category || 'all');
      if (route.query !== undefined) setQuery(route.query);
      if (route.sort) setSort(route.sort);
    }
  }, [route]);

  useEffect(() => {
    let active = true;
    fetch('/api/categories')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { categories?: CategoryDTO[] }) => {
        if (active) setCategories(d.categories ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const fetchFiltered = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setFetchError(false);
      try {
        const params = new URLSearchParams();
        if (category && category !== 'all') params.set('category', category);
        if (query.trim()) params.set('query', query.trim());
        if (size !== 'all') params.set('size', size);
        if (color !== 'all') params.set('color', color);
        if (maxPrice < 7000000) params.set('maxPrice', String(maxPrice));
        if (inStockOnly) params.set('inStockOnly', 'true');
        if (sort) params.set('sort', sort);

        const res = await fetch(`/api/products?${params.toString()}`, { signal });
        if (!res.ok) throw new Error('failed');
        const data = (await res.json()) as { products?: ProductDTO[] };
        setProducts(data.products ?? []);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        console.error('Shop filter error:', error);
        setFetchError(true);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [category, query, size, color, maxPrice, inStockOnly, sort],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => void fetchFiltered(controller.signal), 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchFiltered]);

  const activeCategoryLabel = useMemo(() => {
    if (category === 'all') return 'همه محصولات';
    if (category === 'new') return 'کالکشن جدید';
    if (category === 'best-sellers') return 'پرفروش‌ترین‌ها';
    return categories.find((c) => c.slug === category)?.nameFa ?? 'فروشگاه';
  }, [category, categories]);

  const seoEntry = CATEGORY_SEO_CONTENT[category] ?? CATEGORY_SEO_CONTENT.all;
  const canonicalPath = category && category !== 'all' ? `/category/${category}` : '/shop';
  const isFacetedFilter =
    query.trim() !== '' ||
    size !== 'all' ||
    color !== 'all' ||
    maxPrice < 7000000 ||
    inStockOnly ||
    sort !== 'newest';

  usePageSeo({
    title: seoEntry.title,
    description: seoEntry.metaDescription,
    canonicalPath,
    ogType: 'website',
    noIndex: isFacetedFilter,
    noFollow: false,
    schemas: [
      {
        id: 'breadcrumb',
        data: {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'خانه', item: `${window.location.origin}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: activeCategoryLabel,
              item: `${window.location.origin}${canonicalPath}`,
            },
          ],
        },
      },
    ],
  });

  const resetFilters = () => {
    setCategory('all');
    setQuery('');
    setSize('all');
    setColor('all');
    setMaxPrice(7000000);
    setInStockOnly(false);
    setSort('newest');
  };

  const hasActiveFilters =
    category !== 'all' ||
    query.trim() !== '' ||
    size !== 'all' ||
    color !== 'all' ||
    maxPrice < 7000000 ||
    inStockOnly;

  const FilterPanel = (
    <div className="space-y-8 text-sm">
      {/* Category */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-[#1C211D]">دسته‌بندی</h3>
        <div className="flex flex-col gap-2 text-[#4E5249]">
          {[
            { slug: 'all', nameFa: 'همه محصولات' },
            { slug: 'new', nameFa: 'جدیدترین‌ها' },
            ...categories,
          ].map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setCategory(cat.slug)}
              className={`text-right py-1 transition-colors flex items-center justify-between ${
                category === cat.slug
                  ? 'text-[#1C211D] font-semibold'
                  : 'hover:text-[#1C211D]'
              }`}
            >
              <span>{cat.nameFa}</span>
              {category === cat.slug && (
                <motion.span
                  layoutId="shop-active-cat-dot"
                  transition={{ duration: 0.25, ease: LUXE_EASE }}
                  className="w-1.5 h-1.5 bg-[#1C211D]"
                />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Size */}
      <div className="space-y-3 pt-6 border-t border-[#E3DBCC]">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#1C211D]">سایز</h3>
          {size !== 'all' && (
            <button
              type="button"
              onClick={() => setSize('all')}
              className="text-[11px] text-[#69675E] hover:text-[#1C211D]"
            >
              حذف
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2" dir="ltr">
          {SIZES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(size === s ? 'all' : s)}
              className={`min-w-[44px] h-9 px-2 text-xs font-medium border transition-colors ${
                size === s
                  ? 'bg-[#1C211D] text-white border-[#1C211D]'
                  : 'bg-[#FCFBF8] text-[#454A42] border-[#C5B9A7] hover:border-[#1C211D]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div className="space-y-3 pt-6 border-t border-[#E3DBCC]">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#1C211D]">رنگ</h3>
          {color !== 'all' && (
            <button
              type="button"
              onClick={() => setColor('all')}
              className="text-[11px] text-[#69675E] hover:text-[#1C211D]"
            >
              حذف
            </button>
          )}
        </div>
        <div className="space-y-2">
          {COLOR_OPTIONS.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => setColor(color === c.name ? 'all' : c.name)}
              className={`w-full flex items-center gap-2.5 py-1 text-xs transition-colors ${
                color === c.name ? 'text-[#1C211D] font-semibold' : 'text-[#4E5249] hover:text-[#1C211D]'
              }`}
            >
              <span
                className={`w-4 h-4 border shrink-0 ${
                  color === c.name ? 'border-[#1C211D] ring-1 ring-[#1C211D] ring-offset-1' : 'border-black/20'
                }`}
                style={{ backgroundColor: c.hex }}
              />
              <span>{c.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Max Price */}
      <div className="space-y-3 pt-6 border-t border-[#E3DBCC]">
        <div className="flex items-center justify-between text-xs">
          <h3 className="font-semibold text-[#1C211D]">سقف قیمت</h3>
          <span className="tabular-nums text-[#4E5249]">
            تا {maxPrice.toLocaleString('fa-IR')} تومان
          </span>
        </div>
        <input
          type="range"
          min={1000000}
          max={7000000}
          step={250000}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#1C211D]"
        />
      </div>

      {/* In stock toggle */}
      <div className="pt-6 border-t border-[#E3DBCC]">
        <label className="flex items-center justify-between cursor-pointer text-xs text-[#1C211D]">
          <span>فقط کالاهای موجود</span>
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="w-4 h-4 accent-[#1C211D]"
          />
        </label>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetFilters}
          className="w-full py-2.5 text-xs border border-[#C5B9A7] text-[#4E5249] hover:border-[#1C211D] hover:text-[#1C211D] transition-colors"
        >
          پاک کردن همه فیلترها
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-10 sm:py-14">
      {/* Page Title */}
      <div className="pb-8 border-b border-[#E3DBCC] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="text-xs text-[#765836]">فروشگاه SAND MINIMALS</div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1C211D]">
            {activeCategoryLabel}
          </h1>
          <p className="text-xs text-[#69675E] tabular-nums">
            {loading ? 'در حال دریافت محصولات...' : `${products.length.toLocaleString('fa-IR')} محصول`}
          </p>
        </div>

        {/* Search + Sort + Mobile Filter button */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#69675E] absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو در محصولات..."
              className="w-full h-10 pr-9 pl-3 border border-[#C5B9A7] bg-[#FCFBF8] text-sm text-[#1C211D] placeholder:text-[#827F74] focus:border-[#1C211D]"
            />
          </div>

          <select
            aria-label="مرتب‌سازی"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-10 px-3 border border-[#C5B9A7] bg-[#FCFBF8] text-sm text-[#1C211D] focus:border-[#1C211D]"
          >
            <option value="newest">جدیدترین</option>
            <option value="best_seller">پرفروش‌ترین</option>
            <option value="price_asc">ارزان‌ترین</option>
            <option value="price_desc">گران‌ترین</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden h-10 px-4 border border-[#1C211D] text-xs font-medium inline-flex items-center gap-2 text-[#1C211D]"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>فیلترها</span>
          </button>
        </div>
      </div>

      {/* Layout Grid */}
      <div className="mt-10 flex items-start gap-10 lg:gap-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-56 shrink-0 sticky top-24">
          {FilterPanel}
        </aside>

        {/* Product Grid */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <ProductSkeletonGrid count={6} />
          ) : fetchError ? (
            <div className="py-20 text-center space-y-4 bg-[#ECE6DB] border border-[#E3DBCC]">
              <p className="text-base font-medium text-[#1C211D]">
                خطا در دریافت فهرست محصولات.
              </p>
              <button
                type="button"
                onClick={() => void fetchFiltered()}
                className="px-6 py-2.5 bg-[#1C211D] text-white text-xs font-medium"
              >
                تلاش مجدد
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="py-20 text-center space-y-4 bg-[#ECE6DB] border border-[#E3DBCC]">
              <p className="text-base font-medium text-[#1C211D]">
                محصولی با این فیلترها پیدا نشد.
              </p>
              <p className="text-sm text-[#4E5249]">
                فیلترهای انتخاب‌شده را تغییر دهید یا عبارت جستجو را کوتاه‌تر کنید.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-6 py-2.5 bg-[#1C211D] text-white text-xs font-medium"
              >
                نمایش همه محصولات
              </button>
            </div>
          ) : (
            <StaggerGroup
              key={`${category}-${sort}-${size}-${color}-${inStockOnly}`}
              stagger={0.02}
              className="grid grid-cols-2 md:grid-cols-3 gap-x-4 sm:gap-x-6 gap-y-10"
            >
              {products.map((product) => (
                <StaggerItem key={product.id}>
                  <ProductCard product={product} />
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}

          {/* Category SEO landing block & internal links */}
          <Reveal className="mt-16 pt-10 border-t border-[#E3DBCC] space-y-4">
            <h2 className="text-lg font-semibold text-[#1C211D]">{seoEntry.heading}</h2>
            <p className="text-sm text-[#4E5249] leading-8 max-w-3xl">{seoEntry.body}</p>
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs">
              <span className="text-[#765836]">لینک‌های مرتبط:</span>
              {seoEntry.relatedLinks.map((lnk) => (
                <button
                  key={lnk.category}
                  type="button"
                  onClick={() => navigate({ page: 'shop', category: lnk.category })}
                  className="text-[#1C211D] underline underline-offset-4 hover:text-[#765836] transition-colors"
                >
                  {lnk.label}
                </button>
              ))}
            </div>
          </Reveal>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden no-print">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFiltersOpen(false)}
              className="absolute inset-0 bg-black/40"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="absolute top-0 right-0 bottom-0 w-80 max-w-[85vw] bg-[#FCFBF8] p-6 overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#E3DBCC]">
                <h2 className="text-base font-semibold text-[#1C211D]">فیلتر محصولات</h2>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="بستن فیلترها"
                  className="p-1 text-[#4E5249]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {FilterPanel}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="mt-8 w-full py-3 bg-[#1C211D] text-white text-sm font-medium"
              >
                مشاهده نتایج ({products.length.toLocaleString('fa-IR')})
              </button>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
