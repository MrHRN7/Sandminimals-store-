import { useEffect } from 'react';
import type { AppRoute } from '../types/store.ts';

export interface SeoConfig {
  title: string;
  description: string;
  canonicalPath: string;
  ogType?: 'website' | 'product' | 'article';
  ogImage?: string;
  noIndex?: boolean;
  noFollow?: boolean;
  schemas?: { id: string; data: Record<string, unknown> }[];
}

const DEFAULT_OG_IMAGE = '/src/assets/images/hero_sand_collection_1797965920786-1376w.webp';

export function routeToPath(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'shop': {
      const base =
        route.category && route.category !== 'all'
          ? `/category/${encodeURIComponent(route.category)}`
          : '/shop';
      const params = new URLSearchParams();
      if (route.query?.trim()) params.set('query', route.query.trim());
      if (route.sort && route.sort !== 'newest') params.set('sort', route.sort);
      const qs = params.toString();
      return qs ? `${base}?${qs}` : base;
    }
    case 'product':
      return `/products/${encodeURIComponent(route.slug)}`;
    case 'contact':
      return '/contact';
    case 'account':
      return route.tab && route.tab !== 'orders' ? `/account?tab=${route.tab}` : '/account';
    case 'checkout':
      return '/checkout';
    case 'payment':
      return `/payment/${encodeURIComponent(route.orderNumber)}`;
    case 'order-success':
      return `/order-success/${encodeURIComponent(route.orderNumber)}`;
    case 'admin':
      return route.section && route.section !== 'overview' ? `/admin/${route.section}` : '/admin';
    default:
      return '/';
  }
}

