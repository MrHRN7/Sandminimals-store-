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
