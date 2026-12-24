import { useEffect, useState } from 'react';
import {
  BRAND_ADDRESS,
  BRAND_PHONE,
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_RATES,
} from './format.ts';

export interface PublicContactSettings {
  phone: string;
  whatsapp: string;
  instagram: string;
  address: string;
  hoursSatThu: string;
  hoursFri: string;
}

export interface PublicShippingSettings {
  freeShippingThreshold: number;
  tehranCourierRate: number;
  postExpressRate: number;
  tehranCourierEnabled: boolean;
  postExpressEnabled: boolean;
  storePickupEnabled: boolean;
}

export interface PublicFaqItem {
  q: string;
  a: string;
}

export interface PublicPoliciesSettings {
  returns: string;
  shipping: string;
  privacy: string;
}

export interface PublicSettings {
  contact: PublicContactSettings;
  shipping: PublicShippingSettings;
  faqs: PublicFaqItem[];
  policies: PublicPoliciesSettings;
}

export const DEFAULT_PUBLIC_SETTINGS: PublicSettings = {
  contact: {
    phone: BRAND_PHONE,
    whatsapp: 'https://wa.me/989037892124',
    instagram: 'https://instagram.com/sandminimals',
    address: BRAND_ADDRESS,
    hoursSatThu: '۱۱:۰۰ الی ۲۱:۳۰',
    hoursFri: '۱۶:۰۰ الی ۲۱:۳۰',
  },
  shipping: {
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    tehranCourierRate: SHIPPING_RATES.tehran_courier,
    postExpressRate: SHIPPING_RATES.post_express,
    tehranCourierEnabled: true,
    postExpressEnabled: true,
    storePickupEnabled: true,
  },
  faqs: [
    {
      q: 'شرایط تعویض سایز چگونه است؟',
      a: 'تا ۷ روز پس از تحویل، در صورت استفاده نشدن و حفظ تگ اصلی امکان تعویض سایز از طریق پنل کاربری وجود دارد.',
    },
    {
      q: 'ارسال سفارش‌ها چقدر زمان می‌برد؟',
      a: 'سفارش‌های تهران همان روز یا روز کاری بعد با پیک اختصاصی و سفارش‌های شهرستان طی ۲ تا ۴ روز کاری با پست پیشتاز ارسال می‌شوند.',
    },
    {
      q: 'آیا امکان خرید حضوری وجود دارد؟',
      a: 'بله، همه روزه می‌توانید به شعبه سلطان آباد تهران مراجعه کنید یا هنگام تسویه حساب گزینه دریافت حضوری را انتخاب نمایید.',
    },
  ],
  policies: {
    returns: 'ضمانت ۷ روزه تعویض سایز و مرجوعی در صورت مغایرت یا ایراد دوخت با حفظ تگ اصلی کالا.',
    shipping: 'ارسال رایگان برای سفارش‌های بالای ۳,۵۰۰,۰۰۰ تومان و ارسال سریع در تهران.',
    privacy: 'اطلاعات مشتریان صرفاً برای پردازش سفارش و ارسال مرسوله استفاده شده و کاملاً محرمانه می‌ماند.',
  },
};

