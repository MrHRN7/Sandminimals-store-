import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Clock, Search, X } from 'lucide-react';
import { formatPrice } from '../lib/format.ts';
import { useStore } from '../store/useStore.ts';
import type { ProductDTO } from '../types/store.ts';
import { SafeImage } from './SafeImage.tsx';

export function SearchOverlay() {
  const isOpen = useStore((s) => s.isSearchOpen);
  const setOpen = useStore((s) => s.setSearchOpen);
  const navigate = useStore((s) => s.navigate);
  const recentSearches = useStore((s) => s.recentSearches);
  const addRecentSearch = useStore((s) => s.addRecentSearch);
  const clearRecentSearches = useStore((s) => s.clearRecentSearches);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, setOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
    } else {
      setQuery('');
      setResults([]);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    const trimmed = query.trim();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const url = trimmed
          ? `/api/products?query=${encodeURIComponent(trimmed)}&limit=6`
          : `/api/products?featured=true&limit=4`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error('failed');
        const data = (await res.json()) as { products?: ProductDTO[] };
        setResults(data.products ?? []);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setResults([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      addRecentSearch(trimmed);
      navigate({ page: 'shop', query: trimmed });
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 no-print">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="جستجوی زنده محصولات"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative bg-[#FCFBF8] border-b border-[#D7CEC0] shadow-lg"
          >
            <div className="max-w-4xl mx-auto px-5 sm:px-8 py-6 sm:py-8">
              <form onSubmit={handleSubmit} className="flex items-center gap-3 pb-4 border-b border-[#1C211D]">
                <Search className="w-5 h-5 text-[#4E5249] shrink-0 stroke-[1.5]" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="نام محصول، دسته‌بندی یا جنس پارچه را جستجو کنید (مثلاً: لینن، بافت، پالتو)..."
                  className="flex-1 text-base bg-transparent text-[#1C211D] placeholder:text-[#827F74] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="text-xs text-[#69675E] hover:text-[#1C211D] px-2"
                  >
                    پاک کردن
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="بستن جستجو"
                  className="p-1 text-[#4E5249] hover:text-[#1C211D]"
                >
                  <X className="w-5 h-5 stroke-[1.5]" />
                </button>
              </form>

              <div className="mt-6">
                {!query.trim() && recentSearches.length > 0 && (
                  <div className="mb-5 pb-4 border-b border-[#ECE6DB] space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-[#69675E]">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>جستجوهای اخیر</span>
                      </span>
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="text-[11px] hover:text-[#1C211D]"
                      >
                        پاک کردن
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {recentSearches.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setQuery(item)}
                          className="px-3 py-1.5 bg-[#ECE6DB] hover:bg-[#E3DBCC] text-xs text-[#1C211D] transition-colors"
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-[#69675E] mb-4">
                  <span>{query.trim() ? 'نتایج لحظه‌ای' : 'محصولات منتخب'}</span>
                  {query.trim() && results.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        addRecentSearch(query.trim());
                        navigate({ page: 'shop', query: query.trim() });
                      }}
                      className="flex items-center gap-1 text-[#1C211D] hover:text-[#765836]"
                    >
                      <span>مشاهده همه در فروشگاه</span>
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {loading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((n) => (
                      <div key={n} className="space-y-2 animate-pulse">
                        <div className="aspect-[3/4] bg-[#E8E0D3]" />
                        <div className="h-3 bg-[#E8E0D3] w-3/4" />
                        <div className="h-3 bg-[#E8E0D3] w-1/2" />
                      </div>
                    ))}
                  </div>
                ) : results.length === 0 ? (
                  <div className="py-10 text-center text-sm text-[#69675E]">
                    محصولی با عبارت «{query}» پیدا نشد.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5">
                    {results.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => navigate({ page: 'product', slug: product.slug })}
                        className="group text-right space-y-2.5"
                      >
                        <div className="aspect-[3/4] bg-[#ECE6DB] overflow-hidden">
                          <SafeImage
                            src={product.images[0] ?? ''}
                            alt={product.titleFa}
                            variant="card"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        </div>
                        <div className="space-y-0.5">
                          <div className="text-xs font-medium text-[#1C211D] truncate">
                            {product.titleFa}
                          </div>
                          <div className="text-xs text-[#4E5249] tabular-nums">
                            {formatPrice(product.price)}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
