import type { ShippingAddressSnapshot, SizeGuideRow } from '../db/schema.ts';

export interface CategoryDTO {
  id: number;
  slug: string;
  nameFa: string;
  nameEn: string;
  description: string | null;
  imageUrl: string;
  sortOrder: number;
}

export interface ProductVariantDTO {
  id: number;
  productId: number;
  colorName: string;
  colorHex: string;
  size: string;
  sku: string;
  stock: number;
  imageUrl: string;
}

export interface ReviewDTO {
  id: number;
  productId: number;
  authorName: string;
  city: string | null;
  rating: number;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export interface ProductDTO {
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
  fabric: string;
  careInstructions: string;
  fit: string;
  images: string[];
  sizeGuide: SizeGuideRow[];
  isFeatured: boolean;
  isNew: boolean;
  isBestSeller: boolean;
  salesCount: number;
  ratingAvg: number;
  reviewCount: number;
  variants: ProductVariantDTO[];
  totalStock: number;
}

export interface ProductDetailDTO extends ProductDTO {
  reviews: ReviewDTO[];
  relatedProducts: ProductDTO[];
}

export interface UserProfileDTO {
  id: number;
  uid: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  birthDate: string | null;
  role?: 'customer' | 'owner' | 'sales_manager' | 'warehouse' | 'support';
  createdAt: string;
}

export interface AddressDTO {
  id: number;
  userId: number;
  title: string;
  recipientName: string;
  phone: string;
  province: string;
  city: string;
  addressLine: string;
  postalCode: string;
  isDefault: boolean;
  createdAt: string;
}

export interface OrderItemDTO {
  id: number;
  orderId: number;
  productId: number;
  variantId: number;
  productTitle: string;
  colorName: string;
  size: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string;
}

export interface OrderDTO {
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
  status: 'pending_payment' | 'confirmed' | 'preparing' | 'shipped' | 'completed' | 'returned' | 'cancelled';
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  totalAmount: number;
  couponCode: string | null;
  paymentRefId: string | null;
  trackingCode: string | null;
  notes: string | null;
  internalNote?: string | null;
  stockDeducted?: boolean;
  version?: number;
  createdAt: string;
  items: OrderItemDTO[];
}

export interface SupportTicketDTO {
  id: number;
  orderNumber: string | null;
  ticketType: 'size_exchange' | 'return' | 'support';
  requestedSize: string | null;
  subject: string;
  message: string;
  status: 'open' | 'reviewing' | 'approved' | 'rejected' | 'resolved';
  adminResponse?: string | null;
  createdAt: string;
}

export interface CartItem {
  variantId: number;
  productId: number;
  slug: string;
  titleFa: string;
  titleEn: string;
  colorName: string;
  colorHex: string;
  size: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
  imageUrl: string;
}

export type AdminSection =
  | 'overview'
  | 'products'
  | 'orders'
  | 'rma'
  | 'customers'
  | 'promotions'
  | 'cms'
  | 'reports'
  | 'audit';

export type AppRoute =
  | { page: 'home' }
  | { page: 'shop'; category?: string; query?: string; sort?: string }
  | { page: 'product'; slug: string }
  | { page: 'checkout' }
  | { page: 'payment'; orderNumber: string }
  | { page: 'order-success'; orderNumber: string }
  | { page: 'account'; tab?: 'profile' | 'addresses' | 'orders' | 'wishlist' | 'tickets' }
  | { page: 'contact' }
  | { page: 'admin'; section?: AdminSection }
  | { page: 'not-found'; path?: string };
