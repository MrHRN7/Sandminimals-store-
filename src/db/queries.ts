import crypto from 'crypto';
import { and, desc, eq, inArray, isNull, lt, ne, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  addresses,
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
  wishlist,
  type ShippingAddressSnapshot,
} from './schema.ts';

function wrapDbError(context: string, error: unknown): never {
  console.error(`Database error [${context}]:`, error);
  throw new Error('خطا در ارتباط با پایگاه داده. لطفاً لحظاتی دیگر دوباره تلاش کنید.', {
    cause: error,
  });
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null,
  phone?: string | null,
) {
  try {
    const cleanEmail = (email || '').trim();
    const cleanPhone = (phone || '').trim() || null;
    const cleanName = (displayName || '').trim() || null;

    const [existing] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing) {
      const updates: Partial<typeof users.$inferInsert> = {};
      if (cleanEmail && existing.email !== cleanEmail) {
        updates.email = cleanEmail;
      }
      if (cleanPhone && !existing.phone) {
        updates.phone = cleanPhone;
      }
      if (cleanName && !existing.fullName) {
        updates.fullName = cleanName;
      }
      if (Object.keys(updates).length > 0) {
        const [updated] = await db
          .update(users)
          .set(updates)
          .where(eq(users.id, existing.id))
          .returning();
        return updated;
      }
      return existing;
    }

    const [inserted] = await db
      .insert(users)
      .values({
        uid,
        email: cleanEmail,
        fullName: cleanName,
        phone: cleanPhone,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: sql`COALESCE(NULLIF(${cleanEmail}, ''), ${users.email})`,
          phone: sql`COALESCE(${users.phone}, ${cleanPhone})`,
          fullName: sql`COALESCE(${users.fullName}, ${cleanName})`,
        },
      })
      .returning();
    return inserted;
  } catch (error) {
    wrapDbError('getOrCreateUser', error);
  }
}

export async function updateUserProfile(
  userId: number,
  data: { fullName?: string | null; phone?: string | null; birthDate?: string | null },
) {
  try {
    const [updated] = await db
      .update(users)
      .set({
        fullName: data.fullName ?? null,
        phone: data.phone ?? null,
        birthDate: data.birthDate ?? null,
      })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  } catch (error) {
    wrapDbError('updateUserProfile', error);
  }
}

export async function listCategories() {
  try {
    return await db.select().from(categories).orderBy(categories.sortOrder, categories.id);
  } catch (error) {
    wrapDbError('listCategories', error);
  }
}

export interface ProductFilterParams {
  category?: string;
  query?: string;
  size?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  discountedOnly?: boolean;
  sort?: 'newest' | 'best_seller' | 'price_asc' | 'price_desc';
  featured?: boolean;
  limit?: number;
}

