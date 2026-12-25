import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { FREE_SHIPPING_THRESHOLD, formatPrice } from '../lib/format.ts';
import { useStore } from '../store/useStore.ts';
import type { ProductDTO } from '../types/store.ts';
import { SafeImage } from './SafeImage.tsx';

export function CartDrawer() {
  const isOpen = useStore((s) => s.isCartOpen);
  const setOpen = useStore((s) => s.setCartOpen);
  const cart = useStore((s) => s.cart);
  const updateCartQty = useStore((s) => s.updateCartQty);
  const removeFromCart = useStore((s) => s.removeFromCart);
  const syncCartWithServer = useStore((s) => s.syncCartWithServer);
  const addToCart = useStore((s) => s.addToCart);
  const navigate = useStore((s) => s.navigate);
  const [suggestions, setSuggestions] = useState<ProductDTO[]>([]);

  useEffect(() => {
    if (isOpen && cart.length > 0) {
      void syncCartWithServer();
      fetch('/api/products?sort=best_seller&limit=8')
        .then((r) => r.json())
        .then((data: { products?: ProductDTO[] }) => {
          setSuggestions(data.products ?? []);
        })
        .catch(() => {
          // ignore upsell load errors
        });
    }
    // Only re-run when drawer transitions open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const cartProductIds = useMemo(() => new Set(cart.map((c) => c.productId)), [cart]);
  const upsellItems = useMemo(
    () => suggestions.filter((p) => p.totalStock > 0 && !cartProductIds.has(p.id)).slice(0, 2),
    [suggestions, cartProductIds],
  );

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 no-print">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/40 backdrop-blur-[1px]"
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="سبد خرید"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-0 left-0 bottom-0 w-full max-w-md bg-[#FCFBF8] flex flex-col shadow-xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#E3DBCC]">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 stroke-[1.5]" />
                <h2 className="text-base font-semibold text-[#1C211D]">سبد خرید</h2>
                <span className="text-xs text-[#69675E] tabular-nums">
                  ({cart.reduce((s, i) => s + i.quantity, 0).toLocaleString('fa-IR')} کالا)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="بستن سبد خرید"
                className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center text-[#4E5249] hover:text-[#1C211D]"
              >
                <X className="w-5 h-5 stroke-[1.5]" />
              </button>
            </div>

            {/* Free shipping indicator */}
            {cart.length > 0 && (
              <div className="px-6 py-3.5 bg-[#ECE6DB] border-b border-[#E3DBCC]">
                <p className="text-xs text-[#454A42] mb-2">
                  {remainingForFree === 0 ? (
                    <span className="font-medium text-[#1C211D]">ارسال سفارش شما رایگان است.</span>
                  ) : (
                    <span>
                      <strong className="tabular-nums text-[#1C211D]">
                        {formatPrice(remainingForFree)}
                      </strong>{' '}
                      دیگر تا ارسال رایگان سراسری باقی مانده است.
                    </span>
                  )}
                </p>
                <div className="h-1 bg-[#D7CEC0] overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ scaleX: progress / 100 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full bg-[#2D4739] origin-right"
                  />
                </div>
              </div>
            )}

            {/* Cart items */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                  <ShoppingBag className="w-10 h-10 stroke-[1.1] text-[#9E998E]" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[#1C211D]">سبد خرید شما خالی است</p>
                    <p className="text-xs text-[#69675E]">کالکشن جدید سند مینیمالز را مشاهده کنید.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'shop', category: 'all' })}
                    className="mt-2 px-6 py-3 bg-[#1C211D] text-white text-xs font-medium hover:bg-[#2D4739] transition-colors"
                  >
                    مشاهده فروشگاه
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#E3DBCC]">
                  <AnimatePresence initial={false}>
                  {cart.map((item) => (
                    <motion.li
                      key={item.variantId}
                      layout
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -24, transition: { duration: 0.18 } }}
                      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                      className="py-4 flex gap-4"
                    >
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'product', slug: item.slug })}
                        className="w-20 h-26 bg-[#ECE6DB] shrink-0 overflow-hidden"
                      >
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.titleFa}
                          variant="thumb"
                          className="w-full h-full object-cover object-top"
                        />
                      </button>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => navigate({ page: 'product', slug: item.slug })}
                              className="text-sm font-medium text-[#1C211D] text-right hover:underline underline-offset-4 truncate"
                            >
                              {item.titleFa}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.variantId)}
                              aria-label="حذف از سبد"
                              className="text-[#827F74] hover:text-[#7F2D28] transition-colors p-0.5 shrink-0"
                            >
                              <Trash2 className="w-4 h-4 stroke-[1.5]" />
                            </button>
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-xs text-[#69675E]">
                            <span>{item.colorName}</span>
                            <span aria-hidden="true">·</span>
                            <span dir="ltr">Size {item.size}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3">
                          <div className="inline-flex items-center border border-[#C5B9A7]">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.variantId, 1)}
                              aria-label="افزایش تعداد"
                              className="w-9 h-9 flex items-center justify-center text-[#1C211D] hover:bg-[#ECE6DB]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs font-medium tabular-nums">
                              {item.quantity.toLocaleString('fa-IR')}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.variantId, -1)}
                              aria-label="کاهش تعداد"
                              className="w-9 h-9 flex items-center justify-center text-[#1C211D] hover:bg-[#ECE6DB]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-semibold text-[#1C211D] tabular-nums">
                            {formatPrice(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </motion.li>
                  ))}
                  </AnimatePresence>
                </ul>
              )}

              {cart.length > 0 && upsellItems.length > 0 && (
                <div className="mt-6 pt-5 border-t border-[#E3DBCC] space-y-3">
                  <div className="text-xs font-medium text-[#69675E]">
                    پیشنهاد برای تکمیل خرید
                  </div>
                  <div className="space-y-2.5">
                    {upsellItems.map((p) => {
                      const v = p.variants.find((x) => x.stock > 0);
                      if (!v) return null;
                      return (
                        <div
                          key={p.id}
                          className="flex items-center gap-3 p-2.5 bg-[#F6F3ED] border border-[#E3DBCC]"
                        >
                          <button
                            type="button"
                            onClick={() => navigate({ page: 'product', slug: p.slug })}
                            className="w-12 h-14 bg-[#E3DBCC] shrink-0 overflow-hidden"
                          >
                            <SafeImage
                              src={p.images[0] ?? ''}
                              alt={p.titleFa}
                              variant="thumb"
                              className="w-full h-full object-cover object-top"
                            />
                          </button>
                          <div className="flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => navigate({ page: 'product', slug: p.slug })}
                              className="text-xs font-medium text-[#1C211D] hover:underline truncate block text-right w-full"
                            >
                              {p.titleFa}
                            </button>
                            <div className="text-[11px] text-[#4E5249] tabular-nums mt-0.5">
                              {formatPrice(p.price)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              addToCart({
                                variantId: v.id,
                                productId: p.id,
                                slug: p.slug,
                                titleFa: p.titleFa,
                                titleEn: p.titleEn,
                                colorName: v.colorName,
                                colorHex: v.colorHex,
                                size: v.size,
                                unitPrice: p.price,
                                quantity: 1,
                                maxStock: v.stock,
                                imageUrl: v.imageUrl || p.images[0] || '',
                              })
                            }
                            aria-label={`افزودن ${p.titleFa}`}
                            className="px-2.5 h-8 bg-[#FCFBF8] border border-[#1C211D] text-[11px] font-medium text-[#1C211D] hover:bg-[#1C211D] hover:text-white transition-colors shrink-0 inline-flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" />
                            <span>افزودن</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer summary */}
            {cart.length > 0 && (
              <div className="border-t border-[#E3DBCC] px-6 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] bg-[#FCFBF8] space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#4E5249]">جمع کل کالاها</span>
                  <motion.span
                    key={subtotal}
                    initial={{ opacity: 0.4, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="text-base font-semibold text-[#1C211D] tabular-nums"
                  >
                    {formatPrice(subtotal)}
                  </motion.span>
                </div>
                <p className="text-[11px] text-[#69675E]">
                  هزینه ارسال و کد تخفیف در مرحله تسویه حساب محاسبه می‌شود.
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'checkout' })}
                  className="w-full py-3.5 bg-[#2D4739] text-[#FCFBF8] text-sm font-medium hover:bg-[#22372C] transition-colors"
                >
                  ادامه و ثبت سفارش
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