function safeDecodeSegment(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

const VALID_ADMIN_SECTIONS = new Set([
  'overview',
  'products',
  'orders',
  'rma',
  'customers',
  'promotions',
  'cms',
  'reports',
  'audit',
]);

const VALID_ACCOUNT_TABS = new Set(['orders', 'profile', 'addresses', 'wishlist', 'tickets']);
const VALID_SORT_KEYS = new Set(['newest', 'best_seller', 'price_asc', 'price_desc']);

export function pathToRoute(fullPath: string): AppRoute {
  let pathname = fullPath;
  let searchParams = new URLSearchParams();
  try {
    const parsed = new URL(fullPath, 'http://localhost');
    pathname = parsed.pathname;
    searchParams = parsed.searchParams;
  } catch {
    pathname = fullPath.split('?')[0] || '/';
  }

  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { page: 'home' };
  if (clean === '/admin') return { page: 'admin', section: 'overview' };
  if (clean.startsWith('/admin/')) {
    const seg = safeDecodeSegment(clean.slice('/admin/'.length)).trim();
    if (VALID_ADMIN_SECTIONS.has(seg)) {
      return { page: 'admin', section: seg as NonNullable<Extract<AppRoute, { page: 'admin' }>['section']> };
    }
    return { page: 'not-found', path: clean };
  }
  if (clean === '/shop') {
    const query = searchParams.get('query')?.trim() || undefined;
    const rawSort = searchParams.get('sort') || undefined;
    const sort = rawSort && VALID_SORT_KEYS.has(rawSort) ? rawSort : undefined;
    return { page: 'shop', category: 'all', query, sort };
  }
  if (clean.startsWith('/category/')) {
    const seg = safeDecodeSegment(clean.slice('/category/'.length)).trim();
    const query = searchParams.get('query')?.trim() || undefined;
    const rawSort = searchParams.get('sort') || undefined;
    const sort = rawSort && VALID_SORT_KEYS.has(rawSort) ? rawSort : undefined;
    return seg ? { page: 'shop', category: seg, query, sort } : { page: 'not-found', path: clean };
  }
  if (clean.startsWith('/products/')) {
    const seg = safeDecodeSegment(clean.slice('/products/'.length)).trim();
    return seg ? { page: 'product', slug: seg } : { page: 'not-found', path: clean };
  }
  if (clean === '/contact') return { page: 'contact' };
  if (clean === '/account') {
    const rawTab = searchParams.get('tab') || 'orders';
    const tab = (VALID_ACCOUNT_TABS.has(rawTab) ? rawTab : 'orders') as NonNullable<
      Extract<AppRoute, { page: 'account' }>['tab']
    >;
    return { page: 'account', tab };
  }
  if (clean === '/checkout') return { page: 'checkout' };
  if (clean.startsWith('/payment/')) {
    const seg = safeDecodeSegment(clean.slice('/payment/'.length)).trim();
    return seg ? { page: 'payment', orderNumber: seg } : { page: 'not-found', path: clean };
  }
  if (clean.startsWith('/order-success/')) {
    const seg = safeDecodeSegment(clean.slice('/order-success/'.length)).trim();
    return seg ? { page: 'order-success', orderNumber: seg } : { page: 'not-found', path: clean };
  }
  return { page: 'not-found', path: clean };
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setLinkTag(rel: string, href: string, hreflang?: string) {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function safeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function usePageSeo(config: SeoConfig) {
  const schemaKey = JSON.stringify(config.schemas ?? []);

  useEffect(() => {
    const origin = window.location.origin;
    const canonicalUrl = `${origin}${config.canonicalPath.startsWith('/') ? '' : '/'}${config.canonicalPath}`;

    document.title = config.title;
    setMetaTag('name', 'description', config.description);
    const robotsDirective = config.noIndex
      ? config.noFollow === false
        ? 'noindex, follow'
        : 'noindex, nofollow'
      : 'index, follow, max-image-preview:large';
    setMetaTag('name', 'robots', robotsDirective);

    // Canonical & hreflang
    setLinkTag('canonical', canonicalUrl);
    setLinkTag('alternate', canonicalUrl, 'fa-IR');
    setLinkTag('alternate', canonicalUrl, 'x-default');

    // OpenGraph & Twitter
    setMetaTag('property', 'og:type', config.ogType ?? 'website');
    setMetaTag('property', 'og:title', config.title);
    setMetaTag('property', 'og:description', config.description);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:locale', 'fa_IR');
    setMetaTag('property', 'og:site_name', 'SAND MINIMALS');

    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', config.title);
    setMetaTag('name', 'twitter:description', config.description);

    const effectiveImg = config.ogImage || DEFAULT_OG_IMAGE;
    const fullImg = effectiveImg.startsWith('http')
      ? effectiveImg
      : `${origin}${effectiveImg.startsWith('/') ? '' : '/'}${effectiveImg}`;
    setMetaTag('property', 'og:image', fullImg);
    setMetaTag('name', 'twitter:image', fullImg);

    // Dynamic JSON-LD scripts
    const injectedIds: string[] = [];
    for (const s of config.schemas ?? []) {
      const id = `ld-${s.id}`;
      injectedIds.push(id);
      let script = document.getElementById(id) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = id;
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = safeJsonLd(s.data);
    }

    return () => {
      for (const id of injectedIds) {
        document.getElementById(id)?.remove();
      }
    };
  }, [config.title, config.description, config.canonicalPath, config.ogType, config.ogImage, config.noIndex, config.noFollow, schemaKey]);
}

export const CATEGORY_SEO_CONTENT: Record<
  string,
  {
    title: string;
    metaDescription: string;
    heading: string;
    body: string;
    relatedLinks: { label: string; category: string }[];
  }
> = {
  all: {
    title: 'خرید آنلاین پوشاک مردانه مینیمال | فروشگاه سند مینیمالز - sandminimals',
    metaDescription:
      'مجموعه کامل پوشاک مردانه مینیمال و کژوال در سند مینیمالز؛ پیراهن، شلوار، تیشرت، بافت و کالکشن زمستانه با ارسال فوری سراسری و امکان تعویض سایز.',
    heading: 'راهنمای خرید پوشاک مردانه مینیمال',
    body: 'در فروشگاه سند مینیمالز (sandminimals) تمام لباس‌های پایه کمد مردانه در پالت رنگی شنی، کرم، سفید، مشکی، سرمه‌ای و طوسی طراحی می‌شوند تا به‌سادگی با یکدیگر ست شوند. ارسال فوری به سراسر کشور و امکان خرید حضوری در فروشگاه سلطان آباد تهران فراهم است.',
    relatedLinks: [
      { label: 'پیراهن لینن مردانه', category: 'shirt' },
      { label: 'شلوار پارچه‌ای پیلی‌دار', category: 'trousers' },
      { label: 'کالکشن پاییزه و زمستانه', category: 'autumn-winter' },
    ],
  },
  shirt: {
    title: 'خرید پیراهن مردانه مینیمال و لینن | سند مینیمالز - sandminimals',
    metaDescription:
      'خرید پیراهن مردانه لینن و کتان با تن‌خور آزاد و دوخت دقیق از سند مینیمالز. ارسال فوری به سراسر کشور و امکان تعویض سایز.',
    heading: 'پیراهن‌های لینن و کژوال مردانه',
    body: 'پیراهن‌های مردانه سند مینیمالز از لینن ارگانیک تنفس‌پذیر با دکمه‌های صدفی دوخته می‌شوند. برای استایل کژوال تابستانه می‌توانید آن را روی تیشرت سنگین‌پنبه عاجی و با شلوار پیلی‌دار کرم ست کنید.',
    relatedLinks: [
      { label: 'تیشرت سنگین‌پنبه', category: 'tshirt' },
      { label: 'شلوار پیلی‌دار مردانه', category: 'trousers' },
    ],
  },
  trousers: {
    title: 'خرید شلوار مردانه پیلی‌دار و پارچه‌ای | سند مینیمالز - sandminimals',
    metaDescription:
      'خرید شلوار کتان و پارچه‌ای مردانه مینیمال در رنگ‌های کرم، ذغالی و مشکی. ارسال فوری سراسری و خرید حضوری در تهران.',
    heading: 'شلوارهای پارچه‌ای و پیلی‌دار مینیمال',
    body: 'شلوارهای راسته و دوپیلی سند مینیمالز با الیاف پشم‌کتان سبک طراحی شده‌اند تا ایستایی تمیز و حرکت راحت در طول روز داشته باشند. با پیراهن لینن یا بافت مرینو یک استایل نیمه‌رسمی بی‌دردسر بسازید.',
    relatedLinks: [
      { label: 'پیراهن مردانه', category: 'shirt' },
      { label: 'بافت مرینو', category: 'knitwear' },
    ],
  },
  tshirt: {
    title: 'خرید تیشرت سنگین‌پنبه مردانه باکسی | سند مینیمالز - sandminimals',
    metaDescription:
      'خرید تیشرت مردانه سنگین‌پنبه ۲۸۰ گرمی با یقه ریب‌دار مقاوم از sandminimals. مناسب لایه‌پوشی و استایل روزمره با ارسال فوری.',
    heading: 'تیشرت‌های پایه و سنگین‌پنبه مردانه',
    body: 'تیشرت‌های باکسی سند مینیمالز با پنبه ارگانیک متراکم دوخته شده‌اند که پس از شستشوهای متعدد فرم یقه و سرشانه خود را حفظ می‌کنند و پایه‌ای بی‌نقص زیر اورشرت، پالتو و پیراهن هستند.',
    relatedLinks: [
      { label: 'اورشرت و کالکشن زمستانه', category: 'autumn-winter' },
      { label: 'شلوار پارچه‌ای', category: 'trousers' },
    ],
  },
  knitwear: {
    title: 'خرید بافت و کاردیگان مردانه مرینو | سند مینیمالز - sandminimals',
    metaDescription:
      'خرید بافت مردانه پشم مرینو و کاردیگان یقه شال در رنگ‌های شنی و کرم با تخفیف ویژه. ارسال فوری و امکان تعویض سایز.',
    heading: 'بافت‌ها و کاردیگان‌های مرینو مردانه',
    body: 'بافت‌های زمستانه سند مینیمالز از پشم مرینو لطیف بدون خارش تهیه می‌شوند و برای حفظ کیفیت پیشنهاد می‌شود با آب سرد به‌صورت دستی شسته و به‌طور افقی خشک شوند.',
    relatedLinks: [
      { label: 'کالکشن پاییزه و زمستانه', category: 'autumn-winter' },
      { label: 'شلوار پیلی‌دار', category: 'trousers' },
    ],
  },
  'autumn-winter': {
    title: 'خرید کالکشن پاییزه و زمستانه مردانه | سند مینیمالز - sandminimals',
    metaDescription:
      'خرید پالتو پشمی، پافر مات، پالتو کشمیر و اورشرت فلانل مردانه با تخفیف ویژه در sandminimals. ارسال فوری سراسری و خرید حضوری در تهران.',
    heading: 'کالکشن پاییزه و زمستانه مردانه',
    body: 'مجموعه پاییز و زمستان سند مینیمالز شامل پالتوهای پشمی ساختارمند، پافر مات ضدآب و اورشرت‌های فلانل گرم است که با پالت رنگی خنثی به‌راحتی روی بافت‌های مرینو و یقه‌اسکی لایه‌پوشی می‌شوند.',
    relatedLinks: [
      { label: 'بافت و کاردیگان مردانه', category: 'knitwear' },
      { label: 'تیشرت سنگین‌پنبه', category: 'tshirt' },
    ],
  },
  new: {
    title: 'جدیدترین لباس‌های مردانه مینیمال | کالکشن جدید sandminimals',
    metaDescription:
      'جدیدترین مدل‌های پیراهن، شلوار، بافت و پالتو مردانه در کالکشن جدید سند مینیمالز با ارسال فوری و تعویض سایز.',
    heading: 'جدیدترین محصولات کالکشن سند مینیمالز',
    body: 'تازه‌ترین طراحی‌های فصل با پارچه‌های طبیعی و دوخت استاندارد در فروشگاه آنلاین و شعبه حضوری سلطان آباد تهران عرضه شده‌اند.',
    relatedLinks: [
      { label: 'کالکشن زمستانه', category: 'autumn-winter' },
      { label: 'همه محصولات', category: 'all' },
    ],
  },
};