export async function listProducts(filters: ProductFilterParams = {}) {
  try {
    const [allCategories, allProducts, allVariants] = await Promise.all([
      db.select().from(categories),
      db.select().from(products).where(eq(products.isArchived, false)),
      db.select().from(productVariants),
    ]);

    const categoryMap = new Map(allCategories.map((c) => [c.id, c]));
    const variantsByProduct = new Map<number, typeof allVariants>();
    for (const v of allVariants) {
      const list = variantsByProduct.get(v.productId) ?? [];
      list.push(v);
      variantsByProduct.set(v.productId, list);
    }

    let items = allProducts.map((p) => {
      const cat = categoryMap.get(p.categoryId);
      const pVariants = variantsByProduct.get(p.id) ?? [];
      const totalStock = pVariants.reduce((sum, v) => sum + v.stock, 0);
      return {
        ...p,
        categorySlug: cat?.slug ?? '',
        categoryNameFa: cat?.nameFa ?? '',
        variants: pVariants,
        totalStock,
      };
    });

    if (filters.category && filters.category !== 'all') {
      if (filters.category === 'new') {
        items = items.filter((p) => p.isNew);
      } else if (filters.category === 'best-sellers') {
        items = items.filter((p) => p.isBestSeller);
      } else {
        items = items.filter((p) => p.categorySlug === filters.category);
      }
    }

    if (filters.featured) {
      items = items.filter((p) => p.isFeatured);
    }

    if (filters.query && filters.query.trim()) {
      const q = filters.query.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.titleFa.toLowerCase().includes(q) ||
          p.titleEn.toLowerCase().includes(q) ||
          p.categoryNameFa.toLowerCase().includes(q) ||
          (p.subtitle ?? '').toLowerCase().includes(q) ||
          p.fabric.toLowerCase().includes(q),
      );
    }

    if (filters.size && filters.size !== 'all') {
      items = items.filter((p) =>
        p.variants.some((v) => v.size === filters.size && (!filters.inStockOnly || v.stock > 0)),
      );
    }

    if (filters.color && filters.color !== 'all') {
      items = items.filter((p) =>
        p.variants.some(
          (v) => v.colorName === filters.color && (!filters.inStockOnly || v.stock > 0),
        ),
      );
    }

    if (typeof filters.minPrice === 'number' && !Number.isNaN(filters.minPrice)) {
      items = items.filter((p) => p.price >= filters.minPrice!);
    }

    if (typeof filters.maxPrice === 'number' && !Number.isNaN(filters.maxPrice)) {
      items = items.filter((p) => p.price <= filters.maxPrice!);
    }

    if (filters.inStockOnly) {
      items = items.filter((p) => p.totalStock > 0);
    }

    if (filters.discountedOnly) {
      items = items.filter(
        (p) => typeof p.compareAtPrice === 'number' && p.compareAtPrice > p.price,
      );
    }

    switch (filters.sort) {
      case 'best_seller':
        items.sort((a, b) => b.salesCount - a.salesCount);
        break;
      case 'price_asc':
        items.sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        items.sort((a, b) => b.price - a.price);
        break;
      case 'newest':
      default:
        items.sort((a, b) => {
          if (a.isNew !== b.isNew) return a.isNew ? -1 : 1;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
        break;
    }

    if (filters.limit && filters.limit > 0) {
      items = items.slice(0, filters.limit);
    }

    return items;
  } catch (error) {
    wrapDbError('listProducts', error);
  }
}

export async function getProductBySlug(slug: string) {
  try {
    const [product] = await db
      .select()
      .from(products)
      .where(and(eq(products.slug, slug), eq(products.isArchived, false)))
      .limit(1);
    if (!product) return null;

    const [catRows, pVariants, pReviews] = await Promise.all([
      db.select().from(categories).where(eq(categories.id, product.categoryId)).limit(1),
      db.select().from(productVariants).where(eq(productVariants.productId, product.id)),
      db
        .select()
        .from(reviews)
        .where(and(eq(reviews.productId, product.id), eq(reviews.isApproved, true)))
        .orderBy(desc(reviews.createdAt)),
    ]);

    // Targeted related products query: honor explicit relatedSlugs first, then same category, then active catalog
    const explicitSlugs = Array.isArray(product.relatedSlugs)
      ? product.relatedSlugs.filter((s) => s && s !== product.slug).slice(0, 4)
      : [];

    const relatedBaseRows: (typeof product)[] = [];
    const seenIds = new Set<number>([product.id]);

    if (explicitSlugs.length > 0) {
      const explicitRows = await db
        .select()
        .from(products)
        .where(and(inArray(products.slug, explicitSlugs), eq(products.isArchived, false)));
      for (const r of explicitRows) {
        if (!seenIds.has(r.id) && relatedBaseRows.length < 4) {
          seenIds.add(r.id);
          relatedBaseRows.push(r);
        }
      }
    }

    if (relatedBaseRows.length < 4) {
      const sameCatRows = await db
        .select()
        .from(products)
        .where(
          and(
            eq(products.isArchived, false),
            eq(products.categoryId, product.categoryId),
            ne(products.id, product.id),
          ),
        )
        .orderBy(desc(products.isFeatured), desc(products.salesCount))
        .limit(8);
      for (const r of sameCatRows) {
        if (!seenIds.has(r.id) && relatedBaseRows.length < 4) {
          seenIds.add(r.id);
          relatedBaseRows.push(r);
        }
      }
    }

    if (relatedBaseRows.length < 4) {
      const fallbackRows = await db
        .select()
        .from(products)
        .where(and(eq(products.isArchived, false), ne(products.id, product.id)))
        .orderBy(desc(products.isFeatured), desc(products.createdAt))
        .limit(8);
      for (const r of fallbackRows) {
        if (!seenIds.has(r.id) && relatedBaseRows.length < 4) {
          seenIds.add(r.id);
          relatedBaseRows.push(r);
        }
      }
    }

    const relatedIds = relatedBaseRows.map((p) => p.id);
    const [relatedCategories, relatedVariants] = relatedIds.length
      ? await Promise.all([
          db.select().from(categories),
          db.select().from(productVariants).where(inArray(productVariants.productId, relatedIds)),
        ])
      : [[], []];

    const relCatMap = new Map(relatedCategories.map((c) => [c.id, c]));
    const relVarMap = new Map<number, typeof relatedVariants>();
    for (const v of relatedVariants) {
      const list = relVarMap.get(v.productId) ?? [];
      list.push(v);
      relVarMap.set(v.productId, list);
    }

    const relatedProducts = relatedBaseRows.map((p) => {
      const c = relCatMap.get(p.categoryId);
      const vars = relVarMap.get(p.id) ?? [];
      return {
        ...p,
        categorySlug: c?.slug ?? '',
        categoryNameFa: c?.nameFa ?? '',
        variants: vars,
        totalStock: vars.reduce((sum, v) => sum + v.stock, 0),
      };
    });

    const cat = catRows[0];
    const totalStock = pVariants.reduce((sum, v) => sum + v.stock, 0);

    return {
      ...product,
      categorySlug: cat?.slug ?? '',
      categoryNameFa: cat?.nameFa ?? '',
      variants: pVariants,
      totalStock,
      reviews: pReviews,
      relatedProducts,
    };
  } catch (error) {
    wrapDbError('getProductBySlug', error);
  }
}

export async function listFeaturedReviews(limit = 6) {
  try {
    const rows = await db
      .select({
        id: reviews.id,
        authorName: reviews.authorName,
        city: reviews.city,
        rating: reviews.rating,
        comment: reviews.comment,
        isVerifiedPurchase: reviews.isVerifiedPurchase,
        createdAt: reviews.createdAt,
        productTitleFa: products.titleFa,
        productSlug: products.slug,
      })
      .from(reviews)
      .innerJoin(products, eq(reviews.productId, products.id))
      .where(eq(reviews.isApproved, true))
      .orderBy(desc(reviews.isFeaturedSocial), reviews.sortOrder, desc(reviews.rating), desc(reviews.createdAt))
      .limit(limit);
    return rows;
  } catch (error) {
    wrapDbError('listFeaturedReviews', error);
  }
}

type DbTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function recalculateProductRating(tx: DbTx, productId: number) {
  const stats = await tx
    .select({
      avg: sql<number>`coalesce(avg(${reviews.rating}), 5)`,
      cnt: sql<number>`count(*)`,
    })
    .from(reviews)
    .where(and(eq(reviews.productId, productId), eq(reviews.isApproved, true)));

  const cnt = Number(stats[0]?.cnt ?? 0);
  const avg = cnt > 0 ? Number(Number(stats[0]?.avg ?? 5).toFixed(1)) : 5;

  await tx
    .update(products)
    .set({ ratingAvg: avg, reviewCount: cnt })
    .where(eq(products.id, productId));
}

export async function addProductReview(data: {
  productId: number;
  userId: number;
  authorName: string;
  city?: string | null;
  rating: number;
  comment: string;
}) {
  try {
    const [productExists] = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, data.productId), eq(products.isArchived, false)))
      .limit(1);

    if (!productExists) {
      return { ok: false as const, status: 404, error: 'محصول مورد نظر یافت نشد.' };
    }

    const userOrders = await db
      .select({ id: orders.id })
      .from(orders)
      .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
      .where(and(eq(orders.userId, data.userId), eq(orderItems.productId, data.productId)))
      .limit(1);

    const created = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(reviews)
        .values({
          productId: data.productId,
          userId: data.userId,
          authorName: data.authorName,
          city: data.city ?? null,
          rating: data.rating,
          comment: data.comment,
          isVerifiedPurchase: userOrders.length > 0,
        })
        .returning();

      await recalculateProductRating(tx, data.productId);
      return inserted;
    });

    return { ok: true as const, review: created };
  } catch (error) {
    wrapDbError('addProductReview', error);
  }
}

