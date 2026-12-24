import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { recalculateProductRating } from './queries.ts';
import {
  addresses,
  auditLogs,
  categories,
  coupons,
  orderItems,
  orders,
  productVariants,
  products,
  reviews,
  stockNotifications,
  storeSettings,
  supportTickets,
  users,
  type AdminRole,
  type SizeGuideRow,
} from './schema.ts';
import { hasPermission, type AdminUserContext } from '../middleware/rbac.ts';

function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const record = error as { code?: unknown; cause?: unknown };
  if (record.code === '23505') return true;
  if (record.cause && typeof record.cause === 'object' && (record.cause as { code?: unknown }).code === '23505') {
    return true;
  }
  return false;
}

function wrapAdminError(context: string, error: unknown): never {
  console.error(`Admin DB error [${context}]:`, error);
  throw new Error('خطا در اجرای عملیات پایگاه داده. لطفاً دوباره تلاش کنید.', { cause: error });
}

export class AdminDomainError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function writeAuditLog(params: {
  actor: AdminUserContext;
  action: string;
  entityType: string;
  entityId: string | number;
  summary: string;
  diff?: Record<string, unknown>;
}) {
  try {
    await db.insert(auditLogs).values({
      actorUserId: params.actor.id,
      actorEmail: params.actor.email,
      actorRole: params.actor.role,
      action: params.action,
      entityType: params.entityType,
      entityId: String(params.entityId),
      summary: params.summary,
      diff: params.diff ?? null,
    });
  } catch (err) {
    console.error('Audit log insert failed:', err);
  }
}

