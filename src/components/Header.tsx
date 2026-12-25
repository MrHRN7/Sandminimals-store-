import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { usePublicSettings } from '../lib/publicSettings.ts';
import { useStore } from '../store/useStore.ts';
import type { CategoryDTO, ProductDTO } from '../types/store.ts';
import { DesktopMegaMenu, type DesktopNavItem } from './DesktopMegaMenu.tsx';

const NAV_ITEMS: readonly DesktopNavItem[] = [
  {
    label: 'پیراهن',
    category: 'shirt',
    enSubtitle: 'SHIRTS',
    fallbackDesc: 'برش‌های دقیق با پارچه‌های نخی و کتان تنفس‌پذیر برای استایل روزمره و نیمه‌رسمی.',
  },
  {
    label: 'شلوار',
    category: 'trousers',
    enSubtitle: 'TROUSERS',
    fallbackDesc: 'الگوهای مهندسی‌شده با افت طبیعی، مناسب ست‌کردن با پیراهن و بافت‌های مینیمال.',
  },
  {
    label: 'تیشرت',
    category: 'tshirt',
    enSubtitle: 'T-SHIRTS',
    fallbackDesc: 'پنبه‌های سنگین و خوش‌فرم در پالت خنثی و ماندگار سند مینیمالز.',
  },
  {
    label: 'بافت',
    category: 'knitwear',
    enSubtitle: 'KNITWEAR',
    fallbackDesc: 'بافت‌های لطیف پاییزه و زمستانه با تراکم منسجم و فرم معماری‌شده.',
  },
  {
    label: 'کالکشن جدید',
    category: 'new',
    enSubtitle: 'NEW ARRIVALS',
    fallbackDesc: 'تازه‌ترین طراحی‌های فصل که به آرشیو دائمی سند مینیمالز پیوسته‌اند.',
  },
];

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

  // Desktop mega-menu state & real catalog cache
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const catalogFetchedRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Global Cmd+K / Ctrl+K shortcut for desktop search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setHoveredCategory(null);
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setHoveredCategory(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setSearchOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  // Close mega-menu whenever the route changes
  useEffect(() => {
    setHoveredCategory(null);
  }, [route]);

  const ensureCatalogLoaded = () => {
    if (catalogFetchedRef.current) return;
    catalogFetchedRef.current = true;
    setCatalogLoading(true);
    Promise.all([
      fetch('/api/categories').then((r) => (r.ok ? r.json() : { categories: [] })),
      fetch('/api/products?limit=48').then((r) => (r.ok ? r.json() : { products: [] })),
    ])
      .then(([catData, prodData]) => {
        if (Array.isArray(catData?.categories)) setCategories(catData.categories);
        if (Array.isArray(prodData?.products)) setProducts(prodData.products);
      })
      .catch(() => {
        catalogFetchedRef.current = false;
      })
      .finally(() => {
        setCatalogLoading(false);
      });
  };

  const handleOpenMega = (category: string) => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    ensureCatalogLoaded();
    setHoveredCategory(category);
  };

  const handleKeepMegaOpen = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleScheduleCloseMega = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setHoveredCategory(null);
      closeTimerRef.current = null;
    }, 150);
  };

  const dismissBanner = () => {
    setBannerVisible(false);
    try {
      sessionStorage.setItem('sand-announcement-dismissed', '1');
    } catch {
      // ignore storage errors
    }
  };

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const activeNavItem = hoveredCategory
    ? (NAV_ITEMS.find((item) => item.category === hoveredCategory) ?? null)
    : null;

  const accountFirstName = userProfile?.fullName?.trim().split(/\s+/)[0] || '';

  const handleAccountClick = () => {
    setHoveredCategory(null);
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
            className="no-print bg-[#141915] text-[#F4F0E8]/92 h-8 px-4 border-b border-[#2A342C] flex items-center justify-center relative text-[11px] sm:text-xs"
          >
            <div className="flex items-center gap-2.5 truncate px-7">
              <span className="font-normal">ارسال فوری سراسری</span>
              <span aria-hidden="true" className="text-[#C7A97F]">·</span>
              <span className="truncate font-light text-[#E6E0D3] tabular-nums">
                {shipping.freeShippingThreshold > 0
                  ? `ارسال رایگان سفارش‌های بالای ${shipping.freeShippingThreshold.toLocaleString('fa-IR')} تومان`
                  : 'ارسال رایگان به سراسر کشور'}
              </span>
              <button
                type="button"
                onClick={() => navigate({ page: 'shop', category: 'new' })}
                className="hidden lg:inline-flex items-center gap-1 mr-3 text-[#C7A97F] hover:text-[#F4F0E8] transition-colors underline underline-offset-4 decoration-[#C7A97F]/45 hover:decoration-[#F4F0E8] whitespace-nowrap shrink-0"
              >
                <span>کالکشن جدید</span>
                <ArrowLeft className="w-3 h-3 stroke-[1.5]" />
              </button>
            </div>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="بستن اعلان"
              className="absolute left-2 sm:left-4 min-w-[28px] min-h-[28px] flex items-center justify-center text-[#F4F0E8]/60 hover:text-[#C7A97F] active:scale-90 transition-all duration-150"
            >
              <X className="w-3.5 h-3.5 stroke-[1.5]" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============================================================
          MOBILE HEADER (< md) — floating architectural flagship bar
          (Desktop md+ header below remains completely untouched)
          ============================================================ */}
      <header
        className={`no-print md:hidden sticky top-0 z-30 transition-[padding] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          scrolled ? 'px-2.5 pt-2 pb-1' : 'px-3 pt-2.5 pb-1'
        }`}
      >
        <div
          className={`relative h-[58px] px-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2 transition-[background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            scrolled
              ? 'bg-[#F6F3ED]/95 backdrop-blur-2xl border border-[#CFC4B3] shadow-[0_14px_34px_-18px_rgba(20,25,21,0.34),inset_0_1px_0_rgba(255,255,255,0.9)]'
              : 'bg-[#FCFBF8]/92 backdrop-blur-xl border border-[#D7CEC0] shadow-[0_10px_26px_-20px_rgba(20,25,21,0.22),inset_0_1px_0_rgba(255,255,255,0.8)]'
          }`}
        >
          {/* Architectural corner accents echoing SAND Minimals motif */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-px -right-px w-2.5 h-2.5 border-t border-r border-[#8B6A44]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-px -left-px w-2.5 h-2.5 border-b border-l border-[#8B6A44]"
          />

          {/* Right Zone: Custom asymmetric menu trigger + Search */}
          <div className="flex items-center justify-start gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="باز کردن منو"
              className="w-[40px] h-[40px] flex flex-col items-start justify-center gap-[5px] pr-2 text-[#1C211D] active:bg-[#E3DBCC] active:scale-95 transition-all duration-150"
            >
              <span className="w-[18px] h-[1.5px] bg-[#1C211D] block" />
              <span className="w-[12px] h-[1.5px] bg-[#8B6A44] block" />
            </button>
            <span className="h-4 w-px bg-[#D7CEC0]" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="جستجوی محصولات"
              title="جستجو"
              className="w-[40px] h-[40px] flex items-center justify-center text-[#3E423B] active:bg-[#E3DBCC] active:scale-95 transition-all duration-150"
            >
              <Search className="w-[17px] h-[17px] stroke-[1.45]" />
            </button>
          </div>

          {/* Center Zone: Optically centered luxury serif lockup */}
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="relative flex flex-col items-center justify-center leading-none whitespace-nowrap shrink-0 px-3 py-1 active:scale-[0.97] transition-transform duration-150"
          >
            <span className="font-display text-[21px] font-bold tracking-[0.26em] pl-[0.26em] text-[#1C211D] leading-none">
              SAND
            </span>
            <span className="flex items-center gap-1.5 mt-1">
              <span className="w-2.5 h-px bg-[#C7A97F]" aria-hidden="true" />
              <span className="font-sans text-[8px] font-normal tracking-[0.34em] pl-[0.34em] text-[#8B6A44] leading-none">
                Minimals
              </span>
              <span className="w-2.5 h-px bg-[#C7A97F]" aria-hidden="true" />
            </span>
          </button>

          {/* Left Zone: Account + Signature Atelier Green Mini-Bag */}
          <div className="flex items-center justify-end gap-1 shrink-0">
            <button
              type="button"
              onClick={handleAccountClick}
              aria-label={userProfile ? 'حساب کاربری' : 'ورود به حساب کاربری'}
              title={userProfile ? userProfile.fullName || 'حساب کاربری' : 'ورود'}
              className={`w-[38px] h-[40px] flex items-center justify-center active:scale-95 transition-all duration-150 ${
                userProfile
                  ? 'bg-[#E4ECE6] text-[#2D4739]'
                  : 'text-[#3E423B] active:bg-[#E3DBCC]'
              }`}
            >
              <User
                className={`w-[17px] h-[17px] ${
                  userProfile ? 'stroke-[1.85]' : 'stroke-[1.45]'
                }`}
              />
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="سبد خرید"
              title="سبد خرید"
              className="relative h-[40px] min-w-[42px] px-2.5 bg-[#2D4739] hover:bg-[#22372C] text-[#FCFBF8] flex items-center justify-center gap-1.5 shadow-[0_6px_16px_-10px_rgba(20,25,21,0.7)] active:scale-95 transition-all duration-150"
            >
              <ShoppingBag className="w-[15px] h-[15px] stroke-[1.6] shrink-0" />
              <AnimatePresence mode="popLayout">
                {itemCount > 0 && (
                  <motion.span
                    key={itemCount}
                    initial={{ scale: 0.65, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.65, opacity: 0 }}
                    transition={{ duration: 0.18, ease: LUXE_CURVE }}
                    className="text-[11px] font-semibold tabular-nums leading-none text-[#E5D3B3]"
                  >
                    {itemCount.toLocaleString('fa-IR')}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>
      </header>

      {/* ============================================================
          DESKTOP HEADER (md+) — modern architectural glass flagship bar
          with sculpted navigation rail, live editorial mega-menu & refined controls
          ============================================================ */}
      <header
        onMouseLeave={handleScheduleCloseMega}
        className={`no-print hidden md:block sticky top-0 z-30 transition-[padding] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          scrolled ? 'pt-2.5 pb-1 px-4 lg:px-8' : 'pt-0 pb-0 px-0'
        }`}
      >
        <div
          className={`relative mx-auto transition-[max-width,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            scrolled
              ? 'max-w-[1380px] bg-[#F6F3ED]/94 backdrop-blur-2xl border border-[#CFC4B3] shadow-[0_18px_44px_-24px_rgba(20,25,21,0.3),inset_0_1px_0_rgba(255,255,255,0.85)]'
              : 'max-w-full bg-[#FCFBF8]/95 backdrop-blur-xl border-b border-[#D7CEC0] shadow-[inset_0_-1px_0_rgba(255,255,255,0.6)]'
          }`}
        >
          <div
            className={`max-w-[1440px] mx-auto px-6 lg:px-10 xl:px-12 flex items-center justify-between gap-6 lg:gap-8 transition-[height] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              scrolled ? 'h-[68px]' : 'h-[82px]'
            }`}
          >
            {/* Zone 1: Architectural Framed Brand Wordmark */}
            <button
              type="button"
              onClick={() => {
                setHoveredCategory(null);
                navigate({ page: 'home' });
              }}
              className="group relative flex flex-col items-center justify-center leading-none whitespace-nowrap shrink-0 px-4 py-2 focus-visible:outline-offset-4 active:scale-[0.98] transition-transform duration-150"
            >
              {/* Subtle resting architectural corner ticks */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-[#8B6A44]/75 group-hover:border-[#2D4739] transition-colors duration-200"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 w-2.5 h-2.5 border-b border-l border-[#8B6A44]/75 group-hover:border-[#2D4739] transition-colors duration-200"
              />
              {/* Animated full perimeter frame on hover */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 border border-[#2D4739]/0 group-hover:border-[#2D4739]/20 bg-[#ECE6DB]/0 group-hover:bg-[#ECE6DB]/70 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
              />
              <span className="relative z-10 font-display text-[25px] lg:text-[27px] font-bold tracking-[0.28em] pl-[0.28em] text-[#1C211D] leading-none">
                SAND
              </span>
              <span className="relative z-10 font-sans text-[9px] font-normal tracking-[0.38em] pl-[0.38em] text-[#8B6A44] leading-none mt-1.5 group-hover:text-[#2D4739] transition-colors">
                Minimals
              </span>
            </button>

            {/* Zone 2: Sculpted Floating Navigation Rail */}
            <LayoutGroup id="desktop-header-nav-rail">
              <nav
                aria-label="دسته‌بندی‌های اصلی"
                className="flex items-center gap-0.5 lg:gap-1 p-1 bg-[#ECE6DB]/85 border border-[#D7CEC0] shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] shrink-0"
              >
                {NAV_ITEMS.map((item) => {
                  const isActive = route.page === 'shop' && route.category === item.category;
                  const isHovered = hoveredCategory === item.category;
                  const highlighted = isHovered || (!hoveredCategory && isActive);
                  return (
                    <button
                      key={item.category}
                      type="button"
                      onMouseEnter={() => handleOpenMega(item.category)}
                      onFocus={() => handleOpenMega(item.category)}
                      onClick={() => {
                        setHoveredCategory(null);
                        navigate({ page: 'shop', category: item.category });
                      }}
                      aria-expanded={isHovered}
                      className={`relative h-10 px-3 lg:px-4 xl:px-5 flex items-center gap-1.5 text-[13px] lg:text-[14px] xl:text-[15px] whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-offset-[-2px] ${
                        highlighted
                          ? 'text-[#2D4739] font-medium'
                          : 'text-[#4E5249] hover:text-[#1C211D]'
                      }`}
                    >
                      {highlighted && (
                        <motion.span
                          layoutId="sand-desktop-nav-pill"
                          transition={{ duration: 0.22, ease: LUXE_CURVE }}
                          className="absolute inset-0 bg-[#FCFBF8] border border-[#C5B9A7] shadow-[0_2px_8px_-4px_rgba(20,25,21,0.18)]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`relative z-10 hidden lg:block w-3.5 h-3.5 stroke-[1.5] text-[#8B6A44] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          isHovered ? 'rotate-180 text-[#2D4739]' : ''
                        }`}
                      />
                    </button>
                  );
                })}
              </nav>
            </LayoutGroup>

            {/* Zone 3: Modern Desktop Utility Controls */}
            <div className="flex items-center gap-2 lg:gap-2.5 shrink-0">
              {/* Interactive Search Trigger (compact icon on md, sleek command trigger on lg+) */}
              <button
                type="button"
                onClick={() => {
                  setHoveredCategory(null);
                  setSearchOpen(true);
                }}
                aria-label="جستجوی محصولات"
                title="جستجو (Ctrl+K)"
                className="group h-10 px-2.5 lg:px-3.5 bg-[#ECE6DB]/75 hover:bg-[#E3DBCC] border border-[#D7CEC0] hover:border-[#C5B9A7] text-[#4E5249] hover:text-[#1C211D] flex items-center gap-2.5 transition-all duration-200 whitespace-nowrap shrink-0"
              >
                <Search className="w-[15px] h-[15px] stroke-[1.6] text-[#8B6A44] group-hover:text-[#2D4739] transition-colors shrink-0" />
                <span className="hidden lg:inline text-[12px] text-[#69675E] group-hover:text-[#1C211D] transition-colors">
                  جستجو
                </span>
                <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-[#765836] bg-[#FCFBF8] border border-[#D7CEC0] leading-none">
                  ⌘K
                </kbd>
              </button>

              {/* Account Trigger */}
              <button
                type="button"
                onClick={handleAccountClick}
                aria-label={userProfile ? 'حساب کاربری' : 'ورود به حساب کاربری'}
                title={userProfile ? userProfile.fullName || 'حساب کاربری' : 'ورود'}
                className={`group h-10 px-2.5 xl:px-3.5 border transition-all duration-200 whitespace-nowrap shrink-0 flex items-center gap-2 ${
                  userProfile
                    ? 'border-[#2D4739]/30 bg-[#E4ECE6]/70 hover:bg-[#E4ECE6] text-[#2D4739]'
                    : 'border-[#D7CEC0] hover:border-[#2D4739] bg-[#FCFBF8]/80 hover:bg-[#FCFBF8] text-[#1C211D]'
                }`}
              >
                <User
                  className={`w-[16px] h-[16px] shrink-0 transition-transform duration-200 group-hover:scale-[1.05] ${
                    userProfile ? 'stroke-[1.9]' : 'stroke-[1.45]'
                  }`}
                />
                <span className="hidden xl:inline text-[12px] font-medium max-w-[96px] truncate">
                  {userProfile ? accountFirstName || 'حساب من' : 'ورود'}
                </span>
              </button>

              {/* Signature Atelier Green Shopping Bag CTA */}
              <button
                type="button"
                onClick={() => {
                  setHoveredCategory(null);
                  setCartOpen(true);
                }}
                aria-label="سبد خرید"
                title="سبد خرید"
                className="group relative h-10 px-3.5 lg:px-4 bg-[#2D4739] hover:bg-[#22372C] text-[#FCFBF8] flex items-center gap-2.5 shadow-[0_6px_16px_-10px_rgba(20,25,21,0.65)] active:scale-[0.98] transition-all duration-200 whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="w-[15px] h-[15px] stroke-[1.6] shrink-0" />
                <span className="hidden lg:inline text-[12px] font-medium">سبد خرید</span>
                <AnimatePresence mode="popLayout">
                  {itemCount > 0 && (
                    <motion.span
                      key={itemCount}
                      initial={{ scale: 0.65, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.65, opacity: 0 }}
                      transition={{ duration: 0.18, ease: LUXE_CURVE }}
                      className="min-w-[20px] h-[20px] px-1.5 bg-[#C7A97F] text-[#141915] text-[11px] font-semibold flex items-center justify-center tabular-nums leading-none"
                    >
                      {itemCount.toLocaleString('fa-IR')}
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            </div>
          </div>

          {/* Editorial Mega-Menu Dropdown on Desktop Hover */}
          <DesktopMegaMenu
            activeItem={activeNavItem}
            categories={categories}
            products={products}
            loading={catalogLoading}
            onMouseEnter={handleKeepMegaOpen}
            onMouseLeave={handleScheduleCloseMega}
            onNavigateCategory={(category, sort) => {
              setHoveredCategory(null);
              navigate({ page: 'shop', category, ...(sort ? { sort } : {}) });
            }}
            onNavigateProduct={(slug) => {
              setHoveredCategory(null);
              navigate({ page: 'product', slug });
            }}
          />
        </div>
      </header>

      {/* Full-viewport backdrop veil for desktop mega-menu (outside blurred header) */}
      <AnimatePresence>
        {activeNavItem && (
          <motion.div
            key="desktop-mega-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: LUXE_CURVE }}
            onClick={() => setHoveredCategory(null)}
            className="hidden md:block fixed inset-0 z-20 bg-[#141915]/25 backdrop-blur-[2px] no-print"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Editorial Mobile Slide-Over Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden no-print">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: LUXE_CURVE }}
              onClick={() => setMobileMenuOpen(false)}
              className="absolute inset-0 bg-[#141915]/50 backdrop-blur-[3px]"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="منوی ناوبری"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.26, ease: LUXE_CURVE }}
              className="absolute top-0 right-0 bottom-0 w-[300px] max-w-[85vw] bg-[#F6F3ED] flex flex-col justify-between border-l border-[#C5B9A7] shadow-[0_0_48px_rgba(20,25,21,0.34)] overflow-hidden"
            >
              <div className="flex flex-col min-h-0 flex-1 overflow-y-auto">
                {/* Midnight Pine Drawer Header Band */}
                <div className="bg-[#141915] text-[#F4F0E8] px-6 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="font-display text-2xl font-bold tracking-[0.26em] leading-none">
                        SAND
                      </div>
                      <div className="font-sans text-[9px] font-light tracking-[0.34em] text-[#C7A97F]">
                        Minimals
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(false)}
                      aria-label="بستن منو"
                      className="w-10 h-10 -ml-2 flex items-center justify-center border border-[#2D3830] text-[#E6E0D3] active:bg-white/10 active:scale-95 transition-all"
                    >
                      <X className="w-4 h-4 stroke-[1.5]" />
                    </button>
                  </div>
                  <div className="mt-4 pt-3.5 border-t border-[#263028] flex items-center justify-between text-xs">
                    <span className="text-[#C6C3B7] truncate">
                      {userProfile
                        ? `خوش آمدید، ${accountFirstName || 'مشتری عزیز'}`
                        : 'پوشاک مردانه مینیمال و کژوال'}
                    </span>
                    <span className="font-display text-[10px] tracking-[0.22em] text-[#C7A97F] shrink-0">
                      2026
                    </span>
                  </div>
                </div>

                {/* Numbered Editorial Category Index */}
                <nav className="px-6 py-4 flex flex-col divide-y divide-[#E3DBCC]">
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, delay: 0.03, ease: LUXE_CURVE }}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate({ page: 'shop', category: 'all' });
                    }}
                    className="py-3.5 text-right flex items-center justify-between gap-3 active:bg-[#ECE6DB] transition-colors"
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="font-display text-xs text-[#8B6A44] tabular-nums w-5">
                        00
                      </span>
                      <span className="text-[15px] font-semibold text-[#1C211D]">همه محصولات</span>
                    </div>
                    <ChevronLeft className="w-4 h-4 text-[#8B6A44] stroke-[1.5]" />
                  </motion.button>
                  {NAV_ITEMS.map((item, idx) => {
                    const isActive = route.page === 'shop' && route.category === item.category;
                    return (
                      <motion.button
                        key={item.category}
                        type="button"
                        initial={{ opacity: 0, x: 14 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.2, delay: 0.05 + idx * 0.03, ease: LUXE_CURVE }}
                        onClick={() => {
                          setMobileMenuOpen(false);
                          navigate({ page: 'shop', category: item.category });
                        }}
                        className="py-3.5 text-right flex items-center justify-between gap-3 active:bg-[#ECE6DB] transition-colors"
                      >
                        <div className="flex items-baseline gap-3 min-w-0">
                          <span className="font-display text-xs text-[#8B6A44]/85 tabular-nums w-5 shrink-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <div className="flex flex-col items-start min-w-0">
                            <span
                              className={`text-[15px] leading-snug ${
                                isActive ? 'text-[#2D4739] font-semibold' : 'text-[#3A3E36] font-normal'
                              }`}
                            >
                              {item.label}
                            </span>
                            <span className="font-display text-[9px] tracking-[0.22em] text-[#8B6A44]/80 leading-none mt-0.5">
                              {item.enSubtitle}
                            </span>
                          </div>
                        </div>
                        <ChevronLeft className="w-4 h-4 text-[#C5B9A7] stroke-[1.4] shrink-0" />
                      </motion.button>
                    );
                  })}
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, delay: 0.05 + NAV_ITEMS.length * 0.03, ease: LUXE_CURVE }}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate({ page: 'contact' });
                    }}
                    className="py-3.5 text-right flex items-center justify-between gap-3 active:bg-[#ECE6DB] transition-colors"
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="font-display text-xs text-[#8B6A44]/85 tabular-nums w-5">
                        0{NAV_ITEMS.length + 1}
                      </span>
                      <span className="text-[14px] text-[#4E5249]">فروشگاه حضوری و تماس</span>
                    </div>
                    <ChevronLeft className="w-4 h-4 text-[#C5B9A7] stroke-[1.4]" />
                  </motion.button>
                </nav>
              </div>

              {/* Drawer Footer Actions */}
              <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] border-t border-[#D7CEC0] bg-[#ECE6DB]/90 space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleAccountClick();
                  }}
                  className="w-full min-h-[46px] py-3 bg-[#2D4739] text-[#FCFBF8] text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#22372C] active:scale-[0.985] transition-all duration-150"
                >
                  <User className="w-4 h-4 stroke-[1.5]" />
                  <span>{userProfile ? 'پنل حساب کاربری' : 'ورود / عضویت'}</span>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