export async function listUserAddresses(userId: number) {
  try {
    return await db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, userId))
      .orderBy(desc(addresses.isDefault), desc(addresses.createdAt));
  } catch (error) {
    wrapDbError('listUserAddresses', error);
  }
}

export async function createUserAddress(
  userId: number,
  data: {
    title: string;
    recipientName: string;
    phone: string;
    province: string;
    city: string;
    addressLine: string;
    postalCode: string;
    isDefault?: boolean;
  },
) {
  try {
    return await db.transaction(async (tx) => {
      if (data.isDefault) {
        await tx.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, userId));
      }
      const [created] = await tx
        .insert(addresses)
        .values({
          userId,
          title: data.title,
          recipientName: data.recipientName,
          phone: data.phone,
          province: data.province,
          city: data.city,
          addressLine: data.addressLine,
          postalCode: data.postalCode,
          isDefault: Boolean(data.isDefault),
        })
        .returning();
      return created;
    });
  } catch (error) {
    wrapDbError('createUserAddress', error);
  }
}

export async function updateUserAddress(
  userId: number,
  addressId: number,
  data: {
    title: string;
    recipientName: string;
    phone: string;
    province: string;
    city: string;
    addressLine: string;
    postalCode: string;
    isDefault?: boolean;
  },
) {
  try {
    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: addresses.id })
        .from(addresses)
        .where(and(eq(addresses.id, addressId), eq(addresses.userId, userId)))
        .limit(1);

      if (!existing) {
        return null;
      }

      if (data.isDefault) {
        await tx.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, userId));
      }

      const [updated] = await tx
        .update(addresses)
        .set({
          title: data.title,
          recipientName: data.recipientName,
          phone: data.phone,
          province: data.province,
          city: data.city,
          addressLine: data.addressLine,
          postalCode: data.postalCode,
          isDefault: Boolean(data.isDefault),
        })
        .where(and(eq(addresses.id, addressId), eq(addresses.userId, userId)))
        .returning();
      return updated ?? null;
    });
  } catch (error) {
    wrapDbError('updateUserAddress', error);
  }
}

export async function deleteUserAddress(userId: number, addressId: number) {
  try {
    const [deleted] = await db
      .delete(addresses)
      .where(and(eq(addresses.id, addressId), eq(addresses.userId, userId)))
      .returning();
    return deleted ?? null;
  } catch (error) {
    wrapDbError('deleteUserAddress', error);
  }
}

export async function getUserWishlistIds(userId: number) {
  try {
    const rows = await db
      .select({ productId: wishlist.productId })
      .from(wishlist)
      .where(eq(wishlist.userId, userId));
    return rows.map((r) => r.productId);
  } catch (error) {
    wrapDbError('getUserWishlistIds', error);
  }
}

export async function getUserWishlistProducts(userId: number) {
  try {
    const ids = await getUserWishlistIds(userId);
    if (!ids.length) return [];

    const matchedProducts = await db
      .select()
      .from(products)
      .where(and(inArray(products.id, ids), eq(products.isArchived, false)));
    if (!matchedProducts.length) return [];

    const matchedIds = matchedProducts.map((p) => p.id);
    const [allCategories, matchedVariants] = await Promise.all([
      db.select().from(categories),
      db.select().from(productVariants).where(inArray(productVariants.productId, matchedIds)),
    ]);

    const categoryMap = new Map(allCategories.map((c) => [c.id, c]));
    const variantsByProduct = new Map<number, typeof matchedVariants>();
    for (const v of matchedVariants) {
      const list = variantsByProduct.get(v.productId) ?? [];
      list.push(v);
      variantsByProduct.set(v.productId, list);
    }

    return matchedProducts.map((p) => {
      const cat = categoryMap.get(p.categoryId);
      const pVariants = variantsByProduct.get(p.id) ?? [];
      return {
        ...p,
        categorySlug: cat?.slug ?? '',
        categoryNameFa: cat?.nameFa ?? '',
        variants: pVariants,
        totalStock: pVariants.reduce((sum, v) => sum + v.stock, 0),
      };
    });
  } catch (error) {
    wrapDbError('getUserWishlistProducts', error);
  }
}

