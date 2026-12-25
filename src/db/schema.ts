import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export interface SizeGuideRow {
  size: string;
  chest: number;
  length: number;
  shoulder: number;
  sleeve: number;
}

export interface ShippingAddressSnapshot {
  title: string;
  recipientName: string;
  phone: string;
  province: string;
  city: string;
  addressLine: string;
  postalCode: string;
  plaque?: string;
  unit?: string;
  floor?: string;
  landmark?: string;
}

export type AdminRole = 'customer' | 'owner' | 'sales_manager' | 'warehouse' | 'support';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name'),
  phone: text('phone'),
  birthDate: text('birth_date'),
  role: text('role').default('customer').notNull(), // 'customer' | 'owner' | 'sales_manager' | 'warehouse' | 'support'
  crmNote: text('crm_note'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameFa: text('name_fa').notNull(),
  nameEn: text('name_en').notNull(),
  description: text('description'),
  imageUrl: text('image_url').notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  categoryId: integer('category_id')
    .references(() => categories.id)
    .notNull(),
  titleFa: text('title_fa').notNull(),
  titleEn: text('title_en').notNull(),
  subtitle: text('subtitle'),
  description: text('description').notNull(),
  price: integer('price').notNull(),
  compareAtPrice: integer('compare_at_price'),
  costPrice: integer('cost_price'),
  fabric: text('fabric').notNull(),
  careInstructions: text('care_instructions').notNull(),
  fit: text('fit').notNull(),
  images: jsonb('images').$type<string[]>().notNull(),
  sizeGuide: jsonb('size_guide').$type<SizeGuideRow[]>().notNull(),
  tags: jsonb('tags').$type<string[]>().default([]).notNull(),
  relatedSlugs: jsonb('related_slugs').$type<string[]>().default([]).notNull(),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  isFeatured: boolean('is_featured').default(false).notNull(),
  isNew: boolean('is_new').default(false).notNull(),
  isBestSeller: boolean('is_best_seller').default(false).notNull(),
  isArchived: boolean('is_archived').default(false).notNull(),
  salesCount: integer('sales_count').default(0).notNull(),
  ratingAvg: real('rating_avg').default(5).notNull(),
  reviewCount: integer('review_count').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const productVariants = pgTable('product_variants', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  colorName: text('color_name').notNull(),
  colorHex: text('color_hex').notNull(),
  size: text('size').notNull(),
  sku: text('sku').notNull().unique(),
  barcode: text('barcode'),
  priceOverride: integer('price_override'),
  stock: integer('stock').default(0).notNull(),
  imageUrl: text('image_url').notNull(),
});

export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  authorName: text('author_name').notNull(),
  city: text('city'),
  rating: integer('rating').notNull(),
  comment: text('comment').notNull(),
  photoUrl: text('photo_url'),
  isVerifiedPurchase: boolean('is_verified_purchase').default(false).notNull(),
  isApproved: boolean('is_approved').default(true).notNull(),
  isFeaturedSocial: boolean('is_featured_social').default(false).notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const addresses = pgTable('addresses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  recipientName: text('recipient_name').notNull(),
  phone: text('phone').notNull(),
  province: text('province').notNull(),
  city: text('city').notNull(),
  addressLine: text('address_line').notNull(),
  postalCode: text('postal_code').notNull(),
  isDefault: boolean('is_default').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const wishlist = pgTable(
  'wishlist',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('wishlist_user_product_idx').on(table.userId, table.productId)],
);

export const coupons = pgTable('coupons', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  description: text('description'),
  discountType: text('discount_type').notNull(), // 'percent' | 'fixed'
  discountValue: integer('discount_value').notNull(),
  minOrderAmount: integer('min_order_amount').default(0).notNull(),
  maxDiscountAmount: integer('max_discount_amount'),
  usageLimit: integer('usage_limit'),
  perUserLimit: integer('per_user_limit'),
  categorySlug: text('category_slug'),
  productId: integer('product_id'),
  usedCount: integer('used_count').default(0).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  expiresAt: timestamp('expires_at'),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'set null' })
    .notNull(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerEmail: text('customer_email'),
  shippingMethod: text('shipping_method').notNull(), // 'tehran_courier' | 'post_express' | 'store_pickup'
  shippingAddress: jsonb('shipping_address').$type<ShippingAddressSnapshot | null>(),
  paymentMethod: text('payment_method').notNull(), // 'zarinpal' | 'cod' | 'in_store'
  paymentStatus: text('payment_status').default('pending').notNull(), // 'pending' | 'paid' | 'failed'
  status: text('status').default('pending_payment').notNull(), // 'pending_payment' | 'confirmed' | 'preparing' | 'shipped' | 'completed' | 'returned' | 'cancelled'
  subtotal: integer('subtotal').notNull(),
  discountAmount: integer('discount_amount').default(0).notNull(),
  shippingCost: integer('shipping_cost').default(0).notNull(),
  totalAmount: integer('total_amount').notNull(),
  couponCode: text('coupon_code'),
  paymentRefId: text('payment_ref_id'),
  trackingCode: text('tracking_code'),
  notes: text('notes'),
  internalNote: text('internal_note'),
  stockDeducted: boolean('stock_deducted').default(false).notNull(),
  version: integer('version').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  productId: integer('product_id')
    .references(() => products.id)
    .notNull(),
  variantId: integer('variant_id')
    .references(() => productVariants.id)
    .notNull(),
  productTitle: text('product_title').notNull(),
  colorName: text('color_name').notNull(),
  size: text('size').notNull(),
  unitPrice: integer('unit_price').notNull(),
  quantity: integer('quantity').notNull(),
  imageUrl: text('image_url').notNull(),
});

export const supportTickets = pgTable('support_tickets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  orderNumber: text('order_number'),
  ticketType: text('ticket_type').notNull(), // 'size_exchange' | 'return' | 'support'
  requestedSize: text('requested_size'),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').default('open').notNull(), // 'open' | 'reviewing' | 'approved' | 'rejected' | 'resolved'
  adminResponse: text('admin_response'),
  handledByUserId: integer('handled_by_user_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const stockNotifications = pgTable('stock_notifications', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  variantId: integer('variant_id').references(() => productVariants.id, { onDelete: 'set null' }),
  contact: text('contact').notNull(),
  size: text('size'),
  colorName: text('color_name'),
  isNotified: boolean('is_notified').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUserId: integer('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
  actorEmail: text('actor_email').notNull(),
  actorRole: text('actor_role').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  summary: text('summary').notNull(),
  diff: jsonb('diff').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const storeSettings = pgTable('store_settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  variants: many(productVariants),
  reviews: many(reviews),
}));

export const productVariantsRelations = relations(productVariants, ({ one }) => ({
  product: one(products, {
    fields: [productVariants.productId],
    references: [products.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
}));
