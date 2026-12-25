export const BRAND_PHONE = '09037892124';
export const BRAND_WHATSAPP_URL = 'https://wa.me/989037892124?text=' + encodeURIComponent('سلام وقت بخیر، از سایت SAND MINIMALS پیام می‌دهم.');
export const BRAND_ADDRESS = 'تهران، سلطان آباد، چهارراه، خیابان مدرسه';
export const FREE_SHIPPING_THRESHOLD = 3500000;
export const SHIPPING_RATES = {
  tehran_courier: 95000,
  post_express: 120000,
  store_pickup: 0,
} as const;

export function formatPrice(amount: number): string {
  return `${Math.round(amount).toLocaleString('fa-IR')} تومان`;
}

export function formatNumberFa(num: number): string {
  return num.toLocaleString('fa-IR');
}

export function formatDateFa(dateStr: string): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

export const ORDER_STATUS_LABELS: Record<string, { label: string; className: string }> = {
  pending_payment: { label: 'در انتظار پرداخت', className: 'text-[#8C6D3F]' },
  confirmed: { label: 'تاییدشده', className: 'text-[#3B5978]' },
  preparing: { label: 'در حال آماده‌سازی', className: 'text-[#3B5978]' },
  shipped: { label: 'تحویل به پست/پیک', className: 'text-[#4F5D4E]' },
  completed: { label: 'تکمیل‌شده', className: 'text-[#1F5132]' },
  returned: { label: 'مرجوع‌شده', className: 'text-[#8B3A3A]' },
  cancelled: { label: 'لغوشده', className: 'text-[#8B3A3A]' },
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: 'در انتظار پرداخت',
  paid: 'پرداخت‌شده',
  failed: 'ناموفق',
};

export const SHIPPING_METHOD_LABELS: Record<string, string> = {
  tehran_courier: 'پیک فوری تهران',
  post_express: 'پست پیشتاز / تیپاکس شهرستان',
  store_pickup: 'تحویل حضوری در فروشگاه تهران',
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  zarinpal: 'درگاه آنلاین زرین‌پال',
  cod: 'پرداخت در محل (تهران)',
  in_store: 'پرداخت در فروشگاه حضوری',
};

export const TICKET_TYPE_LABELS: Record<string, string> = {
  size_exchange: 'درخواست تعویض سایز',
  return: 'درخواست مرجوعی کالا',
  support: 'پشتیبانی و پیگیری',
};

export const TICKET_STATUS_LABELS: Record<string, string> = {
  open: 'ثبت‌شده',
  reviewing: 'در حال بررسی',
  approved: 'تاییدشده',
  rejected: 'ردشده',
  resolved: 'رسیدگی‌شده',
};

export type DeliveryTimeSlot = 'morning' | 'afternoon' | 'evening' | 'call_to_arrange';

export const DELIVERY_TIME_SLOT_LABELS: Record<DeliveryTimeSlot, string> = {
  morning: 'صبح (۹ تا ۱۳)',
  afternoon: 'ظهر تا عصر (۱۳ تا ۱۷)',
  evening: 'عصر (۱۷ تا ۲۱)',
  call_to_arrange: 'هماهنگی تلفنی',
};

export const DELIVERY_TIME_SLOT_OPTIONS: { id: DeliveryTimeSlot; label: string }[] = [
  { id: 'morning', label: DELIVERY_TIME_SLOT_LABELS.morning },
  { id: 'afternoon', label: DELIVERY_TIME_SLOT_LABELS.afternoon },
  { id: 'evening', label: DELIVERY_TIME_SLOT_LABELS.evening },
  { id: 'call_to_arrange', label: DELIVERY_TIME_SLOT_LABELS.call_to_arrange },
];

export function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export function normalizeIranPhone(raw: string): string {
  const cleaned = toEnglishDigits(raw).replace(/[\s\-()]/g, '');
  if (/^\+989\d{9}$/.test(cleaned)) return `0${cleaned.slice(3)}`;
  if (/^00989\d{9}$/.test(cleaned)) return `0${cleaned.slice(4)}`;
  if (/^989\d{9}$/.test(cleaned)) return `0${cleaned.slice(2)}`;
  if (/^9\d{9}$/.test(cleaned)) return `0${cleaned}`;
  return cleaned;
}

export function normalizeIranPhoneToE164(raw: string): string | null {
  const local = normalizeIranPhone(raw);
  if (!/^09\d{9}$/.test(local)) return null;
  return `+98${local.slice(1)}`;
}

export function isValidIranNationalCode(raw: string): boolean {
  const code = toEnglishDigits(raw).trim();
  if (!/^\d{10}$/.test(code)) return false;
  if (/^(\d)\1{9}$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(code[i]) * (10 - i);
  }
  const rem = sum % 11;
  const check = Number(code[9]);
  return (rem < 2 && check === rem) || (rem >= 2 && check === 11 - rem);
}

export function formatAddressFull(addr: {
  province: string;
  city: string;
  addressLine: string;
  plaque?: string;
  floor?: string;
  unit?: string;
  landmark?: string;
}): string {
  const parts = [`${addr.province}، ${addr.city}، ${addr.addressLine}`];
  const extras: string[] = [];
  if (addr.plaque?.trim()) extras.push(`پلاک ${addr.plaque.trim()}`);
  if (addr.floor?.trim()) extras.push(`طبقه ${addr.floor.trim()}`);
  if (addr.unit?.trim()) extras.push(`واحد ${addr.unit.trim()}`);
  if (extras.length > 0) parts.push(extras.join('، '));
  if (addr.landmark?.trim()) parts.push(`(نشانه: ${addr.landmark.trim()})`);
  return parts.join(' — ');
}