export async function toggleWishlist(userId: number, productId: number) {
  try {
    const [productExists] = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, productId), eq(products.isArchived, false)))
      .limit(1);

    if (!productExists) {
      return { ok: false as const, status: 404, error: 'محصول مورد نظر یافت نشد.' };
    }

    const [existing] = await db
      .select()
      .from(wishlist)
      .where(and(eq(wishlist.userId, userId), eq(wishlist.productId, productId)))
      .limit(1);

    if (existing) {
      await db.delete(wishlist).where(eq(wishlist.id, existing.id));
      return { ok: true as const, added: false };
    }
    await db.insert(wishlist).values({ userId, productId });
    return { ok: true as const, added: true };
  } catch (error) {
    wrapDbError('toggleWishlist', error);
  }
}

export async function validateCouponCode(
  code: string,
  subtotal: number,
  options?: { userId?: number; items?: { variantId: number; quantity: number }[] },
) {
  try {
    const normalized = code.trim().toUpperCase();
    const [coupon] = await db
      .select()
      .from(coupons)
      .where(eq(coupons.code, normalized))
      .limit(1);

    if (!coupon || !coupon.isActive) {
      return { valid: false as const, message: 'کد تخفیف واردشده معتبر نیست.' };
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
      return { valid: false as const, message: 'اعتبار این کد تخفیف به پایان رسیده است.' };
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      return { valid: false as const, message: 'ظرفیت استفاده از این کد تخفیف تکمیل شده است.' };
    }

    if (coupon.perUserLimit !== null && options?.userId) {
      const [userUse] = await db
        .select({ cnt: sql<number>`count(*)` })
        .from(orders)
        .where(
          and(
            eq(orders.userId, options.userId),
            eq(orders.couponCode, coupon.code),
            ne(orders.status, 'cancelled'),
            ne(orders.paymentStatus, 'failed'),
          ),
        );
      if (Number(userUse?.cnt ?? 0) >= coupon.perUserLimit) {
        return {
          valid: false as const,
          message: `سقف استفاده مجاز شما از این کد تخفیف (${coupon.perUserLimit.toLocaleString('fa-IR')} بار) تکمیل شده است.`,
        };
      }
    }

    let effectiveTotal = subtotal;
    let eligibleSubtotal = subtotal;

    if (options?.items && options.items.length > 0) {
      const variantIds = Array.from(new Set(options.items.map((i) => i.variantId)));
      const variantRows = await db
        .select()
        .from(productVariants)
        .where(inArray(productVariants.id, variantIds));
      const varMap = new Map(variantRows.map((v) => [v.id, v]));
      const prodIds = Array.from(new Set(variantRows.map((v) => v.productId)));
      const [prodRows, catRows] = prodIds.length
        ? await Promise.all([
            db.select().from(products).where(inArray(products.id, prodIds)),
            db.select().from(categories),
          ])
        : [[], []];
      const prodMap = new Map(prodRows.map((p) => [p.id, p]));
      const catMap = new Map(catRows.map((c) => [c.id, c.slug]));

      let computedTotal = 0;
      let computedEligible = 0;
      for (const reqItem of options.items) {
        const v = varMap.get(reqItem.variantId);
        const p = v ? prodMap.get(v.productId) : undefined;
        if (!p || p.isArchived) continue;
        const line = p.price * reqItem.quantity;
        computedTotal += line;
        const catSlug = catMap.get(p.categoryId) ?? '';
        const matchesProduct = coupon.productId === null || p.id === coupon.productId;
        const matchesCategory = !coupon.categorySlug || catSlug === coupon.categorySlug;
        if (matchesProduct && matchesCategory) {
          computedEligible += line;
        }
      }

      effectiveTotal = computedTotal;
      eligibleSubtotal = computedEligible;

      if ((coupon.productId !== null || coupon.categorySlug) && eligibleSubtotal <= 0) {
        return {
          valid: false as const,
          message: 'این کد تخفیف شامل کالاهای موجود در سبد خرید شما نمی‌شود.',
        };
      }
    }

    if (effectiveTotal < coupon.minOrderAmount) {
      return {
        valid: false as const,
        message: `حداقل مبلغ خرید برای این کد ${coupon.minOrderAmount.toLocaleString('fa-IR')} تومان است.`,
      };
    }

    let discountAmount = 0;
    if (coupon.discountType === 'percent') {
      discountAmount = Math.round((eligibleSubtotal * coupon.discountValue) / 100);
      if (coupon.maxDiscountAmount !== null && discountAmount > coupon.maxDiscountAmount) {
        discountAmount = coupon.maxDiscountAmount;
      }
    } else {
      discountAmount = coupon.discountValue;
    }

    discountAmount = Math.min(discountAmount, eligibleSubtotal);
    return {
      valid: true as const,
      code: coupon.code,
      discountAmount,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      message: 'کد تخفیف با موفقیت اعمال شد.',
    };
  } catch (error) {
    wrapDbError('validateCouponCode', error);
  }
}