export async function listAuditLogs(filters: {
  entityType?: string;
  actorEmail?: string;
  limit?: number;
}) {
  try {
    const limit = Math.min(Math.max(filters.limit ?? 80, 1), 250);
    const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(limit);
    return rows.filter((r) => {
      if (filters.entityType && filters.entityType !== 'all' && r.entityType !== filters.entityType) {
        return false;
      }
      if (
        filters.actorEmail &&
        !r.actorEmail.toLowerCase().includes(filters.actorEmail.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  } catch (err) {
    wrapAdminError('listAuditLogs', err);
  }
}

// ---------- A) OVERVIEW & KPI ----------
export async function getAdminOverview(rangeDays = 30) {
  try {
    const safeDays = [7, 14, 30, 90].includes(rangeDays) ? rangeDays : 30;
    const [allOrders, allOrderItems, allProducts, allVariants, allCategories, openTickets, notifyCountRows] =
      await Promise.all([
        db.select().from(orders).orderBy(desc(orders.createdAt)),
        db.select().from(orderItems),
        db.select().from(products),
        db.select().from(productVariants),
        db.select().from(categories),
        db
          .select({ id: supportTickets.id })
          .from(supportTickets)
          .where(inArray(supportTickets.status, ['open', 'reviewing'])),
        db
          .select({ id: stockNotifications.id })
          .from(stockNotifications)
          .where(eq(stockNotifications.isNotified, false)),
      ]);

    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const startToday = new Date();
    startToday.setHours(0, 0, 0, 0);
    const todayMs = startToday.getTime();
    const weekMs = now - 7 * dayMs;
    const monthMs = now - 30 * dayMs;
    const rangeStart = now - safeDays * dayMs;
    const prevRangeStart = rangeStart - safeDays * dayMs;

    const revenueEligible = (o: typeof allOrders[number]) =>
      o.status !== 'cancelled' && o.status !== 'returned' && (o.paymentStatus === 'paid' || o.paymentMethod !== 'zarinpal');

    let salesToday = 0;
    let salesWeek = 0;
    let salesMonth = 0;
    let currentRangeSales = 0;
    let prevRangeSales = 0;
    let completedOrders = 0;
    let validOrdersCount = 0;
    let pendingOrdersCount = 0;

    for (const o of allOrders) {
      const ts = new Date(o.createdAt).getTime();
      if (['pending_payment', 'confirmed', 'preparing'].includes(o.status)) {
        pendingOrdersCount += 1;
      }
      if (o.status === 'completed' || o.status === 'shipped') {
        completedOrders += 1;
      }
      if (revenueEligible(o)) {
        validOrdersCount += 1;
        if (ts >= todayMs) salesToday += o.totalAmount;
        if (ts >= weekMs) salesWeek += o.totalAmount;
        if (ts >= monthMs) salesMonth += o.totalAmount;
        if (ts >= rangeStart) currentRangeSales += o.totalAmount;
        else if (ts >= prevRangeStart && ts < rangeStart) prevRangeSales += o.totalAmount;
      }
    }

    const aov = validOrdersCount > 0 ? Math.round(salesMonth / Math.max(1, allOrders.filter((o) => revenueEligible(o) && new Date(o.createdAt).getTime() >= monthMs).length)) : 0;
    const completionRate =
      allOrders.length > 0 ? Math.round((completedOrders / allOrders.length) * 100) : 0;
    const growthPct =
      prevRangeSales > 0
        ? Math.round(((currentRangeSales - prevRangeSales) / prevRangeSales) * 100)
        : currentRangeSales > 0
          ? 100
          : 0;

    // Daily trend for chart
    const trendBuckets = new Map<string, { label: string; sales: number; orders: number }>();
    const stepDays = safeDays > 30 ? 7 : 1;
    const bucketCount = Math.ceil(safeDays / stepDays);
    for (let i = bucketCount - 1; i >= 0; i--) {
      const d = new Date(now - i * stepDays * dayMs);
      const key = d.toISOString().slice(0, 10);
      const label = new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' }).format(d);
      trendBuckets.set(key, { label, sales: 0, orders: 0 });
    }
    const keysOrdered = Array.from(trendBuckets.keys());
    for (const o of allOrders) {
      if (!revenueEligible(o)) continue;
      const dKey = new Date(o.createdAt).toISOString().slice(0, 10);
      if (trendBuckets.has(dKey)) {
        const b = trendBuckets.get(dKey)!;
        b.sales += o.totalAmount;
        b.orders += 1;
      } else if (safeDays > 30 && keysOrdered.length > 0) {
        const ts = new Date(o.createdAt).getTime();
        if (ts >= rangeStart) {
          const idx = Math.min(
            keysOrdered.length - 1,
            Math.max(0, Math.floor((ts - rangeStart) / (stepDays * dayMs))),
          );
          const b = trendBuckets.get(keysOrdered[idx])!;
          b.sales += o.totalAmount;
          b.orders += 1;
        }
      }
    }

    // Category breakdown
    const catMap = new Map(allCategories.map((c) => [c.id, c]));
    const prodMap = new Map(allProducts.map((p) => [p.id, p]));
    const validOrderIds = new Set(allOrders.filter(revenueEligible).map((o) => o.id));
    const catSalesMap = new Map<string, { name: string; sales: number; units: number }>();
    for (const c of allCategories) {
      catSalesMap.set(c.slug, { name: c.nameFa, sales: 0, units: 0 });
    }
    for (const item of allOrderItems) {
      if (!validOrderIds.has(item.orderId)) continue;
      const prod = prodMap.get(item.productId);
      const cat = prod ? catMap.get(prod.categoryId) : undefined;
      if (cat) {
        const entry = catSalesMap.get(cat.slug) ?? { name: cat.nameFa, sales: 0, units: 0 };
        entry.sales += item.unitPrice * item.quantity;
        entry.units += item.quantity;
        catSalesMap.set(cat.slug, entry);
      }
    }

    // Low stock variants (stock <= 3)
    const lowStock = allVariants
      .filter((v) => v.stock <= 3)
      .map((v) => {
        const p = prodMap.get(v.productId);
        return {
          variantId: v.id,
          productId: v.productId,
          productTitle: p?.titleFa ?? '—',
          slug: p?.slug ?? '',
          colorName: v.colorName,
          size: v.size,
          sku: v.sku,
          stock: v.stock,
          imageUrl: v.imageUrl,
          isArchived: p?.isArchived ?? false,
        };
      })
      .filter((v) => !v.isArchived)
      .sort((a, b) => a.stock - b.stock)
      .slice(0, 12);

    const urgentOrders = allOrders
      .filter((o) => ['confirmed', 'preparing', 'pending_payment'].includes(o.status))
      .slice(0, 8)
      .map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        shippingMethod: o.shippingMethod,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        status: o.status,
        totalAmount: o.totalAmount,
        createdAt: o.createdAt,
      }));

    return {
      kpis: {
        salesToday,
        salesWeek,
        salesMonth,
        currentRangeSales,
        prevRangeSales,
        growthPct,
        pendingOrdersCount,
        totalOrdersCount: allOrders.length,
        completionRate,
        aov,
        lowStockCount: allVariants.filter((v) => v.stock <= 3 && !(prodMap.get(v.productId)?.isArchived)).length,
        openRmaCount: openTickets.length,
        pendingBackInStockCount: notifyCountRows.length,
      },
      salesTrend: Array.from(trendBuckets.values()),
      categoryBreakdown: Array.from(catSalesMap.values()),
      urgentOrders,
      lowStock,
    };
  } catch (err) {
    wrapAdminError('getAdminOverview', err);
  }
}

// ---------- B) PRODUCTS, VARIANTS, CATEGORIES, STOCK NOTIFICATIONS ----------
export async function listAdminProducts(includeArchived = true) {
  try {
    const [allCategories, allProducts, allVariants] = await Promise.all([
      db.select().from(categories).orderBy(categories.sortOrder, categories.id),
      db.select().from(products).orderBy(desc(products.createdAt)),
      db.select().from(productVariants).orderBy(productVariants.id),
    ]);
    const catMap = new Map(allCategories.map((c) => [c.id, c]));
    const variantsByProd = new Map<number, typeof allVariants>();
    for (const v of allVariants) {
      const list = variantsByProd.get(v.productId) ?? [];
      list.push(v);
      variantsByProd.set(v.productId, list);
    }

    return allProducts
      .filter((p) => includeArchived || !p.isArchived)
      .map((p) => {
        const cat = catMap.get(p.categoryId);
        const variants = variantsByProd.get(p.id) ?? [];
        const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
        return {
          ...p,
          categorySlug: cat?.slug ?? '',
          categoryNameFa: cat?.nameFa ?? '',
          variants,
          totalStock,
        };
      });
  } catch (err) {
    wrapAdminError('listAdminProducts', err);
  }
}

export interface UpsertProductPayload {
  slug: string;
  categoryId: number;
  titleFa: string;
  titleEn: string;
  subtitle?: string | null;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  costPrice?: number | null;
  fabric: string;
  careInstructions: string;
  fit: string;
  images: string[];
  sizeGuide: SizeGuideRow[];
  tags: string[];
  relatedSlugs: string[];
  seoTitle?: string | null;
  seoDescription?: string | null;
  isFeatured: boolean;
  isNew: boolean;
  isBestSeller: boolean;
  isArchived?: boolean;
  variants: {
    id?: number;
    colorName: string;
    colorHex: string;
    size: string;
    sku: string;
    barcode?: string | null;
    priceOverride?: number | null;
    stock: number;
    imageUrl: string;
  }[];
}

export async function createAdminProduct(data: UpsertProductPayload, actor: AdminUserContext) {
  try {
    const created = await db.transaction(async (tx) => {
      const [prod] = await tx
        .insert(products)
        .values({
          slug: data.slug.trim().toLowerCase(),
          categoryId: data.categoryId,
          titleFa: data.titleFa,
          titleEn: data.titleEn,
          subtitle: data.subtitle ?? null,
          description: data.description,
          price: data.price,
          compareAtPrice: data.compareAtPrice ?? null,
          costPrice: data.costPrice ?? null,
          fabric: data.fabric,
          careInstructions: data.careInstructions,
          fit: data.fit,
          images: data.images,
          sizeGuide: data.sizeGuide,
          tags: data.tags,
          relatedSlugs: data.relatedSlugs,
          seoTitle: data.seoTitle ?? null,
          seoDescription: data.seoDescription ?? null,
          isFeatured: data.isFeatured,
          isNew: data.isNew,
          isBestSeller: data.isBestSeller,
          isArchived: Boolean(data.isArchived),
        })
        .returning();

      const insertedVariants = data.variants.length
        ? await tx
            .insert(productVariants)
            .values(
              data.variants.map((v) => ({
                productId: prod.id,
                colorName: v.colorName,
                colorHex: v.colorHex,
                size: v.size,
                sku: v.sku.trim().toUpperCase(),
                barcode: v.barcode ?? null,
                priceOverride: v.priceOverride ?? null,
                stock: Math.max(0, v.stock),
                imageUrl: v.imageUrl || data.images[0] || '',
              })),
            )
            .returning()
        : [];

      return { ...prod, variants: insertedVariants };
    });

    await writeAuditLog({
      actor,
      action: 'product.create',
      entityType: 'product',
      entityId: created.id,
      summary: `ایجاد محصول جدید: ${created.titleFa}`,
      diff: { slug: created.slug, price: created.price, variantsCount: created.variants.length },
    });

    return { ok: true as const, product: created };
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      return {
        ok: false as const,
        status: 409,
        error: 'نامک (slug) یا کد SKU واردشده قبلاً برای محصول دیگری ثبت شده است.',
      };
    }
    wrapAdminError('createAdminProduct', err);
  }
}

