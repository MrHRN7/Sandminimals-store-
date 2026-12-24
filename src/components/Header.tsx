import { useEffect, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { ChevronLeft, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { usePublicSettings } from '../lib/publicSettings.ts';
import { useStore } from '../store/useStore.ts';

const NAV_ITEMS = [
  { label: 'پیراهن', category: 'shirt' },
  { label: 'شلوار', category: 'trousers' },
  { label: 'تیشرت', category: 'tshirt' },
  { label: 'بافت', category: 'knitwear' },
  { label: 'کالکشن جدید', category: 'new' },
] as const;

const LUXE_CURVE = [0.16, 1, 0.3, 1] as const;

export function Header() {
  const navigate = useStore((s) => s.navigate);
  const route = useStore((s) => s.route);
  const cart = useStore((s) => s.cart);
  const setCartOpen = useStore((s) => s.setCartOpen);
  const setSearchOpen = useStore((s) => s.setSearchOpen);
  const userProfile = useStore((s) => s.userProfile);
  const setAuthModalOpen = useStore((s) => s.setAuthModalOpen);
  const { shipping } = usePublicSettings();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [bannerVisible, setBannerVisible] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('sand-announcement-dismissed') !== '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const dismissBanner = () => {
    setBannerVisible(false);
    try {
      sessionStorage.setItem('sand-announcement-dismissed', '1');
    } catch {
      // ignore storage errors
    }
  };

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleAccountClick = () => {
    if (userProfile) {
      navigate({ page: 'account', tab: 'orders' });
    } else {
      setAuthModalOpen(true);
    }
  };

  return (
    <>
      <AnimatePresence initial={false}>
        {bannerVisible && (
          <motion.div
            key="announcement-bar"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: LUXE_CURVE }}
            className="no-print bg-[#181614] text-[#F7F5F2]/90 h-8 px-4 border-b border-white/10 flex items-center justify-center relative text-[11px] sm:text-xs"
          >
            <div className="flex items-center gap-2.5 truncate px-7">
              <span className="font-normal">ارسال فوری سراسری</span>
              <span aria-hidden="true" className="text-[#8C7A6B]">·</span>
              <span className="truncate font-light text-[#EAE5DD] tabular-nums">
                {shipping.freeShippingThreshold > 0
                  ? `ارسال رایگان سفارش‌های بالای ${shipping.freeShippingThreshold.toLocaleString('fa-IR')} تومان`
                  : 'ارسال رایگان به سراسر کشور'}
              </span>
            </div>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="بستن اعلان"
              className="absolute left-2 sm:left-4 min-w-[28px] min-h-[28px] flex items-center justify-center text-white/60 hover:text-white active:scale-90 transition-all duration-150"
            >
              <X className="w-3.5 h-3.5 stroke-[1.5]" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <header
        className={`no-print sticky top-0 z-30 border-b transition-[background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          scrolled
            ? 'bg-[#FAF8F5]/95 backdrop-blur-xl border-[#DDD5C9] shadow-[0_12px_32px_-22px_rgba(24,22,20,0.22)]'
            : 'bg-[#FDFCFB]/95 backdrop-blur-md border-[#ECE7DF] shadow-none'
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 h-[68px] sm:h-[76px] flex items-center justify-between gap-8">
          {/* Zone 1: Stacked Editorial Brand Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="باز کردن منو"
              className="md:hidden min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-sm text-[#181614] hover:bg-[#F3EFE9]/80 active:scale-95 transition-all duration-150"
            >
              <Menu className="w-5 h-5 stroke-[1.35]" />
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="group relative flex flex-col items-center justify-center leading-none whitespace-nowrap shrink-0 px-3.5 py-2 focus-visible:outline-offset-4 active:scale-[0.98] transition-transform duration-150"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#F5F1EA]/65 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 left-0 h-[1px] bg-[#181614] origin-right scale-x-0 group-hover:scale-x-100 transition-transform duration-200 delay-0 group-hover:delay-0 ease-[cubic-bezier(0.16,1,0.3,1)]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 left-0 w-[1px] bg-[#181614] origin-top scale-y-0 group-hover:scale-y-100 transition-transform duration-200 delay-0 group-hover:delay-[75ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 left-0 h-[1px] bg-[#181614] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-200 delay-0 group-hover:delay-[150ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 right-0 w-[1px] bg-[#181614] origin-bottom scale-y-0 group-hover:scale-y-100 transition-transform duration-200 delay-0 group-hover:delay-[225ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
              />
              <span className="relative z-10 font-display text-[22px] sm:text-[26px] font-bold tracking-[0.28em] pl-[0.28em] text-[#181614] leading-none transition-colors duration-200 group-hover:text-[#0F0E0C]">
                SAND
              </span>
              <span className="relative z-10 font-sans text-[9px] sm:text-[10px] font-light tracking-[0.34em] pl-[0.34em] text-[#857E74] leading-none mt-1.5 transition-colors duration-200 group-hover:text-[#5C564E]">
                Minimals
              </span>
            </button>
          </div>

          {/* Zone 2: Clean Single-Line Editorial Navigation */}
          <LayoutGroup id="header-desktop-nav">
            <nav
              aria-label="دسته‌بندی‌های اصلی"
              className="hidden md:flex items-center gap-6 lg:gap-9 text-[14px] lg:text-[15px] tracking-normal text-[#5C564E] [&:has(button:hover)_button:not(:hover)]:text-[#9D958B]"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = route.page === 'shop' && route.category === item.category;
                return (
                  <button
                    key={item.category}
                    type="button"
                    onClick={() => navigate({ page: 'shop', category: item.category })}
                    className={`group relative py-2.5 whitespace-nowrap shrink-0 transition-colors duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-[#181614] ${
                      isActive ? 'text-[#181614] font-medium' : 'font-normal'
                    }`}
                  >
                    <span className="inline-block transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-[0.5px]">
                      {item.label}
                    </span>
                    {isActive ? (
                      <motion.span
                        layoutId="sand-header-active-underline"
                        transition={{ duration: 0.22, ease: LUXE_CURVE }}
                        className="absolute right-0 left-0 bottom-0 h-[1.5px] bg-[#181614]"
                      />
                    ) : (
                      <span className="absolute right-0 left-0 bottom-0 h-[1px] bg-[#181614]/45 scale-x-0 group-hover:scale-x-100 origin-center transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]" />
                    )}
                  </button>
                );
              })}
            </nav>
          </LayoutGroup>

          {/* Zone 3: Refined Utility Controls */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="جستجوی محصولات"
              title="جستجو"
              className="group min-w-[42px] min-h-[42px] rounded-sm flex items-center justify-center text-[#181614] hover:bg-[#F3EFE9]/80 hover:text-[#6B6257] active:scale-95 transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)]"
            >
              <Search className="w-[18px] h-[18px] stroke-[1.35] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]" />
            </button>
            <button
              type="button"
              onClick={handleAccountClick}
              aria-label={userProfile ? 'حساب کاربری' : 'ورود به حساب کاربری'}
              title={userProfile ? userProfile.fullName || 'حساب کاربری' : 'ورود'}
              className="group min-w-[42px] min-h-[42px] rounded-sm flex items-center justify-center text-[#181614] hover:bg-[#F3EFE9]/80 hover:text-[#6B6257] active:scale-95 transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)]"
            >
              <User
                className={`w-[18px] h-[18px] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06] ${
                  userProfile ? 'stroke-[1.7]' : 'stroke-[1.35]'
                }`}
              />
            </button>
            <span className="hidden sm:block h-3.5 w-px bg-[#E4DFD7] mx-1.5" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="سبد خرید"
              title="سبد خرید"
              className="group relative min-w-[42px] min-h-[42px] rounded-sm flex items-center justify-center text-[#181614] hover:bg-[#F3EFE9]/80 hover:text-[#6B6257] active:scale-95 transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)]"
            >
              <ShoppingBag className="w-[18px] h-[18px] stroke-[1.35] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]" />
              <AnimatePresence mode="popLayout">
                {itemCount > 0 && (
                  <motion.span
                    key={itemCount}
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.6, opacity: 0 }}
                    transition={{ duration: 0.18, ease: LUXE_CURVE }}
                    className={`absolute top-1.5 left-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#181614] text-[#FDFCFB] text-[10px] font-medium flex items-center justify-center tabular-nums ring-2 transition-colors duration-300 ${
                      scrolled ? 'ring-[#FAF8F5]' : 'ring-[#FDFCFB]'
                    }`}
                  >
                    {itemCount.toLocaleString('fa-IR')}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile slide-over menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden no-print">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: LUXE_CURVE }}
              onClick={() => setMobileMenuOpen(false)}
              className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="منوی ناوبری"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.24, ease: LUXE_CURVE }}
              className="absolute top-0 right-0 bottom-0 w-72 max-w-[82vw] bg-[#FDFCFB] p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))] flex flex-col justify-between border-l border-[#EAE5DD]"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[#EFECE6]">
                  <div className="flex flex-col leading-none">
                    <span className="font-display text-xl font-bold tracking-[0.26em] text-[#181614]">
                      SAND
                    </span>
                    <span className="font-sans text-[9px] font-light tracking-[0.32em] text-[#857E74] mt-1">
                      Minimals
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="بستن منو"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#5A5550] hover:text-[#181614] active:scale-95 transition-all"
                  >
                    <X className="w-5 h-5 stroke-[1.4]" />
                  </button>
                </div>

                <nav className="mt-5 flex flex-col divide-y divide-[#F3EFE9]">
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, delay: 0.03, ease: LUXE_CURVE }}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate({ page: 'shop', category: 'all' });
                    }}
                    className="py-3.5 px-1 text-right text-sm font-medium text-[#181614] flex items-center justify-between active:bg-[#F7F5F2] transition-colors"
                  >
                    <span>همه محصولات</span>
                    <ChevronLeft className="w-4 h-4 text-[#A3998C] stroke-[1.4]" />
                  </motion.button>
                  {NAV_ITEMS.map((item, idx) => {
                    const isActive = route.page === 'shop' && route.category === item.category;
                    return (
                      <motion.button
                        key={item.category}
                        type="button"
                        initial={{ opacity: 0, x: 14 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.2, delay: 0.06 + idx * 0.03, ease: LUXE_CURVE }}
                        onClick={() => {
                          setMobileMenuOpen(false);
                          navigate({ page: 'shop', category: item.category });
                        }}
                        className={`py-3.5 px-1 text-right text-sm flex items-center justify-between active:bg-[#F7F5F2] transition-colors ${
                          isActive ? 'text-[#181614] font-medium' : 'text-[#4A4A4A] hover:text-[#181614]'
                        }`}
                      >
                        <span>{item.label}</span>
                        <ChevronLeft className="w-4 h-4 text-[#C7BEB2] stroke-[1.4]" />
                      </motion.button>
                    );
                  })}
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, delay: 0.06 + NAV_ITEMS.length * 0.03, ease: LUXE_CURVE }}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate({ page: 'contact' });
                    }}
                    className="py-3.5 px-1 text-right text-sm text-[#4A4A4A] hover:text-[#181614] flex items-center justify-between active:bg-[#F7F5F2] transition-colors"
                  >
                    <span>تماس با ما و فروشگاه حضوری</span>
                    <ChevronLeft className="w-4 h-4 text-[#C7BEB2] stroke-[1.4]" />
                  </motion.button>
                </nav>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleAccountClick();
                }}
                className="w-full min-h-[46px] py-3 bg-[#181614] text-[#FDFCFB] text-sm font-medium hover:bg-[#2C2824] active:scale-[0.985] transition-all duration-150"
              >
                {userProfile ? 'پنل حساب کاربری' : 'ورود / عضویت'}
              </button>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