const DEFAULT_FREE_SHIPPING_THRESHOLD = 3500000;
const DEFAULT_SHIPPING_RATES: Record<string, number> = {
  tehran_courier: 95000,
  post_express: 120000,
  store_pickup: 0,
};

const ALLOWED_SHIPPING_PAYMENT: Record<
  'tehran_courier' | 'post_express' | 'store_pickup',
  ReadonlyArray<'zarinpal' | 'cod' | 'in_store'>
> = {
  tehran_courier: ['zarinpal', 'cod'],
  post_express: ['zarinpal'],
  store_pickup: ['in_store', 'zarinpal'],
};

function generateOrderNumber(): string {
  const year = new Date().getFullYear().toString().slice(-2);
  const rand = crypto.randomInt(100000, 999999);
  const suffix = crypto.randomBytes(1).toString('hex').toUpperCase();
  return `SND-${year}${rand}${suffix}`;
}

function generateTrackingCode(): string {
  return `IR-${crypto.randomInt(1000000000, 9999999999)}`;
}

function generatePaymentRef(): string {
  return `ZP-${crypto.randomInt(10000000, 99999999)}`;
}

class OrderDomainError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function revalidateCartVariants(variantIds: number[]) {
  try {
    const uniqueIds = Array.from(new Set(variantIds.filter((id) => Number.isInteger(id) && id > 0)));
    if (uniqueIds.length === 0) return [];
    const variantRows = await db
      .select()
      .from(productVariants)
      .where(inArray(productVariants.id, uniqueIds));
    if (variantRows.length === 0) return [];

    const productIds = Array.from(new Set(variantRows.map((v) => v.productId)));
    const productRows = await db.select().from(products).where(inArray(products.id, productIds));
    const productMap = new Map(productRows.map((p) => [p.id, p]));

    return variantRows
      .map((v) => {
        const p = productMap.get(v.productId);
        if (!p) return null;
        return {
          variantId: v.id,
          productId: p.id,
          slug: p.slug,
          titleFa: p.titleFa,
          titleEn: p.titleEn,
          colorName: v.colorName,
          colorHex: v.colorHex,
          size: v.size,
          unitPrice: p.price,
          maxStock: v.stock,
          imageUrl: v.imageUrl || p.images[0] || '',
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  } catch (error) {
    wrapDbError('revalidateCartVariants', error);
  }
}

export async function createOrderForUser(
  userId: number,
  input: {
    items: { variantId: number; quantity: number }[];
    customerName: string;
    customerPhone: string;
    customerEmail?: string | null;
    shippingMethod: 'tehran_courier' | 'post_express' | 'store_pickup';
    shippingAddress: ShippingAddressSnapshot | null;
    paymentMethod: 'zarinpal' | 'cod' | 'in_store';
    couponCode?: string | null;
    notes?: string | null;
  },
) {
  try {
    // 1. Validate shipping/payment matrix server-side
    const allowedPayments = ALLOWED_SHIPPING_PAYMENT[input.shippingMethod];
    if (!allowedPayments || !allowedPayments.includes(input.paymentMethod)) {
      return {
        ok: false as const,
        status: 400,
        error: 'روش پرداخت انتخاب‌شده با روش ارسال سازگار نیست.',
      };
    }

    // 2. Aggregate quantities per variantId to prevent duplicate-line overselling
    const qtyByVariant = new Map<number, number>();
    for (const reqItem of input.items) {
      const next = (qtyByVariant.get(reqItem.variantId) ?? 0) + reqItem.quantity;
      if (next > 20) {
        return {
          ok: false as const,
          status: 400,
          error: 'حداکثر تعداد مجاز از هر تنوع کالا ۲۰ عدد در هر سفارش است.',
        };
      }
      qtyByVariant.set(reqItem.variantId, next);
    }

    const variantIds = Array.from(qtyByVariant.keys()).sort((a, b) => a - b);
    const isOnlinePayment = input.paymentMethod === 'zarinpal';

    const result = await db.transaction(async (tx) => {
      // Lock variant rows in deterministic order inside transaction to prevent race conditions
      const lockedVariants = await tx
        .select()
        .from(productVariants)
        .where(inArray(productVariants.id, variantIds))
        .orderBy(productVariants.id)
        .for('update');

      if (lockedVariants.length !== variantIds.length) {
        throw new OrderDomainError(400, 'یکی از کالاهای انتخاب‌شده در سیستم یافت نشد.');
      }

      const productIds = Array.from(new Set(lockedVariants.map((v) => v.productId)));
      const [productRows, catRows, shippingSettingRows] = await Promise.all([
        tx.select().from(products).where(inArray(products.id, productIds)),
        tx.select().from(categories),
        tx.select().from(storeSettings).where(eq(storeSettings.key, 'shipping')).limit(1),
      ]);
      const productMap = new Map(productRows.map((p) => [p.id, p]));
      const catSlugById = new Map(catRows.map((c) => [c.id, c.slug]));

      const shippingCfg = (shippingSettingRows[0]?.value ?? {}) as Record<string, unknown>;
      if (input.shippingMethod === 'tehran_courier' && shippingCfg.tehranCourierEnabled === false) {
        throw new OrderDomainError(400, 'روش ارسال پیک اختصاصی تهران در حال حاضر غیرفعال است.');
      }
      if (input.shippingMethod === 'post_express' && shippingCfg.postExpressEnabled === false) {
        throw new OrderDomainError(400, 'روش ارسال پست پیشتاز در حال حاضر غیرفعال است.');
      }
      if (input.shippingMethod === 'store_pickup' && shippingCfg.storePickupEnabled === false) {
        throw new OrderDomainError(400, 'دریافت حضوری از بوتیک در حال حاضر غیرفعال است.');
      }

      let subtotal = 0;
      const preparedItems: {
        productId: number;
        categorySlug: string;
        variantId: number;
        productTitle: string;
        colorName: string;
        size: string;
        unitPrice: number;
        quantity: number;
        imageUrl: string;
      }[] = [];

      for (const v of lockedVariants) {
        const qty = qtyByVariant.get(v.id) ?? 0;
        const p = productMap.get(v.productId);
        if (!p || p.isArchived) {
          throw new OrderDomainError(400, 'محصول انتخاب‌شده در دسترس نیست.');
        }
        if (v.stock < qty) {
          throw new OrderDomainError(
            409,
            `موجودی «${p.titleFa}» (${v.colorName}، سایز ${v.size}) کافی نیست. موجودی فعلی: ${v.stock.toLocaleString('fa-IR')} عدد.`,
          );
        }
        subtotal += p.price * qty;
        preparedItems.push({
          productId: p.id,
          categorySlug: catSlugById.get(p.categoryId) ?? '',
          variantId: v.id,
          productTitle: p.titleFa,
          colorName: v.colorName,
          size: v.size,
          unitPrice: p.price,
          quantity: qty,
          imageUrl: v.imageUrl,
        });
      }

      // Atomic coupon validation & calculation inside transaction
      let discountAmount = 0;
      let appliedCoupon: string | null = null;
      if (input.couponCode && input.couponCode.trim()) {
        const normalized = input.couponCode.trim().toUpperCase();
        const [coupon] = await tx
          .select()
          .from(coupons)
          .where(eq(coupons.code, normalized))
          .limit(1)
          .for('update');

        if (!coupon || !coupon.isActive) {
          throw new OrderDomainError(400, 'کد تخفیف واردشده معتبر نیست.');
        }
        if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
          throw new OrderDomainError(400, 'اعتبار این کد تخفیف به پایان رسیده است.');
        }
        if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
          throw new OrderDomainError(400, 'ظرفیت استفاده از این کد تخفیف تکمیل شده است.');
        }
        if (coupon.perUserLimit !== null) {
          const [userUse] = await tx
            .select({ cnt: sql<number>`count(*)` })
            .from(orders)
            .where(
              and(
                eq(orders.userId, userId),
                eq(orders.couponCode, coupon.code),
                ne(orders.status, 'cancelled'),
                ne(orders.paymentStatus, 'failed'),
              ),
            );
          if (Number(userUse?.cnt ?? 0) >= coupon.perUserLimit) {
            throw new OrderDomainError(
              400,
              `سقف استفاده مجاز شما از این کد تخفیف (${coupon.perUserLimit.toLocaleString('fa-IR')} بار) تکمیل شده است.`,
            );
          }
        }

        const eligibleSubtotal = preparedItems
          .filter(
            (item) =>
              (coupon.productId === null || item.productId === coupon.productId) &&
              (!coupon.categorySlug || item.categorySlug === coupon.categorySlug),
          )
          .reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

        if ((coupon.productId !== null || coupon.categorySlug) && eligibleSubtotal <= 0) {
          throw new OrderDomainError(400, 'این کد تخفیف شامل کالاهای انتخاب‌شده در سبد خرید شما نیست.');
        }

        if (subtotal < coupon.minOrderAmount) {
          throw new OrderDomainError(
            400,
            `حداقل مبلغ خرید برای این کد ${coupon.minOrderAmount.toLocaleString('fa-IR')} تومان است.`,
          );
        }

        if (coupon.discountType === 'percent') {
          discountAmount = Math.round((eligibleSubtotal * coupon.discountValue) / 100);
          if (coupon.maxDiscountAmount !== null && discountAmount > coupon.maxDiscountAmount) {
            discountAmount = coupon.maxDiscountAmount;
          }
        } else {
          discountAmount = coupon.discountValue;
        }
        discountAmount = Math.min(discountAmount, eligibleSubtotal);
        appliedCoupon = coupon.code;
      }

      const safeIntSetting = (val: unknown, fallback: number) =>
        typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.round(val) : fallback;

      const freeThreshold = safeIntSetting(
        shippingCfg.freeShippingThreshold,
        DEFAULT_FREE_SHIPPING_THRESHOLD,
      );
      const baseRate =
        input.shippingMethod === 'tehran_courier'
          ? safeIntSetting(shippingCfg.tehranCourierRate, DEFAULT_SHIPPING_RATES.tehran_courier)
          : input.shippingMethod === 'post_express'
            ? safeIntSetting(shippingCfg.postExpressRate, DEFAULT_SHIPPING_RATES.post_express)
            : 0;

      const shippingCost =
        input.shippingMethod === 'store_pickup' || subtotal - discountAmount >= freeThreshold
          ? 0
          : baseRate;

      const totalAmount = Math.max(0, subtotal - discountAmount + shippingCost);
      const orderNumber = generateOrderNumber();

      // Deduct stock atomically for offline orders (COD / in-store) inside the same locked transaction
      if (!isOnlinePayment) {
        for (const item of preparedItems) {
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
            throw new OrderDomainError(
              409,
              `موجودی «${item.productTitle}» (${item.colorName}، سایز ${item.size}) هم‌اکنون به اتمام رسید.`,
            );
          }

          await tx
            .update(products)
            .set({ salesCount: sql`${products.salesCount} + ${item.quantity}` })
            .where(eq(products.id, item.productId));
        }

        if (appliedCoupon) {
          const [updatedCoupon] = await tx
            .update(coupons)
            .set({ usedCount: sql`${coupons.usedCount} + 1` })
            .where(
              and(
                eq(coupons.code, appliedCoupon),
                eq(coupons.isActive, true),
                or(isNull(coupons.usageLimit), lt(coupons.usedCount, coupons.usageLimit)),
              ),
            )
            .returning({ code: coupons.code });

          if (!updatedCoupon) {
            throw new OrderDomainError(409, 'ظرفیت استفاده از این کد تخفیف تکمیل شده است.');
          }
        }
      }

      const [order] = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          customerEmail: input.customerEmail ?? null,
          shippingMethod: input.shippingMethod,
          shippingAddress: input.shippingMethod === 'store_pickup' ? null : input.shippingAddress,
          paymentMethod: input.paymentMethod,
          paymentStatus: 'pending',
          status: isOnlinePayment ? 'pending_payment' : 'preparing',
          subtotal,
          discountAmount,
          shippingCost,
          totalAmount,
          couponCode: appliedCoupon,
          trackingCode: isOnlinePayment ? null : generateTrackingCode(),
          stockDeducted: !isOnlinePayment,
          notes: input.notes ?? null,
        })
        .returning();

      const insertedItems = await tx
        .insert(orderItems)
        .values(
          preparedItems.map((item) => ({
            orderId: order.id,
            productId: item.productId,
            variantId: item.variantId,
            productTitle: item.productTitle,
            colorName: item.colorName,
            size: item.size,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            imageUrl: item.imageUrl,
          })),
        )
        .returning();

      return { ...order, items: insertedItems };
    });

    return { ok: true as const, order: result };
  } catch (error) {
    if (error instanceof OrderDomainError) {
      return { ok: false as const, status: error.status, error: error.message };
    }
    wrapDbError('createOrderForUser', error);
  }
}

