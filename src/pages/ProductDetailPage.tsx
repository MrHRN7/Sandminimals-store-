import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  RefreshCw,
  Ruler,
  Share2,
  ShieldCheck,
  Star,
  Truck,
  ZoomIn,
  X,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { ShopTheLook } from '../components/ShopTheLook.tsx';
import { SizeGuideModal } from '../components/SizeGuideModal.tsx';
import { authFetch } from '../lib/firebase.ts';
import { formatDateFa, formatPrice } from '../lib/format.ts';
import { usePageSeo } from '../lib/seo.ts';
import { useStore } from '../store/useStore.ts';
import type { ProductDTO, ProductDetailDTO } from '../types/store.ts';

interface ProductDetailPageProps {
  slug: string;
}

export function ProductDetailPage({ slug }: ProductDetailPageProps) {
  const navigate = useStore((s) => s.navigate);
  const addToCart = useStore((s) => s.addToCart);
  const userProfile = useStore((s) => s.userProfile);
  const setAuthModalOpen = useStore((s) => s.setAuthModalOpen);
  const wishlistIds = useStore((s) => s.wishlistIds);
  const setWishlistIds = useStore((s) => s.setWishlistIds);
  const recentSlugs = useStore((s) => s.recentSlugs);
  const addRecentSlug = useStore((s) => s.addRecentSlug);
  const showToast = useStore((s) => s.showToast);

  const [product, setProduct] = useState<ProductDetailDTO | null>(null);
  const [recentProducts, setRecentProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [activeImage, setActiveImage] = useState('');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Review form
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewCity, setReviewCity] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Back-in-stock notification
  const [notifyContact, setNotifyContact] = useState('');
  const [notifySubmitting, setNotifySubmitting] = useState(false);
  const [notifySaved, setNotifySaved] = useState(false);

  useEffect(() => {
    let active = true;
    const loadProduct = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(slug)}`);
        if (!res.ok) throw new Error('محصول مورد نظر یافت نشد.');
        const data = (await res.json()) as { product: ProductDetailDTO };
        if (!active) return;
        const p = data.product;
        setProduct(p);
        addRecentSlug(p.slug);
        const firstVariant = p.variants.find((v) => v.stock > 0) ?? p.variants[0];
        if (firstVariant) {
          setSelectedColor(firstVariant.colorName);
          setSelectedSize(firstVariant.size);
          setActiveImage(firstVariant.imageUrl || p.images[0] || '');
        } else {
          setActiveImage(p.images[0] || '');
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'خطا در دریافت محصول');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProduct();
    return () => {
      active = false;
    };
  }, [slug, addRecentSlug]);

  useEffect(() => {
    const others = recentSlugs.filter((s) => s !== slug).slice(0, 4);
    if (others.length === 0) {
      setRecentProducts([]);
      return;
    }
    let active = true;
    fetch('/api/products?limit=40')
      .then((res) => res.json())
      .then((data: { products?: ProductDTO[] }) => {
        if (!active || !data.products) return;
        const map = new Map(data.products.map((item) => [item.slug, item]));
        setRecentProducts(
          others.map((s) => map.get(s)).filter((item): item is ProductDTO => Boolean(item)),
        );
      })
      .catch(() => {
        // silent fallback
      });
    return () => {
      active = false;
    };
  }, [recentSlugs, slug]);

  const colors = useMemo(() => {
    if (!product) return [];
    const map = new Map<string, { name: string; hex: string; imageUrl: string }>();
    for (const v of product.variants) {
      if (!map.has(v.colorName)) {
        map.set(v.colorName, { name: v.colorName, hex: v.colorHex, imageUrl: v.imageUrl });
      }
    }
    return Array.from(map.values());
  }, [product]);

  const sizesForColor = useMemo(() => {
    if (!product) return [];
    const order = ['S', 'M', 'L', 'XL', 'XXL'];
    return product.variants
      .filter((v) => v.colorName === selectedColor)
      .sort((a, b) => order.indexOf(a.size) - order.indexOf(b.size));
  }, [product, selectedColor]);

  const activeVariant = useMemo(() => {
    if (!product) return null;
    return (
      product.variants.find((v) => v.colorName === selectedColor && v.size === selectedSize) ??
      sizesForColor[0] ??
      null
    );
  }, [product, selectedColor, selectedSize, sizesForColor]);

  const productFaqs = useMemo(() => {
    if (!product) return [];
    return [
      {
        q: `راهنمای انتخاب سایز ${product.titleFa} چگونه است؟`,
        a: `این مدل دارای تن‌خور «${product.fit}» است. برای انتخاب دقیق می‌توانید دکمه «جدول راهنمای سایز» را باز کرده و اندازه‌ها را به سانتی‌متر با لباس فعلی خود مقایسه کنید.`,
      },
      {
        q: 'جنس پارچه و نحوه شستشوی این محصول چیست؟',
        a: `${product.fabric}. دستورالعمل نگهداری: ${product.careInstructions}.`,
      },
      {
        q: 'آیا امکان تعویض سایز و ارسال فوری وجود دارد؟',
        a: 'بله، سفارش‌های تهران با پیک فوری و شهرستان‌ها با پست پیشتاز/تیپاکس ارسال می‌شوند و تا ۷ روز پس از تحویل امکان درخواست تعویض سایز از پنل کاربری وجود دارد.',
      },
    ];
  }, [product]);

  usePageSeo({
    title: product
      ? `${product.titleFa} | خرید ${product.categoryNameFa} مردانه سند مینیمالز - sandminimals`
      : 'مشاهده محصول | SAND MINIMALS',
    description: product
      ? `${product.description} ارسال فوری به سراسر کشور و امکان تعویض سایز از فروشگاه سند مینیمالز.`
      : 'جزئیات محصول پوشاک مردانه مینیمال در فروشگاه سند مینیمالز.',
    canonicalPath: product ? `/products/${product.slug}` : `/products/${slug}`,
    ogType: 'product',
    ogImage: product?.images[0],
    schemas: product
      ? [
          {
            id: 'product',
            data: {
              '@context': 'https://schema.org',
              '@type': 'Product',
              name: product.titleFa,
              alternateName: product.titleEn,
              sku: activeVariant?.sku || product.slug.toUpperCase(),
              description: product.description,
              image: product.images.map((img) =>
                img.startsWith('http') ? img : `${window.location.origin}${img}`,
              ),
              brand: { '@type': 'Brand', name: 'SAND MINIMALS' },
              offers: {
                '@type': 'Offer',
                url: `${window.location.origin}/products/${product.slug}`,
                priceCurrency: 'IRR',
                price: product.price * 10,
                availability:
                  product.totalStock > 0
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
              },
              ...(product.reviewCount > 0
                ? {
                    aggregateRating: {
                      '@type': 'AggregateRating',
                      ratingValue: product.ratingAvg,
                      reviewCount: product.reviewCount,
                    },
                  }
                : {}),
              ...(product.reviews.length > 0
                ? {
                    review: product.reviews.slice(0, 5).map((r) => ({
                      '@type': 'Review',
                      author: { '@type': 'Person', name: r.authorName },
                      reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5 },
                      reviewBody: r.comment,
                    })),
                  }
                : {}),
            },
          },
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
                  name: product.categoryNameFa,
                  item: `${window.location.origin}/category/${product.categorySlug}`,
                },
                {
                  '@type': 'ListItem',
                  position: 3,
                  name: product.titleFa,
                  item: `${window.location.origin}/products/${product.slug}`,
                },
              ],
            },
          },
          {
            id: 'faq',
            data: {
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: productFaqs.map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
            },
          },
        ]
      : [],
  });

  const galleryImages = useMemo(() => {
    if (!product) return [];
    const set = new Set<string>(product.images);
    for (const v of product.variants) {
      if (v.imageUrl) set.add(v.imageUrl);
    }
    return Array.from(set);
  }, [product]);

  useEffect(() => {
    if (!zoomOpen || galleryImages.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoomOpen(false);
        return;
      }
      if (galleryImages.length <= 1) return;
      const idx = Math.max(0, galleryImages.indexOf(activeImage));
      if (e.key === 'ArrowLeft') {
        setActiveImage(galleryImages[(idx + 1) % galleryImages.length]);
      } else if (e.key === 'ArrowRight') {
        setActiveImage(galleryImages[(idx - 1 + galleryImages.length) % galleryImages.length]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomOpen, galleryImages, activeImage]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 animate-pulse">
          <div className="aspect-[3/4] bg-[#E8E0D3]" />
          <div className="space-y-6 pt-4">
            <div className="h-4 w-1/4 bg-[#E8E0D3]" />
            <div className="h-8 w-3/4 bg-[#E8E0D3]" />
            <div className="h-6 w-1/3 bg-[#E8E0D3]" />
            <div className="h-24 w-full bg-[#E8E0D3]" />
            <div className="h-12 w-full bg-[#E8E0D3]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-24 text-center space-y-4">
        <h1 className="text-xl font-semibold text-[#1C211D]">{error || 'محصول یافت نشد.'}</h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop', category: 'all' })}
          className="px-6 py-3 bg-[#1C211D] text-white text-sm"
        >
          بازگشت به فروشگاه
        </button>
      </div>
    );
  }

  const isWished = wishlistIds.includes(product.id);

  const handleSelectColor = (name: string, imgUrl: string) => {
    setSelectedColor(name);
    setNotifySaved(false);
    if (imgUrl) setActiveImage(imgUrl);
    const matching = product.variants.find((v) => v.colorName === name && v.size === selectedSize);
    if (!matching) {
      const firstAvail =
        product.variants.find((v) => v.colorName === name && v.stock > 0) ??
        product.variants.find((v) => v.colorName === name);
      if (firstAvail) setSelectedSize(firstAvail.size);
    }
  };

  const handleAddToCart = () => {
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
  };

  const handleToggleWishlist = async () => {
    if (!userProfile) {
      setAuthModalOpen(true);
      showToast('برای ذخیره در علاقه‌مندی‌ها وارد شوید.', 'info');
      return;
    }
    try {
      const res = await authFetch('/api/wishlist/toggle', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id }),
      });
      const data = (await res.json()) as { added?: boolean; wishlistIds?: number[]; error?: string };
      if (!res.ok) throw new Error(data.error);
      if (data.wishlistIds) setWishlistIds(data.wishlistIds);
      showToast(data.added ? 'به علاقه‌مندی‌ها اضافه شد.' : 'از علاقه‌مندی‌ها حذف شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در سرور', 'error');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) {
      setAuthModalOpen(true);
      return;
    }
    if (reviewComment.trim().length < 5) {
      showToast('لطفاً نظر خود را با حداقل ۵ حرف بنویسید.', 'info');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await authFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          productId: product.id,
          authorName:
            userProfile.fullName ||
            (userProfile.email ? userProfile.email.split('@')[0] : '') ||
            'مشتری سند',
          city: reviewCity.trim() || null,
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'ثبت نظر انجام نشد.');
      setReviewComment('');
      setReviewCity('');
      showToast('نظر شما با موفقیت ثبت شد.', 'success');
      const refresh = await fetch(`/api/products/${encodeURIComponent(slug)}`);
      if (refresh.ok) {
        const freshData = (await refresh.json()) as { product?: ProductDetailDTO };
        if (freshData.product) setProduct(freshData.product);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ثبت نظر', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/products/${product.slug}`;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: `${product.titleFa} | SAND MINIMALS`,
          text: product.subtitle || product.titleFa,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // User dismissed share sheet or share API unavailable
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('لینک محصول در حافظه کپی شد.', 'success');
    } catch {
      showToast('امکان کپی خودکار لینک در این مرورگر نبود.', 'info');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-8 sm:py-12 pb-28 lg:pb-12">
      {/* Breadcrumb */}
      <nav aria-label="مسیر صفحه" className="flex items-center gap-2 text-xs text-[#69675E] mb-8">
        <button type="button" onClick={() => navigate({ page: 'home' })} className="hover:text-[#1C211D]">
          خانه
        </button>
        <ChevronLeft className="w-3.5 h-3.5" />
        <button
          type="button"
          onClick={() => navigate({ page: 'shop', category: product.categorySlug })}
          className="hover:text-[#1C211D]"
        >
          {product.categoryNameFa}
        </button>
        <ChevronLeft className="w-3.5 h-3.5" />
        <span className="text-[#1C211D] truncate">{product.titleFa}</span>
      </nav>

      {/* Main 2-column Contiguous PDP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[3/4] bg-[#ECE6DB] overflow-hidden group">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeImage}
                initial={{ opacity: 0.2, scale: 1.015 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.2 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="w-full h-full"
              >
                <SafeImage
                  src={activeImage}
                  alt={`${product.titleFa} مردانه مینیمال سند مینیمالز - رنگ ${selectedColor}`}
                  loading="eager"
                  fetchPriority="high"
                  variant="detail"
                  className="w-full h-full object-cover object-top"
                />
              </motion.div>
            </AnimatePresence>
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="بزرگ‌نمایی تصویر"
              className="absolute bottom-4 left-4 bg-[#FCFBF8]/94 backdrop-blur-sm p-2.5 text-[#1C211D] hover:bg-[#FCFBF8] active:scale-95 transition-all"
            >
              <ZoomIn className="w-4 h-4 stroke-[1.5]" />
            </button>
          </div>

          {galleryImages.length > 1 && (
            <div className="flex gap-3 overflow-x-auto no-scrollbar">
              {galleryImages.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={`w-20 aspect-[3/4] shrink-0 bg-[#ECE6DB] overflow-hidden border transition-colors ${
                    activeImage === img ? 'border-[#1C211D]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <SafeImage src={img} alt={`${product.titleFa} تصویر ${i + 1}`} variant="thumb" className="w-full h-full object-cover object-top" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-7">
          <div className="space-y-2 pb-6 border-b border-[#E3DBCC]">
            <div className="flex items-center justify-between text-xs text-[#69675E]">
              <span>{product.categoryNameFa}</span>
              <span className="font-display tracking-[0.14em]">{product.titleEn}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#1C211D] leading-snug">
              {product.titleFa}
            </h1>
            {product.subtitle && <p className="text-sm text-[#4E5249]">{product.subtitle}</p>}

            <div className="pt-3 flex items-center justify-between gap-4">
              <div className="flex items-baseline gap-3 tabular-nums">
                <span className="text-xl font-semibold text-[#1C211D]">
                  {formatPrice(product.price)}
                </span>
                {product.compareAtPrice && product.compareAtPrice > product.price && (
                  <span className="text-sm text-[#827F74] line-through">
                    {formatPrice(product.compareAtPrice)}
                  </span>
                )}
              </div>

              {product.reviewCount > 0 && (
                <a
                  href="#reviews"
                  className="inline-flex items-center gap-1.5 text-xs text-[#4E5249] tabular-nums hover:text-[#1C211D]"
                >
                  <Star className="w-3.5 h-3.5 fill-[#1C211D] stroke-[#1C211D]" />
                  <span>{product.ratingAvg.toLocaleString('fa-IR')}</span>
                  <span>({product.reviewCount.toLocaleString('fa-IR')} نظر)</span>
                </a>
              )}
            </div>
          </div>

          {/* Color selection */}
          <div className="space-y-3">
            <div className="text-xs text-[#4E5249]">
              رنگ انتخاب‌شده: <strong className="text-[#1C211D]">{selectedColor}</strong>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => handleSelectColor(c.name, c.imageUrl)}
                  title={c.name}
                  className={`flex items-center gap-2 px-3 py-2 border text-xs transition-colors ${
                    selectedColor === c.name
                      ? 'border-[#1C211D] text-[#1C211D] font-medium'
                      : 'border-[#C5B9A7] text-[#4E5249] hover:border-[#8B6A44]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 border border-black/15"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Size selection & Size Guide */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#4E5249]">
                سایز: <strong className="text-[#1C211D]" dir="ltr">{selectedSize}</strong>
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-[#1C211D] underline underline-offset-4 hover:text-[#765836]"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>جدول راهنمای سایز</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2" dir="ltr">
              {sizesForColor.map((variant) => {
                const isSelected = variant.size === selectedSize;
                const out = variant.stock <= 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={out}
                    onClick={() => {
                      setSelectedSize(variant.size);
                      setNotifySaved(false);
                    }}
                    className={`min-w-[54px] h-11 px-3 text-xs font-medium border transition-colors ${
                      out
                        ? 'border-[#E3DBCC] text-[#9E998E] line-through cursor-not-allowed'
                        : isSelected
                          ? 'bg-[#1C211D] text-white border-[#1C211D]'
                          : 'bg-[#FCFBF8] text-[#1C211D] border-[#C5B9A7] hover:border-[#1C211D]'
                    }`}
                  >
                    {variant.size}
                  </button>
                );
              })}
            </div>

            {/* Real-time stock info */}
            {activeVariant && (
              <div className="text-xs tabular-nums">
                {activeVariant.stock === 0 ? (
                  <span className="text-[#7F2D28]">این ترکیب رنگ و سایز فعلاً ناموجود است.</span>
                ) : activeVariant.stock <= 3 ? (
                  <span className="text-[#8F6424]">
                    تنها {activeVariant.stock.toLocaleString('fa-IR')} عدد در انبار باقی مانده است.
                  </span>
                ) : (
                  <span className="text-[#2D4739]">موجود در انبار · آماده ارسال فوری</span>
                )}
              </div>
            )}
          </div>

          {/* Primary Actions */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              disabled={!activeVariant || activeVariant.stock <= 0}
              onClick={handleAddToCart}
              className="flex-1 h-12 bg-[#2D4739] text-[#FCFBF8] text-sm font-medium hover:bg-[#22372C] transition-colors disabled:bg-[#B9AC98] disabled:cursor-not-allowed"
            >
              {!activeVariant || activeVariant.stock <= 0 ? 'ناموجود' : 'افزودن به سبد خرید'}
            </button>
            <button
              type="button"
              onClick={handleToggleWishlist}
              aria-label="افزودن به علاقه‌مندی‌ها"
              className="w-12 h-12 border border-[#C5B9A7] flex items-center justify-center text-[#1C211D] hover:border-[#1C211D] transition-colors shrink-0"
            >
              <Heart className={`w-5 h-5 stroke-[1.5] ${isWished ? 'fill-[#1C211D]' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => void handleShare()}
              aria-label="اشتراک‌گذاری محصول"
              title="اشتراک‌گذاری"
              className="w-12 h-12 border border-[#C5B9A7] flex items-center justify-center text-[#1C211D] hover:border-[#1C211D] transition-colors shrink-0"
            >
              <Share2 className="w-[18px] h-[18px] stroke-[1.5]" />
            </button>
          </div>

          {/* Back-in-stock Notification form (SEO retention for out-of-stock variants) */}
          {(!activeVariant || activeVariant.stock <= 0) && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!notifyContact.trim()) return;
                setNotifySubmitting(true);
                try {
                  const res = await fetch('/api/stock-notifications', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      productId: product.id,
                      variantId: activeVariant?.id ?? null,
                      contact: notifyContact.trim(),
                      size: selectedSize || null,
                      colorName: selectedColor || null,
                    }),
                  });
                  const data = (await res.json()) as { message?: string; error?: string };
                  if (!res.ok) throw new Error(data.error || 'خطا در ثبت درخواست');
                  setNotifySaved(true);
                  setNotifyContact('');
                  showToast(data.message || 'ثبت شد.', 'success');
                } catch (err) {
                  showToast(err instanceof Error ? err.message : 'خطا در ثبت درخواست', 'error');
                } finally {
                  setNotifySubmitting(false);
                }
              }}
              className="bg-[#ECE6DB] border border-[#D7CEC0] p-4 space-y-3"
            >
              <div className="text-xs font-semibold text-[#1C211D]">
                خبرم کن وقتی این سایز و رنگ موجود شد
              </div>
              {notifySaved ? (
                <p className="text-xs text-[#244F38]">
                  درخواست شما ثبت شد؛ به‌محض شارژ مجدد انبار اطلاع‌رسانی می‌شود.
                </p>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={notifyContact}
                    onChange={(e) => setNotifyContact(e.target.value)}
                    placeholder="09123456789 یا ایمیل"
                    className="flex-1 h-10 px-3 bg-[#FCFBF8] border border-[#C5B9A7] text-xs text-right"
                  />
                  <button
                    type="submit"
                    disabled={notifySubmitting}
                    className="px-4 h-10 bg-[#1C211D] text-white text-xs font-medium whitespace-nowrap"
                  >
                    {notifySubmitting ? '...' : 'ثبت درخواست'}
                  </button>
                </div>
              )}
            </form>
          )}

          {/* Product Details */}
          <div className="space-y-4 pt-6 border-t border-[#E3DBCC] text-sm text-[#454A42] leading-7">
            <p>{product.description}</p>
            <dl className="space-y-3 pt-2 text-xs">
              <div className="flex justify-between gap-4 pb-2.5 border-b border-[#ECE6DB]">
                <dt className="text-[#69675E] shrink-0">جنس پارچه</dt>
                <dd className="text-[#1C211D] text-left">{product.fabric}</dd>
              </div>
              <div className="flex justify-between gap-4 pb-2.5 border-b border-[#ECE6DB]">
                <dt className="text-[#69675E] shrink-0">فرم و تن‌خور</dt>
                <dd className="text-[#1C211D] text-left">{product.fit}</dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[#69675E]">نحوه شستشو و نگهداری</dt>
                <dd className="text-[#1C211D] leading-6">{product.careInstructions}</dd>
              </div>
            </dl>
          </div>

          {/* Service guarantees */}
          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#E3DBCC] text-[11px] text-[#4E5249]">
            <div className="flex flex-col items-center text-center gap-1.5">
              <Truck className="w-4 h-4 stroke-[1.4] text-[#1C211D]" />
              <span>ارسال فوری</span>
            </div>
            <div className="flex flex-col items-center text-center gap-1.5">
              <RefreshCw className="w-4 h-4 stroke-[1.4] text-[#1C211D]" />
              <span>تعویض سایز</span>
            </div>
            <div className="flex flex-col items-center text-center gap-1.5">
              <ShieldCheck className="w-4 h-4 stroke-[1.4] text-[#1C211D]" />
              <span>ضمانت کیفیت</span>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews section */}
      <section id="reviews" className="mt-20 pt-14 border-t border-[#E3DBCC]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-1">
              <div className="text-xs text-[#765836]">دیدگاه مشتریان</div>
              <h2 className="text-xl font-semibold text-[#1C211D]">
                نظرات و امتیاز خریداران ({product.reviewCount.toLocaleString('fa-IR')})
              </h2>
            </div>

            <form onSubmit={handleSubmitReview} className="bg-[#ECE6DB] p-4 sm:p-6 space-y-4">
              <h3 className="text-sm font-semibold text-[#1C211D]">ثبت دیدگاه جدید</h3>
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#4E5249]">امتیاز شما:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`امتیاز ${star}`}
                      className="p-0.5"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= reviewRating
                            ? 'fill-[#1C211D] stroke-[#1C211D]'
                            : 'stroke-[#B9AC98]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={reviewCity}
                onChange={(e) => setReviewCity(e.target.value)}
                placeholder="شهر شما (اختیاری)"
                className="w-full h-10 px-3 bg-[#FCFBF8] border border-[#C5B9A7] text-sm"
              />
              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="تجربه خود را از کیفیت پارچه، دوخت و سایزبندی بنویسید..."
                className="w-full p-3 bg-[#FCFBF8] border border-[#C5B9A7] text-sm resize-none"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="px-6 py-2.5 bg-[#1C211D] text-white text-xs font-medium hover:bg-[#2D4739] disabled:opacity-60"
              >
                {userProfile
                  ? submittingReview
                    ? 'در حال ثبت...'
                    : 'ثبت نظر'
                  : 'ورود و ثبت نظر'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {product.reviews.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#69675E] bg-[#FAF7F1] border border-[#E3DBCC]">
                هنوز نظری برای این محصول ثبت نشده است. اولین نفری باشید که دیدگاه خود را به اشتراک می‌گذارد.
              </div>
            ) : (
              product.reviews.map((rev) => (
                <article key={rev.id} className="p-4 sm:p-6 border border-[#E3DBCC] space-y-3 transition-colors duration-150 active:bg-[#F6F3ED]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-[#1C211D]">{rev.authorName}</span>
                      {rev.city && (
                        <>
                          <span className="text-[#B9AC98]" aria-hidden="true">·</span>
                          <span className="text-[#69675E]">{rev.city}</span>
                        </>
                      )}
                      {rev.isVerifiedPurchase && (
                        <>
                          <span className="text-[#B9AC98]" aria-hidden="true">·</span>
                          <span className="text-[#2D4739]">خریدار تاییدشده</span>
                        </>
                      )}
                    </div>
                    <span className="text-[11px] text-[#827F74]">{formatDateFa(rev.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3 h-3 ${
                          i < rev.rating ? 'fill-[#1C211D] stroke-[#1C211D]' : 'stroke-[#C2B6A3]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-[#3A3632] leading-7">{rev.comment}</p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* FAQ Section (synced with FAQPage JSON-LD) */}
      <section className="mt-16 pt-12 border-t border-[#E3DBCC] space-y-6">
        <div className="space-y-1">
          <div className="text-xs text-[#765836]">سوالات متداول</div>
          <h2 className="text-xl font-semibold text-[#1C211D]">
            راهنمای خرید و نگهداری {product.titleFa}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {productFaqs.map((faq) => (
            <div key={faq.q} className="bg-[#F6F3ED] border border-[#E3DBCC] p-4 sm:p-5 space-y-2 transition-colors duration-150 active:bg-[#F3EFE8]">
              <h3 className="text-sm font-semibold text-[#1C211D]">{faq.q}</h3>
              <p className="text-xs text-[#4E5249] leading-6">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Shop the Look / Complete Your Outfit */}
      {product.relatedProducts.length > 0 && (
        <ShopTheLook items={[product, ...product.relatedProducts]} />
      )}

      {/* Related Products */}
      {product.relatedProducts.length > 0 && (
        <section className="mt-20 pt-14 border-t border-[#E3DBCC]">
          <div className="space-y-1 mb-8">
            <div className="text-xs text-[#765836]">منتخب مشابه</div>
            <h2 className="text-2xl font-semibold text-[#1C211D]">محصولات مرتبط</h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
            {product.relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Products */}
      {recentProducts.length > 0 && (
        <section className="mt-20 pt-14 border-t border-[#E3DBCC]">
          <div className="space-y-1 mb-8">
            <div className="text-xs text-[#765836]">سابقه مرور شما</div>
            <h2 className="text-2xl font-semibold text-[#1C211D]">بازدیدهای اخیر شما</h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
            {recentProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Buy Bar */}
      <div className="lg:hidden no-print fixed bottom-0 inset-x-0 z-30 bg-[#FCFBF8]/94 backdrop-blur-md border-t border-[#D7CEC0] px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#1C211D] tabular-nums">
            {formatPrice(product.price)}
          </div>
          <div className="text-[11px] text-[#69675E] truncate">
            {selectedColor} · سایز {selectedSize}
          </div>
        </div>
        <button
          type="button"
          disabled={!activeVariant || activeVariant.stock <= 0}
          onClick={handleAddToCart}
          className="px-6 h-11 bg-[#2D4739] hover:bg-[#22372C] text-[#FCFBF8] text-xs font-medium shrink-0 disabled:bg-[#B9AC98] transition-colors"
        >
          {!activeVariant || activeVariant.stock <= 0 ? 'ناموجود' : 'افزودن به سبد'}
        </button>
      </div>

      {/* Size Guide & Smart Size Finder Modal */}
      <SizeGuideModal
        isOpen={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        titleFa={product.titleFa}
        categorySlug={product.categorySlug}
        rows={product.sizeGuide}
        onSelectSize={(size) => {
          setNotifySaved(false);
          const match = product.variants.find(
            (v) => v.colorName === selectedColor && v.size === size && v.stock > 0,
          );
          if (match) {
            setSelectedSize(size);
            showToast(`سایز پیشنهادی ${size} انتخاب شد.`, 'success');
          } else {
            showToast(`سایز پیشنهادی ${size} در رنگ فعلی ناموجود است.`, 'info');
          }
        }}
      />

      {/* Image Zoom Lightbox with Keyboard & Arrow Navigation */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="absolute top-5 inset-x-5 flex items-center justify-between text-white text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="tabular-nums text-white/80">
              {(Math.max(0, galleryImages.indexOf(activeImage)) + 1).toLocaleString('fa-IR')} /{' '}
              {galleryImages.length.toLocaleString('fa-IR')}
            </span>
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="بستن بزرگ‌نمایی"
              className="p-2 text-white hover:opacity-75"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div
            className="relative flex items-center justify-center w-full max-w-4xl flex-1 min-h-0 py-14"
            onClick={(e) => e.stopPropagation()}
          >
            {galleryImages.length > 1 && (
              <button
                type="button"
                aria-label="تصویر قبلی"
                onClick={() => {
                  const idx = Math.max(0, galleryImages.indexOf(activeImage));
                  setActiveImage(galleryImages[(idx - 1 + galleryImages.length) % galleryImages.length]);
                }}
                className="absolute right-2 sm:right-4 p-3 bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
            <SafeImage
              src={activeImage}
              alt={product.titleFa}
              variant="detail"
              className="max-h-[75dvh] max-w-[85vw] object-contain"
            />
            {galleryImages.length > 1 && (
              <button
                type="button"
                aria-label="تصویر بعدی"
                onClick={() => {
                  const idx = Math.max(0, galleryImages.indexOf(activeImage));
                  setActiveImage(galleryImages[(idx + 1) % galleryImages.length]);
                }}
                className="absolute left-2 sm:left-4 p-3 bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div
              className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2"
              onClick={(e) => e.stopPropagation()}
            >
              {galleryImages.map((img, i) => (
                <button
                  key={`${img}-lb-${i}`}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={`w-12 h-16 shrink-0 overflow-hidden border transition-opacity ${
                    activeImage === img ? 'border-white opacity-100' : 'border-transparent opacity-45 hover:opacity-80'
                  }`}
                >
                  <SafeImage src={img} alt={`${product.titleFa} ${i + 1}`} variant="thumb" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
