import express from 'express';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './db/index.ts';
import { users } from './db/schema.ts';
import {
  addProductReview,
  createOrderForUser,
  createStockNotification,
  createUserAddress,
  createUserTicket,
  deleteUserAddress,
  getOrCreateUser,
  getProductBySlug,
  getUserOrderByNumber,
  getUserWishlistIds,
  getUserWishlistProducts,
  listCategories,
  listFeaturedReviews,
  listProducts,
  listUserAddresses,
  listUserOrders,
  listUserTickets,
  processSimulatedPayment,
  revalidateCartVariants,
  toggleWishlist,
  updateUserAddress,
  updateUserProfile,
  validateCouponCode,
} from './db/queries.ts';
import { getAllStoreSettings } from './db/adminQueries.ts';
import { adminAuth } from './lib/firebase-admin.ts';
import {
  DELIVERY_TIME_SLOT_LABELS,
  isValidIranNationalCode,
  normalizeIranPhone,
  toEnglishDigits,
} from './lib/format.ts';
import { requireAuth, type AuthRequest } from './middleware/auth.ts';
import { adminRouter } from './routes/adminRoutes.ts';

export const app = express();
const IS_PROD = process.env['NODE_ENV'] === 'production' || Boolean(process.env['VERCEL']);

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '512kb' }));

// Security headers (no X-Frame-Options to stay iframe-compatible in AI Studio)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  if (IS_PROD) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    `script-src 'self'${IS_PROD ? '' : " 'unsafe-inline' 'unsafe-eval'"} https://apis.google.com https://www.gstatic.com https://www.google.com https://www.recaptcha.net`,
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.google.com https://www.recaptcha.net wss:",
    "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com https://www.google.com https://www.recaptcha.net",
    "form-action 'self' https://wa.me",
  ].join('; ');
  res.setHeader('Content-Security-Policy', csp);
  if (req.path.startsWith('/api/')) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  } else if (req.path.startsWith('/src/assets/images/')) {
    res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
  }
  next();
});

// Lightweight CGNAT-friendly sliding-window rate limiter
interface RateBucket {
  timestamps: number[];
}

function createRateLimiter(options: {
  name: string;
  windowMs: number;
  maxRequests: number;
  message: string;
  keyFn?: (req: express.Request) => string;
}) {
  const buckets = new Map<string, RateBucket>();
  const cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - options.windowMs;
    for (const [k, bucket] of buckets.entries()) {
      const kept = bucket.timestamps.filter((t) => t > cutoff);
      if (kept.length === 0) buckets.delete(k);
      else bucket.timestamps = kept;
    }
  }, Math.max(options.windowMs, 60_000));
  cleanupTimer.unref?.();

  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const rawIp =
      (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ||
      req.ip ||
      'unknown';
    const key = options.keyFn ? `${options.name}:${rawIp}:${options.keyFn(req)}` : `${options.name}:${rawIp}`;
    const bucket = buckets.get(key) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
    if (bucket.timestamps.length >= options.maxRequests) {
      res.status(429).json({ error: options.message, valid: false, message: options.message });
      return;
    }
    bucket.timestamps.push(now);
    buckets.set(key, bucket);
    next();
  };
}

const couponRateLimit = createRateLimiter({
  name: 'coupon',
  windowMs: 60_000,
  maxRequests: 15,
  message: 'تعداد درخواست بررسی کد تخفیف زیاد است. لطفاً یک دقیقه دیگر تلاش کنید.',
});

const notifyRateLimit = createRateLimiter({
  name: 'notify',
  windowMs: 10 * 60_000,
  maxRequests: 12,
  message: 'تعداد درخواست اطلاع‌رسانی زیاد است. لطفاً دقایقی دیگر تلاش کنید.',
});

const orderRateLimit = createRateLimiter({
  name: 'order',
  windowMs: 60_000,
  maxRequests: 12,
  message: 'تعداد درخواست ثبت سفارش در این لحظه زیاد است. لطفاً چند لحظه صبر کنید.',
});