function mergePublicSettings(raw?: Record<string, Record<string, unknown>>): PublicSettings {
  if (!raw) return DEFAULT_PUBLIC_SETTINGS;

  const rawContact = (raw.contact ?? {}) as Partial<PublicContactSettings>;
  const rawShipping = (raw.shipping ?? {}) as Partial<PublicShippingSettings>;
  const rawPolicies = (raw.policies ?? {}) as Partial<PublicPoliciesSettings>;
  const rawFaqsObj = raw.faqs as { items?: unknown } | unknown[] | undefined;
  const faqCandidates = Array.isArray(rawFaqsObj)
    ? rawFaqsObj
    : rawFaqsObj && typeof rawFaqsObj === 'object' && Array.isArray(rawFaqsObj.items)
      ? rawFaqsObj.items
      : null;

  const faqs: PublicFaqItem[] = faqCandidates
    ? faqCandidates
        .map((item) => {
          if (!item || typeof item !== 'object') return null;
          const obj = item as Record<string, unknown>;
          const q = typeof obj.q === 'string' ? obj.q : typeof obj.question === 'string' ? obj.question : '';
          const a = typeof obj.a === 'string' ? obj.a : typeof obj.answer === 'string' ? obj.answer : '';
          if (!q.trim() || !a.trim()) return null;
          return { q: q.trim(), a: a.trim() };
        })
        .filter((item): item is PublicFaqItem => item !== null)
    : DEFAULT_PUBLIC_SETTINGS.faqs;

  const numOrDefault = (val: unknown, fallback: number) =>
    typeof val === 'number' && Number.isFinite(val) && val >= 0 ? val : fallback;

  const rawContactRecord = (raw.contact ?? {}) as Record<string, unknown>;
  const strOrDefault = (val: unknown, fallback: string) =>
    typeof val === 'string' && val.trim() ? val.trim() : fallback;

  return {
    contact: {
      phone: strOrDefault(rawContact.phone, DEFAULT_PUBLIC_SETTINGS.contact.phone),
      whatsapp: strOrDefault(rawContact.whatsapp, DEFAULT_PUBLIC_SETTINGS.contact.whatsapp),
      instagram: strOrDefault(rawContact.instagram, DEFAULT_PUBLIC_SETTINGS.contact.instagram),
      address: strOrDefault(rawContact.address, DEFAULT_PUBLIC_SETTINGS.contact.address),
      hoursSatThu: strOrDefault(
        rawContactRecord.hoursSatThu ?? rawContactRecord.hoursWeekday,
        DEFAULT_PUBLIC_SETTINGS.contact.hoursSatThu,
      ),
      hoursFri: strOrDefault(
        rawContactRecord.hoursFri ?? rawContactRecord.hoursFriday,
        DEFAULT_PUBLIC_SETTINGS.contact.hoursFri,
      ),
    },
    shipping: {
      freeShippingThreshold: numOrDefault(rawShipping.freeShippingThreshold, DEFAULT_PUBLIC_SETTINGS.shipping.freeShippingThreshold),
      tehranCourierRate: numOrDefault(rawShipping.tehranCourierRate, DEFAULT_PUBLIC_SETTINGS.shipping.tehranCourierRate),
      postExpressRate: numOrDefault(rawShipping.postExpressRate, DEFAULT_PUBLIC_SETTINGS.shipping.postExpressRate),
      tehranCourierEnabled: rawShipping.tehranCourierEnabled !== false,
      postExpressEnabled: rawShipping.postExpressEnabled !== false,
      storePickupEnabled: rawShipping.storePickupEnabled !== false,
    },
    faqs: faqs.length > 0 ? faqs : DEFAULT_PUBLIC_SETTINGS.faqs,
    policies: {
      returns: typeof rawPolicies.returns === 'string' && rawPolicies.returns.trim() ? rawPolicies.returns.trim() : DEFAULT_PUBLIC_SETTINGS.policies.returns,
      shipping: typeof rawPolicies.shipping === 'string' && rawPolicies.shipping.trim() ? rawPolicies.shipping.trim() : DEFAULT_PUBLIC_SETTINGS.policies.shipping,
      privacy: typeof rawPolicies.privacy === 'string' && rawPolicies.privacy.trim() ? rawPolicies.privacy.trim() : DEFAULT_PUBLIC_SETTINGS.policies.privacy,
    },
  };
}

let cachedSettings: PublicSettings | null = null;
let inflightPromise: Promise<PublicSettings> | null = null;

export function fetchPublicSettingsOnce(): Promise<PublicSettings> {
  if (cachedSettings) return Promise.resolve(cachedSettings);
  if (inflightPromise) return inflightPromise;

  inflightPromise = fetch('/api/settings/public')
    .then(async (res) => {
      if (!res.ok) return DEFAULT_PUBLIC_SETTINGS;
      const data = (await res.json()) as { settings?: Record<string, Record<string, unknown>> };
      const merged = mergePublicSettings(data.settings);
      cachedSettings = merged;
      return merged;
    })
    .catch(() => DEFAULT_PUBLIC_SETTINGS)
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
}

export function invalidatePublicSettingsCache(): void {
  cachedSettings = null;
  inflightPromise = null;
}

export function normalizeWhatsappUrl(value: string): string {
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const digits = trimmed.replace(/[^0-9]/g, '');
  if (!digits) return DEFAULT_PUBLIC_SETTINGS.contact.whatsapp;
  const normalized = digits.startsWith('0') ? `98${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

export function normalizeInstagramUrl(value: string): string {
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const handle = trimmed.replace(/^@+/, '');
  if (!handle) return DEFAULT_PUBLIC_SETTINGS.contact.instagram;
  return `https://instagram.com/${encodeURIComponent(handle)}`;
}

export function usePublicSettings(): PublicSettings {
  const [settings, setSettings] = useState<PublicSettings>(cachedSettings ?? DEFAULT_PUBLIC_SETTINGS);

  useEffect(() => {
    let active = true;
    fetchPublicSettingsOnce().then((resolved) => {
      if (active) setSettings(resolved);
    });
    return () => {
      active = false;
    };
  }, []);

  return settings;
}
