import type { AdminRole, ShippingAddressSnapshot, SizeGuideRow } from '../db/schema.ts';

export type AdminPermission =
  | 'overview:read'
  | 'products:read'
  | 'products:write'
  | 'orders:read'
  | 'orders:write'
  | 'orders:fulfill'
  | 'orders:cancel'
  | 'rma:read'
  | 'rma:write'
  | 'customers:read'
  | 'customers:write'
  | 'promotions:read'
  | 'promotions:write'
  | 'cms:read'
  | 'cms:write'
  | 'reports:read'
  | 'audit:read'
  | 'roles:manage'
  | 'settings:write';

export interface AdminContextDTO {
  id: number;
  uid: string;
  email: string;
  fullName: string | null;
  role: Exclude<AdminRole, 'customer'>;
  permissions: AdminPermission[];
}

export const ROLE_LABELS_FA: Record<string, string> = {
  owner: 'مالک / مدیر کل',
  sales_manager: 'مدیر فروش',
  warehouse: 'انبار و بسته‌بندی',
  support: 'پشتیبانی و RMA',
  customer: 'مشتری عادی',
};

export const ADMIN_ORDER_STATUS_LABELS: Record<
  string,
  { label: string; tone: string }
> = {
  pending_payment: { label: 'در انتظار پرداخت', tone: 'text-amber-700 dark:text-amber-400' },
  confirmed: { label: 'تاییدشده', tone: 'text-sky-700 dark:text-sky-400' },
  preparing: { label: 'در حال آماده‌سازی', tone: 'text-[#8C6D3F] dark:text-[#D4B07A]' },
  shipped: { label: 'ارسال‌شده', tone: 'text-[#4F5D4E] dark:text-[#8FB08D]' },
  completed: { label: 'تحویل‌شده', tone: 'text-[#1F5132] dark:text-[#74C69D]' },
  returned: { label: 'مرجوعی / تعویض', tone: 'text-[#8B3A3A] dark:text-[#E5989B]' },
  cancelled: { label: 'لغوشده', tone: 'text-[#7A2F26] dark:text-[#E07A5F]' },
};

export const ADMIN_TICKET_STATUS_LABELS: Record<string, string> = {
  open: 'جدید / باز',
  reviewing: 'در حال بررسی',
  approved: 'تاییدشده',
  rejected: 'ردشده',
  resolved: 'بسته‌شده / انجام‌شده',
};

export interface AdminProductVariant {
  id?: number;
  productId?: number;
  colorName: string;
  colorHex: string;
  size: string;
  sku: string;
  barcode?: string | null;
  priceOverride?: number | null;
  stock: number;
  imageUrl: string;
}

export interface AdminProductDTO {
  id: number;
  slug: string;
  categoryId: number;
  categorySlug: string;
  categoryNameFa: string;
  titleFa: string;
  titleEn: string;
  subtitle: string | null;
  description: string;
  price: number;
  compareAtPrice: number | null;
  costPrice: number | null;
  fabric: string;
  careInstructions: string;
  fit: string;
  images: string[];
  sizeGuide: SizeGuideRow[];
  tags: string[];
  relatedSlugs: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  isFeatured: boolean;
  isNew: boolean;
  isBestSeller: boolean;
  isArchived: boolean;
  salesCount: number;
  ratingAvg: number;
  reviewCount: number;
  variants: AdminProductVariant[];
  totalStock: number;
  createdAt: string;
}

export interface AdminOrderDTO {
  id: number;
  orderNumber: string;
  userId: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  shippingMethod: 'tehran_courier' | 'post_express' | 'store_pickup';
  shippingAddress: ShippingAddressSnapshot | null;
  paymentMethod: 'zarinpal' | 'cod' | 'in_store';
  paymentStatus: 'pending' | 'paid' | 'failed';
  status: string;
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  totalAmount: number;
  couponCode: string | null;
  paymentRefId: string | null;
  trackingCode: string | null;
  notes: string | null;
  internalNote: string | null;
  stockDeducted: boolean;
  version: number;
  createdAt: string;
  items: {
    id: number;
    productId: number;
    variantId: number;
    productTitle: string;
    colorName: string;
    size: string;
    unitPrice: number;
    quantity: number;
    imageUrl: string;
  }[];
}

export interface AdminTicketDTO {
  id: number;
  userId: number;
  orderNumber: string | null;
  ticketType: 'size_exchange' | 'return' | 'support';
  requestedSize: string | null;
  subject: string;
  message: string;
  status: string;
  adminResponse: string | null;
  createdAt: string;
  updatedAt: string;
  customerName: string | null;
  customerEmail: string;
  customerPhone: string | null;
}

export interface AdminCustomerDTO {
  id: number;
  email: string;
  fullName: string | null;
  phone: string | null;
  birthDate: string | null;
  role: AdminRole;
  crmNote: string | null;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
  returnRate: number;
  addresses: {
    id: number;
    title: string;
    province: string;
    city: string;
    addressLine: string;
    postalCode: string;
  }[];
  orderNumbers: string[];
}

export interface AdminCategoryDTO {
  id: number;
  slug: string;
  nameFa: string;
  nameEn: string;
  description: string | null;
  imageUrl: string;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface AdminCouponDTO {
  id: number;
  code: string;
  description: string | null;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  usageLimit: number | null;
  perUserLimit: number | null;
  categorySlug: string | null;
  productId: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
}

export interface AdminReviewDTO {
  id: number;
  productId: number;
  authorName: string;
  city: string | null;
  rating: number;
  comment: string;
  photoUrl: string | null;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  isFeaturedSocial: boolean;
  sortOrder: number;
  createdAt: string;
  productTitleFa: string;
}

export interface AuditLogDTO {
  id: number;
  actorUserId: number | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  diff: Record<string, unknown> | null;
  createdAt: string;
}

/** Exports tabular data to UTF-8 BOM CSV so Persian displays cleanly in Excel. */
export function exportToCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const escapeCell = (val: string | number | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val);
    // Neutralize formula injection in spreadsheet apps
    const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const csv = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const CURATED_LOOKBOOK_IMAGES = [
  '/src/assets/images/hero_sand_collection_1797965920786.jpg',
  '/src/assets/images/product_linen_shirt_1797965921441.jpg',
  '/src/assets/images/product_tailored_trousers_1797965923376.jpg',
  '/src/assets/images/product_heavy_tshirt_1797965921945.jpg',
  '/src/assets/images/product_merino_knitwear_1797965922563.jpg',
  '/src/assets/images/product_autumn_coat_1797965922972.jpg',
  '/src/assets/images/winter_puffer_jacket_1797967081465.jpg',
  '/src/assets/images/winter_wool_cardigan_1797967083830.jpg',
  '/src/assets/images/winter_cashmere_coat_1797967082445.jpg',
  '/src/assets/images/winter_flannel_overshirt_1797967083564.jpg',
];