export async function updateAdminProduct(
  productId: number,
  data: UpsertProductPayload,
  actor: AdminUserContext,
) {
  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(products)
        .where(eq(products.id, productId))
        .limit(1);
      if (!existing) {
        throw new AdminDomainError(404, 'محصول مورد نظر یافت نشد.');
      }

      const [updated] = await tx
        .update(products)
        .set({
          slug: data.slug.trim().toLowerCase(),
          categoryId: data.categoryId,
          titleFa: data.titleFa,
          titleEn: data.titleEn,
          subtitle: data.subtitle ?? null,
          description: data.description,
          price: data.price,
          compareAtPrice: data.compareAtPrice ?? null,
          costPrice: data.costPrice ?? null,
          fabric: data.fabric,
          careInstructions: data.careInstructions,
          fit: data.fit,
          images: data.images,
          sizeGuide: data.sizeGuide,
          tags: data.tags,
          relatedSlugs: data.relatedSlugs,
          seoTitle: data.seoTitle ?? null,
          seoDescription: data.seoDescription ?? null,
          isFeatured: data.isFeatured,
          isNew: data.isNew,
          isBestSeller: data.isBestSeller,
          isArchived: Boolean(data.isArchived),
        })
        .where(eq(products.id, productId))
        .returning();

      const existingVariants = await tx
        .select()
        .from(productVariants)
        .where(eq(productVariants.productId, productId));
      const existingById = new Map(existingVariants.map((v) => [v.id, v]));
      const keepIds = new Set<number>();

      for (const v of data.variants) {
        if (v.id && existingById.has(v.id)) {
          keepIds.add(v.id);
          await tx
            .update(productVariants)
            .set({
              colorName: v.colorName,
              colorHex: v.colorHex,
              size: v.size,
              sku: v.sku.trim().toUpperCase(),
              barcode: v.barcode ?? null,
              priceOverride: v.priceOverride ?? null,
              stock: Math.max(0, v.stock),
              imageUrl: v.imageUrl || data.images[0] || '',
            })
            .where(and(eq(productVariants.id, v.id), eq(productVariants.productId, productId)));
        } else {
          await tx.insert(productVariants).values({
            productId,
            colorName: v.colorName,
            colorHex: v.colorHex,
            size: v.size,
            sku: v.sku.trim().toUpperCase(),
            barcode: v.barcode ?? null,
            priceOverride: v.priceOverride ?? null,
            stock: Math.max(0, v.stock),
            imageUrl: v.imageUrl || data.images[0] || '',
          });
        }
      }

      // Only delete removed variants that are NOT referenced in past order items
      const toRemove = existingVariants.filter((v) => !keepIds.has(v.id)).map((v) => v.id);
      if (toRemove.length > 0) {
        const usedInOrders = await tx
          .select({ variantId: orderItems.variantId })
          .from(orderItems)
          .where(inArray(orderItems.variantId, toRemove));
        const usedSet = new Set(usedInOrders.map((u) => u.variantId));
        const deletable = toRemove.filter((id) => !usedSet.has(id));
        if (deletable.length > 0) {
          await tx.delete(productVariants).where(inArray(productVariants.id, deletable));
        }
      }

      const finalVariants = await tx
        .select()
        .from(productVariants)
        .where(eq(productVariants.productId, productId))
        .orderBy(productVariants.id);

      return { previous: existing, updated: { ...updated, variants: finalVariants } };
    });

    await writeAuditLog({
      actor,
      action: 'product.update',
      entityType: 'product',
      entityId: productId,
      summary: `ویرایش محصول: ${result.updated.titleFa}`,
      diff: {
        priceBefore: result.previous.price,
        priceAfter: result.updated.price,
        archived: result.updated.isArchived,
      },
    });

    return { ok: true as const, product: result.updated };
  } catch (err) {
    if (err instanceof AdminDomainError) {
      return { ok: false as const, status: err.status, error: err.message };
    }
    if (isPgUniqueViolation(err)) {
      return {
        ok: false as const,
        status: 409,
        error: 'نامک (slug) یا کد SKU واردشده قبلاً برای محصول دیگری ثبت شده است.',
      };
    }
    wrapAdminError('updateAdminProduct', err);
  }
}

export async function duplicateAdminProduct(productId: number, actor: AdminUserContext) {
  try {
    const [source] = await db.select().from(products).where(eq(products.id, productId)).limit(1);
    if (!source) return { ok: false as const, status: 404, error: 'محصول یافت نشد.' };
    const sourceVariants = await db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, productId));
    const stamp = Date.now().toString(36).slice(-5);
    const cloned = await createAdminProduct(
      {
        slug: `${source.slug}-copy-${stamp}`,
        categoryId: source.categoryId,
        titleFa: `${source.titleFa} (کپی)`,
        titleEn: `${source.titleEn} Copy`,
        subtitle: source.subtitle,
        description: source.description,
        price: source.price,
        compareAtPrice: source.compareAtPrice,
        costPrice: source.costPrice,
        fabric: source.fabric,
        careInstructions: source.careInstructions,
        fit: source.fit,
        images: source.images,
        sizeGuide: source.sizeGuide,
        tags: source.tags,
        relatedSlugs: source.relatedSlugs,
        seoTitle: source.seoTitle,
        seoDescription: source.seoDescription,
        isFeatured: false,
        isNew: source.isNew,
        isBestSeller: false,
        isArchived: true,
        variants: sourceVariants.map((v) => ({
          colorName: v.colorName,
          colorHex: v.colorHex,
          size: v.size,
          sku: `${v.sku}-${stamp.toUpperCase()}`,
          barcode: v.barcode,
          priceOverride: v.priceOverride,
          stock: 0,
          imageUrl: v.imageUrl,
        })),
      },
      actor,
    );
    if (!cloned.ok) {
      return cloned;
    }
    return { ok: true as const, product: cloned.product };
  } catch (err) {
    wrapAdminError('duplicateAdminProduct', err);
  }
}