const paymentRateLimit = createRateLimiter({
  name: 'payment',
  windowMs: 60_000,
  maxRequests: 15,
  message: 'تعداد درخواست پرداخت زیاد است. لطفاً چند لحظه صبر کنید.',
});

const contentMutationLimit = createRateLimiter({
  name: 'mutation',
  windowMs: 5 * 60_000,
  maxRequests: 20,
  message: 'تعداد درخواست‌های ثبت‌شده زیاد است. لطفاً دقایقی دیگر تلاش کنید.',
});

const cartRevalidateLimit = createRateLimiter({
  name: 'cart-reval',
  windowMs: 60_000,
  maxRequests: 40,
  message: 'درخواست بررسی سبد خرید بیش از حد مجاز است.',
});

// ---- Validation Schemas ----
const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, 'نام و نام خانوادگی حداقل ۲ حرف باشد.').max(120).optional().nullable(),
  phone: z
    .string()
    .trim()
    .regex(/^09\d{9}$/, 'شماره موبایل باید با 09 شروع شده و ۱۱ رقم باشد.')
    .optional()
    .nullable()
    .or(z.literal('')),
  birthDate: z.string().trim().max(20).optional().nullable(),
});

const addressSchema = z.object({
  title: z.string().trim().min(2, 'عنوان آدرس الزامی است.').max(60),
  recipientName: z.string().trim().min(2, 'نام گیرنده الزامی است.').max(100),
  phone: z.string().trim().regex(/^09\d{9}$/, 'شماره موبایل معتبر وارد کنید (مثلاً 09123456789).'),
  province: z.string().trim().min(2, 'انتخاب استان الزامی است.').max(60),
  city: z.string().trim().min(2, 'نام شهر الزامی است.').max(60),
  addressLine: z.string().trim().min(8, 'نشانی دقیق پستی را وارد کنید.').max(300),
  postalCode: z.string().trim().regex(/^\d{10}$/, 'کد پستی باید ۱۰ رقم باشد.'),
  isDefault: z.boolean().optional(),
});

const reviewSchema = z.object({
  productId: z.number().int().positive(),
  authorName: z.string().trim().min(2, 'نام نمایشی الزامی است.').max(80),
  city: z.string().trim().max(50).optional().nullable(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5, 'متن نظر باید حداقل ۵ حرف باشد.').max(1000),
});

const couponCheckSchema = z.object({
  code: z.string().trim().min(2).max(40),
  subtotal: z.number().int().nonnegative(),
  items: z
    .array(
      z.object({
        variantId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .max(50)
    .optional(),
});

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .min(1, 'سبد خرید خالی است.'),
  customerName: z.string().trim().min(2, 'نام کامل الزامی است.').max(100),
  customerPhone: z
    .string()
    .trim()
    .transform((v) => normalizeIranPhone(v))
    .refine((v) => /^09\d{9}$/.test(v), 'شماره تماس معتبر وارد کنید.'),
  customerEmail: z.string().trim().max(120).optional().nullable(),
  shippingMethod: z.enum(['tehran_courier', 'post_express', 'store_pickup']),
  shippingAddress: z
    .object({
      title: z.string().trim().min(1).max(60),
      recipientName: z.string().trim().min(2).max(100),
      phone: z
        .string()
        .trim()
        .transform((v) => normalizeIranPhone(v))
        .refine((v) => /^09\d{9}$/.test(v), 'شماره موبایل گیرنده معتبر نیست.'),
      province: z.string().trim().min(2).max(60),
      city: z.string().trim().min(2).max(60),
      addressLine: z.string().trim().min(5).max(300),
      postalCode: z
        .string()
        .trim()
        .transform((v) => toEnglishDigits(v).replace(/\D/g, ''))
        .refine((v) => /^\d{10}$/.test(v), 'کد پستی باید ۱۰ رقم باشد.'),
      plaque: z.string().trim().max(20).optional(),
      unit: z.string().trim().max(20).optional(),
      floor: z.string().trim().max(20).optional(),
      landmark: z.string().trim().max(150).optional(),
    })
    .nullable()
    .optional(),
  paymentMethod: z.enum(['zarinpal', 'cod', 'in_store']),
  couponCode: z.string().trim().max(40).optional().nullable(),
  notes: z.string().trim().max(400).optional().nullable(),
  alternateRecipient: z.boolean().optional(),
  recipientName: z.string().trim().max(100).optional().nullable(),
  recipientPhone: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v ? normalizeIranPhone(v) : null)),
  deliveryTimeSlot: z
    .enum(['morning', 'afternoon', 'evening', 'call_to_arrange'])
    .optional()
    .nullable(),
  callBeforeDelivery: z.boolean().optional(),
  isGift: z.boolean().optional(),
  giftMessage: z.string().trim().max(250).optional().nullable(),
  needsInvoice: z.boolean().optional(),
  nationalCode: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v ? toEnglishDigits(v).replace(/\D/g, '') : null)),
});

