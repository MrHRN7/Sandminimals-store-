import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowLeft, RefreshCw, Ruler, ShieldCheck, Star, Store, Truck } from 'lucide-react';
import { getSavedTopSizeLabel, HeroSizeFinderModal } from '../components/HeroSizeFinderModal.tsx';
import { LUXE_EASE, Reveal, StaggerGroup, StaggerItem } from '../components/MotionPrimitives.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductSkeletonGrid } from '../components/ProductSkeleton.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { useStore } from '../store/useStore.ts';
import type { ProductDTO } from '../types/store.ts';

interface FeaturedReview {
  id: number;
  authorName: string;
  city: string | null;
  rating: number;
  comment: string;
  isVerifiedPurchase: boolean;
  productTitleFa: string;
  productSlug: string;
}

const HERO_IMAGE = '/src/assets/images/hero_sand_collection_1797965920786.jpg';

const HIGHLIGHTS = [
  {
    key: 'new',
    label: 'جدیدترین‌ها',
    image: '/src/assets/images/hero_sand_collection_1797965920786.jpg',
    action: 'shop-new',
  },
  {
    key: 'knitwear',
    label: 'بافت',
    image: '/src/assets/images/product_merino_knitwear_1797965922563.jpg',
    action: 'shop-knitwear',
  },
  {
    key: 'autumn-winter',
    label: 'پاییزه و زمستانه',
    image: '/src/assets/images/product_autumn_coat_1797965922972.jpg',
    action: 'shop-autumn-winter',
  },
  {
    key: 'trousers',
    label: 'شلوار',
    image: '/src/assets/images/product_tailored_trousers_1797965923376.jpg',
    action: 'shop-trousers',
  },
  {
    key: 'shirt',
    label: 'پیراهن',
    image: '/src/assets/images/product_linen_shirt_1797965921441.jpg',
    action: 'shop-shirt',
  },
  {
    key: 'tshirt',
    label: 'تیشرت',
    image: '/src/assets/images/product_heavy_tshirt_1797965921945.jpg',
    action: 'shop-tshirt',
  },
  {
    key: 'trust',
    label: 'اعتماد شما',
    image: '/src/assets/images/product_linen_shirt_1797965921441.jpg',
    action: 'trust-section',
  },
] as const;

const ADVANTAGES = [
  {
    icon: Truck,
    title: 'ارسال فوری سراسری',
    description: 'ارسال همان‌روز با پیک در تهران و پست پیشتاز یا تیپاکس به سراسر کشور.',
  },
  {
    icon: ShieldCheck,
    title: 'تضمین کیفیت پارچه و دوخت',
    description: 'استفاده از الیاف طبیعی لینن، پنبه سنگین و پشم مرینو با کنترل کیفیت دقیق.',
  },
  {
    icon: RefreshCw,
    title: 'امکان تعویض سایز',
    description: 'درخواست ساده تعویض سایز از داخل پنل کاربری تا ۷ روز پس از تحویل.',
  },
  {
    icon: Store,
    title: 'امکان خرید حضوری',
    description: 'بازدید و پرو مستقیم محصولات در فروشگاه تهران، سلطان آباد، خیابان مدرسه.',
  },
];