export async function toggleArchiveProduct(
  productId: number,
  isArchived: boolean,
  actor: AdminUserContext,
) {
  try {
    const [updated] = await db
      .update(products)
      .set({ isArchived })
      .where(eq(products.id, productId))
      .returning();
    if (!updated) return { ok: false as const, status: 404, error: 'محصول یافت نشد.' };

    await writeAuditLog({
      actor,
      action: isArchived ? 'product.archive' : 'product.restore',
      entityType: 'product',
      entityId: productId,
      summary: `${isArchived ? 'بایگانی' : 'بازیابی'} محصول: ${updated.titleFa}`,
    });
    return { ok: true as const, product: updated };
  } catch (err) {
    wrapAdminError('toggleArchiveProduct', err);
  }
}

export async function bulkUpdateProducts(
  input: {
    productIds: number[];
    action: 'price_percent' | 'discount_percent' | 'archive' | 'restore' | 'stock_delta';
    value?: number;
  },
  actor: AdminUserContext,
) {
  try {
    const ids = Array.from(new Set(input.productIds)).filter((id) => Number.isInteger(id) && id > 0);
    if (ids.length === 0) {
      return { ok: false as const, status: 400, error: 'هیچ محصولی انتخاب نشده است.' };
    }

    await db.transaction(async (tx) => {
      if (input.action === 'archive' || input.action === 'restore') {
        await tx
          .update(products)
          .set({ isArchived: input.action === 'archive' })
          .where(inArray(products.id, ids));
      } else if (input.action === 'price_percent') {
        const pct = input.value ?? 0;
        const rows = await tx.select().from(products).where(inArray(products.id, ids));
        for (const row of rows) {
          const nextPrice = Math.max(1000, Math.round((row.price * (1 + pct / 100)) / 1000) * 1000);
          await tx.update(products).set({ price: nextPrice }).where(eq(products.id, row.id));
        }
      } else if (input.action === 'discount_percent') {
        const pct = Math.min(90, Math.max(0, input.value ?? 0));
        const rows = await tx.select().from(products).where(inArray(products.id, ids));
        for (const row of rows) {
          if (pct === 0) {
            await tx.update(products).set({ compareAtPrice: null }).where(eq(products.id, row.id));
          } else {
            const base = row.compareAtPrice && row.compareAtPrice > row.price ? row.compareAtPrice : row.price;
            const discounted = Math.max(1000, Math.round((base * (1 - pct / 100)) / 1000) * 1000);
            await tx
              .update(products)
              .set({ compareAtPrice: base, price: discounted })
              .where(eq(products.id, row.id));
          }
        }
      } else if (input.action === 'stock_delta') {
        const delta = Math.round(input.value ?? 0);
        await tx
          .update(productVariants)
          .set({ stock: sql`GREATEST(${productVariants.stock} + ${delta}, 0)` })
          .where(inArray(productVariants.productId, ids));
      }
    });

    await writeAuditLog({
      actor,
      action: `product.bulk.${input.action}`,
      entityType: 'product',
      entityId: ids.join(','),
      summary: `ویرایش گروهی ${ids.length} محصول (${input.action})`,
      diff: { action: input.action, value: input.value ?? null, count: ids.length },
    });

    return { ok: true as const, count: ids.length };
  } catch (err) {
    wrapAdminError('bulkUpdateProducts', err);
  }
}

export async function listAdminCategories() {
  try {
    return await db.select().from(categories).orderBy(categories.sortOrder, categories.id);
  } catch (err) {
    wrapAdminError('listAdminCategories', err);
  }
}

export async function upsertAdminCategory(
  data: {
    id?: number;
    slug: string;
    nameFa: string;
    nameEn: string;
    description?: string | null;
    imageUrl: string;
    sortOrder: number;
    seoTitle?: string | null;
    seoDescription?: string | null;
  },
  actor: AdminUserContext,
) {
  try {
    if (data.id) {
      const [updated] = await db
        .update(categories)
        .set({
          slug: data.slug.trim().toLowerCase(),
          nameFa: data.nameFa,
          nameEn: data.nameEn,
          description: data.description ?? null,
          imageUrl: data.imageUrl,
          sortOrder: data.sortOrder,
          seoTitle: data.seoTitle ?? null,
          seoDescription: data.seoDescription ?? null,
        })
        .where(eq(categories.id, data.id))
        .returning();
      if (!updated) return { ok: false as const, status: 404, error: 'دسته‌بندی یافت نشد.' };
      await writeAuditLog({
        actor,
        action: 'category.update',
        entityType: 'category',
        entityId: updated.id,
        summary: `ویرایش دسته‌بندی: ${updated.nameFa}`,
      });
      return { ok: true as const, category: updated };
    }

    const [created] = await db
      .insert(categories)
      .values({
        slug: data.slug.trim().toLowerCase(),
        nameFa: data.nameFa,
        nameEn: data.nameEn,
        description: data.description ?? null,
        imageUrl: data.imageUrl,
        sortOrder: data.sortOrder,
        seoTitle: data.seoTitle ?? null,
        seoDescription: data.seoDescription ?? null,
      })
      .returning();
    await writeAuditLog({
      actor,
      action: 'category.create',
      entityType: 'category',
      entityId: created.id,
      summary: `ایجاد دسته‌بندی: ${created.nameFa}`,
    });
    return { ok: true as const, category: created };
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      return {
        ok: false as const,
        status: 409,
        error: 'این نامک (slug) قبلاً برای دسته‌بندی دیگری ثبت شده است.',
      };
    }
    wrapAdminError('upsertAdminCategory', err);
  }
}

export async function listStockNotifications() {
  try {
    const rows = await db
      .select({
        id: stockNotifications.id,
        productId: stockNotifications.productId,
        variantId: stockNotifications.variantId,
        contact: stockNotifications.contact,
        size: stockNotifications.size,
        colorName: stockNotifications.colorName,
        isNotified: stockNotifications.isNotified,
        createdAt: stockNotifications.createdAt,
        productTitleFa: products.titleFa,
        productSlug: products.slug,
      })
      .from(stockNotifications)
      .innerJoin(products, eq(stockNotifications.productId, products.id))
      .orderBy(desc(stockNotifications.createdAt))
      .limit(200);
    return rows;
  } catch (err) {
    wrapAdminError('listStockNotifications', err);
  }
}