const paymentActionSchema = z.object({
  action: z.enum(['approve', 'cancel']),
});

const ticketSchema = z.object({
  orderNumber: z.string().trim().max(40).optional().nullable(),
  ticketType: z.enum(['size_exchange', 'return', 'support']),
  requestedSize: z.string().trim().max(10).optional().nullable(),
  subject: z.string().trim().min(3, 'موضوع درخواست الزامی است.').max(140),
  message: z.string().trim().min(10, 'توضیحات حداقل ۱۰ حرف باشد.').max(1500),
});

const stockNotifySchema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive().optional().nullable(),
  contact: z
    .string()
    .trim()
    .min(5, 'شماره موبایل یا ایمیل معتبر وارد کنید.')
    .max(120)
    .refine(
      (val) => /^09\d{9}$/.test(val) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      'لطفاً شماره موبایل ۱۱ رقمی یا ایمیل معتبر وارد کنید.',
    ),
  size: z.string().trim().max(10).optional().nullable(),
  colorName: z.string().trim().max(40).optional().nullable(),
});

function formatZodError(error: z.ZodError): string {
  return error.issues[0]?.message || 'اطلاعات واردشده معتبر نیست.';
}

function extractNormalizedPhone(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const normalized = normalizeIranPhone(raw);
  return /^09\d{9}$/.test(normalized) ? normalized : raw.trim().slice(0, 20);
}

async function ensureUser(req: AuthRequest) {
  const uid = req.user!.uid;
  const email = req.user!.email ?? '';
  const name = typeof req.user!.name === 'string' ? req.user!.name : null;
  const phone = extractNormalizedPhone(req.user!.phone_number);
  return getOrCreateUser(uid, email, name, phone);
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getBaseUrl(req: express.Request): string {
  const configured = process.env['APP_URL']?.trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\/[a-zA-Z0-9.-]+(:\d+)?$/.test(configured)) {
    return configured;
  }
  const vercelProdUrl = process.env['VERCEL_PROJECT_PRODUCTION_URL']?.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
  if (vercelProdUrl && /^[a-zA-Z0-9.-]+(:\d+)?$/.test(vercelProdUrl)) {
    return `https://${vercelProdUrl}`;
  }
  const vercelUrl = process.env['VERCEL_URL']?.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
  if (vercelUrl && /^[a-zA-Z0-9.-]+(:\d+)?$/.test(vercelUrl)) {
    return `https://${vercelUrl}`;
  }
  const rawProto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim() || req.protocol || 'https';
  const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : 'https';
  const rawHost = ((req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim() || req.get('host') || 'localhost:3000').trim();
  const safeHost = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost) ? rawHost : 'localhost:3000';
  return `${proto}://${safeHost}`;
}

