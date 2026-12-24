import express from 'express';
import { z } from 'zod';
import {
  bulkUpdateProducts,
  createAdminProduct,
  createAdminSocialReview,
  deleteAdminCoupon,
  duplicateAdminProduct,
  getAdminOverview,
  getAdminReports,
  getAllStoreSettings,
  listAdminCategories,
  listAdminCoupons,
  listAdminCustomers,
  listAdminOrders,
  listAdminProducts,
  listAdminReviews,
  listAdminTickets,
  listAuditLogs,
  listStockNotifications,
  markStockNotificationSent,
  saveStoreSetting,
  searchAdminGlobal,
  toggleArchiveProduct,
  updateAdminOrderAtomic,
  updateAdminProduct,
  updateAdminReview,
  updateAdminTicket,
  updateCustomerCrm,
  updateUserRole,
  upsertAdminCategory,
  upsertAdminCoupon,
} from '../db/adminQueries.ts';
import {
  hasPermission,
  maskEmail,
  maskPhone,
  requireAdmin,
  requirePermission,
  type AdminRequest,
} from '../middleware/rbac.ts';

export const adminRouter = express.Router();

// All /api/admin/* endpoints require a verified Firebase Bearer ID token + staff RBAC role
adminRouter.use(requireAdmin);

function zodMsg(err: z.ZodError): string {
  return err.issues[0]?.message || 'اطلاعات واردشده نامعتبر است.';
}

const isSafeAssetUrl = (val: string) =>
  val === '' || /^(\/[^/\s]|https?:\/\/[^\s]+)$/i.test(val);

const safeAssetUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeAssetUrl, 'آدرس تصویر باید لینک معتبر http/https یا مسیر داخلی با / باشد.');

const safeNonEmptyAssetUrlSchema = z
  .string()
  .trim()
  .min(1, 'آدرس تصویر الزامی است.')
  .max(500)
  .refine((val) => /^(\/[^/\s]|https?:\/\/[^\s]+)$/i.test(val), 'آدرس تصویر باید لینک معتبر http/https یا مسیر داخلی با / باشد.');

const sizeGuideRowSchema = z.object({
  size: z.string().trim().min(1).max(10),
  chest: z.number().finite().nonnegative(),
  length: z.number().finite().nonnegative(),
  shoulder: z.number().finite().nonnegative(),
  sleeve: z.number().finite().nonnegative(),
});

const variantInputSchema = z.object({
  id: z.number().int().positive().optional(),
  colorName: z.string().trim().min(1).max(50),
  colorHex: z.string().trim().regex(/^#[0-9a-fA-F]{3,8}$/, 'کد رنگ نامعتبر است.'),
  size: z.string().trim().min(1).max(10),
  sku: z.string().trim().min(2).max(60),
  barcode: z.string().trim().max(60).optional().nullable(),
  priceOverride: z.number().int().nonnegative().optional().nullable(),
  stock: z.number().int().min(0).max(10000),
  imageUrl: safeAssetUrlSchema,
});

const productPayloadSchema = z
  .object({
    slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/, 'نامک (slug) فقط شامل حروف کوچک انگلیسی، عدد و خط تیره باشد.'),
    categoryId: z.number().int().positive(),
    titleFa: z.string().trim().min(2).max(160),
    titleEn: z.string().trim().min(2).max(160),
    subtitle: z.string().trim().max(240).optional().nullable(),
    description: z.string().trim().min(5).max(3000),
    price: z.number().int().positive(),
    compareAtPrice: z.number().int().positive().optional().nullable(),
    costPrice: z.number().int().nonnegative().optional().nullable(),
    fabric: z.string().trim().min(2).max(240),
    careInstructions: z.string().trim().min(2).max(400),
    fit: z.string().trim().min(2).max(120),
    images: z.array(safeNonEmptyAssetUrlSchema).min(1, 'حداقل یک تصویر محصول الزامی است.').max(12),
    sizeGuide: z.array(sizeGuideRowSchema).default([]),
    tags: z.array(z.string().trim().max(40)).max(20).default([]),
    relatedSlugs: z.array(z.string().trim().max(120)).max(12).default([]),
    seoTitle: z.string().trim().max(180).optional().nullable(),
    seoDescription: z.string().trim().max(320).optional().nullable(),
    isFeatured: z.boolean().default(false),
    isNew: z.boolean().default(false),
    isBestSeller: z.boolean().default(false),
    isArchived: z.boolean().optional().default(false),
    variants: z.array(variantInputSchema).min(1, 'حداقل یک تنوع (رنگ/سایز) لازم است.').max(80),
  })
  .refine(
    (d) => d.compareAtPrice === null || d.compareAtPrice === undefined || d.compareAtPrice > d.price,
    { message: 'قیمت قبل از تخفیف باید بیشتر از قیمت فروش باشد.', path: ['compareAtPrice'] },
  );