export async function markStockNotificationSent(
  id: number,
  isNotified: boolean,
  actor: AdminUserContext,
) {
  try {
    const [updated] = await db
      .update(stockNotifications)
      .set({ isNotified })
      .where(eq(stockNotifications.id, id))
      .returning();
    if (!updated) return { ok: false as const, status: 404, error: 'رکورد یافت نشد.' };
    await writeAuditLog({
      actor,
      action: 'stock_notification.update',
      entityType: 'stock_notification',
      entityId: id,
      summary: `تغییر وضعیت اطلاع‌رسانی موجودی #${id} به ${isNotified ? 'اطلاع‌رسانی‌شده' : 'در انتظار'}`,
    });
    return { ok: true as const, notification: updated };
  } catch (err) {
    wrapAdminError('markStockNotificationSent', err);
  }
}

// ---------- C) ORDERS, FULFILLMENT, ATOMIC STOCK & RMA ----------
export async function listAdminOrders(filters: {
  status?: string;
  shippingMethod?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  try {
    const [allOrders, allItems] = await Promise.all([
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(orderItems),
    ]);
    const itemsMap = new Map<number, typeof allItems>();
    for (const item of allItems) {
      const list = itemsMap.get(item.orderId) ?? [];
      list.push(item);
      itemsMap.set(item.orderId, list);
    }

    const fromMs = filters.dateFrom ? new Date(filters.dateFrom).getTime() : undefined;
    const toMs = filters.dateTo ? new Date(filters.dateTo).getTime() + 86400000 : undefined;
    const q = filters.search?.trim().toLowerCase() ?? '';

    return allOrders
      .filter((o) => {
        if (filters.status && filters.status !== 'all' && o.status !== filters.status) return false;
        if (
          filters.shippingMethod &&
          filters.shippingMethod !== 'all' &&
          o.shippingMethod !== filters.shippingMethod
        ) {
          return false;
        }
        const ts = new Date(o.createdAt).getTime();
        if (fromMs && Number.isFinite(fromMs) && ts < fromMs) return false;
        if (toMs && Number.isFinite(toMs) && ts > toMs) return false;
        if (q) {
          const hit =
            o.orderNumber.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            o.customerPhone.toLowerCase().includes(q) ||
            (o.trackingCode ?? '').toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .map((o) => ({
        ...o,
        items: itemsMap.get(o.id) ?? [],
      }));
  } catch (err) {
    wrapAdminError('listAdminOrders', err);
  }
}

const ACTIVE_STOCK_STATUSES = new Set(['confirmed', 'preparing', 'shipped', 'completed']);
const RELEASE_STOCK_STATUSES = new Set(['cancelled', 'returned']);

export async function updateAdminOrderAtomic(
  orderId: number,
  input: {
    expectedVersion: number;
    status?: string;
    paymentStatus?: string;
    trackingCode?: string | null;
    internalNote?: string | null;
  },
  actor: AdminUserContext,
) {
  try {
    const result = await db.transaction(async (tx) => {
      // Lock order row for atomic update and optimistic concurrency control
      const [order] = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, orderId))
        .limit(1)
        .for('update');

      if (!order) {
        throw new AdminDomainError(404, 'سفارش مورد نظر یافت نشد.');
      }

      if (order.version !== input.expectedVersion) {
        throw new AdminDomainError(
          409,
          'این سفارش هم‌زمان توسط کاربر دیگری تغییر داده شده است. لطفاً صفحه را تازه‌سازی کرده و دوباره تلاش کنید.',
        );
      }

      const nextStatus = input.status ?? order.status;
      const nextPaymentStatus = input.paymentStatus ?? order.paymentStatus;
      let nextStockDeducted = order.stockDeducted;

      if (
        RELEASE_STOCK_STATUSES.has(order.status) &&
        ACTIVE_STOCK_STATUSES.has(nextStatus) &&
        !hasPermission(actor.role, 'orders:write')
      ) {
        throw new AdminDomainError(
          403,
          'فقط مدیر فروشگاه یا مدیر فروش مجاز به بازگشایی سفارش لغوشده یا مرجوعی است.',
        );
      }

      if (
        order.paymentMethod === 'zarinpal' &&
        (nextStatus === 'shipped' || nextStatus === 'completed') &&
        nextPaymentStatus !== 'paid'
      ) {
        throw new AdminDomainError(
          400,
          'برای ارسال یا تکمیل سفارش اینترنتی، وضعیت پرداخت باید «پرداخت‌شده» باشد.',
        );
      }

      const items = await tx
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id))
        .orderBy(orderItems.variantId);

      // Transition INTO active fulfillment status -> atomically deduct stock if not yet deducted
      if (!order.stockDeducted && ACTIVE_STOCK_STATUSES.has(nextStatus)) {
        for (const item of items) {
          const [updatedVariant] = await tx
            .update(productVariants)
            .set({ stock: sql`${productVariants.stock} - ${item.quantity}` })
            .where(
              and(
                eq(productVariants.id, item.variantId),
                sql`${productVariants.stock} >= ${item.quantity}`,
              ),
            )
            .returning({ id: productVariants.id });
          if (!updatedVariant) {
            throw new AdminDomainError(
              409,
              `موجودی «${item.productTitle}» (${item.colorName}، ${item.size}) برای تغییر وضعیت کافی نیست.`,
            );
          }
          await tx
            .update(products)
            .set({ salesCount: sql`${products.salesCount} + ${item.quantity}` })
            .where(eq(products.id, item.productId));
        }
        nextStockDeducted = true;
      }

      // Transition INTO cancelled / returned -> atomically restore stock if previously deducted
      if (order.stockDeducted && RELEASE_STOCK_STATUSES.has(nextStatus)) {
        for (const item of items) {
          await tx
            .update(productVariants)
            .set({ stock: sql`${productVariants.stock} + ${item.quantity}` })
            .where(eq(productVariants.id, item.variantId));
          await tx
            .update(products)
            .set({ salesCount: sql`GREATEST(${products.salesCount} - ${item.quantity}, 0)` })
            .where(eq(products.id, item.productId));
        }
        nextStockDeducted = false;
      }

      const [updated] = await tx
        .update(orders)
        .set({
          status: nextStatus,
          paymentStatus: nextPaymentStatus,
          trackingCode:
            input.trackingCode !== undefined ? input.trackingCode : order.trackingCode,
          internalNote:
            input.internalNote !== undefined ? input.internalNote : order.internalNote,
          stockDeducted: nextStockDeducted,
          version: order.version + 1,
        })
        .where(and(eq(orders.id, order.id), eq(orders.version, input.expectedVersion)))
        .returning();

      if (!updated) {
        throw new AdminDomainError(409, 'تداخل هم‌زمان در ویرایش سفارش. لطفاً صفحه را تازه‌سازی کنید.');
      }

      return { previous: order, updated: { ...updated, items } };
    });

    await writeAuditLog({
      actor,
      action: 'order.update',
      entityType: 'order',
      entityId: result.updated.orderNumber,
      summary: `به‌روزرسانی سفارش ${result.updated.orderNumber}: ${result.previous.status} ← ${result.updated.status}`,
      diff: {
        statusFrom: result.previous.status,
        statusTo: result.updated.status,
        paymentFrom: result.previous.paymentStatus,
        paymentTo: result.updated.paymentStatus,
        stockDeductedFrom: result.previous.stockDeducted,
        stockDeductedTo: result.updated.stockDeducted,
        trackingCode: result.updated.trackingCode,
      },
    });

    return { ok: true as const, order: result.updated };
  } catch (err) {
    if (err instanceof AdminDomainError) {
      return { ok: false as const, status: err.status, error: err.message };
    }
    wrapAdminError('updateAdminOrderAtomic', err);
  }
}