export async function processSimulatedPayment(
  userId: number,
  orderNumber: string,
  action: 'approve' | 'cancel',
) {
  try {
    const result = await db.transaction(async (tx) => {
      // Lock the order row so concurrent requests cannot double-spend or double-deduct stock
      const [order] = await tx
        .select()
        .from(orders)
        .where(and(eq(orders.orderNumber, orderNumber), eq(orders.userId, userId)))
        .limit(1)
        .for('update');

      if (!order) {
        throw new OrderDomainError(404, 'سفارش مورد نظر یافت نشد.');
      }

      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));

      // Only online Zarinpal simulator orders may pass through this endpoint
      if (order.paymentMethod !== 'zarinpal') {
        throw new OrderDomainError(400, 'این سفارش مربوط به درگاه پرداخت آنلاین نیست.');
      }

      // Idempotent success response if already paid
      if (order.paymentStatus === 'paid') {
        return { ...order, items };
      }

      // Prevent approving/cancelling already finalized or cancelled orders
      if (order.status !== 'pending_payment' || order.paymentStatus !== 'pending') {
        throw new OrderDomainError(409, 'این سفارش قبلاً تعیین تکلیف یا لغو شده است.');
      }

      if (action === 'cancel') {
        const [updated] = await tx
          .update(orders)
          .set({ paymentStatus: 'failed', status: 'cancelled' })
          .where(
            and(
              eq(orders.id, order.id),
              eq(orders.paymentStatus, 'pending'),
              eq(orders.status, 'pending_payment'),
            ),
          )
          .returning();

        if (!updated) {
          throw new OrderDomainError(409, 'وضعیت سفارش تغییر کرده است؛ لطفاً صفحه را تازه‌سازی کنید.');
        }
        return { ...updated, items };
      }

      // Approve flow: verify and atomically deduct stock for each item in deterministic order
      const sortedItems = [...items].sort((a, b) => a.variantId - b.variantId);
      for (const item of sortedItems) {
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
          throw new OrderDomainError(
            409,
            `متأسفانه موجودی «${item.productTitle}» (${item.colorName}، سایز ${item.size}) کافی نیست.`,
          );
        }

        await tx
          .update(products)
          .set({ salesCount: sql`${products.salesCount} + ${item.quantity}` })
          .where(eq(products.id, item.productId));
      }

      if (order.couponCode) {
        const [couponRow] = await tx
          .select()
          .from(coupons)
          .where(eq(coupons.code, order.couponCode))
          .limit(1)
          .for('update');

        if (!couponRow || !couponRow.isActive) {
          throw new OrderDomainError(409, 'کد تخفیف این سفارش دیگر فعال نیست.');
        }

        if (couponRow.perUserLimit !== null) {
          const [otherUses] = await tx
            .select({ cnt: sql<number>`count(*)` })
            .from(orders)
            .where(
              and(
                eq(orders.userId, userId),
                eq(orders.couponCode, couponRow.code),
                ne(orders.id, order.id),
                ne(orders.status, 'cancelled'),
                ne(orders.paymentStatus, 'failed'),
              ),
            );
          if (Number(otherUses?.cnt ?? 0) >= couponRow.perUserLimit) {
            throw new OrderDomainError(409, 'سقف استفاده مجاز شما از کد تخفیف این سفارش تکمیل شده است.');
          }
        }

        const [updatedCoupon] = await tx
          .update(coupons)
          .set({ usedCount: sql`${coupons.usedCount} + 1` })
          .where(
            and(
              eq(coupons.code, order.couponCode),
              eq(coupons.isActive, true),
              or(isNull(coupons.usageLimit), lt(coupons.usedCount, coupons.usageLimit)),
            ),
          )
          .returning({ code: coupons.code });

        if (!updatedCoupon) {
          throw new OrderDomainError(409, 'ظرفیت کد تخفیف این سفارش به پایان رسیده است.');
        }
      }

      const [updated] = await tx
        .update(orders)
        .set({
          paymentStatus: 'paid',
          status: 'preparing',
          stockDeducted: true,
          paymentRefId: generatePaymentRef(),
          trackingCode: generateTrackingCode(),
          version: order.version + 1,
        })
        .where(
          and(
            eq(orders.id, order.id),
            eq(orders.paymentStatus, 'pending'),
            eq(orders.status, 'pending_payment'),
          ),
        )
        .returning();

      if (!updated) {
        throw new OrderDomainError(409, 'تراکنش هم‌زمان قبلاً پردازش شده است.');
      }

      return { ...updated, items };
    });

    return { ok: true as const, order: result };
  } catch (error) {
    if (error instanceof OrderDomainError) {
      return { ok: false as const, status: error.status, error: error.message };
    }
    wrapDbError('processSimulatedPayment', error);
  }
}