// Session / Role info
adminRouter.get('/me', (req: AdminRequest, res) => {
  res.json({ admin: req.adminUser });
});

// Global command palette search
adminRouter.get('/search', requirePermission('overview:read'), async (req: AdminRequest, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const data = await searchAdminGlobal(q);
    const canCustomers = hasPermission(req.adminUser!.role, 'customers:read');
    const canFullPii =
      hasPermission(req.adminUser!.role, 'customers:write') ||
      hasPermission(req.adminUser!.role, 'orders:write');
    res.json({
      products: hasPermission(req.adminUser!.role, 'products:read') ? data.products : [],
      orders: hasPermission(req.adminUser!.role, 'orders:read') ? data.orders : [],
      customers: canCustomers
        ? data.customers.map((c) => ({
            ...c,
            email: maskEmail(c.email, canFullPii),
            phone: maskPhone(c.phone, canFullPii),
          }))
        : [],
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

// Overview & KPIs
adminRouter.get('/overview', requirePermission('overview:read'), async (req: AdminRequest, res) => {
  try {
    const days = typeof req.query.days === 'string' ? Number(req.query.days) : 30;
    const data = await getAdminOverview(Number.isFinite(days) ? days : 30);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

// Catalog & Variants
adminRouter.get('/products', requirePermission('products:read'), async (_req: AdminRequest, res) => {
  try {
    const rows = await listAdminProducts(true);
    res.json({ products: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.post('/products', requirePermission('products:write'), async (req: AdminRequest, res) => {
  try {
    const parsed = productPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: zodMsg(parsed.error) });
      return;
    }
    const result = await createAdminProduct(parsed.data, req.adminUser!);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ product: result.product });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.put('/products/:id', requirePermission('products:write'), async (req: AdminRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'شناسه محصول نامعتبر است.' });
      return;
    }
    const parsed = productPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: zodMsg(parsed.error) });
      return;
    }
    const result = await updateAdminProduct(id, parsed.data, req.adminUser!);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ product: result.product });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.post('/products/:id/duplicate', requirePermission('products:write'), async (req: AdminRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'شناسه محصول نامعتبر است.' });
      return;
    }
    const result = await duplicateAdminProduct(id, req.adminUser!);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ product: result.product });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.patch('/products/:id/archive', requirePermission('products:write'), async (req: AdminRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z.object({ isArchived: z.boolean() }).safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'درخواست نامعتبر است.' });
      return;
    }
    const result = await toggleArchiveProduct(id, parsed.data.isArchived, req.adminUser!);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ product: result.product });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.post('/products/bulk', requirePermission('products:write'), async (req: AdminRequest, res) => {
  try {
    const parsed = z
      .object({
        productIds: z.array(z.number().int().positive()).min(1).max(100),
        action: z.enum(['price_percent', 'discount_percent', 'archive', 'restore', 'stock_delta']),
        value: z.number().finite().min(-80).max(500).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: zodMsg(parsed.error) });
      return;
    }
    const result = await bulkUpdateProducts(parsed.data, req.adminUser!);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, count: result.count });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