export async function listAdminTickets(filters: { status?: string; ticketType?: string }) {
  try {
    const rows = await db
      .select({
        id: supportTickets.id,
        userId: supportTickets.userId,
        orderNumber: supportTickets.orderNumber,
        ticketType: supportTickets.ticketType,
        requestedSize: supportTickets.requestedSize,
        subject: supportTickets.subject,
        message: supportTickets.message,
        status: supportTickets.status,
        adminResponse: supportTickets.adminResponse,
        handledByUserId: supportTickets.handledByUserId,
        createdAt: supportTickets.createdAt,
        updatedAt: supportTickets.updatedAt,
        customerName: users.fullName,
        customerEmail: users.email,
        customerPhone: users.phone,
      })
      .from(supportTickets)
      .innerJoin(users, eq(supportTickets.userId, users.id))
      .orderBy(desc(supportTickets.createdAt));

    return rows.filter((r) => {
      if (filters.status && filters.status !== 'all' && r.status !== filters.status) return false;
      if (filters.ticketType && filters.ticketType !== 'all' && r.ticketType !== filters.ticketType) {
        return false;
      }
      return true;
    });
  } catch (err) {
    wrapAdminError('listAdminTickets', err);
  }
}

export async function updateAdminTicket(
  ticketId: number,
  input: { status: string; adminResponse?: string | null },
  actor: AdminUserContext,
) {
  try {
    const [updated] = await db
      .update(supportTickets)
      .set({
        status: input.status,
        adminResponse: input.adminResponse ?? null,
        handledByUserId: actor.id,
        updatedAt: new Date(),
      })
      .where(eq(supportTickets.id, ticketId))
      .returning();
    if (!updated) return { ok: false as const, status: 404, error: 'درخواست یافت نشد.' };

    await writeAuditLog({
      actor,
      action: 'ticket.update',
      entityType: 'ticket',
      entityId: ticketId,
      summary: `به‌روزرسانی تیکت/RMA #${ticketId} به وضعیت ${input.status}`,
      diff: { status: input.status },
    });
    return { ok: true as const, ticket: updated };
  } catch (err) {
    wrapAdminError('updateAdminTicket', err);
  }
}

// ---------- D) CUSTOMERS CRM ----------
export async function listAdminCustomers(search?: string) {
  try {
    const [allUsers, allOrders, allAddresses] = await Promise.all([
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(orders),
      db.select().from(addresses),
    ]);

    const ordersByUser = new Map<number, typeof allOrders>();
    for (const o of allOrders) {
      const list = ordersByUser.get(o.userId) ?? [];
      list.push(o);
      ordersByUser.set(o.userId, list);
    }
    const addrByUser = new Map<number, typeof allAddresses>();
    for (const a of allAddresses) {
      const list = addrByUser.get(a.userId) ?? [];
      list.push(a);
      addrByUser.set(a.userId, list);
    }

    const q = search?.trim().toLowerCase() ?? '';
    return allUsers
      .map((u) => {
        const uOrders = ordersByUser.get(u.id) ?? [];
        const totalSpent = uOrders
          .filter((o) => o.status !== 'cancelled' && o.status !== 'returned')
          .reduce((s, o) => s + o.totalAmount, 0);
        const returnedCount = uOrders.filter((o) => o.status === 'returned').length;
        const returnRate =
          uOrders.length > 0 ? Math.round((returnedCount / uOrders.length) * 100) : 0;
        return {
          id: u.id,
          email: u.email,
          fullName: u.fullName,
          phone: u.phone,
          birthDate: u.birthDate,
          role: u.role,
          crmNote: u.crmNote,
          createdAt: u.createdAt,
          orderCount: uOrders.length,
          totalSpent,
          returnRate,
          addresses: addrByUser.get(u.id) ?? [],
          orderNumbers: uOrders.map((o) => o.orderNumber),
        };
      })
      .filter((u) => {
        if (!q) return true;
        return (
          (u.fullName ?? '').toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.phone ?? '').toLowerCase().includes(q) ||
          u.orderNumbers.some((n) => n.toLowerCase().includes(q))
        );
      });
  } catch (err) {
    wrapAdminError('listAdminCustomers', err);
  }
}

export async function updateCustomerCrm(
  targetUserId: number,
  crmNote: string,
  actor: AdminUserContext,
) {
  try {
    const [updated] = await db
      .update(users)
      .set({ crmNote })
      .where(eq(users.id, targetUserId))
      .returning();
    if (!updated) return { ok: false as const, status: 404, error: 'مشتری یافت نشد.' };

    await writeAuditLog({
      actor,
      action: 'customer.crm_note',
      entityType: 'user',
      entityId: targetUserId,
      summary: `ثبت یادداشت CRM برای ${updated.fullName || updated.email}`,
    });
    return { ok: true as const, user: updated };
  } catch (err) {
    wrapAdminError('updateCustomerCrm', err);
  }
}