export async function listUserOrders(userId: number) {
  try {
    const userOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt));

    if (!userOrders.length) return [];
    const orderIds = userOrders.map((o) => o.id);
    const items = await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds));
    const itemsByOrder = new Map<number, typeof items>();
    for (const item of items) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }

    return userOrders.map((o) => ({
      ...o,
      items: itemsByOrder.get(o.id) ?? [],
    }));
  } catch (error) {
    wrapDbError('listUserOrders', error);
  }
}

export async function getUserOrderByNumber(userId: number, orderNumber: string) {
  try {
    const [order] = await db
      .select()
      .from(orders)
      .where(and(eq(orders.userId, userId), eq(orders.orderNumber, orderNumber)))
      .limit(1);
    if (!order) return null;
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
    return { ...order, items };
  } catch (error) {
    wrapDbError('getUserOrderByNumber', error);
  }
}

export async function listUserTickets(userId: number) {
  try {
    return await db
      .select()
      .from(supportTickets)
      .where(eq(supportTickets.userId, userId))
      .orderBy(desc(supportTickets.createdAt));
  } catch (error) {
    wrapDbError('listUserTickets', error);
  }
}

export async function createStockNotification(data: {
  productId: number;
  variantId?: number | null;
  contact: string;
  size?: string | null;
  colorName?: string | null;
}) {
  try {
    const [productExists] = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, data.productId), eq(products.isArchived, false)))
      .limit(1);

    if (!productExists) {
      return { ok: false as const, status: 404, error: 'محصول مورد نظر یافت نشد.' };
    }

    if (data.variantId) {
      const [variantExists] = await db
        .select({ id: productVariants.id })
        .from(productVariants)
        .where(
          and(eq(productVariants.id, data.variantId), eq(productVariants.productId, data.productId)),
        )
        .limit(1);
      if (!variantExists) {
        return { ok: false as const, status: 404, error: 'تنوع انتخاب‌شده یافت نشد.' };
      }
    }

    const [created] = await db
      .insert(stockNotifications)
      .values({
        productId: data.productId,
        variantId: data.variantId ?? null,
        contact: data.contact.trim(),
        size: data.size ?? null,
        colorName: data.colorName ?? null,
      })
      .returning();
    return { ok: true as const, notification: created };
  } catch (error) {
    wrapDbError('createStockNotification', error);
  }
}

export async function createUserTicket(
  userId: number,
  data: {
    orderNumber?: string | null;
    ticketType: 'size_exchange' | 'return' | 'support';
    requestedSize?: string | null;
    subject: string;
    message: string;
  },
) {
  try {
    let verifiedOrderNumber: string | null = null;
    if (data.orderNumber && data.orderNumber.trim()) {
      const normalized = data.orderNumber.trim();
      const [owned] = await db
        .select({ orderNumber: orders.orderNumber })
        .from(orders)
        .where(and(eq(orders.userId, userId), eq(orders.orderNumber, normalized)))
        .limit(1);
      if (!owned) {
        return {
          ok: false as const,
          status: 400,
          error: 'شماره سفارش واردشده در حساب کاربری شما یافت نشد.',
        };
      }
      verifiedOrderNumber = owned.orderNumber;
    }

    const [created] = await db
      .insert(supportTickets)
      .values({
        userId,
        orderNumber: verifiedOrderNumber,
        ticketType: data.ticketType,
        requestedSize: data.requestedSize ?? null,
        subject: data.subject,
        message: data.message,
        status: 'open',
      })
      .returning();
    return { ok: true as const, ticket: created };
  } catch (error) {
    wrapDbError('createUserTicket', error);
  }
}