// Categories
adminRouter.get('/categories', requirePermission('products:read'), async (_req: AdminRequest, res) => {
  try {
    const rows = await listAdminCategories();
    res.json({ categories: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.post('/categories', requirePermission('products:write'), async (req: AdminRequest, res) => {
  try {
    const parsed = z
      .object({
        id: z.number().int().positive().optional(),
        slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/),
        nameFa: z.string().trim().min(2).max(80),
        nameEn: z.string().trim().min(2).max(80),
        description: z.string().trim().max(400).optional().nullable(),
        imageUrl: safeNonEmptyAssetUrlSchema,
        sortOrder: z.number().int().min(0).max(999).default(0),
        seoTitle: z.string().trim().max(180).optional().nullable(),
        seoDescription: z.string().trim().max(320).optional().nullable(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: zodMsg(parsed.error) });
      return;
    }
    const result = await upsertAdminCategory(parsed.data, req.adminUser!);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ category: result.category });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

// Stock Notifications
adminRouter.get('/stock-notifications', requirePermission('products:read'), async (_req: AdminRequest, res) => {
  try {
    const rows = await listStockNotifications();
    res.json({ notifications: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.patch('/stock-notifications/:id', requirePermission('products:write'), async (req: AdminRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z.object({ isNotified: z.boolean() }).safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'درخواست نامعتبر است.' });
      return;
    }
    const result = await markStockNotificationSent(id, parsed.data.isNotified, req.adminUser!);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ notification: result.notification });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

// Orders & Fulfillment
adminRouter.get('/orders', requirePermission('orders:read'), async (req: AdminRequest, res) => {
  try {
    const rows = await listAdminOrders({
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      shippingMethod: typeof req.query.shippingMethod === 'string' ? req.query.shippingMethod : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      dateFrom: typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined,
      dateTo: typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined,
    });
    const canFullPii =
      hasPermission(req.adminUser!.role, 'orders:write') ||
      hasPermission(req.adminUser!.role, 'customers:write') ||
      req.adminUser!.role === 'warehouse';
    res.json({
      orders: rows.map((o) => ({
        ...o,
        customerEmail: maskEmail(o.customerEmail, canFullPii),
        customerPhone: maskPhone(o.customerPhone, canFullPii),
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.patch('/orders/:id', requirePermission('orders:read'), async (req: AdminRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'شناسه سفارش نامعتبر است.' });
      return;
    }
    const parsed = z
      .object({
        expectedVersion: z.number().int().positive(),
        status: z
          .enum([
            'pending_payment',
            'confirmed',
            'preparing',
            'shipped',
            'completed',
            'returned',
            'cancelled',
          ])
          .optional(),
        paymentStatus: z.enum(['pending', 'paid', 'failed']).optional(),
        trackingCode: z.string().trim().max(80).optional().nullable(),
        internalNote: z.string().trim().max(1000).optional().nullable(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: zodMsg(parsed.error) });
      return;
    }

    const role = req.adminUser!.role;
    // Fine-grained RBAC checks per transition type
    if (parsed.data.status === 'cancelled' || parsed.data.status === 'returned') {
      if (!hasPermission(role, 'orders:cancel')) {
        res.status(403).json({ error: 'نقش شما مجاز به لغو یا مرجوع کردن سفارش نیست.' });
        return;
      }
    } else if (parsed.data.status && !hasPermission(role, 'orders:write') && !hasPermission(role, 'orders:fulfill')) {
      res.status(403).json({ error: 'نقش شما مجاز به تغییر وضعیت سفارش نیست.' });
      return;
    }

    if (parsed.data.paymentStatus && !hasPermission(role, 'orders:write')) {
      res.status(403).json({ error: 'فقط مدیر فروشگاه یا فروش مجاز به تغییر وضعیت پرداخت است.' });
      return;
    }

    const result = await updateAdminOrderAtomic(id, parsed.data, req.adminUser!);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ order: result.order });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

// RMA / Support Tickets
adminRouter.get('/tickets', requirePermission('rma:read'), async (req: AdminRequest, res) => {
  try {
    const rows = await listAdminTickets({
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      ticketType: typeof req.query.ticketType === 'string' ? req.query.ticketType : undefined,
    });
    res.json({ tickets: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.patch('/tickets/:id', requirePermission('rma:write'), async (req: AdminRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z
      .object({
        status: z.enum(['open', 'reviewing', 'approved', 'rejected', 'resolved']),
        adminResponse: z.string().trim().max(1500).optional().nullable(),
      })
      .safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'اطلاعات به‌روزرسانی نامعتبر است.' });
      return;
    }
    const result = await updateAdminTicket(id, parsed.data, req.adminUser!);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ticket: result.ticket });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

// Customers CRM & Roles
adminRouter.get('/customers', requirePermission('customers:read'), async (req: AdminRequest, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const rows = await listAdminCustomers(search);
    res.json({ customers: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.patch('/customers/:id/crm', requirePermission('customers:write'), async (req: AdminRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z.object({ crmNote: z.string().trim().max(1500) }).safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'اطلاعات نامعتبر است.' });
      return;
    }
    const result = await updateCustomerCrm(id, parsed.data.crmNote, req.adminUser!);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ user: result.user });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.patch('/customers/:id/role', requirePermission('roles:manage'), async (req: AdminRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z
      .object({ role: z.enum(['customer', 'owner', 'sales_manager', 'warehouse', 'support']) })
      .safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'نقش انتخاب‌شده نامعتبر است.' });
      return;
    }
    const result = await updateUserRole(id, parsed.data.role, req.adminUser!);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ user: result.user });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

// Promotions / Coupons
adminRouter.get('/coupons', requirePermission('promotions:read'), async (_req: AdminRequest, res) => {
  try {
    const rows = await listAdminCoupons();
    res.json({ coupons: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.post('/coupons', requirePermission('promotions:write'), async (req: AdminRequest, res) => {
  try {
    const parsed = z
      .object({
        id: z.number().int().positive().optional(),
        code: z.string().trim().min(2).max(40).regex(/^[A-Za-z0-9_-]+$/),
        description: z.string().trim().max(240).optional().nullable(),
        discountType: z.enum(['percent', 'fixed']),
        discountValue: z.number().int().positive(),
        minOrderAmount: z.number().int().min(0).default(0),
        maxDiscountAmount: z.number().int().positive().optional().nullable(),
        usageLimit: z.number().int().positive().optional().nullable(),
        perUserLimit: z.number().int().positive().optional().nullable(),
        categorySlug: z.string().trim().max(60).optional().nullable(),
        productId: z.number().int().positive().optional().nullable(),
        isActive: z.boolean().default(true),
        expiresAt: z.string().trim().max(40).optional().nullable(),
      })
      .refine((d) => d.discountType !== 'percent' || d.discountValue <= 100, {
        message: 'درصد تخفیف نمی‌تواند بیشتر از ۱۰۰ باشد.',
        path: ['discountValue'],
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: zodMsg(parsed.error) });
      return;
    }
    const result = await upsertAdminCoupon(parsed.data, req.adminUser!);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ coupon: result.coupon });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.delete('/coupons/:id', requirePermission('promotions:write'), async (req: AdminRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'شناسه کد تخفیف نامعتبر است.' });
      return;
    }
    const result = await deleteAdminCoupon(id, req.adminUser!);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

// CMS: Reviews ("اعتماد شما") & Settings
adminRouter.get('/reviews', requirePermission('cms:read'), async (_req: AdminRequest, res) => {
  try {
    const rows = await listAdminReviews();
    res.json({ reviews: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.post('/reviews', requirePermission('cms:write'), async (req: AdminRequest, res) => {
  try {
    const parsed = z
      .object({
        productId: z.number().int().positive(),
        authorName: z.string().trim().min(2).max(80),
        city: z.string().trim().max(50).optional().nullable(),
        rating: z.number().int().min(1).max(5),
        comment: z.string().trim().min(5).max(1000),
        photoUrl: safeAssetUrlSchema.optional().nullable(),
        isFeaturedSocial: z.boolean().default(true),
        sortOrder: z.number().int().min(0).max(999).default(0),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: zodMsg(parsed.error) });
      return;
    }
    const result = await createAdminSocialReview(parsed.data, req.adminUser!);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ review: result.review });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.patch('/reviews/:id', requirePermission('cms:write'), async (req: AdminRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z
      .object({
        isApproved: z.boolean().optional(),
        isFeaturedSocial: z.boolean().optional(),
        photoUrl: safeAssetUrlSchema.optional().nullable(),
        sortOrder: z.number().int().min(0).max(999).optional(),
      })
      .safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'اطلاعات نامعتبر است.' });
      return;
    }
    const result = await updateAdminReview(id, parsed.data, req.adminUser!);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ review: result.review });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.get('/settings', requirePermission('cms:read'), async (_req: AdminRequest, res) => {
  try {
    const settings = await getAllStoreSettings();
    res.json({ settings });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

adminRouter.put('/settings/:key', requirePermission('cms:write'), async (req: AdminRequest, res) => {
  try {
    const key = String(req.params.key || '').trim();
    const allowedKeys = ['contact', 'shipping', 'faqs', 'policies', 'banners'];
    if (!allowedKeys.includes(key)) {
      res.status(400).json({ error: 'کلید تنظیمات مجاز نیست.' });
      return;
    }
    if (key === 'shipping' && !hasPermission(req.adminUser!.role, 'settings:write') && req.adminUser!.role !== 'sales_manager') {
      res.status(403).json({ error: 'شما دسترسی ویرایش روش‌های ارسال را ندارید.' });
      return;
    }
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'فرمت تنظیمات نامعتبر است.' });
      return;
    }
    const updated = await saveStoreSetting(key, req.body as Record<string, unknown>, req.adminUser!);
    res.json({ setting: updated });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

// Reports
adminRouter.get('/reports', requirePermission('reports:read'), async (_req: AdminRequest, res) => {
  try {
    const data = await getAdminReports();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});

// Audit Log (Owner only)
adminRouter.get('/audit-logs', requirePermission('audit:read'), async (req: AdminRequest, res) => {
  try {
    const rows = await listAuditLogs({
      entityType: typeof req.query.entityType === 'string' ? req.query.entityType : undefined,
      actorEmail: typeof req.query.actorEmail === 'string' ? req.query.actorEmail : undefined,
      limit: typeof req.query.limit === 'string' ? Number(req.query.limit) : 80,
    });
    res.json({ logs: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'خطای سرور' });
  }
});