export async function updateUserRole(
  targetUserId: number,
  newRole: AdminRole,
  actor: AdminUserContext,
) {
  try {
    const [existing] = await db.select().from(users).where(eq(users.id, targetUserId)).limit(1);
    if (!existing) return { ok: false as const, status: 404, error: 'کاربر یافت نشد.' };
    if (existing.id === actor.id && newRole !== 'owner') {
      return {
        ok: false as const,
        status: 400,
        error: 'امکان کاهش نقش کاربری خودتان وجود ندارد.',
      };
    }

    const [updated] = await db
      .update(users)
      .set({ role: newRole })
      .where(eq(users.id, targetUserId))
      .returning();

    await writeAuditLog({
      actor,
      action: 'user.role_change',
      entityType: 'user',
      entityId: targetUserId,
      summary: `تغییر نقش ${existing.email} از ${existing.role} به ${newRole}`,
      diff: { from: existing.role, to: newRole },
    });
    return { ok: true as const, user: updated };
  } catch (err) {
    wrapAdminError('updateUserRole', err);
  }
}

// ---------- E) PROMOTIONS & COUPONS ----------
export async function listAdminCoupons() {
  try {
    return await db.select().from(coupons).orderBy(desc(coupons.id));
  } catch (err) {
    wrapAdminError('listAdminCoupons', err);
  }
}

export async function upsertAdminCoupon(
  data: {
    id?: number;
    code: string;
    description?: string | null;
    discountType: 'percent' | 'fixed';
    discountValue: number;
    minOrderAmount: number;
    maxDiscountAmount?: number | null;
    usageLimit?: number | null;
    perUserLimit?: number | null;
    categorySlug?: string | null;
    productId?: number | null;
    isActive: boolean;
    expiresAt?: string | null;
  },
  actor: AdminUserContext,
) {
  try {
    const expiresDate = data.expiresAt ? new Date(data.expiresAt) : null;
    const payload = {
      code: data.code.trim().toUpperCase(),
      description: data.description ?? null,
      discountType: data.discountType,
      discountValue: data.discountValue,
      minOrderAmount: data.minOrderAmount,
      maxDiscountAmount: data.maxDiscountAmount ?? null,
      usageLimit: data.usageLimit ?? null,
      perUserLimit: data.perUserLimit ?? null,
      categorySlug: data.categorySlug || null,
      productId: data.productId ?? null,
      isActive: data.isActive,
      expiresAt: expiresDate && !Number.isNaN(expiresDate.getTime()) ? expiresDate : null,
    };

    if (data.id) {
      const [updated] = await db
        .update(coupons)
        .set(payload)
        .where(eq(coupons.id, data.id))
        .returning();
      if (!updated) return { ok: false as const, status: 404, error: 'کد تخفیف یافت نشد.' };
      await writeAuditLog({
        actor,
        action: 'coupon.update',
        entityType: 'coupon',
        entityId: updated.code,
        summary: `ویرایش کد تخفیف ${updated.code}`,
      });
      return { ok: true as const, coupon: updated };
    }

    const [created] = await db.insert(coupons).values(payload).returning();
    await writeAuditLog({
      actor,
      action: 'coupon.create',
      entityType: 'coupon',
      entityId: created.code,
      summary: `ایجاد کد تخفیف ${created.code}`,
    });
    return { ok: true as const, coupon: created };
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      return {
        ok: false as const,
        status: 409,
        error: 'این کد تخفیف قبلاً ثبت شده است.',
      };
    }
    wrapAdminError('upsertAdminCoupon', err);
  }
}

export async function deleteAdminCoupon(couponId: number, actor: AdminUserContext) {
  try {
    const [deleted] = await db.delete(coupons).where(eq(coupons.id, couponId)).returning();
    if (!deleted) return { ok: false as const, status: 404, error: 'کد تخفیف یافت نشد.' };
    await writeAuditLog({
      actor,
      action: 'coupon.delete',
      entityType: 'coupon',
      entityId: deleted.code,
      summary: `حذف کد تخفیف ${deleted.code}`,
    });
    return { ok: true as const };
  } catch (err) {
    wrapAdminError('deleteAdminCoupon', err);
  }
}

// ---------- F) CMS, REVIEWS ("اعتماد شما") & SETTINGS ----------
export async function listAdminReviews() {
  try {
    return await db
      .select({
        id: reviews.id,
        productId: reviews.productId,
        authorName: reviews.authorName,
        city: reviews.city,
        rating: reviews.rating,
        comment: reviews.comment,
        photoUrl: reviews.photoUrl,
        isVerifiedPurchase: reviews.isVerifiedPurchase,
        isApproved: reviews.isApproved,
        isFeaturedSocial: reviews.isFeaturedSocial,
        sortOrder: reviews.sortOrder,
        createdAt: reviews.createdAt,
        productTitleFa: products.titleFa,
      })
      .from(reviews)
      .innerJoin(products, eq(reviews.productId, products.id))
      .orderBy(reviews.sortOrder, desc(reviews.createdAt));
  } catch (err) {
    wrapAdminError('listAdminReviews', err);
  }
}

export async function updateAdminReview(
  reviewId: number,
  input: {
    isApproved?: boolean;
    isFeaturedSocial?: boolean;
    photoUrl?: string | null;
    sortOrder?: number;
  },
  actor: AdminUserContext,
) {
  try {
    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(reviews)
        .set({
          ...(input.isApproved !== undefined ? { isApproved: input.isApproved } : {}),
          ...(input.isFeaturedSocial !== undefined
            ? { isFeaturedSocial: input.isFeaturedSocial }
            : {}),
          ...(input.photoUrl !== undefined ? { photoUrl: input.photoUrl } : {}),
          ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        })
        .where(eq(reviews.id, reviewId))
        .returning();
      if (!row) return null;
      await recalculateProductRating(tx, row.productId);
      return row;
    });
    if (!updated) return { ok: false as const, status: 404, error: 'نظر یافت نشد.' };

    await writeAuditLog({
      actor,
      action: 'review.moderate',
      entityType: 'review',
      entityId: reviewId,
      summary: `ویرایش/تایید نظر #${reviewId}`,
      diff: input,
    });
    return { ok: true as const, review: updated };
  } catch (err) {
    wrapAdminError('updateAdminReview', err);
  }
}