// ---- Technical SEO Routes ----
app.get('/robots.txt', (req, res) => {
  const baseUrl = getBaseUrl(req);
  const content = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /account',
    'Disallow: /admin',
    'Disallow: /checkout',
    'Disallow: /payment/',
    'Disallow: /order-success/',
    'Disallow: /api/',
    'Disallow: /*?sort=',
    'Disallow: /*?color=',
    'Disallow: /*?size=',
    'Disallow: /*?minPrice=',
    'Disallow: /*?maxPrice=',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
  ].join('\n');
  res.type('text/plain').send(content);
});

app.get('/sitemap.xml', async (req, res) => {
  try {
    const baseUrl = getBaseUrl(req);
    const [cats, prods] = await Promise.all([listCategories(), listProducts()]);
    const nowIso = new Date().toISOString().split('T')[0];

    const urls: { loc: string; lastmod: string; changefreq: string; priority: string }[] = [
      { loc: `${baseUrl}/`, lastmod: nowIso, changefreq: 'daily', priority: '1.0' },
      { loc: `${baseUrl}/shop`, lastmod: nowIso, changefreq: 'daily', priority: '0.9' },
      { loc: `${baseUrl}/category/new`, lastmod: nowIso, changefreq: 'daily', priority: '0.9' },
      { loc: `${baseUrl}/contact`, lastmod: nowIso, changefreq: 'monthly', priority: '0.7' },
    ];

    for (const c of cats) {
      urls.push({
        loc: `${baseUrl}/category/${encodeURIComponent(c.slug)}`,
        lastmod: nowIso,
        changefreq: 'weekly',
        priority: '0.85',
      });
    }

    for (const p of prods) {
      const mod = p.createdAt ? new Date(p.createdAt).toISOString().split('T')[0] : nowIso;
      urls.push({
        loc: `${baseUrl}/products/${encodeURIComponent(p.slug)}`,
        lastmod: mod,
        changefreq: 'weekly',
        priority: '0.8',
      });
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>`;

    res.type('application/xml').send(xml);
  } catch (error) {
    console.error('Sitemap error:', error);
    res.status(500).type('text/plain').send('Failed to generate sitemap');
  }
});

// ---- Public Catalog Routes ----
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', brand: 'SAND MINIMALS' });
});

app.post('/api/stock-notifications', notifyRateLimit, async (req, res) => {
  try {
    const parsed = stockNotifySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const result = await createStockNotification(parsed.data);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ notification: result.notification, message: 'درخواست شما ثبت شد؛ به‌محض موجود شدن به شما اطلاع می‌دهیم.' });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/cart/revalidate', cartRevalidateLimit, async (req, res) => {
  try {
    const parsed = z
      .object({
        variantIds: z.array(z.number().int().positive()).max(50),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'درخواست بررسی سبد خرید نامعتبر است.' });
      return;
    }
    const items = await revalidateCartVariants(parsed.data.variantIds);
    res.json({ items });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/categories', async (_req, res) => {
  try {
    const rows = await listCategories();
    res.json({ categories: rows });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const q = req.query;
    const minPrice = typeof q.minPrice === 'string' && q.minPrice !== '' ? Number(q.minPrice) : undefined;
    const maxPrice = typeof q.maxPrice === 'string' && q.maxPrice !== '' ? Number(q.maxPrice) : undefined;
    const limit = typeof q.limit === 'string' && q.limit !== '' ? Number(q.limit) : undefined;
    const sortRaw = typeof q.sort === 'string' ? q.sort : 'newest';
    const sort = ['newest', 'best_seller', 'price_asc', 'price_desc'].includes(sortRaw)
      ? (sortRaw as 'newest' | 'best_seller' | 'price_asc' | 'price_desc')
      : 'newest';

    const items = await listProducts({
      category: typeof q.category === 'string' ? q.category : undefined,
      query: typeof q.query === 'string' ? q.query : undefined,
      size: typeof q.size === 'string' ? q.size : undefined,
      color: typeof q.color === 'string' ? q.color : undefined,
      minPrice: minPrice !== undefined && Number.isFinite(minPrice) && minPrice >= 0 ? minPrice : undefined,
      maxPrice: maxPrice !== undefined && Number.isFinite(maxPrice) && maxPrice >= 0 ? maxPrice : undefined,
      inStockOnly: q.inStockOnly === 'true',
      discountedOnly: q.discounted === 'true',
      sort,
      featured: q.featured === 'true',
      limit: limit !== undefined && Number.isFinite(limit) ? Math.min(Math.max(Math.round(limit), 1), 100) : undefined,
    });
    res.json({ products: items });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/products/:slug', async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim();
    if (!slug) {
      res.status(400).json({ error: 'شناسه محصول نامعتبر است.' });
      return;
    }
    const product = await getProductBySlug(slug);
    if (!product) {
      res.status(404).json({ error: 'محصول مورد نظر یافت نشد.' });
      return;
    }
    res.json({ product });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/reviews/featured', async (_req, res) => {
  try {
    const rows = await listFeaturedReviews(6);
    res.json({ reviews: rows });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/coupons/validate', couponRateLimit, async (req, res) => {
  try {
    const parsed = couponCheckSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ valid: false, message: formatZodError(parsed.error) });
      return;
    }

    let userId: number | undefined;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice('Bearer '.length).trim();
      if (token) {
        try {
          const decoded = await adminAuth.verifyIdToken(token);
          const dbUser = await getOrCreateUser(
            decoded.uid,
            decoded.email ?? '',
            typeof decoded.name === 'string' ? decoded.name : null,
            extractNormalizedPhone(decoded.phone_number),
          );
          userId = dbUser.id;
        } catch {
          // Ignore invalid optional token and evaluate coupon without user-specific history
        }
      }
    }

    const result = await validateCouponCode(parsed.data.code, parsed.data.subtotal, {
      userId,
      items: parsed.data.items,
    });
    res.json(result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ valid: false, message: msg });
  }
});

const PUBLIC_SETTINGS_KEYS = ['contact', 'shipping', 'faqs', 'policies', 'banners'] as const;

app.get('/api/settings/public', async (_req, res) => {
  try {
    const all = await getAllStoreSettings();
    const settings: Record<string, Record<string, unknown>> = {};
    for (const key of PUBLIC_SETTINGS_KEYS) {
      if (all[key]) {
        settings[key] = all[key];
      }
    }
    res.json({ settings });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

// Mount RBAC-protected admin API
app.use('/api/admin', adminRouter);

// ---- Authenticated Customer Routes ----
app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await ensureUser(req);
    const ownerEmail = (process.env['ADMIN_OWNER_EMAIL'] || 'hrn.master22@gmail.com')
      .trim()
      .toLowerCase();
    let effectiveUser = user;
    if (
      user.role !== 'owner' &&
      user.email &&
      user.email.toLowerCase() === ownerEmail &&
      req.user?.email_verified === true
    ) {
      const [promoted] = await db
        .update(users)
        .set({ role: 'owner' })
        .where(eq(users.id, user.id))
        .returning();
      if (promoted) effectiveUser = promoted;
    }
    const wishlistIds = await getUserWishlistIds(effectiveUser.id);
    res.json({ user: effectiveUser, wishlistIds });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.put('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const user = await ensureUser(req);
    const updated = await updateUserProfile(user.id, {
      fullName: parsed.data.fullName ?? user.fullName,
      phone: parsed.data.phone === '' ? null : parsed.data.phone ?? user.phone,
      birthDate: parsed.data.birthDate ?? user.birthDate,
    });
    res.json({ user: updated });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/reviews', requireAuth, contentMutationLimit, async (req: AuthRequest, res) => {
  try {
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const user = await ensureUser(req);
    const result = await addProductReview({
      productId: parsed.data.productId,
      userId: user.id,
      authorName: parsed.data.authorName,
      city: parsed.data.city,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ review: result.review });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

// Addresses
app.get('/api/addresses', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await ensureUser(req);
    const rows = await listUserAddresses(user.id);
    res.json({ addresses: rows });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/addresses', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = addressSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const user = await ensureUser(req);
    const address = await createUserAddress(user.id, parsed.data);
    res.status(201).json({ address });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.put('/api/addresses/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'شناسه آدرس نامعتبر است.' });
      return;
    }
    const parsed = addressSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const user = await ensureUser(req);
    const updated = await updateUserAddress(user.id, id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'آدرس یافت نشد.' });
      return;
    }
    res.json({ address: updated });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.delete('/api/addresses/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'شناسه آدرس نامعتبر است.' });
      return;
    }
    const user = await ensureUser(req);
    const deleted = await deleteUserAddress(user.id, id);
    if (!deleted) {
      res.status(404).json({ error: 'آدرس یافت نشد.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

// Wishlist
app.get('/api/wishlist', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await ensureUser(req);
    const productsList = await getUserWishlistProducts(user.id);
    res.json({ products: productsList });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/wishlist/toggle', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = z.object({ productId: z.number().int().positive() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'شناسه محصول نامعتبر است.' });
      return;
    }
    const user = await ensureUser(req);
    const result = await toggleWishlist(user.id, parsed.data.productId);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    const wishlistIds = await getUserWishlistIds(user.id);
    res.json({ added: result.added, wishlistIds });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

// Orders & Simulated Zarinpal Payment
app.get('/api/orders', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await ensureUser(req);
    const rows = await listUserOrders(user.id);
    res.json({ orders: rows });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/orders/:orderNumber', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await ensureUser(req);
    const order = await getUserOrderByNumber(user.id, String(req.params.orderNumber || ''));
    if (!order) {
      res.status(404).json({ error: 'سفارش یافت نشد.' });
      return;
    }
    res.json({ order });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/orders', requireAuth, orderRateLimit, async (req: AuthRequest, res) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    if (parsed.data.shippingMethod !== 'store_pickup' && !parsed.data.shippingAddress) {
      res.status(400).json({ error: 'لطفاً یک آدرس ارسال انتخاب یا ثبت کنید.' });
      return;
    }
    if (parsed.data.alternateRecipient) {
      if (!parsed.data.recipientName || parsed.data.recipientName.trim().length < 2) {
        res.status(400).json({ error: 'نام و نام خانوادگی تحویل‌گیرنده الزامی است.' });
        return;
      }
      if (!parsed.data.recipientPhone || !/^09\d{9}$/.test(parsed.data.recipientPhone)) {
        res.status(400).json({ error: 'شماره موبایل تحویل‌گیرنده معتبر نیست.' });
        return;
      }
    }
    if (parsed.data.needsInvoice && parsed.data.nationalCode) {
      if (!isValidIranNationalCode(parsed.data.nationalCode)) {
        res.status(400).json({ error: 'کد ملی واردشده معتبر نیست.' });
        return;
      }
    }
    const cleanAddress = parsed.data.shippingAddress
      ? {
          title: parsed.data.shippingAddress.title,
          recipientName:
            parsed.data.alternateRecipient && parsed.data.recipientName
              ? parsed.data.recipientName.trim()
              : parsed.data.shippingAddress.recipientName,
          phone:
            parsed.data.alternateRecipient && parsed.data.recipientPhone
              ? parsed.data.recipientPhone
              : parsed.data.shippingAddress.phone,
          province: parsed.data.shippingAddress.province,
          city: parsed.data.shippingAddress.city,
          addressLine: parsed.data.shippingAddress.addressLine,
          postalCode: parsed.data.shippingAddress.postalCode,
          ...(parsed.data.shippingAddress.plaque?.trim()
            ? { plaque: toEnglishDigits(parsed.data.shippingAddress.plaque.trim()) }
            : {}),
          ...(parsed.data.shippingAddress.floor?.trim()
            ? { floor: toEnglishDigits(parsed.data.shippingAddress.floor.trim()) }
            : {}),
          ...(parsed.data.shippingAddress.unit?.trim()
            ? { unit: toEnglishDigits(parsed.data.shippingAddress.unit.trim()) }
            : {}),
          ...(parsed.data.shippingAddress.landmark?.trim()
            ? { landmark: parsed.data.shippingAddress.landmark.trim() }
            : {}),
        }
      : null;

    const noteLines: string[] = [];
    if (parsed.data.alternateRecipient && parsed.data.recipientName && parsed.data.recipientPhone) {
      noteLines.push(
        `تحویل‌گیرنده جایگزین: ${parsed.data.recipientName.trim()} (${parsed.data.recipientPhone})`,
      );
    }
    if (parsed.data.shippingMethod === 'tehran_courier' && parsed.data.deliveryTimeSlot) {
      noteLines.push(`بازه زمانی ارسال: ${DELIVERY_TIME_SLOT_LABELS[parsed.data.deliveryTimeSlot]}`);
    }
    if (parsed.data.shippingMethod !== 'store_pickup' && parsed.data.callBeforeDelivery) {
      noteLines.push('هماهنگی تلفنی قبل از ارسال: بله');
    }
    if (parsed.data.isGift) {
      noteLines.push('بسته‌بندی هدیه (رایگان): بله');
      if (parsed.data.giftMessage?.trim()) {
        noteLines.push(`متن کارت هدیه: ${parsed.data.giftMessage.trim()}`);
      }
    }
    if (parsed.data.needsInvoice) {
      noteLines.push(
        parsed.data.nationalCode
          ? `درخواست فاکتور رسمی — کد ملی: ${parsed.data.nationalCode}`
          : 'درخواست فاکتور رسمی: بله',
      );
    }
    if (parsed.data.notes?.trim()) {
      noteLines.push(`توضیحات مشتری: ${parsed.data.notes.trim()}`);
    }
    const combinedNotes = noteLines.length > 0 ? noteLines.join('\n').slice(0, 1200) : null;

    const user = await ensureUser(req);
    const result = await createOrderForUser(user.id, {
      items: parsed.data.items,
      customerName: parsed.data.customerName,
      customerPhone: parsed.data.customerPhone,
      customerEmail: parsed.data.customerEmail || user.email || null,
      shippingMethod: parsed.data.shippingMethod,
      shippingAddress: cleanAddress,
      paymentMethod: parsed.data.paymentMethod,
      couponCode: parsed.data.couponCode ?? null,
      notes: combinedNotes,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ order: result.order });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/orders/:orderNumber/simulate-payment', requireAuth, paymentRateLimit, async (req: AuthRequest, res) => {
  try {
    const parsed = paymentActionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'عملیات پرداخت نامعتبر است.' });
      return;
    }
    const user = await ensureUser(req);
    const result = await processSimulatedPayment(
      user.id,
      String(req.params.orderNumber || ''),
      parsed.data.action,
    );
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ order: result.order });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

// Support & Size Exchange Tickets
app.get('/api/tickets', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await ensureUser(req);
    const rows = await listUserTickets(user.id);
    res.json({ tickets: rows });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/tickets', requireAuth, contentMutationLimit, async (req: AuthRequest, res) => {
  try {
    const parsed = ticketSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const user = await ensureUser(req);
    const result = await createUserTicket(user.id, parsed.data);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ ticket: result.ticket });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'خطای سرور';
    res.status(500).json({ error: msg });
  }
});

// Fallback 404 for unknown API endpoints
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'مسیر درخواستی یافت نشد.' });
});

// Global error handler (prevents leaking stack traces or Express HTML error pages)
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
    res.status(400).json({ error: 'فرمت داده‌های ارسالی نامعتبر است.' });
    return;
  }
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'خطای داخلی سرور رخ داد. لطفاً لحظاتی دیگر دوباره تلاش کنید.' });
});

export default app;