export function HomePage() {
  usePageSeo({
    title: 'SAND MINIMALS | خرید پوشاک مردانه مینیمال و کژوال - sandminimals',
    description:
      'خرید آنلاین پوشاک مردانه مدرن، مینیمال و کژوال از سند مینیمالز؛ پیراهن لینن، شلوار پیلی‌دار، تیشرت سنگین‌پنبه، بافت و کالکشن زمستانه با ارسال فوری سراسری و تعویض سایز.',
    canonicalPath: '/',
    ogType: 'website',
    ogImage: HERO_IMAGE,
  });

  const navigate = useStore((s) => s.navigate);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [winterDeals, setWinterDeals] = useState<ProductDTO[]>([]);
  const [reviews, setReviews] = useState<FeaturedReview[]>([]);
  const [activeTab, setActiveTab] = useState<'new' | 'best_seller'>('new');
  const [loading, setLoading] = useState(true);
  const [loadingWinter, setLoadingWinter] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retrySeed, setRetrySeed] = useState(0);
  const [sizeFinderOpen, setSizeFinderOpen] = useState(false);
  const [savedTopSize, setSavedTopSize] = useState<string | null>(() => getSavedTopSizeLabel());
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(heroScroll, [0, 1], ['0%', '14%']);
  const heroContentOpacity = useTransform(heroScroll, [0, 0.7], [1, 0.2]);
  const heroContentY = useTransform(heroScroll, [0, 1], ['0%', '18%']);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/products?discounted=true&sort=newest&limit=8', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('failed');
        return res.json();
      })
      .then((data: { products?: ProductDTO[] }) => {
        const list = data.products ?? [];
        const winterOnly = list.filter(
          (p) =>
            p.categorySlug === 'autumn-winter' ||
            p.slug === 'oatmeal-shawl-merino-cardigan',
        );
        setWinterDeals((winterOnly.length >= 4 ? winterOnly : list).slice(0, 4));
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        console.error('Failed to load winter deals:', err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingWinter(false);
      });
    return () => {
      controller.abort();
    };
  }, [retrySeed]);

  useEffect(() => {
    const controller = new AbortController();
    const loadData = async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const [prodRes, revRes] = await Promise.all([
          fetch(`/api/products?sort=${activeTab === 'best_seller' ? 'best_seller' : 'newest'}&limit=8`, {
            signal: controller.signal,
          }),
          fetch('/api/reviews/featured', { signal: controller.signal }),
        ]);
        if (!prodRes.ok) throw new Error('failed');
        const prodData = (await prodRes.json()) as { products?: ProductDTO[] };
        const revData = revRes.ok ? ((await revRes.json()) as { reviews?: FeaturedReview[] }) : {};
        setProducts(prodData.products ?? []);
        if (revData.reviews) setReviews(revData.reviews);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        console.error('Failed to load homepage data:', err);
        setLoadError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void loadData();
    return () => {
      controller.abort();
    };
  }, [activeTab, retrySeed]);

  const handleHighlightClick = (key: string) => {
    if (key === 'trust') {
      document.getElementById('social-proof')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    navigate({ page: 'shop', category: key });
  };

  return (
    <div className="bg-white">
      {/* 1. Hero Campaign */}
      <section
        ref={heroRef}
        className="relative w-full h-[78vh] min-h-[520px] max-h-[780px] bg-[#E8E2D8] overflow-hidden"
      >
        <motion.div
          style={{ y: heroImageY }}
          className="absolute inset-0 w-full h-full will-change-transform"
        >
          <SafeImage
            src={HERO_IMAGE}
            alt="کالکشن جدید پوشاک مردانه مینیمال سند مینیمالز"
            loading="eager"
            fetchPriority="high"
            variant="hero"
            className="w-full h-full object-cover object-[center_20%] animate-kenburns"
          />
        </motion.div>
        <div
          className="absolute inset-0 bg-gradient-to-l from-black/72 via-black/38 to-black/10"
          aria-hidden="true"
        />

        <div className="absolute inset-0 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 flex items-center">
          <motion.div
            style={{ opacity: heroContentOpacity, y: heroContentY }}
            className="max-w-xl space-y-5 text-white will-change-transform"
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.05, ease: LUXE_EASE }}
              className="font-display text-sm sm:text-base tracking-[0.26em] text-white/90"
            >
              SAND MINIMALS · 2026
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.14, ease: LUXE_EASE }}
              className="text-3xl sm:text-5xl lg:text-[54px] font-semibold leading-[1.22] [text-wrap:balance]"
            >
              ساده‌پوشی؛ امضای شیک‌پوشی مردانه
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24, ease: LUXE_EASE }}
              className="text-sm sm:text-base text-white/85 leading-7 max-w-md"
            >
              مجموعه جدید پیراهن‌های لینن، شلوارهای پیلی‌دار و بافت‌های شنی با پارچه‌های طبیعی و برش دقیق.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.34, ease: LUXE_EASE }}
              className="pt-2 flex flex-wrap items-center gap-3"
            >
              <button
                type="button"
                onClick={() => navigate({ page: 'shop', category: 'new' })}
                className="group inline-flex items-center gap-3 bg-white text-[#1A1A1A] px-7 py-3.5 text-sm font-medium hover:bg-[#F7F5F2] active:scale-[0.98] transition-all duration-200 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.4)]"
              >
                <span>مشاهده کالکشن</span>
                <ArrowLeft className="w-4 h-4 stroke-[1.6] transition-transform duration-200 group-hover:-translate-x-1" />
              </button>
              <button
                type="button"
                onClick={() => setSizeFinderOpen(true)}
                className="group inline-flex items-center gap-2.5 border border-white/45 bg-black/25 backdrop-blur-sm text-white px-5 py-3.5 text-sm font-medium hover:bg-white/15 hover:border-white/80 active:scale-[0.98] transition-all duration-200"
              >
                <Ruler className="w-4 h-4 stroke-[1.5] text-white/90 transition-transform duration-200 group-hover:scale-105" />
                <span>
                  {savedTopSize ? `راهنمای سایز (${savedTopSize})` : 'راهنمای سایز'}
                </span>
              </button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* 2. Quick Category Highlights (Instagram style) */}
      <section
        aria-label="دسته‌بندی سریع"
        className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-10 sm:py-12 border-b border-[#EFECE6]"
      >
        <StaggerGroup
          stagger={0.025}
          delayChildren={0}
          className="flex items-start justify-start sm:justify-center gap-5 sm:gap-8 overflow-x-auto no-scrollbar pb-2"
        >
          {HIGHLIGHTS.map((item) => (
            <StaggerItem key={item.key} y={10} className="shrink-0">
              <button
                type="button"
                onClick={() => handleHighlightClick(item.key)}
                className="group flex flex-col items-center gap-2.5 shrink-0 active:scale-95 transition-transform duration-150"
              >
                <div className="w-[74px] h-[74px] sm:w-[86px] sm:h-[86px] rounded-full p-[3px] border border-[#D4CBBF] group-hover:border-[#1A1A1A] transition-all duration-300 group-hover:shadow-[0_6px_18px_-10px_rgba(26,26,26,0.28)]">
                  <div className="w-full h-full rounded-full overflow-hidden bg-[#F7F5F2]">
                    {item.key === 'trust' ? (
                      <div className="w-full h-full bg-[#1A1A1A] text-white flex flex-col items-center justify-center transition-transform duration-300 group-hover:scale-105">
                        <Star className="w-5 h-5 fill-white stroke-white mb-0.5" />
                        <span className="text-[10px] tabular-nums">۴.۹ / ۵</span>
                      </div>
                    ) : (
                      <SafeImage
                        src={item.image}
                        alt={item.label}
                        variant="thumb"
                        loading="eager"
                        className="w-full h-full object-cover object-top group-hover:scale-110 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      />
                    )}
                  </div>
                </div>
                <span className="text-xs font-medium text-[#4A4A4A] group-hover:text-[#1A1A1A] whitespace-nowrap transition-colors">
                  {item.label}
                </span>
              </button>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </section>

      {/* 3. Featured Collection Grid (Best Sellers / New Arrivals) */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10">
          <div className="space-y-2">
            <div className="text-xs text-[#8C7A6B]">منتخب فصل</div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#1A1A1A]">
              جدیدترین و پرفروش‌ترین‌ها
            </h2>
          </div>

          <div className="flex items-center gap-6">
            <div className="relative flex items-center gap-1 p-1 bg-[#F7F5F2]">
              {(['new', 'best_seller'] as const).map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`relative px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap z-10 ${
                      isActive ? 'text-[#1A1A1A]' : 'text-[#5A5550] hover:text-[#1A1A1A]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="home-featured-tab"
                        transition={{ duration: 0.28, ease: LUXE_EASE }}
                        className="absolute inset-0 bg-white shadow-xs -z-10"
                      />
                    )}
                    {tab === 'new' ? 'جدیدترین‌ها' : 'پرفروش‌ترین‌ها'}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => navigate({ page: 'shop', category: 'all' })}
              className="group hidden sm:inline-flex items-center gap-1.5 text-sm text-[#1A1A1A] border-b border-[#1A1A1A] pb-0.5 hover:opacity-70 transition-opacity whitespace-nowrap"
            >
              <span>همه محصولات</span>
              <ArrowLeft className="w-4 h-4 stroke-[1.5] transition-transform duration-200 group-hover:-translate-x-1" />
            </button>
          </div>
        </Reveal>

        {loading ? (
          <ProductSkeletonGrid count={4} />
        ) : loadError ? (
          <div className="py-16 text-center space-y-3 bg-[#FAF8F5] border border-[#EFECE6]">
            <p className="text-sm text-[#5A5550]">در دریافت محصولات مشکلی پیش آمد.</p>
            <button
              type="button"
              onClick={() => setRetrySeed((s) => s + 1)}
              className="px-5 py-2.5 bg-[#1A1A1A] text-white text-xs font-medium"
            >
              تلاش مجدد
            </button>
          </div>
        ) : (
          <StaggerGroup
            key={activeTab}
            stagger={0.025}
            className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10"
          >
            {products.slice(0, 8).map((product) => (
              <StaggerItem key={product.id}>
                <ProductCard product={product} />
              </StaggerItem>
            ))}
          </StaggerGroup>
        )}

        <div className="mt-10 sm:hidden text-center">
          <button
            type="button"
            onClick={() => navigate({ page: 'shop', category: 'all' })}
            className="w-full py-3.5 border border-[#1A1A1A] text-sm font-medium text-[#1A1A1A] active:scale-[0.985] transition-transform"
          >
            مشاهده همه محصولات
          </button>
        </div>
      </section>

      {/* 3.5 Winter Collection Special Discounts */}
      <section className="bg-[#FAF8F5] border-t border-[#EFECE6] [content-visibility:auto] [contain-intrinsic-size:auto_620px]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10">
            <div className="space-y-2">
              <div className="text-xs text-[#8C7A6B]">پیشنهاد محدود فصل</div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#1A1A1A]">
                کالکشن زمستانه با تخفیف ویژه
              </h2>
              <p className="text-sm text-[#5A5550] max-w-lg">
                تخفیف تا ۲۰ درصد روی پافر مات، پالتو کشمیر، کاردیگان مرینو و اورشرت فلانل جدید کالکشن زمستانه.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate({ page: 'shop', category: 'autumn-winter' })}
              className="group inline-flex items-center gap-1.5 text-sm text-[#1A1A1A] border-b border-[#1A1A1A] pb-0.5 hover:opacity-70 transition-opacity whitespace-nowrap self-start sm:self-auto"
            >
              <span>مشاهده کالکشن زمستانه</span>
              <ArrowLeft className="w-4 h-4 stroke-[1.5] transition-transform duration-200 group-hover:-translate-x-1" />
            </button>
          </Reveal>

          {loadingWinter ? (
            <ProductSkeletonGrid count={4} />
          ) : (
            <StaggerGroup
              inView
              stagger={0.025}
              className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10"
            >
              {winterDeals.map((product) => (
                <StaggerItem key={product.id}>
                  <ProductCard product={product} />
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}
        </div>
      </section>

      {/* 4. Social Proof ("اعتماد شما") + Brand Advantages */}
      <section id="social-proof" className="bg-[#F7F5F2] border-y border-[#EFECE6] [content-visibility:auto] [contain-intrinsic-size:auto_680px]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-20">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              <div className="text-xs text-[#8C7A6B]">اعتماد شما</div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#1A1A1A]">
                تجربه خریداران واقعی سند مینیمالز
              </h2>
            </div>
            <div className="text-sm text-[#5A5550] flex items-center gap-2 tabular-nums">
              <Star className="w-4 h-4 fill-[#1A1A1A] stroke-[#1A1A1A]" />
              <span className="font-semibold text-[#1A1A1A]">۴.۹ از ۵</span>
              <span aria-hidden="true">·</span>
              <span>بر پایه رضایت مشتریان آنلاین و حضوری</span>
            </div>
          </Reveal>

          <StaggerGroup inView stagger={0.03} className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {reviews.slice(0, 3).map((review) => (
              <StaggerItem key={review.id}>
                <article className="h-full bg-white p-5 sm:p-7 border border-[#E8E3DC] flex flex-col justify-between gap-5 sm:gap-6 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:shadow-[0_14px_30px_-20px_rgba(26,26,26,0.18)] hover:border-[#D4CBBF] active:bg-[#FAF8F5]">
                  <div className="space-y-4">
                    <div className="flex items-center gap-0.5" aria-label={`امتیاز ${review.rating} از ۵`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < review.rating
                              ? 'fill-[#1A1A1A] stroke-[#1A1A1A]'
                              : 'stroke-[#D4CBBF]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-sm text-[#3A3632] leading-7">{review.comment}</p>
                  </div>

                  <div className="pt-4 border-t border-[#F4F1EC] flex items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5">
                      <div className="font-semibold text-[#1A1A1A]">{review.authorName}</div>
                      <div className="text-[#78716A]">
                        {review.city || 'تهران'}
                        {review.isVerifiedPurchase && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>خریدار تاییدشده</span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'product', slug: review.productSlug })}
                      className="text-[#8C7A6B] hover:text-[#1A1A1A] underline underline-offset-4 truncate max-w-[130px]"
                    >
                      {review.productTitleFa}
                    </button>
                  </div>
                </article>
              </StaggerItem>
            ))}
          </StaggerGroup>

          {/* Purchase advantages strip */}
          <StaggerGroup
            inView
            stagger={0.06}
            className="mt-12 sm:mt-16 pt-10 sm:pt-12 border-t border-[#E4DFD7] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8"
          >
            {ADVANTAGES.map((adv) => {
              const Icon = adv.icon;
              return (
                <StaggerItem key={adv.title} y={12}>
                  <div className="group space-y-3">
                    <Icon className="w-5 h-5 stroke-[1.4] text-[#1A1A1A] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:text-[#8C7A6B]" />
                    <h3 className="text-sm font-semibold text-[#1A1A1A]">{adv.title}</h3>
                    <p className="text-xs leading-6 text-[#5A5550]">{adv.description}</p>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        </div>
      </section>
      <HeroSizeFinderModal
        isOpen={sizeFinderOpen}
        onClose={() => setSizeFinderOpen(false)}
        onSavedProfile={({ topSize }) => setSavedTopSize(topSize)}
      />
    </div>
  );
}