export async function createAdminSocialReview(
  data: {
    productId: number;
    authorName: string;
    city?: string | null;
    rating: number;
    comment: string;
    photoUrl?: string | null;
    isFeaturedSocial: boolean;
    sortOrder: number;
  },
  actor: AdminUserContext,
) {
  try {
    const [prodExists] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.id, data.productId))
      .limit(1);
    if (!prodExists) {
      return { ok: false as const, status: 404, error: 'محصول انتخاب‌شده یافت نشد.' };
    }

    const created = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(reviews)
        .values({
          productId: data.productId,
          authorName: data.authorName,
          city: data.city ?? null,
          rating: data.rating,
          comment: data.comment,
          photoUrl: data.photoUrl ?? null,
          isVerifiedPurchase: true,
          isApproved: true,
          isFeaturedSocial: data.isFeaturedSocial,
          sortOrder: data.sortOrder,
        })
        .returning();
      await recalculateProductRating(tx, data.productId);
      return row;
    });

    await writeAuditLog({
      actor,
      action: 'review.create_social',
      entityType: 'review',
      entityId: created.id,
      summary: `افزودن نظر «اعتماد شما» توسط ${created.authorName}`,
    });
    return { ok: true as const, review: created };
  } catch (err) {
    wrapAdminError('createAdminSocialReview', err);
  }
}

export async function getAllStoreSettings() {
  try {
    const rows = await db.select().from(storeSettings);
    const map: Record<string, Record<string, unknown>> = {};
    for (const r of rows) {
      map[r.key] = r.value;
    }
    return map;
  } catch (err) {
    wrapAdminError('getAllStoreSettings', err);
  }
}

export async function saveStoreSetting(
  key: string,
  value: Record<string, unknown>,
  actor: AdminUserContext,
) {
  try {
    const [row] = await db
      .insert(storeSettings)
      .values({ key, value, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: storeSettings.key,
        set: { value, updatedAt: new Date() },
      })
      .returning();

    await writeAuditLog({
      actor,
      action: 'setting.update',
      entityType: 'setting',
      entityId: key,
      summary: `به‌روزرسانی تنظیمات فروشگاه (${key})`,
    });
    return row;
  } catch (err) {
    wrapAdminError('saveStoreSetting', err);
  }
}

// ---------- G) FINANCIAL & INVENTORY REPORTS ----------
export async function getAdminReports() {
  try {
    const [allOrders, allItems, allProducts] = await Promise.all([
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(orderItems),
      db.select().from(products),
    ]);

    const prodMap = new Map(allProducts.map((p) => [p.id, p]));
    const activeOrders = allOrders.filter(
      (o) => o.status !== 'cancelled' && o.status !== 'returned',
    );
    const activeIds = new Set(activeOrders.map((o) => o.id));

    let grossSales = 0;
    let totalDiscounts = 0;
    let totalShipping = 0;
    let estimatedCost = 0;

    const byPaymentMethod: Record<string, { count: number; amount: number }> = {};
    const byPaymentStatus: Record<string, { count: number; amount: number }> = {};

    for (const o of allOrders) {
      byPaymentMethod[o.paymentMethod] = byPaymentMethod[o.paymentMethod] ?? { count: 0, amount: 0 };
      byPaymentMethod[o.paymentMethod].count += 1;
      byPaymentMethod[o.paymentMethod].amount += o.totalAmount;

      byPaymentStatus[o.paymentStatus] = byPaymentStatus[o.paymentStatus] ?? { count: 0, amount: 0 };
      byPaymentStatus[o.paymentStatus].count += 1;
      byPaymentStatus[o.paymentStatus].amount += o.totalAmount;

      if (activeIds.has(o.id)) {
        grossSales += o.subtotal;
        totalDiscounts += o.discountAmount;
        totalShipping += o.shippingCost;
      }
    }

    const byProduct = new Map<
      number,
      { productId: number; title: string; units: number; revenue: number; estCost: number; estProfit: number }
    >();

    for (const item of allItems) {
      if (!activeIds.has(item.orderId)) continue;
      const prod = prodMap.get(item.productId);
      const unitCost = prod?.costPrice ?? Math.round(item.unitPrice * 0.62);
      const rev = item.unitPrice * item.quantity;
      const cost = unitCost * item.quantity;
      estimatedCost += cost;

      const entry = byProduct.get(item.productId) ?? {
        productId: item.productId,
        title: item.productTitle,
        units: 0,
        revenue: 0,
        estCost: 0,
        estProfit: 0,
      };
      entry.units += item.quantity;
      entry.revenue += rev;
      entry.estCost += cost;
      entry.estProfit += rev - cost;
      byProduct.set(item.productId, entry);
    }

    const netRevenue = Math.max(0, grossSales - totalDiscounts);
    const estimatedProfit = netRevenue - estimatedCost;

    const cancelledOrders = allOrders
      .filter((o) => o.status === 'cancelled' || o.status === 'returned')
      .map((o) => ({
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        status: o.status,
        totalAmount: o.totalAmount,
        paymentMethod: o.paymentMethod,
        createdAt: o.createdAt,
      }));

    return {
      summary: {
        grossSales,
        totalDiscounts,
        totalShipping,
        netRevenue,
        estimatedCost,
        estimatedProfit,
        cancelledCount: cancelledOrders.filter((o) => o.status === 'cancelled').length,
        returnedCount: cancelledOrders.filter((o) => o.status === 'returned').length,
      },
      byPaymentMethod,
      byPaymentStatus,
      byProduct: Array.from(byProduct.values()).sort((a, b) => b.revenue - a.revenue),
      cancelledOrders,
    };
  } catch (err) {
    wrapAdminError('getAdminReports', err);
  }
}

// ---------- GLOBAL ADMIN COMMAND SEARCH ----------
export async function searchAdminGlobal(query: string) {
  try {
    const q = query.trim().toLowerCase();
    if (!q) return { products: [], orders: [], customers: [] };

    const [prodRows, orderRows, userRows] = await Promise.all([
      db.select({ id: products.id, titleFa: products.titleFa, slug: products.slug, price: products.price }).from(products),
      db.select({ id: orders.id, orderNumber: orders.orderNumber, customerName: orders.customerName, status: orders.status, totalAmount: orders.totalAmount }).from(orders).orderBy(desc(orders.createdAt)),
      db.select({ id: users.id, fullName: users.fullName, email: users.email, phone: users.phone, role: users.role }).from(users),
    ]);

    return {
      products: prodRows.filter((p) => p.titleFa.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q)).slice(0, 6),
      orders: orderRows.filter((o) => o.orderNumber.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q)).slice(0, 6),
      customers: userRows.filter((u) => (u.fullName ?? '').toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.phone ?? '').includes(q)).slice(0, 6),
    };
  } catch (err) {
    wrapAdminError('searchAdminGlobal', err);
  }
}
