var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/db/schema.ts
var schema_exports = {};
__export(schema_exports, {
  addresses: () => addresses,
  auditLogs: () => auditLogs,
  categories: () => categories,
  categoriesRelations: () => categoriesRelations,
  coupons: () => coupons,
  orderItems: () => orderItems,
  orderItemsRelations: () => orderItemsRelations,
  orders: () => orders,
  ordersRelations: () => ordersRelations,
  productVariants: () => productVariants,
  productVariantsRelations: () => productVariantsRelations,
  products: () => products,
  productsRelations: () => productsRelations,
  reviews: () => reviews,
  stockNotifications: () => stockNotifications,
  storeSettings: () => storeSettings,
  supportTickets: () => supportTickets,
  users: () => users,
  wishlist: () => wishlist
});
import { relations } from "drizzle-orm";
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex
} from "drizzle-orm/pg-core";
var users, categories, products, productVariants, reviews, addresses, wishlist, coupons, orders, orderItems, supportTickets, stockNotifications, auditLogs, storeSettings, categoriesRelations, productsRelations, productVariantsRelations, ordersRelations, orderItemsRelations;
var init_schema = __esm({
  "src/db/schema.ts"() {
    users = pgTable("users", {
      id: serial("id").primaryKey(),
      uid: text("uid").notNull().unique(),
      email: text("email").notNull(),
      fullName: text("full_name"),
      phone: text("phone"),
      birthDate: text("birth_date"),
      role: text("role").default("customer").notNull(),
      // 'customer' | 'owner' | 'sales_manager' | 'warehouse' | 'support'
      crmNote: text("crm_note"),
      createdAt: timestamp("created_at").defaultNow().notNull()
    });
    categories = pgTable("categories", {
      id: serial("id").primaryKey(),
      slug: text("slug").notNull().unique(),
      nameFa: text("name_fa").notNull(),
      nameEn: text("name_en").notNull(),
      description: text("description"),
      imageUrl: text("image_url").notNull(),
      sortOrder: integer("sort_order").default(0).notNull(),
      seoTitle: text("seo_title"),
      seoDescription: text("seo_description")
    });
    products = pgTable("products", {
      id: serial("id").primaryKey(),
      slug: text("slug").notNull().unique(),
      categoryId: integer("category_id").references(() => categories.id).notNull(),
      titleFa: text("title_fa").notNull(),
      titleEn: text("title_en").notNull(),
      subtitle: text("subtitle"),
      description: text("description").notNull(),
      price: integer("price").notNull(),
      compareAtPrice: integer("compare_at_price"),
      costPrice: integer("cost_price"),
      fabric: text("fabric").notNull(),
      careInstructions: text("care_instructions").notNull(),
      fit: text("fit").notNull(),
      images: jsonb("images").$type().notNull(),
      sizeGuide: jsonb("size_guide").$type().notNull(),
      tags: jsonb("tags").$type().default([]).notNull(),
      relatedSlugs: jsonb("related_slugs").$type().default([]).notNull(),
      seoTitle: text("seo_title"),
      seoDescription: text("seo_description"),
      isFeatured: boolean("is_featured").default(false).notNull(),
      isNew: boolean("is_new").default(false).notNull(),
      isBestSeller: boolean("is_best_seller").default(false).notNull(),
      isArchived: boolean("is_archived").default(false).notNull(),
      salesCount: integer("sales_count").default(0).notNull(),
      ratingAvg: real("rating_avg").default(5).notNull(),
      reviewCount: integer("review_count").default(0).notNull(),
      createdAt: timestamp("created_at").defaultNow().notNull()
    });
    productVariants = pgTable("product_variants", {
      id: serial("id").primaryKey(),
      productId: integer("product_id").references(() => products.id, { onDelete: "cascade" }).notNull(),
      colorName: text("color_name").notNull(),
      colorHex: text("color_hex").notNull(),
      size: text("size").notNull(),
      sku: text("sku").notNull().unique(),
      barcode: text("barcode"),
      priceOverride: integer("price_override"),
      stock: integer("stock").default(0).notNull(),
      imageUrl: text("image_url").notNull()
    });
    reviews = pgTable("reviews", {
      id: serial("id").primaryKey(),
      productId: integer("product_id").references(() => products.id, { onDelete: "cascade" }).notNull(),
      userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
      authorName: text("author_name").notNull(),
      city: text("city"),
      rating: integer("rating").notNull(),
      comment: text("comment").notNull(),
      photoUrl: text("photo_url"),
      isVerifiedPurchase: boolean("is_verified_purchase").default(false).notNull(),
      isApproved: boolean("is_approved").default(true).notNull(),
      isFeaturedSocial: boolean("is_featured_social").default(false).notNull(),
      sortOrder: integer("sort_order").default(0).notNull(),
      createdAt: timestamp("created_at").defaultNow().notNull()
    });
    addresses = pgTable("addresses", {
      id: serial("id").primaryKey(),
      userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
      title: text("title").notNull(),
      recipientName: text("recipient_name").notNull(),
      phone: text("phone").notNull(),
      province: text("province").notNull(),
      city: text("city").notNull(),
      addressLine: text("address_line").notNull(),
      postalCode: text("postal_code").notNull(),
      isDefault: boolean("is_default").default(false).notNull(),
      createdAt: timestamp("created_at").defaultNow().notNull()
    });
    wishlist = pgTable(
      "wishlist",
      {
        id: serial("id").primaryKey(),
        userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
        productId: integer("product_id").references(() => products.id, { onDelete: "cascade" }).notNull(),
        createdAt: timestamp("created_at").defaultNow().notNull()
      },
      (table) => [uniqueIndex("wishlist_user_product_idx").on(table.userId, table.productId)]
    );
    coupons = pgTable("coupons", {
      id: serial("id").primaryKey(),
      code: text("code").notNull().unique(),
      description: text("description"),
      discountType: text("discount_type").notNull(),
      // 'percent' | 'fixed'
      discountValue: integer("discount_value").notNull(),
      minOrderAmount: integer("min_order_amount").default(0).notNull(),
      maxDiscountAmount: integer("max_discount_amount"),
      usageLimit: integer("usage_limit"),
      perUserLimit: integer("per_user_limit"),
      categorySlug: text("category_slug"),
      productId: integer("product_id"),
      usedCount: integer("used_count").default(0).notNull(),
      isActive: boolean("is_active").default(true).notNull(),
      expiresAt: timestamp("expires_at")
    });
    orders = pgTable("orders", {
      id: serial("id").primaryKey(),
      orderNumber: text("order_number").notNull().unique(),
      userId: integer("user_id").references(() => users.id, { onDelete: "set null" }).notNull(),
      customerName: text("customer_name").notNull(),
      customerPhone: text("customer_phone").notNull(),
      customerEmail: text("customer_email"),
      shippingMethod: text("shipping_method").notNull(),
      // 'tehran_courier' | 'post_express' | 'store_pickup'
      shippingAddress: jsonb("shipping_address").$type(),
      paymentMethod: text("payment_method").notNull(),
      // 'zarinpal' | 'cod' | 'in_store'
      paymentStatus: text("payment_status").default("pending").notNull(),
      // 'pending' | 'paid' | 'failed'
      status: text("status").default("pending_payment").notNull(),
      // 'pending_payment' | 'confirmed' | 'preparing' | 'shipped' | 'completed' | 'returned' | 'cancelled'
      subtotal: integer("subtotal").notNull(),
      discountAmount: integer("discount_amount").default(0).notNull(),
      shippingCost: integer("shipping_cost").default(0).notNull(),
      totalAmount: integer("total_amount").notNull(),
      couponCode: text("coupon_code"),
      paymentRefId: text("payment_ref_id"),
      trackingCode: text("tracking_code"),
      notes: text("notes"),
      internalNote: text("internal_note"),
      stockDeducted: boolean("stock_deducted").default(false).notNull(),
      version: integer("version").default(1).notNull(),
      createdAt: timestamp("created_at").defaultNow().notNull()
    });
    orderItems = pgTable("order_items", {
      id: serial("id").primaryKey(),
      orderId: integer("order_id").references(() => orders.id, { onDelete: "cascade" }).notNull(),
      productId: integer("product_id").references(() => products.id).notNull(),
      variantId: integer("variant_id").references(() => productVariants.id).notNull(),
      productTitle: text("product_title").notNull(),
      colorName: text("color_name").notNull(),
      size: text("size").notNull(),
      unitPrice: integer("unit_price").notNull(),
      quantity: integer("quantity").notNull(),
      imageUrl: text("image_url").notNull()
    });
    supportTickets = pgTable("support_tickets", {
      id: serial("id").primaryKey(),
      userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
      orderNumber: text("order_number"),
      ticketType: text("ticket_type").notNull(),
      // 'size_exchange' | 'return' | 'support'
      requestedSize: text("requested_size"),
      subject: text("subject").notNull(),
      message: text("message").notNull(),
      status: text("status").default("open").notNull(),
      // 'open' | 'reviewing' | 'approved' | 'rejected' | 'resolved'
      adminResponse: text("admin_response"),
      handledByUserId: integer("handled_by_user_id"),
      createdAt: timestamp("created_at").defaultNow().notNull(),
      updatedAt: timestamp("updated_at").defaultNow().notNull()
    });
    stockNotifications = pgTable("stock_notifications", {
      id: serial("id").primaryKey(),
      productId: integer("product_id").references(() => products.id, { onDelete: "cascade" }).notNull(),
      variantId: integer("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
      contact: text("contact").notNull(),
      size: text("size"),
      colorName: text("color_name"),
      isNotified: boolean("is_notified").default(false).notNull(),
      createdAt: timestamp("created_at").defaultNow().notNull()
    });
    auditLogs = pgTable("audit_logs", {
      id: serial("id").primaryKey(),
      actorUserId: integer("actor_user_id").references(() => users.id, { onDelete: "set null" }),
      actorEmail: text("actor_email").notNull(),
      actorRole: text("actor_role").notNull(),
      action: text("action").notNull(),
      entityType: text("entity_type").notNull(),
      entityId: text("entity_id").notNull(),
      summary: text("summary").notNull(),
      diff: jsonb("diff").$type(),
      createdAt: timestamp("created_at").defaultNow().notNull()
    });
    storeSettings = pgTable("store_settings", {
      key: text("key").primaryKey(),
      value: jsonb("value").$type().notNull(),
      updatedAt: timestamp("updated_at").defaultNow().notNull()
    });
    categoriesRelations = relations(categories, ({ many }) => ({
      products: many(products)
    }));
    productsRelations = relations(products, ({ one, many }) => ({
      category: one(categories, {
        fields: [products.categoryId],
        references: [categories.id]
      }),
      variants: many(productVariants),
      reviews: many(reviews)
    }));
    productVariantsRelations = relations(productVariants, ({ one }) => ({
      product: one(products, {
        fields: [productVariants.productId],
        references: [products.id]
      })
    }));
    ordersRelations = relations(orders, ({ one, many }) => ({
      user: one(users, {
        fields: [orders.userId],
        references: [users.id]
      }),
      items: many(orderItems)
    }));
    orderItemsRelations = relations(orderItems, ({ one }) => ({
      order: one(orders, {
        fields: [orderItems.orderId],
        references: [orders.id]
      })
    }));
  }
});

// src/db/index.ts
var db_exports = {};
__export(db_exports, {
  createPool: () => createPool,
  db: () => db
});
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
function shouldUseSsl(connectionString, host) {
  const flag = process.env["SQL_SSL"]?.trim().toLowerCase();
  if (flag === "true" || flag === "1" || flag === "require") return true;
  if (flag === "false" || flag === "0" || flag === "disable") return false;
  const target = connectionString || host || "";
  if (!target) return false;
  if (target.includes("sslmode=disable")) return false;
  if (target.includes("sslmode=require")) return true;
  if (target.includes("localhost") || target.includes("127.0.0.1")) return false;
  return Boolean(process.env["VERCEL"]);
}
function buildPoolConfig() {
  const connectionString = process.env["DATABASE_URL"]?.trim() || process.env["POSTGRES_URL"]?.trim() || void 0;
  const maxConnections = process.env["VERCEL"] ? 3 : 10;
  if (connectionString) {
    return {
      connectionString,
      ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: false } : false,
      max: maxConnections,
      idleTimeoutMillis: 3e4,
      connectionTimeoutMillis: 15e3
    };
  }
  const host = process.env["SQL_HOST"];
  const port = process.env["SQL_PORT"] ? Number(process.env["SQL_PORT"]) : void 0;
  return {
    host,
    ...port && Number.isFinite(port) ? { port } : {},
    user: process.env["SQL_USER"],
    password: process.env["SQL_PASSWORD"],
    database: process.env["SQL_DB_NAME"],
    ssl: shouldUseSsl(void 0, host) ? { rejectUnauthorized: false } : false,
    max: maxConnections,
    idleTimeoutMillis: 3e4,
    connectionTimeoutMillis: 15e3
  };
}
var createPool, pool, db;
var init_db = __esm({
  "src/db/index.ts"() {
    init_schema();
    createPool = () => {
      if (!global._postgresPool) {
        global._postgresPool = new Pool(buildPoolConfig());
        global._postgresPool.on("error", (err) => {
          console.error("Unexpected error on idle SQL pool client:", err);
        });
      }
      return global._postgresPool;
    };
    pool = createPool();
    db = drizzle(pool, { schema: schema_exports });
  }
});

// src/serverApp.ts
init_db();
init_schema();
import express2 from "express";
import { eq as eq3 } from "drizzle-orm";
import { z as z2 } from "zod";

// src/db/queries.ts
init_db();
init_schema();
import crypto from "crypto";
import { and, desc, eq, inArray, isNull, lt, ne, or, sql } from "drizzle-orm";
function wrapDbError(context, error) {
  console.error(`Database error [${context}]:`, error);
  throw new Error("\u062E\u0637\u0627 \u062F\u0631 \u0627\u0631\u062A\u0628\u0627\u0637 \u0628\u0627 \u067E\u0627\u06CC\u06AF\u0627\u0647 \u062F\u0627\u062F\u0647. \u0644\u0637\u0641\u0627\u064B \u0644\u062D\u0638\u0627\u062A\u06CC \u062F\u06CC\u06AF\u0631 \u062F\u0648\u0628\u0627\u0631\u0647 \u062A\u0644\u0627\u0634 \u06A9\u0646\u06CC\u062F.", {
    cause: error
  });
}
async function getOrCreateUser(uid, email, displayName, phone) {
  try {
    const cleanEmail = (email || "").trim();
    const cleanPhone = (phone || "").trim() || null;
    const cleanName = (displayName || "").trim() || null;
    const [existing] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing) {
      const updates = {};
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
        const [updated] = await db.update(users).set(updates).where(eq(users.id, existing.id)).returning();
        return updated;
      }
      return existing;
    }
    const [inserted] = await db.insert(users).values({
      uid,
      email: cleanEmail,
      fullName: cleanName,
      phone: cleanPhone
    }).onConflictDoUpdate({
      target: users.uid,
      set: {
        email: sql`COALESCE(NULLIF(${cleanEmail}, ''), ${users.email})`,
        phone: sql`COALESCE(${users.phone}, ${cleanPhone})`,
        fullName: sql`COALESCE(${users.fullName}, ${cleanName})`
      }
    }).returning();
    return inserted;
  } catch (error) {
    wrapDbError("getOrCreateUser", error);
  }
}
async function updateUserProfile(userId, data) {
  try {
    const [updated] = await db.update(users).set({
      fullName: data.fullName ?? null,
      phone: data.phone ?? null,
      birthDate: data.birthDate ?? null
    }).where(eq(users.id, userId)).returning();
    return updated;
  } catch (error) {
    wrapDbError("updateUserProfile", error);
  }
}
async function listCategories() {
  try {
    return await db.select().from(categories).orderBy(categories.sortOrder, categories.id);
  } catch (error) {
    wrapDbError("listCategories", error);
  }
}
async function listProducts(filters = {}) {
  try {
    const [allCategories, allProducts, allVariants] = await Promise.all([
      db.select().from(categories),
      db.select().from(products).where(eq(products.isArchived, false)),
      db.select().from(productVariants)
    ]);
    const categoryMap = new Map(allCategories.map((c) => [c.id, c]));
    const variantsByProduct = /* @__PURE__ */ new Map();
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
        categorySlug: cat?.slug ?? "",
        categoryNameFa: cat?.nameFa ?? "",
        variants: pVariants,
        totalStock
      };
    });
    if (filters.category && filters.category !== "all") {
      if (filters.category === "new") {
        items = items.filter((p) => p.isNew);
      } else if (filters.category === "best-sellers") {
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
        (p) => p.titleFa.toLowerCase().includes(q) || p.titleEn.toLowerCase().includes(q) || p.categoryNameFa.toLowerCase().includes(q) || (p.subtitle ?? "").toLowerCase().includes(q) || p.fabric.toLowerCase().includes(q)
      );
    }
    if (filters.size && filters.size !== "all") {
      items = items.filter(
        (p) => p.variants.some((v) => v.size === filters.size && (!filters.inStockOnly || v.stock > 0))
      );
    }
    if (filters.color && filters.color !== "all") {
      items = items.filter(
        (p) => p.variants.some(
          (v) => v.colorName === filters.color && (!filters.inStockOnly || v.stock > 0)
        )
      );
    }
    if (typeof filters.minPrice === "number" && !Number.isNaN(filters.minPrice)) {
      items = items.filter((p) => p.price >= filters.minPrice);
    }
    if (typeof filters.maxPrice === "number" && !Number.isNaN(filters.maxPrice)) {
      items = items.filter((p) => p.price <= filters.maxPrice);
    }
    if (filters.inStockOnly) {
      items = items.filter((p) => p.totalStock > 0);
    }
    if (filters.discountedOnly) {
      items = items.filter(
        (p) => typeof p.compareAtPrice === "number" && p.compareAtPrice > p.price
      );
    }
    switch (filters.sort) {
      case "best_seller":
        items.sort((a, b) => b.salesCount - a.salesCount);
        break;
      case "price_asc":
        items.sort((a, b) => a.price - b.price);
        break;
      case "price_desc":
        items.sort((a, b) => b.price - a.price);
        break;
      case "newest":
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
    wrapDbError("listProducts", error);
  }
}
async function getProductBySlug(slug) {
  try {
    const [product] = await db.select().from(products).where(and(eq(products.slug, slug), eq(products.isArchived, false))).limit(1);
    if (!product) return null;
    const [catRows, pVariants, pReviews] = await Promise.all([
      db.select().from(categories).where(eq(categories.id, product.categoryId)).limit(1),
      db.select().from(productVariants).where(eq(productVariants.productId, product.id)),
      db.select().from(reviews).where(and(eq(reviews.productId, product.id), eq(reviews.isApproved, true))).orderBy(desc(reviews.createdAt))
    ]);
    const explicitSlugs = Array.isArray(product.relatedSlugs) ? product.relatedSlugs.filter((s) => s && s !== product.slug).slice(0, 4) : [];
    const relatedBaseRows = [];
    const seenIds = /* @__PURE__ */ new Set([product.id]);
    if (explicitSlugs.length > 0) {
      const explicitRows = await db.select().from(products).where(and(inArray(products.slug, explicitSlugs), eq(products.isArchived, false)));
      for (const r of explicitRows) {
        if (!seenIds.has(r.id) && relatedBaseRows.length < 4) {
          seenIds.add(r.id);
          relatedBaseRows.push(r);
        }
      }
    }
    if (relatedBaseRows.length < 4) {
      const sameCatRows = await db.select().from(products).where(
        and(
          eq(products.isArchived, false),
          eq(products.categoryId, product.categoryId),
          ne(products.id, product.id)
        )
      ).orderBy(desc(products.isFeatured), desc(products.salesCount)).limit(8);
      for (const r of sameCatRows) {
        if (!seenIds.has(r.id) && relatedBaseRows.length < 4) {
          seenIds.add(r.id);
          relatedBaseRows.push(r);
        }
      }
    }
    if (relatedBaseRows.length < 4) {
      const fallbackRows = await db.select().from(products).where(and(eq(products.isArchived, false), ne(products.id, product.id))).orderBy(desc(products.isFeatured), desc(products.createdAt)).limit(8);
      for (const r of fallbackRows) {
        if (!seenIds.has(r.id) && relatedBaseRows.length < 4) {
          seenIds.add(r.id);
          relatedBaseRows.push(r);
        }
      }
    }
    const relatedIds = relatedBaseRows.map((p) => p.id);
    const [relatedCategories, relatedVariants] = relatedIds.length ? await Promise.all([
      db.select().from(categories),
      db.select().from(productVariants).where(inArray(productVariants.productId, relatedIds))
    ]) : [[], []];
    const relCatMap = new Map(relatedCategories.map((c) => [c.id, c]));
    const relVarMap = /* @__PURE__ */ new Map();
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
        categorySlug: c?.slug ?? "",
        categoryNameFa: c?.nameFa ?? "",
        variants: vars,
        totalStock: vars.reduce((sum, v) => sum + v.stock, 0)
      };
    });
    const cat = catRows[0];
    const totalStock = pVariants.reduce((sum, v) => sum + v.stock, 0);
    return {
      ...product,
      categorySlug: cat?.slug ?? "",
      categoryNameFa: cat?.nameFa ?? "",
      variants: pVariants,
      totalStock,
      reviews: pReviews,
      relatedProducts
    };
  } catch (error) {
    wrapDbError("getProductBySlug", error);
  }
}
async function listFeaturedReviews(limit = 6) {
  try {
    const rows = await db.select({
      id: reviews.id,
      authorName: reviews.authorName,
      city: reviews.city,
      rating: reviews.rating,
      comment: reviews.comment,
      isVerifiedPurchase: reviews.isVerifiedPurchase,
      createdAt: reviews.createdAt,
      productTitleFa: products.titleFa,
      productSlug: products.slug
    }).from(reviews).innerJoin(products, eq(reviews.productId, products.id)).where(eq(reviews.isApproved, true)).orderBy(desc(reviews.isFeaturedSocial), reviews.sortOrder, desc(reviews.rating), desc(reviews.createdAt)).limit(limit);
    return rows;
  } catch (error) {
    wrapDbError("listFeaturedReviews", error);
  }
}
async function recalculateProductRating(tx, productId) {
  const stats = await tx.select({
    avg: sql`coalesce(avg(${reviews.rating}), 5)`,
    cnt: sql`count(*)`
  }).from(reviews).where(and(eq(reviews.productId, productId), eq(reviews.isApproved, true)));
  const cnt = Number(stats[0]?.cnt ?? 0);
  const avg = cnt > 0 ? Number(Number(stats[0]?.avg ?? 5).toFixed(1)) : 5;
  await tx.update(products).set({ ratingAvg: avg, reviewCount: cnt }).where(eq(products.id, productId));
}
async function addProductReview(data) {
  try {
    const [productExists] = await db.select({ id: products.id }).from(products).where(and(eq(products.id, data.productId), eq(products.isArchived, false))).limit(1);
    if (!productExists) {
      return { ok: false, status: 404, error: "\u0645\u062D\u0635\u0648\u0644 \u0645\u0648\u0631\u062F \u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." };
    }
    const userOrders = await db.select({ id: orders.id }).from(orders).innerJoin(orderItems, eq(orderItems.orderId, orders.id)).where(and(eq(orders.userId, data.userId), eq(orderItems.productId, data.productId))).limit(1);
    const created = await db.transaction(async (tx) => {
      const [inserted] = await tx.insert(reviews).values({
        productId: data.productId,
        userId: data.userId,
        authorName: data.authorName,
        city: data.city ?? null,
        rating: data.rating,
        comment: data.comment,
        isVerifiedPurchase: userOrders.length > 0
      }).returning();
      await recalculateProductRating(tx, data.productId);
      return inserted;
    });
    return { ok: true, review: created };
  } catch (error) {
    wrapDbError("addProductReview", error);
  }
}
async function listUserAddresses(userId) {
  try {
    return await db.select().from(addresses).where(eq(addresses.userId, userId)).orderBy(desc(addresses.isDefault), desc(addresses.createdAt));
  } catch (error) {
    wrapDbError("listUserAddresses", error);
  }
}
async function createUserAddress(userId, data) {
  try {
    return await db.transaction(async (tx) => {
      if (data.isDefault) {
        await tx.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, userId));
      }
      const [created] = await tx.insert(addresses).values({
        userId,
        title: data.title,
        recipientName: data.recipientName,
        phone: data.phone,
        province: data.province,
        city: data.city,
        addressLine: data.addressLine,
        postalCode: data.postalCode,
        isDefault: Boolean(data.isDefault)
      }).returning();
      return created;
    });
  } catch (error) {
    wrapDbError("createUserAddress", error);
  }
}
async function updateUserAddress(userId, addressId, data) {
  try {
    return await db.transaction(async (tx) => {
      const [existing] = await tx.select({ id: addresses.id }).from(addresses).where(and(eq(addresses.id, addressId), eq(addresses.userId, userId))).limit(1);
      if (!existing) {
        return null;
      }
      if (data.isDefault) {
        await tx.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, userId));
      }
      const [updated] = await tx.update(addresses).set({
        title: data.title,
        recipientName: data.recipientName,
        phone: data.phone,
        province: data.province,
        city: data.city,
        addressLine: data.addressLine,
        postalCode: data.postalCode,
        isDefault: Boolean(data.isDefault)
      }).where(and(eq(addresses.id, addressId), eq(addresses.userId, userId))).returning();
      return updated ?? null;
    });
  } catch (error) {
    wrapDbError("updateUserAddress", error);
  }
}
async function deleteUserAddress(userId, addressId) {
  try {
    const [deleted] = await db.delete(addresses).where(and(eq(addresses.id, addressId), eq(addresses.userId, userId))).returning();
    return deleted ?? null;
  } catch (error) {
    wrapDbError("deleteUserAddress", error);
  }
}
async function getUserWishlistIds(userId) {
  try {
    const rows = await db.select({ productId: wishlist.productId }).from(wishlist).where(eq(wishlist.userId, userId));
    return rows.map((r) => r.productId);
  } catch (error) {
    wrapDbError("getUserWishlistIds", error);
  }
}
async function getUserWishlistProducts(userId) {
  try {
    const ids = await getUserWishlistIds(userId);
    if (!ids.length) return [];
    const matchedProducts = await db.select().from(products).where(and(inArray(products.id, ids), eq(products.isArchived, false)));
    if (!matchedProducts.length) return [];
    const matchedIds = matchedProducts.map((p) => p.id);
    const [allCategories, matchedVariants] = await Promise.all([
      db.select().from(categories),
      db.select().from(productVariants).where(inArray(productVariants.productId, matchedIds))
    ]);
    const categoryMap = new Map(allCategories.map((c) => [c.id, c]));
    const variantsByProduct = /* @__PURE__ */ new Map();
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
        categorySlug: cat?.slug ?? "",
        categoryNameFa: cat?.nameFa ?? "",
        variants: pVariants,
        totalStock: pVariants.reduce((sum, v) => sum + v.stock, 0)
      };
    });
  } catch (error) {
    wrapDbError("getUserWishlistProducts", error);
  }
}
async function toggleWishlist(userId, productId) {
  try {
    const [productExists] = await db.select({ id: products.id }).from(products).where(and(eq(products.id, productId), eq(products.isArchived, false))).limit(1);
    if (!productExists) {
      return { ok: false, status: 404, error: "\u0645\u062D\u0635\u0648\u0644 \u0645\u0648\u0631\u062F \u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." };
    }
    const [existing] = await db.select().from(wishlist).where(and(eq(wishlist.userId, userId), eq(wishlist.productId, productId))).limit(1);
    if (existing) {
      await db.delete(wishlist).where(eq(wishlist.id, existing.id));
      return { ok: true, added: false };
    }
    await db.insert(wishlist).values({ userId, productId });
    return { ok: true, added: true };
  } catch (error) {
    wrapDbError("toggleWishlist", error);
  }
}
async function validateCouponCode(code, subtotal, options) {
  try {
    const normalized = code.trim().toUpperCase();
    const [coupon] = await db.select().from(coupons).where(eq(coupons.code, normalized)).limit(1);
    if (!coupon || !coupon.isActive) {
      return { valid: false, message: "\u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u0648\u0627\u0631\u062F\u0634\u062F\u0647 \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A." };
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
      return { valid: false, message: "\u0627\u0639\u062A\u0628\u0627\u0631 \u0627\u06CC\u0646 \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u0628\u0647 \u067E\u0627\u06CC\u0627\u0646 \u0631\u0633\u06CC\u062F\u0647 \u0627\u0633\u062A." };
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      return { valid: false, message: "\u0638\u0631\u0641\u06CC\u062A \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u0627\u0632 \u0627\u06CC\u0646 \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u062A\u06A9\u0645\u06CC\u0644 \u0634\u062F\u0647 \u0627\u0633\u062A." };
    }
    if (coupon.perUserLimit !== null && options?.userId) {
      const [userUse] = await db.select({ cnt: sql`count(*)` }).from(orders).where(
        and(
          eq(orders.userId, options.userId),
          eq(orders.couponCode, coupon.code),
          ne(orders.status, "cancelled"),
          ne(orders.paymentStatus, "failed")
        )
      );
      if (Number(userUse?.cnt ?? 0) >= coupon.perUserLimit) {
        return {
          valid: false,
          message: `\u0633\u0642\u0641 \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u0645\u062C\u0627\u0632 \u0634\u0645\u0627 \u0627\u0632 \u0627\u06CC\u0646 \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 (${coupon.perUserLimit.toLocaleString("fa-IR")} \u0628\u0627\u0631) \u062A\u06A9\u0645\u06CC\u0644 \u0634\u062F\u0647 \u0627\u0633\u062A.`
        };
      }
    }
    let effectiveTotal = subtotal;
    let eligibleSubtotal = subtotal;
    if (options?.items && options.items.length > 0) {
      const variantIds = Array.from(new Set(options.items.map((i) => i.variantId)));
      const variantRows = await db.select().from(productVariants).where(inArray(productVariants.id, variantIds));
      const varMap = new Map(variantRows.map((v) => [v.id, v]));
      const prodIds = Array.from(new Set(variantRows.map((v) => v.productId)));
      const [prodRows, catRows] = prodIds.length ? await Promise.all([
        db.select().from(products).where(inArray(products.id, prodIds)),
        db.select().from(categories)
      ]) : [[], []];
      const prodMap = new Map(prodRows.map((p) => [p.id, p]));
      const catMap = new Map(catRows.map((c) => [c.id, c.slug]));
      let computedTotal = 0;
      let computedEligible = 0;
      for (const reqItem of options.items) {
        const v = varMap.get(reqItem.variantId);
        const p = v ? prodMap.get(v.productId) : void 0;
        if (!p || p.isArchived) continue;
        const line = p.price * reqItem.quantity;
        computedTotal += line;
        const catSlug = catMap.get(p.categoryId) ?? "";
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
          valid: false,
          message: "\u0627\u06CC\u0646 \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u0634\u0627\u0645\u0644 \u06A9\u0627\u0644\u0627\u0647\u0627\u06CC \u0645\u0648\u062C\u0648\u062F \u062F\u0631 \u0633\u0628\u062F \u062E\u0631\u06CC\u062F \u0634\u0645\u0627 \u0646\u0645\u06CC\u200C\u0634\u0648\u062F."
        };
      }
    }
    if (effectiveTotal < coupon.minOrderAmount) {
      return {
        valid: false,
        message: `\u062D\u062F\u0627\u0642\u0644 \u0645\u0628\u0644\u063A \u062E\u0631\u06CC\u062F \u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u06A9\u062F ${coupon.minOrderAmount.toLocaleString("fa-IR")} \u062A\u0648\u0645\u0627\u0646 \u0627\u0633\u062A.`
      };
    }
    let discountAmount = 0;
    if (coupon.discountType === "percent") {
      discountAmount = Math.round(eligibleSubtotal * coupon.discountValue / 100);
      if (coupon.maxDiscountAmount !== null && discountAmount > coupon.maxDiscountAmount) {
        discountAmount = coupon.maxDiscountAmount;
      }
    } else {
      discountAmount = coupon.discountValue;
    }
    discountAmount = Math.min(discountAmount, eligibleSubtotal);
    return {
      valid: true,
      code: coupon.code,
      discountAmount,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      message: "\u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0627\u0639\u0645\u0627\u0644 \u0634\u062F."
    };
  } catch (error) {
    wrapDbError("validateCouponCode", error);
  }
}
var DEFAULT_FREE_SHIPPING_THRESHOLD = 35e5;
var DEFAULT_SHIPPING_RATES = {
  tehran_courier: 95e3,
  post_express: 12e4,
  store_pickup: 0
};
var ALLOWED_SHIPPING_PAYMENT = {
  tehran_courier: ["zarinpal", "cod"],
  post_express: ["zarinpal"],
  store_pickup: ["in_store", "zarinpal"]
};
function generateOrderNumber() {
  const year = (/* @__PURE__ */ new Date()).getFullYear().toString().slice(-2);
  const rand = crypto.randomInt(1e5, 999999);
  const suffix = crypto.randomBytes(1).toString("hex").toUpperCase();
  return `SND-${year}${rand}${suffix}`;
}
function generateTrackingCode() {
  return `IR-${crypto.randomInt(1e9, 9999999999)}`;
}
function generatePaymentRef() {
  return `ZP-${crypto.randomInt(1e7, 99999999)}`;
}
var OrderDomainError = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
async function revalidateCartVariants(variantIds) {
  try {
    const uniqueIds = Array.from(new Set(variantIds.filter((id) => Number.isInteger(id) && id > 0)));
    if (uniqueIds.length === 0) return [];
    const variantRows = await db.select().from(productVariants).where(inArray(productVariants.id, uniqueIds));
    if (variantRows.length === 0) return [];
    const productIds = Array.from(new Set(variantRows.map((v) => v.productId)));
    const productRows = await db.select().from(products).where(inArray(products.id, productIds));
    const productMap = new Map(productRows.map((p) => [p.id, p]));
    return variantRows.map((v) => {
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
        imageUrl: v.imageUrl || p.images[0] || ""
      };
    }).filter((item) => item !== null);
  } catch (error) {
    wrapDbError("revalidateCartVariants", error);
  }
}
async function createOrderForUser(userId, input) {
  try {
    const allowedPayments = ALLOWED_SHIPPING_PAYMENT[input.shippingMethod];
    if (!allowedPayments || !allowedPayments.includes(input.paymentMethod)) {
      return {
        ok: false,
        status: 400,
        error: "\u0631\u0648\u0634 \u067E\u0631\u062F\u0627\u062E\u062A \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u0628\u0627 \u0631\u0648\u0634 \u0627\u0631\u0633\u0627\u0644 \u0633\u0627\u0632\u06AF\u0627\u0631 \u0646\u06CC\u0633\u062A."
      };
    }
    const qtyByVariant = /* @__PURE__ */ new Map();
    for (const reqItem of input.items) {
      const next = (qtyByVariant.get(reqItem.variantId) ?? 0) + reqItem.quantity;
      if (next > 20) {
        return {
          ok: false,
          status: 400,
          error: "\u062D\u062F\u0627\u06A9\u062B\u0631 \u062A\u0639\u062F\u0627\u062F \u0645\u062C\u0627\u0632 \u0627\u0632 \u0647\u0631 \u062A\u0646\u0648\u0639 \u06A9\u0627\u0644\u0627 \u06F2\u06F0 \u0639\u062F\u062F \u062F\u0631 \u0647\u0631 \u0633\u0641\u0627\u0631\u0634 \u0627\u0633\u062A."
        };
      }
      qtyByVariant.set(reqItem.variantId, next);
    }
    const variantIds = Array.from(qtyByVariant.keys()).sort((a, b) => a - b);
    const isOnlinePayment = input.paymentMethod === "zarinpal";
    const result = await db.transaction(async (tx) => {
      const lockedVariants = await tx.select().from(productVariants).where(inArray(productVariants.id, variantIds)).orderBy(productVariants.id).for("update");
      if (lockedVariants.length !== variantIds.length) {
        throw new OrderDomainError(400, "\u06CC\u06A9\u06CC \u0627\u0632 \u06A9\u0627\u0644\u0627\u0647\u0627\u06CC \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u062F\u0631 \u0633\u06CC\u0633\u062A\u0645 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.");
      }
      const productIds = Array.from(new Set(lockedVariants.map((v) => v.productId)));
      const [productRows, catRows, shippingSettingRows] = await Promise.all([
        tx.select().from(products).where(inArray(products.id, productIds)),
        tx.select().from(categories),
        tx.select().from(storeSettings).where(eq(storeSettings.key, "shipping")).limit(1)
      ]);
      const productMap = new Map(productRows.map((p) => [p.id, p]));
      const catSlugById = new Map(catRows.map((c) => [c.id, c.slug]));
      const shippingCfg = shippingSettingRows[0]?.value ?? {};
      if (input.shippingMethod === "tehran_courier" && shippingCfg.tehranCourierEnabled === false) {
        throw new OrderDomainError(400, "\u0631\u0648\u0634 \u0627\u0631\u0633\u0627\u0644 \u067E\u06CC\u06A9 \u0627\u062E\u062A\u0635\u0627\u0635\u06CC \u062A\u0647\u0631\u0627\u0646 \u062F\u0631 \u062D\u0627\u0644 \u062D\u0627\u0636\u0631 \u063A\u06CC\u0631\u0641\u0639\u0627\u0644 \u0627\u0633\u062A.");
      }
      if (input.shippingMethod === "post_express" && shippingCfg.postExpressEnabled === false) {
        throw new OrderDomainError(400, "\u0631\u0648\u0634 \u0627\u0631\u0633\u0627\u0644 \u067E\u0633\u062A \u067E\u06CC\u0634\u062A\u0627\u0632 \u062F\u0631 \u062D\u0627\u0644 \u062D\u0627\u0636\u0631 \u063A\u06CC\u0631\u0641\u0639\u0627\u0644 \u0627\u0633\u062A.");
      }
      if (input.shippingMethod === "store_pickup" && shippingCfg.storePickupEnabled === false) {
        throw new OrderDomainError(400, "\u062F\u0631\u06CC\u0627\u0641\u062A \u062D\u0636\u0648\u0631\u06CC \u0627\u0632 \u0628\u0648\u062A\u06CC\u06A9 \u062F\u0631 \u062D\u0627\u0644 \u062D\u0627\u0636\u0631 \u063A\u06CC\u0631\u0641\u0639\u0627\u0644 \u0627\u0633\u062A.");
      }
      let subtotal = 0;
      const preparedItems = [];
      for (const v of lockedVariants) {
        const qty = qtyByVariant.get(v.id) ?? 0;
        const p = productMap.get(v.productId);
        if (!p || p.isArchived) {
          throw new OrderDomainError(400, "\u0645\u062D\u0635\u0648\u0644 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u0646\u06CC\u0633\u062A.");
        }
        if (v.stock < qty) {
          throw new OrderDomainError(
            409,
            `\u0645\u0648\u062C\u0648\u062F\u06CC \xAB${p.titleFa}\xBB (${v.colorName}\u060C \u0633\u0627\u06CC\u0632 ${v.size}) \u06A9\u0627\u0641\u06CC \u0646\u06CC\u0633\u062A. \u0645\u0648\u062C\u0648\u062F\u06CC \u0641\u0639\u0644\u06CC: ${v.stock.toLocaleString("fa-IR")} \u0639\u062F\u062F.`
          );
        }
        subtotal += p.price * qty;
        preparedItems.push({
          productId: p.id,
          categorySlug: catSlugById.get(p.categoryId) ?? "",
          variantId: v.id,
          productTitle: p.titleFa,
          colorName: v.colorName,
          size: v.size,
          unitPrice: p.price,
          quantity: qty,
          imageUrl: v.imageUrl
        });
      }
      let discountAmount = 0;
      let appliedCoupon = null;
      if (input.couponCode && input.couponCode.trim()) {
        const normalized = input.couponCode.trim().toUpperCase();
        const [coupon] = await tx.select().from(coupons).where(eq(coupons.code, normalized)).limit(1).for("update");
        if (!coupon || !coupon.isActive) {
          throw new OrderDomainError(400, "\u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u0648\u0627\u0631\u062F\u0634\u062F\u0647 \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A.");
        }
        if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
          throw new OrderDomainError(400, "\u0627\u0639\u062A\u0628\u0627\u0631 \u0627\u06CC\u0646 \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u0628\u0647 \u067E\u0627\u06CC\u0627\u0646 \u0631\u0633\u06CC\u062F\u0647 \u0627\u0633\u062A.");
        }
        if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
          throw new OrderDomainError(400, "\u0638\u0631\u0641\u06CC\u062A \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u0627\u0632 \u0627\u06CC\u0646 \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u062A\u06A9\u0645\u06CC\u0644 \u0634\u062F\u0647 \u0627\u0633\u062A.");
        }
        if (coupon.perUserLimit !== null) {
          const [userUse] = await tx.select({ cnt: sql`count(*)` }).from(orders).where(
            and(
              eq(orders.userId, userId),
              eq(orders.couponCode, coupon.code),
              ne(orders.status, "cancelled"),
              ne(orders.paymentStatus, "failed")
            )
          );
          if (Number(userUse?.cnt ?? 0) >= coupon.perUserLimit) {
            throw new OrderDomainError(
              400,
              `\u0633\u0642\u0641 \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u0645\u062C\u0627\u0632 \u0634\u0645\u0627 \u0627\u0632 \u0627\u06CC\u0646 \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 (${coupon.perUserLimit.toLocaleString("fa-IR")} \u0628\u0627\u0631) \u062A\u06A9\u0645\u06CC\u0644 \u0634\u062F\u0647 \u0627\u0633\u062A.`
            );
          }
        }
        const eligibleSubtotal = preparedItems.filter(
          (item) => (coupon.productId === null || item.productId === coupon.productId) && (!coupon.categorySlug || item.categorySlug === coupon.categorySlug)
        ).reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
        if ((coupon.productId !== null || coupon.categorySlug) && eligibleSubtotal <= 0) {
          throw new OrderDomainError(400, "\u0627\u06CC\u0646 \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u0634\u0627\u0645\u0644 \u06A9\u0627\u0644\u0627\u0647\u0627\u06CC \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u062F\u0631 \u0633\u0628\u062F \u062E\u0631\u06CC\u062F \u0634\u0645\u0627 \u0646\u06CC\u0633\u062A.");
        }
        if (subtotal < coupon.minOrderAmount) {
          throw new OrderDomainError(
            400,
            `\u062D\u062F\u0627\u0642\u0644 \u0645\u0628\u0644\u063A \u062E\u0631\u06CC\u062F \u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u06A9\u062F ${coupon.minOrderAmount.toLocaleString("fa-IR")} \u062A\u0648\u0645\u0627\u0646 \u0627\u0633\u062A.`
          );
        }
        if (coupon.discountType === "percent") {
          discountAmount = Math.round(eligibleSubtotal * coupon.discountValue / 100);
          if (coupon.maxDiscountAmount !== null && discountAmount > coupon.maxDiscountAmount) {
            discountAmount = coupon.maxDiscountAmount;
          }
        } else {
          discountAmount = coupon.discountValue;
        }
        discountAmount = Math.min(discountAmount, eligibleSubtotal);
        appliedCoupon = coupon.code;
      }
      const safeIntSetting = (val, fallback) => typeof val === "number" && Number.isFinite(val) && val >= 0 ? Math.round(val) : fallback;
      const freeThreshold = safeIntSetting(
        shippingCfg.freeShippingThreshold,
        DEFAULT_FREE_SHIPPING_THRESHOLD
      );
      const baseRate = input.shippingMethod === "tehran_courier" ? safeIntSetting(shippingCfg.tehranCourierRate, DEFAULT_SHIPPING_RATES.tehran_courier) : input.shippingMethod === "post_express" ? safeIntSetting(shippingCfg.postExpressRate, DEFAULT_SHIPPING_RATES.post_express) : 0;
      const shippingCost = input.shippingMethod === "store_pickup" || subtotal - discountAmount >= freeThreshold ? 0 : baseRate;
      const totalAmount = Math.max(0, subtotal - discountAmount + shippingCost);
      const orderNumber = generateOrderNumber();
      if (!isOnlinePayment) {
        for (const item of preparedItems) {
          const [updatedVariant] = await tx.update(productVariants).set({ stock: sql`${productVariants.stock} - ${item.quantity}` }).where(
            and(
              eq(productVariants.id, item.variantId),
              sql`${productVariants.stock} >= ${item.quantity}`
            )
          ).returning({ id: productVariants.id });
          if (!updatedVariant) {
            throw new OrderDomainError(
              409,
              `\u0645\u0648\u062C\u0648\u062F\u06CC \xAB${item.productTitle}\xBB (${item.colorName}\u060C \u0633\u0627\u06CC\u0632 ${item.size}) \u0647\u0645\u200C\u0627\u06A9\u0646\u0648\u0646 \u0628\u0647 \u0627\u062A\u0645\u0627\u0645 \u0631\u0633\u06CC\u062F.`
            );
          }
          await tx.update(products).set({ salesCount: sql`${products.salesCount} + ${item.quantity}` }).where(eq(products.id, item.productId));
        }
        if (appliedCoupon) {
          const [updatedCoupon] = await tx.update(coupons).set({ usedCount: sql`${coupons.usedCount} + 1` }).where(
            and(
              eq(coupons.code, appliedCoupon),
              eq(coupons.isActive, true),
              or(isNull(coupons.usageLimit), lt(coupons.usedCount, coupons.usageLimit))
            )
          ).returning({ code: coupons.code });
          if (!updatedCoupon) {
            throw new OrderDomainError(409, "\u0638\u0631\u0641\u06CC\u062A \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u0627\u0632 \u0627\u06CC\u0646 \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u062A\u06A9\u0645\u06CC\u0644 \u0634\u062F\u0647 \u0627\u0633\u062A.");
          }
        }
      }
      const [order] = await tx.insert(orders).values({
        orderNumber,
        userId,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail ?? null,
        shippingMethod: input.shippingMethod,
        shippingAddress: input.shippingMethod === "store_pickup" ? null : input.shippingAddress,
        paymentMethod: input.paymentMethod,
        paymentStatus: "pending",
        status: isOnlinePayment ? "pending_payment" : "preparing",
        subtotal,
        discountAmount,
        shippingCost,
        totalAmount,
        couponCode: appliedCoupon,
        trackingCode: isOnlinePayment ? null : generateTrackingCode(),
        stockDeducted: !isOnlinePayment,
        notes: input.notes ?? null
      }).returning();
      const insertedItems = await tx.insert(orderItems).values(
        preparedItems.map((item) => ({
          orderId: order.id,
          productId: item.productId,
          variantId: item.variantId,
          productTitle: item.productTitle,
          colorName: item.colorName,
          size: item.size,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          imageUrl: item.imageUrl
        }))
      ).returning();
      return { ...order, items: insertedItems };
    });
    return { ok: true, order: result };
  } catch (error) {
    if (error instanceof OrderDomainError) {
      return { ok: false, status: error.status, error: error.message };
    }
    wrapDbError("createOrderForUser", error);
  }
}
async function processSimulatedPayment(userId, orderNumber, action) {
  try {
    const result = await db.transaction(async (tx) => {
      const [order] = await tx.select().from(orders).where(and(eq(orders.orderNumber, orderNumber), eq(orders.userId, userId))).limit(1).for("update");
      if (!order) {
        throw new OrderDomainError(404, "\u0633\u0641\u0627\u0631\u0634 \u0645\u0648\u0631\u062F \u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.");
      }
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
      if (order.paymentMethod !== "zarinpal") {
        throw new OrderDomainError(400, "\u0627\u06CC\u0646 \u0633\u0641\u0627\u0631\u0634 \u0645\u0631\u0628\u0648\u0637 \u0628\u0647 \u062F\u0631\u06AF\u0627\u0647 \u067E\u0631\u062F\u0627\u062E\u062A \u0622\u0646\u0644\u0627\u06CC\u0646 \u0646\u06CC\u0633\u062A.");
      }
      if (order.paymentStatus === "paid") {
        return { ...order, items };
      }
      if (order.status !== "pending_payment" || order.paymentStatus !== "pending") {
        throw new OrderDomainError(409, "\u0627\u06CC\u0646 \u0633\u0641\u0627\u0631\u0634 \u0642\u0628\u0644\u0627\u064B \u062A\u0639\u06CC\u06CC\u0646 \u062A\u06A9\u0644\u06CC\u0641 \u06CC\u0627 \u0644\u063A\u0648 \u0634\u062F\u0647 \u0627\u0633\u062A.");
      }
      if (action === "cancel") {
        const [updated2] = await tx.update(orders).set({ paymentStatus: "failed", status: "cancelled" }).where(
          and(
            eq(orders.id, order.id),
            eq(orders.paymentStatus, "pending"),
            eq(orders.status, "pending_payment")
          )
        ).returning();
        if (!updated2) {
          throw new OrderDomainError(409, "\u0648\u0636\u0639\u06CC\u062A \u0633\u0641\u0627\u0631\u0634 \u062A\u063A\u06CC\u06CC\u0631 \u06A9\u0631\u062F\u0647 \u0627\u0633\u062A\u061B \u0644\u0637\u0641\u0627\u064B \u0635\u0641\u062D\u0647 \u0631\u0627 \u062A\u0627\u0632\u0647\u200C\u0633\u0627\u0632\u06CC \u06A9\u0646\u06CC\u062F.");
        }
        return { ...updated2, items };
      }
      const sortedItems = [...items].sort((a, b) => a.variantId - b.variantId);
      for (const item of sortedItems) {
        const [updatedVariant] = await tx.update(productVariants).set({ stock: sql`${productVariants.stock} - ${item.quantity}` }).where(
          and(
            eq(productVariants.id, item.variantId),
            sql`${productVariants.stock} >= ${item.quantity}`
          )
        ).returning({ id: productVariants.id });
        if (!updatedVariant) {
          throw new OrderDomainError(
            409,
            `\u0645\u062A\u0623\u0633\u0641\u0627\u0646\u0647 \u0645\u0648\u062C\u0648\u062F\u06CC \xAB${item.productTitle}\xBB (${item.colorName}\u060C \u0633\u0627\u06CC\u0632 ${item.size}) \u06A9\u0627\u0641\u06CC \u0646\u06CC\u0633\u062A.`
          );
        }
        await tx.update(products).set({ salesCount: sql`${products.salesCount} + ${item.quantity}` }).where(eq(products.id, item.productId));
      }
      if (order.couponCode) {
        const [couponRow] = await tx.select().from(coupons).where(eq(coupons.code, order.couponCode)).limit(1).for("update");
        if (!couponRow || !couponRow.isActive) {
          throw new OrderDomainError(409, "\u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u0627\u06CC\u0646 \u0633\u0641\u0627\u0631\u0634 \u062F\u06CC\u06AF\u0631 \u0641\u0639\u0627\u0644 \u0646\u06CC\u0633\u062A.");
        }
        if (couponRow.perUserLimit !== null) {
          const [otherUses] = await tx.select({ cnt: sql`count(*)` }).from(orders).where(
            and(
              eq(orders.userId, userId),
              eq(orders.couponCode, couponRow.code),
              ne(orders.id, order.id),
              ne(orders.status, "cancelled"),
              ne(orders.paymentStatus, "failed")
            )
          );
          if (Number(otherUses?.cnt ?? 0) >= couponRow.perUserLimit) {
            throw new OrderDomainError(409, "\u0633\u0642\u0641 \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u0645\u062C\u0627\u0632 \u0634\u0645\u0627 \u0627\u0632 \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u0627\u06CC\u0646 \u0633\u0641\u0627\u0631\u0634 \u062A\u06A9\u0645\u06CC\u0644 \u0634\u062F\u0647 \u0627\u0633\u062A.");
          }
        }
        const [updatedCoupon] = await tx.update(coupons).set({ usedCount: sql`${coupons.usedCount} + 1` }).where(
          and(
            eq(coupons.code, order.couponCode),
            eq(coupons.isActive, true),
            or(isNull(coupons.usageLimit), lt(coupons.usedCount, coupons.usageLimit))
          )
        ).returning({ code: coupons.code });
        if (!updatedCoupon) {
          throw new OrderDomainError(409, "\u0638\u0631\u0641\u06CC\u062A \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u0627\u06CC\u0646 \u0633\u0641\u0627\u0631\u0634 \u0628\u0647 \u067E\u0627\u06CC\u0627\u0646 \u0631\u0633\u06CC\u062F\u0647 \u0627\u0633\u062A.");
        }
      }
      const [updated] = await tx.update(orders).set({
        paymentStatus: "paid",
        status: "preparing",
        stockDeducted: true,
        paymentRefId: generatePaymentRef(),
        trackingCode: generateTrackingCode(),
        version: order.version + 1
      }).where(
        and(
          eq(orders.id, order.id),
          eq(orders.paymentStatus, "pending"),
          eq(orders.status, "pending_payment")
        )
      ).returning();
      if (!updated) {
        throw new OrderDomainError(409, "\u062A\u0631\u0627\u06A9\u0646\u0634 \u0647\u0645\u200C\u0632\u0645\u0627\u0646 \u0642\u0628\u0644\u0627\u064B \u067E\u0631\u062F\u0627\u0632\u0634 \u0634\u062F\u0647 \u0627\u0633\u062A.");
      }
      return { ...updated, items };
    });
    return { ok: true, order: result };
  } catch (error) {
    if (error instanceof OrderDomainError) {
      return { ok: false, status: error.status, error: error.message };
    }
    wrapDbError("processSimulatedPayment", error);
  }
}
async function listUserOrders(userId) {
  try {
    const userOrders = await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
    if (!userOrders.length) return [];
    const orderIds = userOrders.map((o) => o.id);
    const items = await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds));
    const itemsByOrder = /* @__PURE__ */ new Map();
    for (const item of items) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }
    return userOrders.map((o) => ({
      ...o,
      items: itemsByOrder.get(o.id) ?? []
    }));
  } catch (error) {
    wrapDbError("listUserOrders", error);
  }
}
async function getUserOrderByNumber(userId, orderNumber) {
  try {
    const [order] = await db.select().from(orders).where(and(eq(orders.userId, userId), eq(orders.orderNumber, orderNumber))).limit(1);
    if (!order) return null;
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
    return { ...order, items };
  } catch (error) {
    wrapDbError("getUserOrderByNumber", error);
  }
}
async function listUserTickets(userId) {
  try {
    return await db.select().from(supportTickets).where(eq(supportTickets.userId, userId)).orderBy(desc(supportTickets.createdAt));
  } catch (error) {
    wrapDbError("listUserTickets", error);
  }
}
async function createStockNotification(data) {
  try {
    const [productExists] = await db.select({ id: products.id }).from(products).where(and(eq(products.id, data.productId), eq(products.isArchived, false))).limit(1);
    if (!productExists) {
      return { ok: false, status: 404, error: "\u0645\u062D\u0635\u0648\u0644 \u0645\u0648\u0631\u062F \u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." };
    }
    if (data.variantId) {
      const [variantExists] = await db.select({ id: productVariants.id }).from(productVariants).where(
        and(eq(productVariants.id, data.variantId), eq(productVariants.productId, data.productId))
      ).limit(1);
      if (!variantExists) {
        return { ok: false, status: 404, error: "\u062A\u0646\u0648\u0639 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." };
      }
    }
    const [created] = await db.insert(stockNotifications).values({
      productId: data.productId,
      variantId: data.variantId ?? null,
      contact: data.contact.trim(),
      size: data.size ?? null,
      colorName: data.colorName ?? null
    }).returning();
    return { ok: true, notification: created };
  } catch (error) {
    wrapDbError("createStockNotification", error);
  }
}
async function createUserTicket(userId, data) {
  try {
    let verifiedOrderNumber = null;
    if (data.orderNumber && data.orderNumber.trim()) {
      const normalized = data.orderNumber.trim();
      const [owned] = await db.select({ orderNumber: orders.orderNumber }).from(orders).where(and(eq(orders.userId, userId), eq(orders.orderNumber, normalized))).limit(1);
      if (!owned) {
        return {
          ok: false,
          status: 400,
          error: "\u0634\u0645\u0627\u0631\u0647 \u0633\u0641\u0627\u0631\u0634 \u0648\u0627\u0631\u062F\u0634\u062F\u0647 \u062F\u0631 \u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0634\u0645\u0627 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F."
        };
      }
      verifiedOrderNumber = owned.orderNumber;
    }
    const [created] = await db.insert(supportTickets).values({
      userId,
      orderNumber: verifiedOrderNumber,
      ticketType: data.ticketType,
      requestedSize: data.requestedSize ?? null,
      subject: data.subject,
      message: data.message,
      status: "open"
    }).returning();
    return { ok: true, ticket: created };
  } catch (error) {
    wrapDbError("createUserTicket", error);
  }
}

// src/db/adminQueries.ts
init_db();
import { and as and2, desc as desc2, eq as eq2, inArray as inArray2, sql as sql2 } from "drizzle-orm";
init_schema();

// firebase-applet-config.json
var firebase_applet_config_default = {
  projectId: "useful-signer-jskhn",
  appId: "1:1041198358215:web:896649519c6fdbf43468e2",
  apiKey: "AIzaSyDHnpLtcd3mtp0KGB_kMisC6hgmMUp0L7Y",
  authDomain: "useful-signer-jskhn.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-sandminimals-9fc5a8bf-e273-4740-aabf-2444990f85c3",
  storageBucket: "useful-signer-jskhn.firebasestorage.app",
  messagingSenderId: "1041198358215",
  measurementId: "",
  oAuthClientId: "1041198358215-trvo14j4h25a40mb465di808pcknqr8c.apps.googleusercontent.com",
  recaptchaSiteKey: ""
};

// src/lib/firebase-admin.ts
var cachedAuthPromise = null;
async function getAdminAuth() {
  if (!cachedAuthPromise) {
    cachedAuthPromise = (async () => {
      const [{ initializeApp, getApps, getApp, cert }, { getAuth }] = await Promise.all([
        import("firebase-admin/app"),
        import("firebase-admin/auth")
      ]);
      const adminApp = getApps().length ? getApp() : (() => {
        const serviceAccountJson = process.env["FIREBASE_SERVICE_ACCOUNT_KEY"]?.trim();
        if (serviceAccountJson) {
          const parsed = JSON.parse(serviceAccountJson);
          return initializeApp({ credential: cert(parsed) });
        }
        const projectId = process.env["FIREBASE_PROJECT_ID"]?.trim() || process.env["VITE_FIREBASE_PROJECT_ID"]?.trim() || firebase_applet_config_default.projectId;
        return initializeApp(projectId ? { projectId } : void 0);
      })();
      return getAuth(adminApp);
    })();
  }
  return cachedAuthPromise;
}
var adminAuth = {
  verifyIdToken: async (...args) => {
    const auth = await getAdminAuth();
    return auth.verifyIdToken(...args);
  }
};

// src/middleware/auth.ts
var requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "\u0628\u0631\u0627\u06CC \u0627\u0646\u062C\u0627\u0645 \u0627\u06CC\u0646 \u0639\u0645\u0644\u06CC\u0627\u062A \u0644\u0637\u0641\u0627\u064B \u0648\u0627\u0631\u062F \u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC \u062E\u0648\u062F \u0634\u0648\u06CC\u062F." });
    return;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: "\u0646\u0634\u0633\u062A \u06A9\u0627\u0631\u0628\u0631\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
    return;
  }
  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
    return;
  } catch (error) {
    console.error("Error verifying Firebase ID token:", error);
    res.status(401).json({ error: "\u0627\u0639\u062A\u0628\u0627\u0631 \u0646\u0634\u0633\u062A \u06A9\u0627\u0631\u0628\u0631\u06CC \u0628\u0647 \u067E\u0627\u06CC\u0627\u0646 \u0631\u0633\u06CC\u062F\u0647 \u0627\u0633\u062A. \u062F\u0648\u0628\u0627\u0631\u0647 \u0648\u0627\u0631\u062F \u0634\u0648\u06CC\u062F." });
    return;
  }
};

// src/middleware/rbac.ts
var ADMIN_ROLES = [
  "owner",
  "sales_manager",
  "warehouse",
  "support"
];
var ROLE_PERMISSIONS = {
  customer: /* @__PURE__ */ new Set(),
  owner: /* @__PURE__ */ new Set([
    "overview:read",
    "products:read",
    "products:write",
    "orders:read",
    "orders:write",
    "orders:fulfill",
    "orders:cancel",
    "rma:read",
    "rma:write",
    "customers:read",
    "customers:write",
    "promotions:read",
    "promotions:write",
    "cms:read",
    "cms:write",
    "reports:read",
    "audit:read",
    "roles:manage",
    "settings:write"
  ]),
  sales_manager: /* @__PURE__ */ new Set([
    "overview:read",
    "products:read",
    "products:write",
    "orders:read",
    "orders:write",
    "orders:cancel",
    "rma:read",
    "rma:write",
    "customers:read",
    "customers:write",
    "promotions:read",
    "promotions:write",
    "cms:read",
    "cms:write",
    "reports:read"
  ]),
  warehouse: /* @__PURE__ */ new Set([
    "overview:read",
    "products:read",
    "orders:read",
    "orders:fulfill",
    "rma:read"
  ]),
  support: /* @__PURE__ */ new Set([
    "overview:read",
    "orders:read",
    "rma:read",
    "rma:write",
    "customers:read",
    "customers:write",
    "cms:read",
    "cms:write"
  ])
};
function isStaffRole(role) {
  return ADMIN_ROLES.includes(role);
}
function hasPermission(role, perm) {
  const safeRole = isStaffRole(role) ? role : "customer";
  return ROLE_PERMISSIONS[safeRole].has(perm);
}
function maskPhone(phone, canSeeFull) {
  if (!phone) return "\u2014";
  if (canSeeFull) return phone;
  if (phone.length < 7) return "***";
  return `${phone.slice(0, 4)}***${phone.slice(-3)}`;
}
function maskEmail(email, canSeeFull) {
  if (!email) return "\u2014";
  if (canSeeFull) return email;
  const [local, domain] = email.split("@");
  if (!domain || !local) return "***";
  return `${local.slice(0, 2)}***@${domain}`;
}
async function requireAdmin(req, res, next) {
  await requireAuth(req, res, async () => {
    try {
      const uid = req.user.uid;
      const email = req.user.email ?? "";
      const name = typeof req.user.name === "string" ? req.user.name : null;
      const user = await getOrCreateUser(uid, email, name);
      const ownerEmail = (process.env["ADMIN_OWNER_EMAIL"] || "hrn.master22@gmail.com").trim().toLowerCase();
      let effectiveRole = user.role;
      if (effectiveRole !== "owner" && email && email.toLowerCase() === ownerEmail && req.user?.email_verified === true) {
        const { db: db2 } = await Promise.resolve().then(() => (init_db(), db_exports));
        const { users: users2 } = await Promise.resolve().then(() => (init_schema(), schema_exports));
        const { eq: eq4 } = await import("drizzle-orm");
        await db2.update(users2).set({ role: "owner" }).where(eq4(users2.id, user.id));
        effectiveRole = "owner";
      }
      if (!isStaffRole(effectiveRole)) {
        res.status(403).json({
          error: "\u0634\u0645\u0627 \u062F\u0633\u062A\u0631\u0633\u06CC \u0648\u0631\u0648\u062F \u0628\u0647 \u067E\u0646\u0644 \u0645\u062F\u06CC\u0631\u06CC\u062A \u0631\u0627 \u0646\u062F\u0627\u0631\u06CC\u062F."
        });
        return;
      }
      req.adminUser = {
        id: user.id,
        uid: user.uid,
        email: user.email,
        fullName: user.fullName,
        role: effectiveRole,
        permissions: Array.from(ROLE_PERMISSIONS[effectiveRole])
      };
      next();
    } catch (error) {
      console.error("Admin auth guard error:", error);
      res.status(500).json({ error: "\u062E\u0637\u0627 \u062F\u0631 \u0628\u0631\u0631\u0633\u06CC \u0633\u0637\u062D \u062F\u0633\u062A\u0631\u0633\u06CC." });
    }
  });
}
function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.adminUser) {
      res.status(401).json({ error: "\u0627\u062D\u0631\u0627\u0632 \u0647\u0648\u06CC\u062A \u0645\u062F\u06CC\u0631\u06CC\u062A \u0627\u0646\u062C\u0627\u0645 \u0646\u0634\u062F\u0647 \u0627\u0633\u062A." });
      return;
    }
    if (!ROLE_PERMISSIONS[req.adminUser.role].has(permission)) {
      res.status(403).json({ error: "\u0646\u0642\u0634 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0634\u0645\u0627 \u0645\u062C\u0627\u0632 \u0628\u0647 \u0627\u0646\u062C\u0627\u0645 \u0627\u06CC\u0646 \u0639\u0645\u0644\u06CC\u0627\u062A \u0646\u06CC\u0633\u062A." });
      return;
    }
    next();
  };
}

// src/db/adminQueries.ts
function isPgUniqueViolation(error) {
  if (!error || typeof error !== "object") return false;
  const record = error;
  if (record.code === "23505") return true;
  if (record.cause && typeof record.cause === "object" && record.cause.code === "23505") {
    return true;
  }
  return false;
}
function wrapAdminError(context, error) {
  console.error(`Admin DB error [${context}]:`, error);
  throw new Error("\u062E\u0637\u0627 \u062F\u0631 \u0627\u062C\u0631\u0627\u06CC \u0639\u0645\u0644\u06CC\u0627\u062A \u067E\u0627\u06CC\u06AF\u0627\u0647 \u062F\u0627\u062F\u0647. \u0644\u0637\u0641\u0627\u064B \u062F\u0648\u0628\u0627\u0631\u0647 \u062A\u0644\u0627\u0634 \u06A9\u0646\u06CC\u062F.", { cause: error });
}
var AdminDomainError = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
async function writeAuditLog(params) {
  try {
    await db.insert(auditLogs).values({
      actorUserId: params.actor.id,
      actorEmail: params.actor.email,
      actorRole: params.actor.role,
      action: params.action,
      entityType: params.entityType,
      entityId: String(params.entityId),
      summary: params.summary,
      diff: params.diff ?? null
    });
  } catch (err) {
    console.error("Audit log insert failed:", err);
  }
}
async function listAuditLogs(filters) {
  try {
    const limit = Math.min(Math.max(filters.limit ?? 80, 1), 250);
    const rows = await db.select().from(auditLogs).orderBy(desc2(auditLogs.createdAt)).limit(limit);
    return rows.filter((r) => {
      if (filters.entityType && filters.entityType !== "all" && r.entityType !== filters.entityType) {
        return false;
      }
      if (filters.actorEmail && !r.actorEmail.toLowerCase().includes(filters.actorEmail.trim().toLowerCase())) {
        return false;
      }
      return true;
    });
  } catch (err) {
    wrapAdminError("listAuditLogs", err);
  }
}
async function getAdminOverview(rangeDays = 30) {
  try {
    const safeDays = [7, 14, 30, 90].includes(rangeDays) ? rangeDays : 30;
    const [allOrders, allOrderItems, allProducts, allVariants, allCategories, openTickets, notifyCountRows] = await Promise.all([
      db.select().from(orders).orderBy(desc2(orders.createdAt)),
      db.select().from(orderItems),
      db.select().from(products),
      db.select().from(productVariants),
      db.select().from(categories),
      db.select({ id: supportTickets.id }).from(supportTickets).where(inArray2(supportTickets.status, ["open", "reviewing"])),
      db.select({ id: stockNotifications.id }).from(stockNotifications).where(eq2(stockNotifications.isNotified, false))
    ]);
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1e3;
    const startToday = /* @__PURE__ */ new Date();
    startToday.setHours(0, 0, 0, 0);
    const todayMs = startToday.getTime();
    const weekMs = now - 7 * dayMs;
    const monthMs = now - 30 * dayMs;
    const rangeStart = now - safeDays * dayMs;
    const prevRangeStart = rangeStart - safeDays * dayMs;
    const revenueEligible = (o) => o.status !== "cancelled" && o.status !== "returned" && (o.paymentStatus === "paid" || o.paymentMethod !== "zarinpal");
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
      if (["pending_payment", "confirmed", "preparing"].includes(o.status)) {
        pendingOrdersCount += 1;
      }
      if (o.status === "completed" || o.status === "shipped") {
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
    const completionRate = allOrders.length > 0 ? Math.round(completedOrders / allOrders.length * 100) : 0;
    const growthPct = prevRangeSales > 0 ? Math.round((currentRangeSales - prevRangeSales) / prevRangeSales * 100) : currentRangeSales > 0 ? 100 : 0;
    const trendBuckets = /* @__PURE__ */ new Map();
    const stepDays = safeDays > 30 ? 7 : 1;
    const bucketCount = Math.ceil(safeDays / stepDays);
    for (let i = bucketCount - 1; i >= 0; i--) {
      const d = new Date(now - i * stepDays * dayMs);
      const key = d.toISOString().slice(0, 10);
      const label = new Intl.DateTimeFormat("fa-IR", { month: "short", day: "numeric" }).format(d);
      trendBuckets.set(key, { label, sales: 0, orders: 0 });
    }
    const keysOrdered = Array.from(trendBuckets.keys());
    for (const o of allOrders) {
      if (!revenueEligible(o)) continue;
      const dKey = new Date(o.createdAt).toISOString().slice(0, 10);
      if (trendBuckets.has(dKey)) {
        const b = trendBuckets.get(dKey);
        b.sales += o.totalAmount;
        b.orders += 1;
      } else if (safeDays > 30 && keysOrdered.length > 0) {
        const ts = new Date(o.createdAt).getTime();
        if (ts >= rangeStart) {
          const idx = Math.min(
            keysOrdered.length - 1,
            Math.max(0, Math.floor((ts - rangeStart) / (stepDays * dayMs)))
          );
          const b = trendBuckets.get(keysOrdered[idx]);
          b.sales += o.totalAmount;
          b.orders += 1;
        }
      }
    }
    const catMap = new Map(allCategories.map((c) => [c.id, c]));
    const prodMap = new Map(allProducts.map((p) => [p.id, p]));
    const validOrderIds = new Set(allOrders.filter(revenueEligible).map((o) => o.id));
    const catSalesMap = /* @__PURE__ */ new Map();
    for (const c of allCategories) {
      catSalesMap.set(c.slug, { name: c.nameFa, sales: 0, units: 0 });
    }
    for (const item of allOrderItems) {
      if (!validOrderIds.has(item.orderId)) continue;
      const prod = prodMap.get(item.productId);
      const cat = prod ? catMap.get(prod.categoryId) : void 0;
      if (cat) {
        const entry = catSalesMap.get(cat.slug) ?? { name: cat.nameFa, sales: 0, units: 0 };
        entry.sales += item.unitPrice * item.quantity;
        entry.units += item.quantity;
        catSalesMap.set(cat.slug, entry);
      }
    }
    const lowStock = allVariants.filter((v) => v.stock <= 3).map((v) => {
      const p = prodMap.get(v.productId);
      return {
        variantId: v.id,
        productId: v.productId,
        productTitle: p?.titleFa ?? "\u2014",
        slug: p?.slug ?? "",
        colorName: v.colorName,
        size: v.size,
        sku: v.sku,
        stock: v.stock,
        imageUrl: v.imageUrl,
        isArchived: p?.isArchived ?? false
      };
    }).filter((v) => !v.isArchived).sort((a, b) => a.stock - b.stock).slice(0, 12);
    const urgentOrders = allOrders.filter((o) => ["confirmed", "preparing", "pending_payment"].includes(o.status)).slice(0, 8).map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      shippingMethod: o.shippingMethod,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      status: o.status,
      totalAmount: o.totalAmount,
      createdAt: o.createdAt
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
        lowStockCount: allVariants.filter((v) => v.stock <= 3 && !prodMap.get(v.productId)?.isArchived).length,
        openRmaCount: openTickets.length,
        pendingBackInStockCount: notifyCountRows.length
      },
      salesTrend: Array.from(trendBuckets.values()),
      categoryBreakdown: Array.from(catSalesMap.values()),
      urgentOrders,
      lowStock
    };
  } catch (err) {
    wrapAdminError("getAdminOverview", err);
  }
}
async function listAdminProducts(includeArchived = true) {
  try {
    const [allCategories, allProducts, allVariants] = await Promise.all([
      db.select().from(categories).orderBy(categories.sortOrder, categories.id),
      db.select().from(products).orderBy(desc2(products.createdAt)),
      db.select().from(productVariants).orderBy(productVariants.id)
    ]);
    const catMap = new Map(allCategories.map((c) => [c.id, c]));
    const variantsByProd = /* @__PURE__ */ new Map();
    for (const v of allVariants) {
      const list = variantsByProd.get(v.productId) ?? [];
      list.push(v);
      variantsByProd.set(v.productId, list);
    }
    return allProducts.filter((p) => includeArchived || !p.isArchived).map((p) => {
      const cat = catMap.get(p.categoryId);
      const variants = variantsByProd.get(p.id) ?? [];
      const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
      return {
        ...p,
        categorySlug: cat?.slug ?? "",
        categoryNameFa: cat?.nameFa ?? "",
        variants,
        totalStock
      };
    });
  } catch (err) {
    wrapAdminError("listAdminProducts", err);
  }
}
async function createAdminProduct(data, actor) {
  try {
    const created = await db.transaction(async (tx) => {
      const [prod] = await tx.insert(products).values({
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
        isArchived: Boolean(data.isArchived)
      }).returning();
      const insertedVariants = data.variants.length ? await tx.insert(productVariants).values(
        data.variants.map((v) => ({
          productId: prod.id,
          colorName: v.colorName,
          colorHex: v.colorHex,
          size: v.size,
          sku: v.sku.trim().toUpperCase(),
          barcode: v.barcode ?? null,
          priceOverride: v.priceOverride ?? null,
          stock: Math.max(0, v.stock),
          imageUrl: v.imageUrl || data.images[0] || ""
        }))
      ).returning() : [];
      return { ...prod, variants: insertedVariants };
    });
    await writeAuditLog({
      actor,
      action: "product.create",
      entityType: "product",
      entityId: created.id,
      summary: `\u0627\u06CC\u062C\u0627\u062F \u0645\u062D\u0635\u0648\u0644 \u062C\u062F\u06CC\u062F: ${created.titleFa}`,
      diff: { slug: created.slug, price: created.price, variantsCount: created.variants.length }
    });
    return { ok: true, product: created };
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      return {
        ok: false,
        status: 409,
        error: "\u0646\u0627\u0645\u06A9 (slug) \u06CC\u0627 \u06A9\u062F SKU \u0648\u0627\u0631\u062F\u0634\u062F\u0647 \u0642\u0628\u0644\u0627\u064B \u0628\u0631\u0627\u06CC \u0645\u062D\u0635\u0648\u0644 \u062F\u06CC\u06AF\u0631\u06CC \u062B\u0628\u062A \u0634\u062F\u0647 \u0627\u0633\u062A."
      };
    }
    wrapAdminError("createAdminProduct", err);
  }
}
async function updateAdminProduct(productId, data, actor) {
  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx.select().from(products).where(eq2(products.id, productId)).limit(1);
      if (!existing) {
        throw new AdminDomainError(404, "\u0645\u062D\u0635\u0648\u0644 \u0645\u0648\u0631\u062F \u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.");
      }
      const [updated] = await tx.update(products).set({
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
        isArchived: Boolean(data.isArchived)
      }).where(eq2(products.id, productId)).returning();
      const existingVariants = await tx.select().from(productVariants).where(eq2(productVariants.productId, productId));
      const existingById = new Map(existingVariants.map((v) => [v.id, v]));
      const keepIds = /* @__PURE__ */ new Set();
      for (const v of data.variants) {
        if (v.id && existingById.has(v.id)) {
          keepIds.add(v.id);
          await tx.update(productVariants).set({
            colorName: v.colorName,
            colorHex: v.colorHex,
            size: v.size,
            sku: v.sku.trim().toUpperCase(),
            barcode: v.barcode ?? null,
            priceOverride: v.priceOverride ?? null,
            stock: Math.max(0, v.stock),
            imageUrl: v.imageUrl || data.images[0] || ""
          }).where(and2(eq2(productVariants.id, v.id), eq2(productVariants.productId, productId)));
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
            imageUrl: v.imageUrl || data.images[0] || ""
          });
        }
      }
      const toRemove = existingVariants.filter((v) => !keepIds.has(v.id)).map((v) => v.id);
      if (toRemove.length > 0) {
        const usedInOrders = await tx.select({ variantId: orderItems.variantId }).from(orderItems).where(inArray2(orderItems.variantId, toRemove));
        const usedSet = new Set(usedInOrders.map((u) => u.variantId));
        const deletable = toRemove.filter((id) => !usedSet.has(id));
        if (deletable.length > 0) {
          await tx.delete(productVariants).where(inArray2(productVariants.id, deletable));
        }
      }
      const finalVariants = await tx.select().from(productVariants).where(eq2(productVariants.productId, productId)).orderBy(productVariants.id);
      return { previous: existing, updated: { ...updated, variants: finalVariants } };
    });
    await writeAuditLog({
      actor,
      action: "product.update",
      entityType: "product",
      entityId: productId,
      summary: `\u0648\u06CC\u0631\u0627\u06CC\u0634 \u0645\u062D\u0635\u0648\u0644: ${result.updated.titleFa}`,
      diff: {
        priceBefore: result.previous.price,
        priceAfter: result.updated.price,
        archived: result.updated.isArchived
      }
    });
    return { ok: true, product: result.updated };
  } catch (err) {
    if (err instanceof AdminDomainError) {
      return { ok: false, status: err.status, error: err.message };
    }
    if (isPgUniqueViolation(err)) {
      return {
        ok: false,
        status: 409,
        error: "\u0646\u0627\u0645\u06A9 (slug) \u06CC\u0627 \u06A9\u062F SKU \u0648\u0627\u0631\u062F\u0634\u062F\u0647 \u0642\u0628\u0644\u0627\u064B \u0628\u0631\u0627\u06CC \u0645\u062D\u0635\u0648\u0644 \u062F\u06CC\u06AF\u0631\u06CC \u062B\u0628\u062A \u0634\u062F\u0647 \u0627\u0633\u062A."
      };
    }
    wrapAdminError("updateAdminProduct", err);
  }
}
async function duplicateAdminProduct(productId, actor) {
  try {
    const [source] = await db.select().from(products).where(eq2(products.id, productId)).limit(1);
    if (!source) return { ok: false, status: 404, error: "\u0645\u062D\u0635\u0648\u0644 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." };
    const sourceVariants = await db.select().from(productVariants).where(eq2(productVariants.productId, productId));
    const stamp = Date.now().toString(36).slice(-5);
    const cloned = await createAdminProduct(
      {
        slug: `${source.slug}-copy-${stamp}`,
        categoryId: source.categoryId,
        titleFa: `${source.titleFa} (\u06A9\u067E\u06CC)`,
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
          imageUrl: v.imageUrl
        }))
      },
      actor
    );
    if (!cloned.ok) {
      return cloned;
    }
    return { ok: true, product: cloned.product };
  } catch (err) {
    wrapAdminError("duplicateAdminProduct", err);
  }
}
async function toggleArchiveProduct(productId, isArchived, actor) {
  try {
    const [updated] = await db.update(products).set({ isArchived }).where(eq2(products.id, productId)).returning();
    if (!updated) return { ok: false, status: 404, error: "\u0645\u062D\u0635\u0648\u0644 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." };
    await writeAuditLog({
      actor,
      action: isArchived ? "product.archive" : "product.restore",
      entityType: "product",
      entityId: productId,
      summary: `${isArchived ? "\u0628\u0627\u06CC\u06AF\u0627\u0646\u06CC" : "\u0628\u0627\u0632\u06CC\u0627\u0628\u06CC"} \u0645\u062D\u0635\u0648\u0644: ${updated.titleFa}`
    });
    return { ok: true, product: updated };
  } catch (err) {
    wrapAdminError("toggleArchiveProduct", err);
  }
}
async function bulkUpdateProducts(input, actor) {
  try {
    const ids = Array.from(new Set(input.productIds)).filter((id) => Number.isInteger(id) && id > 0);
    if (ids.length === 0) {
      return { ok: false, status: 400, error: "\u0647\u06CC\u0686 \u0645\u062D\u0635\u0648\u0644\u06CC \u0627\u0646\u062A\u062E\u0627\u0628 \u0646\u0634\u062F\u0647 \u0627\u0633\u062A." };
    }
    await db.transaction(async (tx) => {
      if (input.action === "archive" || input.action === "restore") {
        await tx.update(products).set({ isArchived: input.action === "archive" }).where(inArray2(products.id, ids));
      } else if (input.action === "price_percent") {
        const pct = input.value ?? 0;
        const rows = await tx.select().from(products).where(inArray2(products.id, ids));
        for (const row of rows) {
          const nextPrice = Math.max(1e3, Math.round(row.price * (1 + pct / 100) / 1e3) * 1e3);
          await tx.update(products).set({ price: nextPrice }).where(eq2(products.id, row.id));
        }
      } else if (input.action === "discount_percent") {
        const pct = Math.min(90, Math.max(0, input.value ?? 0));
        const rows = await tx.select().from(products).where(inArray2(products.id, ids));
        for (const row of rows) {
          if (pct === 0) {
            await tx.update(products).set({ compareAtPrice: null }).where(eq2(products.id, row.id));
          } else {
            const base = row.compareAtPrice && row.compareAtPrice > row.price ? row.compareAtPrice : row.price;
            const discounted = Math.max(1e3, Math.round(base * (1 - pct / 100) / 1e3) * 1e3);
            await tx.update(products).set({ compareAtPrice: base, price: discounted }).where(eq2(products.id, row.id));
          }
        }
      } else if (input.action === "stock_delta") {
        const delta = Math.round(input.value ?? 0);
        await tx.update(productVariants).set({ stock: sql2`GREATEST(${productVariants.stock} + ${delta}, 0)` }).where(inArray2(productVariants.productId, ids));
      }
    });
    await writeAuditLog({
      actor,
      action: `product.bulk.${input.action}`,
      entityType: "product",
      entityId: ids.join(","),
      summary: `\u0648\u06CC\u0631\u0627\u06CC\u0634 \u06AF\u0631\u0648\u0647\u06CC ${ids.length} \u0645\u062D\u0635\u0648\u0644 (${input.action})`,
      diff: { action: input.action, value: input.value ?? null, count: ids.length }
    });
    return { ok: true, count: ids.length };
  } catch (err) {
    wrapAdminError("bulkUpdateProducts", err);
  }
}
async function listAdminCategories() {
  try {
    return await db.select().from(categories).orderBy(categories.sortOrder, categories.id);
  } catch (err) {
    wrapAdminError("listAdminCategories", err);
  }
}
async function upsertAdminCategory(data, actor) {
  try {
    if (data.id) {
      const [updated] = await db.update(categories).set({
        slug: data.slug.trim().toLowerCase(),
        nameFa: data.nameFa,
        nameEn: data.nameEn,
        description: data.description ?? null,
        imageUrl: data.imageUrl,
        sortOrder: data.sortOrder,
        seoTitle: data.seoTitle ?? null,
        seoDescription: data.seoDescription ?? null
      }).where(eq2(categories.id, data.id)).returning();
      if (!updated) return { ok: false, status: 404, error: "\u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." };
      await writeAuditLog({
        actor,
        action: "category.update",
        entityType: "category",
        entityId: updated.id,
        summary: `\u0648\u06CC\u0631\u0627\u06CC\u0634 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC: ${updated.nameFa}`
      });
      return { ok: true, category: updated };
    }
    const [created] = await db.insert(categories).values({
      slug: data.slug.trim().toLowerCase(),
      nameFa: data.nameFa,
      nameEn: data.nameEn,
      description: data.description ?? null,
      imageUrl: data.imageUrl,
      sortOrder: data.sortOrder,
      seoTitle: data.seoTitle ?? null,
      seoDescription: data.seoDescription ?? null
    }).returning();
    await writeAuditLog({
      actor,
      action: "category.create",
      entityType: "category",
      entityId: created.id,
      summary: `\u0627\u06CC\u062C\u0627\u062F \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC: ${created.nameFa}`
    });
    return { ok: true, category: created };
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      return {
        ok: false,
        status: 409,
        error: "\u0627\u06CC\u0646 \u0646\u0627\u0645\u06A9 (slug) \u0642\u0628\u0644\u0627\u064B \u0628\u0631\u0627\u06CC \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u062F\u06CC\u06AF\u0631\u06CC \u062B\u0628\u062A \u0634\u062F\u0647 \u0627\u0633\u062A."
      };
    }
    wrapAdminError("upsertAdminCategory", err);
  }
}
async function listStockNotifications() {
  try {
    const rows = await db.select({
      id: stockNotifications.id,
      productId: stockNotifications.productId,
      variantId: stockNotifications.variantId,
      contact: stockNotifications.contact,
      size: stockNotifications.size,
      colorName: stockNotifications.colorName,
      isNotified: stockNotifications.isNotified,
      createdAt: stockNotifications.createdAt,
      productTitleFa: products.titleFa,
      productSlug: products.slug
    }).from(stockNotifications).innerJoin(products, eq2(stockNotifications.productId, products.id)).orderBy(desc2(stockNotifications.createdAt)).limit(200);
    return rows;
  } catch (err) {
    wrapAdminError("listStockNotifications", err);
  }
}
async function markStockNotificationSent(id, isNotified, actor) {
  try {
    const [updated] = await db.update(stockNotifications).set({ isNotified }).where(eq2(stockNotifications.id, id)).returning();
    if (!updated) return { ok: false, status: 404, error: "\u0631\u06A9\u0648\u0631\u062F \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." };
    await writeAuditLog({
      actor,
      action: "stock_notification.update",
      entityType: "stock_notification",
      entityId: id,
      summary: `\u062A\u063A\u06CC\u06CC\u0631 \u0648\u0636\u0639\u06CC\u062A \u0627\u0637\u0644\u0627\u0639\u200C\u0631\u0633\u0627\u0646\u06CC \u0645\u0648\u062C\u0648\u062F\u06CC #${id} \u0628\u0647 ${isNotified ? "\u0627\u0637\u0644\u0627\u0639\u200C\u0631\u0633\u0627\u0646\u06CC\u200C\u0634\u062F\u0647" : "\u062F\u0631 \u0627\u0646\u062A\u0638\u0627\u0631"}`
    });
    return { ok: true, notification: updated };
  } catch (err) {
    wrapAdminError("markStockNotificationSent", err);
  }
}
async function listAdminOrders(filters) {
  try {
    const [allOrders, allItems] = await Promise.all([
      db.select().from(orders).orderBy(desc2(orders.createdAt)),
      db.select().from(orderItems)
    ]);
    const itemsMap = /* @__PURE__ */ new Map();
    for (const item of allItems) {
      const list = itemsMap.get(item.orderId) ?? [];
      list.push(item);
      itemsMap.set(item.orderId, list);
    }
    const fromMs = filters.dateFrom ? new Date(filters.dateFrom).getTime() : void 0;
    const toMs = filters.dateTo ? new Date(filters.dateTo).getTime() + 864e5 : void 0;
    const q = filters.search?.trim().toLowerCase() ?? "";
    return allOrders.filter((o) => {
      if (filters.status && filters.status !== "all" && o.status !== filters.status) return false;
      if (filters.shippingMethod && filters.shippingMethod !== "all" && o.shippingMethod !== filters.shippingMethod) {
        return false;
      }
      const ts = new Date(o.createdAt).getTime();
      if (fromMs && Number.isFinite(fromMs) && ts < fromMs) return false;
      if (toMs && Number.isFinite(toMs) && ts > toMs) return false;
      if (q) {
        const hit = o.orderNumber.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q) || o.customerPhone.toLowerCase().includes(q) || (o.trackingCode ?? "").toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    }).map((o) => ({
      ...o,
      items: itemsMap.get(o.id) ?? []
    }));
  } catch (err) {
    wrapAdminError("listAdminOrders", err);
  }
}
var ACTIVE_STOCK_STATUSES = /* @__PURE__ */ new Set(["confirmed", "preparing", "shipped", "completed"]);
var RELEASE_STOCK_STATUSES = /* @__PURE__ */ new Set(["cancelled", "returned"]);
async function updateAdminOrderAtomic(orderId, input, actor) {
  try {
    const result = await db.transaction(async (tx) => {
      const [order] = await tx.select().from(orders).where(eq2(orders.id, orderId)).limit(1).for("update");
      if (!order) {
        throw new AdminDomainError(404, "\u0633\u0641\u0627\u0631\u0634 \u0645\u0648\u0631\u062F \u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.");
      }
      if (order.version !== input.expectedVersion) {
        throw new AdminDomainError(
          409,
          "\u0627\u06CC\u0646 \u0633\u0641\u0627\u0631\u0634 \u0647\u0645\u200C\u0632\u0645\u0627\u0646 \u062A\u0648\u0633\u0637 \u06A9\u0627\u0631\u0628\u0631 \u062F\u06CC\u06AF\u0631\u06CC \u062A\u063A\u06CC\u06CC\u0631 \u062F\u0627\u062F\u0647 \u0634\u062F\u0647 \u0627\u0633\u062A. \u0644\u0637\u0641\u0627\u064B \u0635\u0641\u062D\u0647 \u0631\u0627 \u062A\u0627\u0632\u0647\u200C\u0633\u0627\u0632\u06CC \u06A9\u0631\u062F\u0647 \u0648 \u062F\u0648\u0628\u0627\u0631\u0647 \u062A\u0644\u0627\u0634 \u06A9\u0646\u06CC\u062F."
        );
      }
      const nextStatus = input.status ?? order.status;
      const nextPaymentStatus = input.paymentStatus ?? order.paymentStatus;
      let nextStockDeducted = order.stockDeducted;
      if (RELEASE_STOCK_STATUSES.has(order.status) && ACTIVE_STOCK_STATUSES.has(nextStatus) && !hasPermission(actor.role, "orders:write")) {
        throw new AdminDomainError(
          403,
          "\u0641\u0642\u0637 \u0645\u062F\u06CC\u0631 \u0641\u0631\u0648\u0634\u06AF\u0627\u0647 \u06CC\u0627 \u0645\u062F\u06CC\u0631 \u0641\u0631\u0648\u0634 \u0645\u062C\u0627\u0632 \u0628\u0647 \u0628\u0627\u0632\u06AF\u0634\u0627\u06CC\u06CC \u0633\u0641\u0627\u0631\u0634 \u0644\u063A\u0648\u0634\u062F\u0647 \u06CC\u0627 \u0645\u0631\u062C\u0648\u0639\u06CC \u0627\u0633\u062A."
        );
      }
      if (order.paymentMethod === "zarinpal" && (nextStatus === "shipped" || nextStatus === "completed") && nextPaymentStatus !== "paid") {
        throw new AdminDomainError(
          400,
          "\u0628\u0631\u0627\u06CC \u0627\u0631\u0633\u0627\u0644 \u06CC\u0627 \u062A\u06A9\u0645\u06CC\u0644 \u0633\u0641\u0627\u0631\u0634 \u0627\u06CC\u0646\u062A\u0631\u0646\u062A\u06CC\u060C \u0648\u0636\u0639\u06CC\u062A \u067E\u0631\u062F\u0627\u062E\u062A \u0628\u0627\u06CC\u062F \xAB\u067E\u0631\u062F\u0627\u062E\u062A\u200C\u0634\u062F\u0647\xBB \u0628\u0627\u0634\u062F."
        );
      }
      const items = await tx.select().from(orderItems).where(eq2(orderItems.orderId, order.id)).orderBy(orderItems.variantId);
      if (!order.stockDeducted && ACTIVE_STOCK_STATUSES.has(nextStatus)) {
        for (const item of items) {
          const [updatedVariant] = await tx.update(productVariants).set({ stock: sql2`${productVariants.stock} - ${item.quantity}` }).where(
            and2(
              eq2(productVariants.id, item.variantId),
              sql2`${productVariants.stock} >= ${item.quantity}`
            )
          ).returning({ id: productVariants.id });
          if (!updatedVariant) {
            throw new AdminDomainError(
              409,
              `\u0645\u0648\u062C\u0648\u062F\u06CC \xAB${item.productTitle}\xBB (${item.colorName}\u060C ${item.size}) \u0628\u0631\u0627\u06CC \u062A\u063A\u06CC\u06CC\u0631 \u0648\u0636\u0639\u06CC\u062A \u06A9\u0627\u0641\u06CC \u0646\u06CC\u0633\u062A.`
            );
          }
          await tx.update(products).set({ salesCount: sql2`${products.salesCount} + ${item.quantity}` }).where(eq2(products.id, item.productId));
        }
        nextStockDeducted = true;
      }
      if (order.stockDeducted && RELEASE_STOCK_STATUSES.has(nextStatus)) {
        for (const item of items) {
          await tx.update(productVariants).set({ stock: sql2`${productVariants.stock} + ${item.quantity}` }).where(eq2(productVariants.id, item.variantId));
          await tx.update(products).set({ salesCount: sql2`GREATEST(${products.salesCount} - ${item.quantity}, 0)` }).where(eq2(products.id, item.productId));
        }
        nextStockDeducted = false;
      }
      const [updated] = await tx.update(orders).set({
        status: nextStatus,
        paymentStatus: nextPaymentStatus,
        trackingCode: input.trackingCode !== void 0 ? input.trackingCode : order.trackingCode,
        internalNote: input.internalNote !== void 0 ? input.internalNote : order.internalNote,
        stockDeducted: nextStockDeducted,
        version: order.version + 1
      }).where(and2(eq2(orders.id, order.id), eq2(orders.version, input.expectedVersion))).returning();
      if (!updated) {
        throw new AdminDomainError(409, "\u062A\u062F\u0627\u062E\u0644 \u0647\u0645\u200C\u0632\u0645\u0627\u0646 \u062F\u0631 \u0648\u06CC\u0631\u0627\u06CC\u0634 \u0633\u0641\u0627\u0631\u0634. \u0644\u0637\u0641\u0627\u064B \u0635\u0641\u062D\u0647 \u0631\u0627 \u062A\u0627\u0632\u0647\u200C\u0633\u0627\u0632\u06CC \u06A9\u0646\u06CC\u062F.");
      }
      return { previous: order, updated: { ...updated, items } };
    });
    await writeAuditLog({
      actor,
      action: "order.update",
      entityType: "order",
      entityId: result.updated.orderNumber,
      summary: `\u0628\u0647\u200C\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u0633\u0641\u0627\u0631\u0634 ${result.updated.orderNumber}: ${result.previous.status} \u2190 ${result.updated.status}`,
      diff: {
        statusFrom: result.previous.status,
        statusTo: result.updated.status,
        paymentFrom: result.previous.paymentStatus,
        paymentTo: result.updated.paymentStatus,
        stockDeductedFrom: result.previous.stockDeducted,
        stockDeductedTo: result.updated.stockDeducted,
        trackingCode: result.updated.trackingCode
      }
    });
    return { ok: true, order: result.updated };
  } catch (err) {
    if (err instanceof AdminDomainError) {
      return { ok: false, status: err.status, error: err.message };
    }
    wrapAdminError("updateAdminOrderAtomic", err);
  }
}
async function listAdminTickets(filters) {
  try {
    const rows = await db.select({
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
      customerPhone: users.phone
    }).from(supportTickets).innerJoin(users, eq2(supportTickets.userId, users.id)).orderBy(desc2(supportTickets.createdAt));
    return rows.filter((r) => {
      if (filters.status && filters.status !== "all" && r.status !== filters.status) return false;
      if (filters.ticketType && filters.ticketType !== "all" && r.ticketType !== filters.ticketType) {
        return false;
      }
      return true;
    });
  } catch (err) {
    wrapAdminError("listAdminTickets", err);
  }
}
async function updateAdminTicket(ticketId, input, actor) {
  try {
    const [updated] = await db.update(supportTickets).set({
      status: input.status,
      adminResponse: input.adminResponse ?? null,
      handledByUserId: actor.id,
      updatedAt: /* @__PURE__ */ new Date()
    }).where(eq2(supportTickets.id, ticketId)).returning();
    if (!updated) return { ok: false, status: 404, error: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." };
    await writeAuditLog({
      actor,
      action: "ticket.update",
      entityType: "ticket",
      entityId: ticketId,
      summary: `\u0628\u0647\u200C\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u062A\u06CC\u06A9\u062A/RMA #${ticketId} \u0628\u0647 \u0648\u0636\u0639\u06CC\u062A ${input.status}`,
      diff: { status: input.status }
    });
    return { ok: true, ticket: updated };
  } catch (err) {
    wrapAdminError("updateAdminTicket", err);
  }
}
async function listAdminCustomers(search) {
  try {
    const [allUsers, allOrders, allAddresses] = await Promise.all([
      db.select().from(users).orderBy(desc2(users.createdAt)),
      db.select().from(orders),
      db.select().from(addresses)
    ]);
    const ordersByUser = /* @__PURE__ */ new Map();
    for (const o of allOrders) {
      const list = ordersByUser.get(o.userId) ?? [];
      list.push(o);
      ordersByUser.set(o.userId, list);
    }
    const addrByUser = /* @__PURE__ */ new Map();
    for (const a of allAddresses) {
      const list = addrByUser.get(a.userId) ?? [];
      list.push(a);
      addrByUser.set(a.userId, list);
    }
    const q = search?.trim().toLowerCase() ?? "";
    return allUsers.map((u) => {
      const uOrders = ordersByUser.get(u.id) ?? [];
      const totalSpent = uOrders.filter((o) => o.status !== "cancelled" && o.status !== "returned").reduce((s, o) => s + o.totalAmount, 0);
      const returnedCount = uOrders.filter((o) => o.status === "returned").length;
      const returnRate = uOrders.length > 0 ? Math.round(returnedCount / uOrders.length * 100) : 0;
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
        orderNumbers: uOrders.map((o) => o.orderNumber)
      };
    }).filter((u) => {
      if (!q) return true;
      return (u.fullName ?? "").toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.phone ?? "").toLowerCase().includes(q) || u.orderNumbers.some((n) => n.toLowerCase().includes(q));
    });
  } catch (err) {
    wrapAdminError("listAdminCustomers", err);
  }
}
async function updateCustomerCrm(targetUserId, crmNote, actor) {
  try {
    const [updated] = await db.update(users).set({ crmNote }).where(eq2(users.id, targetUserId)).returning();
    if (!updated) return { ok: false, status: 404, error: "\u0645\u0634\u062A\u0631\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." };
    await writeAuditLog({
      actor,
      action: "customer.crm_note",
      entityType: "user",
      entityId: targetUserId,
      summary: `\u062B\u0628\u062A \u06CC\u0627\u062F\u062F\u0627\u0634\u062A CRM \u0628\u0631\u0627\u06CC ${updated.fullName || updated.email}`
    });
    return { ok: true, user: updated };
  } catch (err) {
    wrapAdminError("updateCustomerCrm", err);
  }
}
async function updateUserRole(targetUserId, newRole, actor) {
  try {
    const [existing] = await db.select().from(users).where(eq2(users.id, targetUserId)).limit(1);
    if (!existing) return { ok: false, status: 404, error: "\u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." };
    if (existing.id === actor.id && newRole !== "owner") {
      return {
        ok: false,
        status: 400,
        error: "\u0627\u0645\u06A9\u0627\u0646 \u06A9\u0627\u0647\u0634 \u0646\u0642\u0634 \u06A9\u0627\u0631\u0628\u0631\u06CC \u062E\u0648\u062F\u062A\u0627\u0646 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F."
      };
    }
    const [updated] = await db.update(users).set({ role: newRole }).where(eq2(users.id, targetUserId)).returning();
    await writeAuditLog({
      actor,
      action: "user.role_change",
      entityType: "user",
      entityId: targetUserId,
      summary: `\u062A\u063A\u06CC\u06CC\u0631 \u0646\u0642\u0634 ${existing.email} \u0627\u0632 ${existing.role} \u0628\u0647 ${newRole}`,
      diff: { from: existing.role, to: newRole }
    });
    return { ok: true, user: updated };
  } catch (err) {
    wrapAdminError("updateUserRole", err);
  }
}
async function listAdminCoupons() {
  try {
    return await db.select().from(coupons).orderBy(desc2(coupons.id));
  } catch (err) {
    wrapAdminError("listAdminCoupons", err);
  }
}
async function upsertAdminCoupon(data, actor) {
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
      expiresAt: expiresDate && !Number.isNaN(expiresDate.getTime()) ? expiresDate : null
    };
    if (data.id) {
      const [updated] = await db.update(coupons).set(payload).where(eq2(coupons.id, data.id)).returning();
      if (!updated) return { ok: false, status: 404, error: "\u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." };
      await writeAuditLog({
        actor,
        action: "coupon.update",
        entityType: "coupon",
        entityId: updated.code,
        summary: `\u0648\u06CC\u0631\u0627\u06CC\u0634 \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 ${updated.code}`
      });
      return { ok: true, coupon: updated };
    }
    const [created] = await db.insert(coupons).values(payload).returning();
    await writeAuditLog({
      actor,
      action: "coupon.create",
      entityType: "coupon",
      entityId: created.code,
      summary: `\u0627\u06CC\u062C\u0627\u062F \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 ${created.code}`
    });
    return { ok: true, coupon: created };
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      return {
        ok: false,
        status: 409,
        error: "\u0627\u06CC\u0646 \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u0642\u0628\u0644\u0627\u064B \u062B\u0628\u062A \u0634\u062F\u0647 \u0627\u0633\u062A."
      };
    }
    wrapAdminError("upsertAdminCoupon", err);
  }
}
async function deleteAdminCoupon(couponId, actor) {
  try {
    const [deleted] = await db.delete(coupons).where(eq2(coupons.id, couponId)).returning();
    if (!deleted) return { ok: false, status: 404, error: "\u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." };
    await writeAuditLog({
      actor,
      action: "coupon.delete",
      entityType: "coupon",
      entityId: deleted.code,
      summary: `\u062D\u0630\u0641 \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 ${deleted.code}`
    });
    return { ok: true };
  } catch (err) {
    wrapAdminError("deleteAdminCoupon", err);
  }
}
async function listAdminReviews() {
  try {
    return await db.select({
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
      productTitleFa: products.titleFa
    }).from(reviews).innerJoin(products, eq2(reviews.productId, products.id)).orderBy(reviews.sortOrder, desc2(reviews.createdAt));
  } catch (err) {
    wrapAdminError("listAdminReviews", err);
  }
}
async function updateAdminReview(reviewId, input, actor) {
  try {
    const updated = await db.transaction(async (tx) => {
      const [row] = await tx.update(reviews).set({
        ...input.isApproved !== void 0 ? { isApproved: input.isApproved } : {},
        ...input.isFeaturedSocial !== void 0 ? { isFeaturedSocial: input.isFeaturedSocial } : {},
        ...input.photoUrl !== void 0 ? { photoUrl: input.photoUrl } : {},
        ...input.sortOrder !== void 0 ? { sortOrder: input.sortOrder } : {}
      }).where(eq2(reviews.id, reviewId)).returning();
      if (!row) return null;
      await recalculateProductRating(tx, row.productId);
      return row;
    });
    if (!updated) return { ok: false, status: 404, error: "\u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." };
    await writeAuditLog({
      actor,
      action: "review.moderate",
      entityType: "review",
      entityId: reviewId,
      summary: `\u0648\u06CC\u0631\u0627\u06CC\u0634/\u062A\u0627\u06CC\u06CC\u062F \u0646\u0638\u0631 #${reviewId}`,
      diff: input
    });
    return { ok: true, review: updated };
  } catch (err) {
    wrapAdminError("updateAdminReview", err);
  }
}
async function createAdminSocialReview(data, actor) {
  try {
    const [prodExists] = await db.select({ id: products.id }).from(products).where(eq2(products.id, data.productId)).limit(1);
    if (!prodExists) {
      return { ok: false, status: 404, error: "\u0645\u062D\u0635\u0648\u0644 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." };
    }
    const created = await db.transaction(async (tx) => {
      const [row] = await tx.insert(reviews).values({
        productId: data.productId,
        authorName: data.authorName,
        city: data.city ?? null,
        rating: data.rating,
        comment: data.comment,
        photoUrl: data.photoUrl ?? null,
        isVerifiedPurchase: true,
        isApproved: true,
        isFeaturedSocial: data.isFeaturedSocial,
        sortOrder: data.sortOrder
      }).returning();
      await recalculateProductRating(tx, data.productId);
      return row;
    });
    await writeAuditLog({
      actor,
      action: "review.create_social",
      entityType: "review",
      entityId: created.id,
      summary: `\u0627\u0641\u0632\u0648\u062F\u0646 \u0646\u0638\u0631 \xAB\u0627\u0639\u062A\u0645\u0627\u062F \u0634\u0645\u0627\xBB \u062A\u0648\u0633\u0637 ${created.authorName}`
    });
    return { ok: true, review: created };
  } catch (err) {
    wrapAdminError("createAdminSocialReview", err);
  }
}
async function getAllStoreSettings() {
  try {
    const rows = await db.select().from(storeSettings);
    const map = {};
    for (const r of rows) {
      map[r.key] = r.value;
    }
    return map;
  } catch (err) {
    wrapAdminError("getAllStoreSettings", err);
  }
}
async function saveStoreSetting(key, value, actor) {
  try {
    const [row] = await db.insert(storeSettings).values({ key, value, updatedAt: /* @__PURE__ */ new Date() }).onConflictDoUpdate({
      target: storeSettings.key,
      set: { value, updatedAt: /* @__PURE__ */ new Date() }
    }).returning();
    await writeAuditLog({
      actor,
      action: "setting.update",
      entityType: "setting",
      entityId: key,
      summary: `\u0628\u0647\u200C\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0641\u0631\u0648\u0634\u06AF\u0627\u0647 (${key})`
    });
    return row;
  } catch (err) {
    wrapAdminError("saveStoreSetting", err);
  }
}
async function getAdminReports() {
  try {
    const [allOrders, allItems, allProducts] = await Promise.all([
      db.select().from(orders).orderBy(desc2(orders.createdAt)),
      db.select().from(orderItems),
      db.select().from(products)
    ]);
    const prodMap = new Map(allProducts.map((p) => [p.id, p]));
    const activeOrders = allOrders.filter(
      (o) => o.status !== "cancelled" && o.status !== "returned"
    );
    const activeIds = new Set(activeOrders.map((o) => o.id));
    let grossSales = 0;
    let totalDiscounts = 0;
    let totalShipping = 0;
    let estimatedCost = 0;
    const byPaymentMethod = {};
    const byPaymentStatus = {};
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
    const byProduct = /* @__PURE__ */ new Map();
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
        estProfit: 0
      };
      entry.units += item.quantity;
      entry.revenue += rev;
      entry.estCost += cost;
      entry.estProfit += rev - cost;
      byProduct.set(item.productId, entry);
    }
    const netRevenue = Math.max(0, grossSales - totalDiscounts);
    const estimatedProfit = netRevenue - estimatedCost;
    const cancelledOrders = allOrders.filter((o) => o.status === "cancelled" || o.status === "returned").map((o) => ({
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      status: o.status,
      totalAmount: o.totalAmount,
      paymentMethod: o.paymentMethod,
      createdAt: o.createdAt
    }));
    return {
      summary: {
        grossSales,
        totalDiscounts,
        totalShipping,
        netRevenue,
        estimatedCost,
        estimatedProfit,
        cancelledCount: cancelledOrders.filter((o) => o.status === "cancelled").length,
        returnedCount: cancelledOrders.filter((o) => o.status === "returned").length
      },
      byPaymentMethod,
      byPaymentStatus,
      byProduct: Array.from(byProduct.values()).sort((a, b) => b.revenue - a.revenue),
      cancelledOrders
    };
  } catch (err) {
    wrapAdminError("getAdminReports", err);
  }
}
async function searchAdminGlobal(query) {
  try {
    const q = query.trim().toLowerCase();
    if (!q) return { products: [], orders: [], customers: [] };
    const [prodRows, orderRows, userRows] = await Promise.all([
      db.select({ id: products.id, titleFa: products.titleFa, slug: products.slug, price: products.price }).from(products),
      db.select({ id: orders.id, orderNumber: orders.orderNumber, customerName: orders.customerName, status: orders.status, totalAmount: orders.totalAmount }).from(orders).orderBy(desc2(orders.createdAt)),
      db.select({ id: users.id, fullName: users.fullName, email: users.email, phone: users.phone, role: users.role }).from(users)
    ]);
    return {
      products: prodRows.filter((p) => p.titleFa.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q)).slice(0, 6),
      orders: orderRows.filter((o) => o.orderNumber.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q)).slice(0, 6),
      customers: userRows.filter((u) => (u.fullName ?? "").toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.phone ?? "").includes(q)).slice(0, 6)
    };
  } catch (err) {
    wrapAdminError("searchAdminGlobal", err);
  }
}

// src/lib/format.ts
var BRAND_WHATSAPP_URL = "https://wa.me/989037892124?text=" + encodeURIComponent("\u0633\u0644\u0627\u0645 \u0648\u0642\u062A \u0628\u062E\u06CC\u0631\u060C \u0627\u0632 \u0633\u0627\u06CC\u062A SAND MINIMALS \u067E\u06CC\u0627\u0645 \u0645\u06CC\u200C\u062F\u0647\u0645.");
var DELIVERY_TIME_SLOT_LABELS = {
  morning: "\u0635\u0628\u062D (\u06F9 \u062A\u0627 \u06F1\u06F3)",
  afternoon: "\u0638\u0647\u0631 \u062A\u0627 \u0639\u0635\u0631 (\u06F1\u06F3 \u062A\u0627 \u06F1\u06F7)",
  evening: "\u0639\u0635\u0631 (\u06F1\u06F7 \u062A\u0627 \u06F2\u06F1)",
  call_to_arrange: "\u0647\u0645\u0627\u0647\u0646\u06AF\u06CC \u062A\u0644\u0641\u0646\u06CC"
};
var DELIVERY_TIME_SLOT_OPTIONS = [
  { id: "morning", label: DELIVERY_TIME_SLOT_LABELS.morning },
  { id: "afternoon", label: DELIVERY_TIME_SLOT_LABELS.afternoon },
  { id: "evening", label: DELIVERY_TIME_SLOT_LABELS.evening },
  { id: "call_to_arrange", label: DELIVERY_TIME_SLOT_LABELS.call_to_arrange }
];
function toEnglishDigits(input) {
  return input.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}
function normalizeIranPhone(raw) {
  const cleaned = toEnglishDigits(raw).replace(/[\s\-()]/g, "");
  if (/^\+989\d{9}$/.test(cleaned)) return `0${cleaned.slice(3)}`;
  if (/^00989\d{9}$/.test(cleaned)) return `0${cleaned.slice(4)}`;
  if (/^989\d{9}$/.test(cleaned)) return `0${cleaned.slice(2)}`;
  if (/^9\d{9}$/.test(cleaned)) return `0${cleaned}`;
  return cleaned;
}
function isValidIranNationalCode(raw) {
  const code = toEnglishDigits(raw).trim();
  if (!/^\d{10}$/.test(code)) return false;
  if (/^(\d)\1{9}$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(code[i]) * (10 - i);
  }
  const rem = sum % 11;
  const check = Number(code[9]);
  return rem < 2 && check === rem || rem >= 2 && check === 11 - rem;
}

// src/routes/adminRoutes.ts
import express from "express";
import { z } from "zod";
var adminRouter = express.Router();
adminRouter.use(requireAdmin);
function zodMsg(err) {
  return err.issues[0]?.message || "\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0648\u0627\u0631\u062F\u0634\u062F\u0647 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A.";
}
var isSafeAssetUrl = (val) => val === "" || /^(\/[^/\s]|https?:\/\/[^\s]+)$/i.test(val);
var safeAssetUrlSchema = z.string().trim().max(500).refine(isSafeAssetUrl, "\u0622\u062F\u0631\u0633 \u062A\u0635\u0648\u06CC\u0631 \u0628\u0627\u06CC\u062F \u0644\u06CC\u0646\u06A9 \u0645\u0639\u062A\u0628\u0631 http/https \u06CC\u0627 \u0645\u0633\u06CC\u0631 \u062F\u0627\u062E\u0644\u06CC \u0628\u0627 / \u0628\u0627\u0634\u062F.");
var safeNonEmptyAssetUrlSchema = z.string().trim().min(1, "\u0622\u062F\u0631\u0633 \u062A\u0635\u0648\u06CC\u0631 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A.").max(500).refine((val) => /^(\/[^/\s]|https?:\/\/[^\s]+)$/i.test(val), "\u0622\u062F\u0631\u0633 \u062A\u0635\u0648\u06CC\u0631 \u0628\u0627\u06CC\u062F \u0644\u06CC\u0646\u06A9 \u0645\u0639\u062A\u0628\u0631 http/https \u06CC\u0627 \u0645\u0633\u06CC\u0631 \u062F\u0627\u062E\u0644\u06CC \u0628\u0627 / \u0628\u0627\u0634\u062F.");
var sizeGuideRowSchema = z.object({
  size: z.string().trim().min(1).max(10),
  chest: z.number().finite().nonnegative(),
  length: z.number().finite().nonnegative(),
  shoulder: z.number().finite().nonnegative(),
  sleeve: z.number().finite().nonnegative()
});
var variantInputSchema = z.object({
  id: z.number().int().positive().optional(),
  colorName: z.string().trim().min(1).max(50),
  colorHex: z.string().trim().regex(/^#[0-9a-fA-F]{3,8}$/, "\u06A9\u062F \u0631\u0646\u06AF \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A."),
  size: z.string().trim().min(1).max(10),
  sku: z.string().trim().min(2).max(60),
  barcode: z.string().trim().max(60).optional().nullable(),
  priceOverride: z.number().int().nonnegative().optional().nullable(),
  stock: z.number().int().min(0).max(1e4),
  imageUrl: safeAssetUrlSchema
});
var productPayloadSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/, "\u0646\u0627\u0645\u06A9 (slug) \u0641\u0642\u0637 \u0634\u0627\u0645\u0644 \u062D\u0631\u0648\u0641 \u06A9\u0648\u0686\u06A9 \u0627\u0646\u06AF\u0644\u06CC\u0633\u06CC\u060C \u0639\u062F\u062F \u0648 \u062E\u0637 \u062A\u06CC\u0631\u0647 \u0628\u0627\u0634\u062F."),
  categoryId: z.number().int().positive(),
  titleFa: z.string().trim().min(2).max(160),
  titleEn: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().max(240).optional().nullable(),
  description: z.string().trim().min(5).max(3e3),
  price: z.number().int().positive(),
  compareAtPrice: z.number().int().positive().optional().nullable(),
  costPrice: z.number().int().nonnegative().optional().nullable(),
  fabric: z.string().trim().min(2).max(240),
  careInstructions: z.string().trim().min(2).max(400),
  fit: z.string().trim().min(2).max(120),
  images: z.array(safeNonEmptyAssetUrlSchema).min(1, "\u062D\u062F\u0627\u0642\u0644 \u06CC\u06A9 \u062A\u0635\u0648\u06CC\u0631 \u0645\u062D\u0635\u0648\u0644 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A.").max(12),
  sizeGuide: z.array(sizeGuideRowSchema).default([]),
  tags: z.array(z.string().trim().max(40)).max(20).default([]),
  relatedSlugs: z.array(z.string().trim().max(120)).max(12).default([]),
  seoTitle: z.string().trim().max(180).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
  isFeatured: z.boolean().default(false),
  isNew: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isArchived: z.boolean().optional().default(false),
  variants: z.array(variantInputSchema).min(1, "\u062D\u062F\u0627\u0642\u0644 \u06CC\u06A9 \u062A\u0646\u0648\u0639 (\u0631\u0646\u06AF/\u0633\u0627\u06CC\u0632) \u0644\u0627\u0632\u0645 \u0627\u0633\u062A.").max(80)
}).refine(
  (d) => d.compareAtPrice === null || d.compareAtPrice === void 0 || d.compareAtPrice > d.price,
  { message: "\u0642\u06CC\u0645\u062A \u0642\u0628\u0644 \u0627\u0632 \u062A\u062E\u0641\u06CC\u0641 \u0628\u0627\u06CC\u062F \u0628\u06CC\u0634\u062A\u0631 \u0627\u0632 \u0642\u06CC\u0645\u062A \u0641\u0631\u0648\u0634 \u0628\u0627\u0634\u062F.", path: ["compareAtPrice"] }
);
adminRouter.get("/me", (req, res) => {
  res.json({ admin: req.adminUser });
});
adminRouter.get("/search", requirePermission("overview:read"), async (req, res) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q : "";
    const data = await searchAdminGlobal(q);
    const canCustomers = hasPermission(req.adminUser.role, "customers:read");
    const canFullPii = hasPermission(req.adminUser.role, "customers:write") || hasPermission(req.adminUser.role, "orders:write");
    res.json({
      products: hasPermission(req.adminUser.role, "products:read") ? data.products : [],
      orders: hasPermission(req.adminUser.role, "orders:read") ? data.orders : [],
      customers: canCustomers ? data.customers.map((c) => ({
        ...c,
        email: maskEmail(c.email, canFullPii),
        phone: maskPhone(c.phone, canFullPii)
      })) : []
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.get("/overview", requirePermission("overview:read"), async (req, res) => {
  try {
    const days = typeof req.query.days === "string" ? Number(req.query.days) : 30;
    const data = await getAdminOverview(Number.isFinite(days) ? days : 30);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.get("/products", requirePermission("products:read"), async (_req, res) => {
  try {
    const rows = await listAdminProducts(true);
    res.json({ products: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.post("/products", requirePermission("products:write"), async (req, res) => {
  try {
    const parsed = productPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: zodMsg(parsed.error) });
      return;
    }
    const result = await createAdminProduct(parsed.data, req.adminUser);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ product: result.product });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.put("/products/:id", requirePermission("products:write"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "\u0634\u0646\u0627\u0633\u0647 \u0645\u062D\u0635\u0648\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
      return;
    }
    const parsed = productPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: zodMsg(parsed.error) });
      return;
    }
    const result = await updateAdminProduct(id, parsed.data, req.adminUser);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ product: result.product });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.post("/products/:id/duplicate", requirePermission("products:write"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "\u0634\u0646\u0627\u0633\u0647 \u0645\u062D\u0635\u0648\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
      return;
    }
    const result = await duplicateAdminProduct(id, req.adminUser);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ product: result.product });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.patch("/products/:id/archive", requirePermission("products:write"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z.object({ isArchived: z.boolean() }).safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
      return;
    }
    const result = await toggleArchiveProduct(id, parsed.data.isArchived, req.adminUser);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ product: result.product });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.post("/products/bulk", requirePermission("products:write"), async (req, res) => {
  try {
    const parsed = z.object({
      productIds: z.array(z.number().int().positive()).min(1).max(100),
      action: z.enum(["price_percent", "discount_percent", "archive", "restore", "stock_delta"]),
      value: z.number().finite().min(-80).max(500).optional()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: zodMsg(parsed.error) });
      return;
    }
    const result = await bulkUpdateProducts(parsed.data, req.adminUser);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, count: result.count });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.get("/categories", requirePermission("products:read"), async (_req, res) => {
  try {
    const rows = await listAdminCategories();
    res.json({ categories: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.post("/categories", requirePermission("products:write"), async (req, res) => {
  try {
    const parsed = z.object({
      id: z.number().int().positive().optional(),
      slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/),
      nameFa: z.string().trim().min(2).max(80),
      nameEn: z.string().trim().min(2).max(80),
      description: z.string().trim().max(400).optional().nullable(),
      imageUrl: safeNonEmptyAssetUrlSchema,
      sortOrder: z.number().int().min(0).max(999).default(0),
      seoTitle: z.string().trim().max(180).optional().nullable(),
      seoDescription: z.string().trim().max(320).optional().nullable()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: zodMsg(parsed.error) });
      return;
    }
    const result = await upsertAdminCategory(parsed.data, req.adminUser);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ category: result.category });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.get("/stock-notifications", requirePermission("products:read"), async (_req, res) => {
  try {
    const rows = await listStockNotifications();
    res.json({ notifications: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.patch("/stock-notifications/:id", requirePermission("products:write"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z.object({ isNotified: z.boolean() }).safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
      return;
    }
    const result = await markStockNotificationSent(id, parsed.data.isNotified, req.adminUser);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ notification: result.notification });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.get("/orders", requirePermission("orders:read"), async (req, res) => {
  try {
    const rows = await listAdminOrders({
      status: typeof req.query.status === "string" ? req.query.status : void 0,
      shippingMethod: typeof req.query.shippingMethod === "string" ? req.query.shippingMethod : void 0,
      search: typeof req.query.search === "string" ? req.query.search : void 0,
      dateFrom: typeof req.query.dateFrom === "string" ? req.query.dateFrom : void 0,
      dateTo: typeof req.query.dateTo === "string" ? req.query.dateTo : void 0
    });
    const canFullPii = hasPermission(req.adminUser.role, "orders:write") || hasPermission(req.adminUser.role, "customers:write") || req.adminUser.role === "warehouse";
    res.json({
      orders: rows.map((o) => ({
        ...o,
        customerEmail: maskEmail(o.customerEmail, canFullPii),
        customerPhone: maskPhone(o.customerPhone, canFullPii)
      }))
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.patch("/orders/:id", requirePermission("orders:read"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "\u0634\u0646\u0627\u0633\u0647 \u0633\u0641\u0627\u0631\u0634 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
      return;
    }
    const parsed = z.object({
      expectedVersion: z.number().int().positive(),
      status: z.enum([
        "pending_payment",
        "confirmed",
        "preparing",
        "shipped",
        "completed",
        "returned",
        "cancelled"
      ]).optional(),
      paymentStatus: z.enum(["pending", "paid", "failed"]).optional(),
      trackingCode: z.string().trim().max(80).optional().nullable(),
      internalNote: z.string().trim().max(1e3).optional().nullable()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: zodMsg(parsed.error) });
      return;
    }
    const role = req.adminUser.role;
    if (parsed.data.status === "cancelled" || parsed.data.status === "returned") {
      if (!hasPermission(role, "orders:cancel")) {
        res.status(403).json({ error: "\u0646\u0642\u0634 \u0634\u0645\u0627 \u0645\u062C\u0627\u0632 \u0628\u0647 \u0644\u063A\u0648 \u06CC\u0627 \u0645\u0631\u062C\u0648\u0639 \u06A9\u0631\u062F\u0646 \u0633\u0641\u0627\u0631\u0634 \u0646\u06CC\u0633\u062A." });
        return;
      }
    } else if (parsed.data.status && !hasPermission(role, "orders:write") && !hasPermission(role, "orders:fulfill")) {
      res.status(403).json({ error: "\u0646\u0642\u0634 \u0634\u0645\u0627 \u0645\u062C\u0627\u0632 \u0628\u0647 \u062A\u063A\u06CC\u06CC\u0631 \u0648\u0636\u0639\u06CC\u062A \u0633\u0641\u0627\u0631\u0634 \u0646\u06CC\u0633\u062A." });
      return;
    }
    if (parsed.data.paymentStatus && !hasPermission(role, "orders:write")) {
      res.status(403).json({ error: "\u0641\u0642\u0637 \u0645\u062F\u06CC\u0631 \u0641\u0631\u0648\u0634\u06AF\u0627\u0647 \u06CC\u0627 \u0641\u0631\u0648\u0634 \u0645\u062C\u0627\u0632 \u0628\u0647 \u062A\u063A\u06CC\u06CC\u0631 \u0648\u0636\u0639\u06CC\u062A \u067E\u0631\u062F\u0627\u062E\u062A \u0627\u0633\u062A." });
      return;
    }
    const result = await updateAdminOrderAtomic(id, parsed.data, req.adminUser);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ order: result.order });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.get("/tickets", requirePermission("rma:read"), async (req, res) => {
  try {
    const rows = await listAdminTickets({
      status: typeof req.query.status === "string" ? req.query.status : void 0,
      ticketType: typeof req.query.ticketType === "string" ? req.query.ticketType : void 0
    });
    res.json({ tickets: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.patch("/tickets/:id", requirePermission("rma:write"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z.object({
      status: z.enum(["open", "reviewing", "approved", "rejected", "resolved"]),
      adminResponse: z.string().trim().max(1500).optional().nullable()
    }).safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: "\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0628\u0647\u200C\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
      return;
    }
    const result = await updateAdminTicket(id, parsed.data, req.adminUser);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ticket: result.ticket });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.get("/customers", requirePermission("customers:read"), async (req, res) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : void 0;
    const rows = await listAdminCustomers(search);
    res.json({ customers: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.patch("/customers/:id/crm", requirePermission("customers:write"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z.object({ crmNote: z.string().trim().max(1500) }).safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: "\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
      return;
    }
    const result = await updateCustomerCrm(id, parsed.data.crmNote, req.adminUser);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ user: result.user });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.patch("/customers/:id/role", requirePermission("roles:manage"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z.object({ role: z.enum(["customer", "owner", "sales_manager", "warehouse", "support"]) }).safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: "\u0646\u0642\u0634 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
      return;
    }
    const result = await updateUserRole(id, parsed.data.role, req.adminUser);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ user: result.user });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.get("/coupons", requirePermission("promotions:read"), async (_req, res) => {
  try {
    const rows = await listAdminCoupons();
    res.json({ coupons: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.post("/coupons", requirePermission("promotions:write"), async (req, res) => {
  try {
    const parsed = z.object({
      id: z.number().int().positive().optional(),
      code: z.string().trim().min(2).max(40).regex(/^[A-Za-z0-9_-]+$/),
      description: z.string().trim().max(240).optional().nullable(),
      discountType: z.enum(["percent", "fixed"]),
      discountValue: z.number().int().positive(),
      minOrderAmount: z.number().int().min(0).default(0),
      maxDiscountAmount: z.number().int().positive().optional().nullable(),
      usageLimit: z.number().int().positive().optional().nullable(),
      perUserLimit: z.number().int().positive().optional().nullable(),
      categorySlug: z.string().trim().max(60).optional().nullable(),
      productId: z.number().int().positive().optional().nullable(),
      isActive: z.boolean().default(true),
      expiresAt: z.string().trim().max(40).optional().nullable()
    }).refine((d) => d.discountType !== "percent" || d.discountValue <= 100, {
      message: "\u062F\u0631\u0635\u062F \u062A\u062E\u0641\u06CC\u0641 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u0628\u06CC\u0634\u062A\u0631 \u0627\u0632 \u06F1\u06F0\u06F0 \u0628\u0627\u0634\u062F.",
      path: ["discountValue"]
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: zodMsg(parsed.error) });
      return;
    }
    const result = await upsertAdminCoupon(parsed.data, req.adminUser);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ coupon: result.coupon });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.delete("/coupons/:id", requirePermission("promotions:write"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "\u0634\u0646\u0627\u0633\u0647 \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
      return;
    }
    const result = await deleteAdminCoupon(id, req.adminUser);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.get("/reviews", requirePermission("cms:read"), async (_req, res) => {
  try {
    const rows = await listAdminReviews();
    res.json({ reviews: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.post("/reviews", requirePermission("cms:write"), async (req, res) => {
  try {
    const parsed = z.object({
      productId: z.number().int().positive(),
      authorName: z.string().trim().min(2).max(80),
      city: z.string().trim().max(50).optional().nullable(),
      rating: z.number().int().min(1).max(5),
      comment: z.string().trim().min(5).max(1e3),
      photoUrl: safeAssetUrlSchema.optional().nullable(),
      isFeaturedSocial: z.boolean().default(true),
      sortOrder: z.number().int().min(0).max(999).default(0)
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: zodMsg(parsed.error) });
      return;
    }
    const result = await createAdminSocialReview(parsed.data, req.adminUser);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ review: result.review });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.patch("/reviews/:id", requirePermission("cms:write"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z.object({
      isApproved: z.boolean().optional(),
      isFeaturedSocial: z.boolean().optional(),
      photoUrl: safeAssetUrlSchema.optional().nullable(),
      sortOrder: z.number().int().min(0).max(999).optional()
    }).safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: "\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
      return;
    }
    const result = await updateAdminReview(id, parsed.data, req.adminUser);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ review: result.review });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.get("/settings", requirePermission("cms:read"), async (_req, res) => {
  try {
    const settings = await getAllStoreSettings();
    res.json({ settings });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.put("/settings/:key", requirePermission("cms:write"), async (req, res) => {
  try {
    const key = String(req.params.key || "").trim();
    const allowedKeys = ["contact", "shipping", "faqs", "policies", "banners"];
    if (!allowedKeys.includes(key)) {
      res.status(400).json({ error: "\u06A9\u0644\u06CC\u062F \u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0645\u062C\u0627\u0632 \u0646\u06CC\u0633\u062A." });
      return;
    }
    if (key === "shipping" && !hasPermission(req.adminUser.role, "settings:write") && req.adminUser.role !== "sales_manager") {
      res.status(403).json({ error: "\u0634\u0645\u0627 \u062F\u0633\u062A\u0631\u0633\u06CC \u0648\u06CC\u0631\u0627\u06CC\u0634 \u0631\u0648\u0634\u200C\u0647\u0627\u06CC \u0627\u0631\u0633\u0627\u0644 \u0631\u0627 \u0646\u062F\u0627\u0631\u06CC\u062F." });
      return;
    }
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      res.status(400).json({ error: "\u0641\u0631\u0645\u062A \u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
      return;
    }
    const updated = await saveStoreSetting(key, req.body, req.adminUser);
    res.json({ setting: updated });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.get("/reports", requirePermission("reports:read"), async (_req, res) => {
  try {
    const data = await getAdminReports();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});
adminRouter.get("/audit-logs", requirePermission("audit:read"), async (req, res) => {
  try {
    const rows = await listAuditLogs({
      entityType: typeof req.query.entityType === "string" ? req.query.entityType : void 0,
      actorEmail: typeof req.query.actorEmail === "string" ? req.query.actorEmail : void 0,
      limit: typeof req.query.limit === "string" ? Number(req.query.limit) : 80
    });
    res.json({ logs: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631" });
  }
});

// src/serverApp.ts
var app = express2();
var IS_PROD = process.env["NODE_ENV"] === "production" || Boolean(process.env["VERCEL"]);
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(express2.json({ limit: "512kb" }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  if (IS_PROD) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    `script-src 'self'${IS_PROD ? "" : " 'unsafe-inline' 'unsafe-eval'"} https://apis.google.com https://www.gstatic.com https://www.google.com https://www.recaptcha.net`,
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.google.com https://www.recaptcha.net wss:",
    "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com https://www.google.com https://www.recaptcha.net",
    "form-action 'self' https://wa.me"
  ].join("; ");
  res.setHeader("Content-Security-Policy", csp);
  if (req.path.startsWith("/api/")) {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
  } else if (req.path.startsWith("/src/assets/images/")) {
    res.setHeader("Cache-Control", "public, max-age=604800, stale-while-revalidate=86400");
  }
  next();
});
function createRateLimiter(options) {
  const buckets = /* @__PURE__ */ new Map();
  const cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - options.windowMs;
    for (const [k, bucket] of buckets.entries()) {
      const kept = bucket.timestamps.filter((t) => t > cutoff);
      if (kept.length === 0) buckets.delete(k);
      else bucket.timestamps = kept;
    }
  }, Math.max(options.windowMs, 6e4));
  cleanupTimer.unref?.();
  return (req, res, next) => {
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const rawIp = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.ip || "unknown";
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
var couponRateLimit = createRateLimiter({
  name: "coupon",
  windowMs: 6e4,
  maxRequests: 15,
  message: "\u062A\u0639\u062F\u0627\u062F \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0628\u0631\u0631\u0633\u06CC \u06A9\u062F \u062A\u062E\u0641\u06CC\u0641 \u0632\u06CC\u0627\u062F \u0627\u0633\u062A. \u0644\u0637\u0641\u0627\u064B \u06CC\u06A9 \u062F\u0642\u06CC\u0642\u0647 \u062F\u06CC\u06AF\u0631 \u062A\u0644\u0627\u0634 \u06A9\u0646\u06CC\u062F."
});
var notifyRateLimit = createRateLimiter({
  name: "notify",
  windowMs: 10 * 6e4,
  maxRequests: 12,
  message: "\u062A\u0639\u062F\u0627\u062F \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0627\u0637\u0644\u0627\u0639\u200C\u0631\u0633\u0627\u0646\u06CC \u0632\u06CC\u0627\u062F \u0627\u0633\u062A. \u0644\u0637\u0641\u0627\u064B \u062F\u0642\u0627\u06CC\u0642\u06CC \u062F\u06CC\u06AF\u0631 \u062A\u0644\u0627\u0634 \u06A9\u0646\u06CC\u062F."
});
var orderRateLimit = createRateLimiter({
  name: "order",
  windowMs: 6e4,
  maxRequests: 12,
  message: "\u062A\u0639\u062F\u0627\u062F \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u062B\u0628\u062A \u0633\u0641\u0627\u0631\u0634 \u062F\u0631 \u0627\u06CC\u0646 \u0644\u062D\u0638\u0647 \u0632\u06CC\u0627\u062F \u0627\u0633\u062A. \u0644\u0637\u0641\u0627\u064B \u0686\u0646\u062F \u0644\u062D\u0638\u0647 \u0635\u0628\u0631 \u06A9\u0646\u06CC\u062F."
});
var paymentRateLimit = createRateLimiter({
  name: "payment",
  windowMs: 6e4,
  maxRequests: 15,
  message: "\u062A\u0639\u062F\u0627\u062F \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u067E\u0631\u062F\u0627\u062E\u062A \u0632\u06CC\u0627\u062F \u0627\u0633\u062A. \u0644\u0637\u0641\u0627\u064B \u0686\u0646\u062F \u0644\u062D\u0638\u0647 \u0635\u0628\u0631 \u06A9\u0646\u06CC\u062F."
});
var contentMutationLimit = createRateLimiter({
  name: "mutation",
  windowMs: 5 * 6e4,
  maxRequests: 20,
  message: "\u062A\u0639\u062F\u0627\u062F \u062F\u0631\u062E\u0648\u0627\u0633\u062A\u200C\u0647\u0627\u06CC \u062B\u0628\u062A\u200C\u0634\u062F\u0647 \u0632\u06CC\u0627\u062F \u0627\u0633\u062A. \u0644\u0637\u0641\u0627\u064B \u062F\u0642\u0627\u06CC\u0642\u06CC \u062F\u06CC\u06AF\u0631 \u062A\u0644\u0627\u0634 \u06A9\u0646\u06CC\u062F."
});
var cartRevalidateLimit = createRateLimiter({
  name: "cart-reval",
  windowMs: 6e4,
  maxRequests: 40,
  message: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0628\u0631\u0631\u0633\u06CC \u0633\u0628\u062F \u062E\u0631\u06CC\u062F \u0628\u06CC\u0634 \u0627\u0632 \u062D\u062F \u0645\u062C\u0627\u0632 \u0627\u0633\u062A."
});
var profileUpdateSchema = z2.object({
  fullName: z2.string().trim().min(2, "\u0646\u0627\u0645 \u0648 \u0646\u0627\u0645 \u062E\u0627\u0646\u0648\u0627\u062F\u06AF\u06CC \u062D\u062F\u0627\u0642\u0644 \u06F2 \u062D\u0631\u0641 \u0628\u0627\u0634\u062F.").max(120).optional().nullable(),
  phone: z2.string().trim().regex(/^09\d{9}$/, "\u0634\u0645\u0627\u0631\u0647 \u0645\u0648\u0628\u0627\u06CC\u0644 \u0628\u0627\u06CC\u062F \u0628\u0627 09 \u0634\u0631\u0648\u0639 \u0634\u062F\u0647 \u0648 \u06F1\u06F1 \u0631\u0642\u0645 \u0628\u0627\u0634\u062F.").optional().nullable().or(z2.literal("")),
  birthDate: z2.string().trim().max(20).optional().nullable()
});
var addressSchema = z2.object({
  title: z2.string().trim().min(2, "\u0639\u0646\u0648\u0627\u0646 \u0622\u062F\u0631\u0633 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A.").max(60),
  recipientName: z2.string().trim().min(2, "\u0646\u0627\u0645 \u06AF\u06CC\u0631\u0646\u062F\u0647 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A.").max(100),
  phone: z2.string().trim().regex(/^09\d{9}$/, "\u0634\u0645\u0627\u0631\u0647 \u0645\u0648\u0628\u0627\u06CC\u0644 \u0645\u0639\u062A\u0628\u0631 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F (\u0645\u062B\u0644\u0627\u064B 09123456789)."),
  province: z2.string().trim().min(2, "\u0627\u0646\u062A\u062E\u0627\u0628 \u0627\u0633\u062A\u0627\u0646 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A.").max(60),
  city: z2.string().trim().min(2, "\u0646\u0627\u0645 \u0634\u0647\u0631 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A.").max(60),
  addressLine: z2.string().trim().min(8, "\u0646\u0634\u0627\u0646\u06CC \u062F\u0642\u06CC\u0642 \u067E\u0633\u062A\u06CC \u0631\u0627 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F.").max(300),
  postalCode: z2.string().trim().regex(/^\d{10}$/, "\u06A9\u062F \u067E\u0633\u062A\u06CC \u0628\u0627\u06CC\u062F \u06F1\u06F0 \u0631\u0642\u0645 \u0628\u0627\u0634\u062F."),
  isDefault: z2.boolean().optional()
});
var reviewSchema = z2.object({
  productId: z2.number().int().positive(),
  authorName: z2.string().trim().min(2, "\u0646\u0627\u0645 \u0646\u0645\u0627\u06CC\u0634\u06CC \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A.").max(80),
  city: z2.string().trim().max(50).optional().nullable(),
  rating: z2.number().int().min(1).max(5),
  comment: z2.string().trim().min(5, "\u0645\u062A\u0646 \u0646\u0638\u0631 \u0628\u0627\u06CC\u062F \u062D\u062F\u0627\u0642\u0644 \u06F5 \u062D\u0631\u0641 \u0628\u0627\u0634\u062F.").max(1e3)
});
var couponCheckSchema = z2.object({
  code: z2.string().trim().min(2).max(40),
  subtotal: z2.number().int().nonnegative(),
  items: z2.array(
    z2.object({
      variantId: z2.number().int().positive(),
      quantity: z2.number().int().min(1).max(20)
    })
  ).max(50).optional()
});
var createOrderSchema = z2.object({
  items: z2.array(
    z2.object({
      variantId: z2.number().int().positive(),
      quantity: z2.number().int().min(1).max(20)
    })
  ).min(1, "\u0633\u0628\u062F \u062E\u0631\u06CC\u062F \u062E\u0627\u0644\u06CC \u0627\u0633\u062A."),
  customerName: z2.string().trim().min(2, "\u0646\u0627\u0645 \u06A9\u0627\u0645\u0644 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A.").max(100),
  customerPhone: z2.string().trim().transform((v) => normalizeIranPhone(v)).refine((v) => /^09\d{9}$/.test(v), "\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633 \u0645\u0639\u062A\u0628\u0631 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F."),
  customerEmail: z2.string().trim().max(120).optional().nullable(),
  shippingMethod: z2.enum(["tehran_courier", "post_express", "store_pickup"]),
  shippingAddress: z2.object({
    title: z2.string().trim().min(1).max(60),
    recipientName: z2.string().trim().min(2).max(100),
    phone: z2.string().trim().transform((v) => normalizeIranPhone(v)).refine((v) => /^09\d{9}$/.test(v), "\u0634\u0645\u0627\u0631\u0647 \u0645\u0648\u0628\u0627\u06CC\u0644 \u06AF\u06CC\u0631\u0646\u062F\u0647 \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A."),
    province: z2.string().trim().min(2).max(60),
    city: z2.string().trim().min(2).max(60),
    addressLine: z2.string().trim().min(5).max(300),
    postalCode: z2.string().trim().transform((v) => toEnglishDigits(v).replace(/\D/g, "")).refine((v) => /^\d{10}$/.test(v), "\u06A9\u062F \u067E\u0633\u062A\u06CC \u0628\u0627\u06CC\u062F \u06F1\u06F0 \u0631\u0642\u0645 \u0628\u0627\u0634\u062F."),
    plaque: z2.string().trim().max(20).optional(),
    unit: z2.string().trim().max(20).optional(),
    floor: z2.string().trim().max(20).optional(),
    landmark: z2.string().trim().max(150).optional()
  }).nullable().optional(),
  paymentMethod: z2.enum(["zarinpal", "cod", "in_store"]),
  couponCode: z2.string().trim().max(40).optional().nullable(),
  notes: z2.string().trim().max(400).optional().nullable(),
  alternateRecipient: z2.boolean().optional(),
  recipientName: z2.string().trim().max(100).optional().nullable(),
  recipientPhone: z2.string().trim().optional().nullable().transform((v) => v ? normalizeIranPhone(v) : null),
  deliveryTimeSlot: z2.enum(["morning", "afternoon", "evening", "call_to_arrange"]).optional().nullable(),
  callBeforeDelivery: z2.boolean().optional(),
  isGift: z2.boolean().optional(),
  giftMessage: z2.string().trim().max(250).optional().nullable(),
  needsInvoice: z2.boolean().optional(),
  nationalCode: z2.string().trim().optional().nullable().transform((v) => v ? toEnglishDigits(v).replace(/\D/g, "") : null)
});
var paymentActionSchema = z2.object({
  action: z2.enum(["approve", "cancel"])
});
var ticketSchema = z2.object({
  orderNumber: z2.string().trim().max(40).optional().nullable(),
  ticketType: z2.enum(["size_exchange", "return", "support"]),
  requestedSize: z2.string().trim().max(10).optional().nullable(),
  subject: z2.string().trim().min(3, "\u0645\u0648\u0636\u0648\u0639 \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A.").max(140),
  message: z2.string().trim().min(10, "\u062A\u0648\u0636\u06CC\u062D\u0627\u062A \u062D\u062F\u0627\u0642\u0644 \u06F1\u06F0 \u062D\u0631\u0641 \u0628\u0627\u0634\u062F.").max(1500)
});
var stockNotifySchema = z2.object({
  productId: z2.number().int().positive(),
  variantId: z2.number().int().positive().optional().nullable(),
  contact: z2.string().trim().min(5, "\u0634\u0645\u0627\u0631\u0647 \u0645\u0648\u0628\u0627\u06CC\u0644 \u06CC\u0627 \u0627\u06CC\u0645\u06CC\u0644 \u0645\u0639\u062A\u0628\u0631 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F.").max(120).refine(
    (val) => /^09\d{9}$/.test(val) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    "\u0644\u0637\u0641\u0627\u064B \u0634\u0645\u0627\u0631\u0647 \u0645\u0648\u0628\u0627\u06CC\u0644 \u06F1\u06F1 \u0631\u0642\u0645\u06CC \u06CC\u0627 \u0627\u06CC\u0645\u06CC\u0644 \u0645\u0639\u062A\u0628\u0631 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F."
  ),
  size: z2.string().trim().max(10).optional().nullable(),
  colorName: z2.string().trim().max(40).optional().nullable()
});
function formatZodError(error) {
  return error.issues[0]?.message || "\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0648\u0627\u0631\u062F\u0634\u062F\u0647 \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A.";
}
function extractNormalizedPhone(raw) {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const normalized = normalizeIranPhone(raw);
  return /^09\d{9}$/.test(normalized) ? normalized : raw.trim().slice(0, 20);
}
async function ensureUser(req) {
  const uid = req.user.uid;
  const email = req.user.email ?? "";
  const name = typeof req.user.name === "string" ? req.user.name : null;
  const phone = extractNormalizedPhone(req.user.phone_number);
  return getOrCreateUser(uid, email, name, phone);
}
function escapeXml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function getBaseUrl(req) {
  const configured = process.env["APP_URL"]?.trim().replace(/\/+$/, "");
  if (configured && /^https?:\/\/[a-zA-Z0-9.-]+(:\d+)?$/.test(configured)) {
    return configured;
  }
  const vercelProdUrl = process.env["VERCEL_PROJECT_PRODUCTION_URL"]?.trim().replace(/^https?:\/\//, "").replace(/\/+$/, "");
  if (vercelProdUrl && /^[a-zA-Z0-9.-]+(:\d+)?$/.test(vercelProdUrl)) {
    return `https://${vercelProdUrl}`;
  }
  const vercelUrl = process.env["VERCEL_URL"]?.trim().replace(/^https?:\/\//, "").replace(/\/+$/, "");
  if (vercelUrl && /^[a-zA-Z0-9.-]+(:\d+)?$/.test(vercelUrl)) {
    return `https://${vercelUrl}`;
  }
  const rawProto = req.headers["x-forwarded-proto"]?.split(",")[0]?.trim() || req.protocol || "https";
  const proto = rawProto === "http" || rawProto === "https" ? rawProto : "https";
  const rawHost = (req.headers["x-forwarded-host"]?.split(",")[0]?.trim() || req.get("host") || "localhost:3000").trim();
  const safeHost = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost) ? rawHost : "localhost:3000";
  return `${proto}://${safeHost}`;
}
app.get("/robots.txt", (req, res) => {
  const baseUrl = getBaseUrl(req);
  const content = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /account",
    "Disallow: /admin",
    "Disallow: /checkout",
    "Disallow: /payment/",
    "Disallow: /order-success/",
    "Disallow: /api/",
    "Disallow: /*?sort=",
    "Disallow: /*?color=",
    "Disallow: /*?size=",
    "Disallow: /*?minPrice=",
    "Disallow: /*?maxPrice=",
    "",
    `Sitemap: ${baseUrl}/sitemap.xml`
  ].join("\n");
  res.type("text/plain").send(content);
});
app.get("/sitemap.xml", async (req, res) => {
  try {
    const baseUrl = getBaseUrl(req);
    const [cats, prods] = await Promise.all([listCategories(), listProducts()]);
    const nowIso = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const urls = [
      { loc: `${baseUrl}/`, lastmod: nowIso, changefreq: "daily", priority: "1.0" },
      { loc: `${baseUrl}/shop`, lastmod: nowIso, changefreq: "daily", priority: "0.9" },
      { loc: `${baseUrl}/category/new`, lastmod: nowIso, changefreq: "daily", priority: "0.9" },
      { loc: `${baseUrl}/contact`, lastmod: nowIso, changefreq: "monthly", priority: "0.7" }
    ];
    for (const c of cats) {
      urls.push({
        loc: `${baseUrl}/category/${encodeURIComponent(c.slug)}`,
        lastmod: nowIso,
        changefreq: "weekly",
        priority: "0.85"
      });
    }
    for (const p of prods) {
      const mod = p.createdAt ? new Date(p.createdAt).toISOString().split("T")[0] : nowIso;
      urls.push({
        loc: `${baseUrl}/products/${encodeURIComponent(p.slug)}`,
        lastmod: mod,
        changefreq: "weekly",
        priority: "0.8"
      });
    }
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    ).join("\n")}
</urlset>`;
    res.type("application/xml").send(xml);
  } catch (error) {
    console.error("Sitemap error:", error);
    res.status(500).type("text/plain").send("Failed to generate sitemap");
  }
});
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", brand: "SAND MINIMALS" });
});
app.post("/api/stock-notifications", notifyRateLimit, async (req, res) => {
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
    res.status(201).json({ notification: result.notification, message: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0634\u0645\u0627 \u062B\u0628\u062A \u0634\u062F\u061B \u0628\u0647\u200C\u0645\u062D\u0636 \u0645\u0648\u062C\u0648\u062F \u0634\u062F\u0646 \u0628\u0647 \u0634\u0645\u0627 \u0627\u0637\u0644\u0627\u0639 \u0645\u06CC\u200C\u062F\u0647\u06CC\u0645." });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.post("/api/cart/revalidate", cartRevalidateLimit, async (req, res) => {
  try {
    const parsed = z2.object({
      variantIds: z2.array(z2.number().int().positive()).max(50)
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0628\u0631\u0631\u0633\u06CC \u0633\u0628\u062F \u062E\u0631\u06CC\u062F \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
      return;
    }
    const items = await revalidateCartVariants(parsed.data.variantIds);
    res.json({ items });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.get("/api/categories", async (_req, res) => {
  try {
    const rows = await listCategories();
    res.json({ categories: rows });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.get("/api/products", async (req, res) => {
  try {
    const q = req.query;
    const minPrice = typeof q.minPrice === "string" && q.minPrice !== "" ? Number(q.minPrice) : void 0;
    const maxPrice = typeof q.maxPrice === "string" && q.maxPrice !== "" ? Number(q.maxPrice) : void 0;
    const limit = typeof q.limit === "string" && q.limit !== "" ? Number(q.limit) : void 0;
    const sortRaw = typeof q.sort === "string" ? q.sort : "newest";
    const sort = ["newest", "best_seller", "price_asc", "price_desc"].includes(sortRaw) ? sortRaw : "newest";
    const items = await listProducts({
      category: typeof q.category === "string" ? q.category : void 0,
      query: typeof q.query === "string" ? q.query : void 0,
      size: typeof q.size === "string" ? q.size : void 0,
      color: typeof q.color === "string" ? q.color : void 0,
      minPrice: minPrice !== void 0 && Number.isFinite(minPrice) && minPrice >= 0 ? minPrice : void 0,
      maxPrice: maxPrice !== void 0 && Number.isFinite(maxPrice) && maxPrice >= 0 ? maxPrice : void 0,
      inStockOnly: q.inStockOnly === "true",
      discountedOnly: q.discounted === "true",
      sort,
      featured: q.featured === "true",
      limit: limit !== void 0 && Number.isFinite(limit) ? Math.min(Math.max(Math.round(limit), 1), 100) : void 0
    });
    res.json({ products: items });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.get("/api/products/:slug", async (req, res) => {
  try {
    const slug = String(req.params.slug || "").trim();
    if (!slug) {
      res.status(400).json({ error: "\u0634\u0646\u0627\u0633\u0647 \u0645\u062D\u0635\u0648\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
      return;
    }
    const product = await getProductBySlug(slug);
    if (!product) {
      res.status(404).json({ error: "\u0645\u062D\u0635\u0648\u0644 \u0645\u0648\u0631\u062F \u0646\u0638\u0631 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." });
      return;
    }
    res.json({ product });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.get("/api/reviews/featured", async (_req, res) => {
  try {
    const rows = await listFeaturedReviews(6);
    res.json({ reviews: rows });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.post("/api/coupons/validate", couponRateLimit, async (req, res) => {
  try {
    const parsed = couponCheckSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ valid: false, message: formatZodError(parsed.error) });
      return;
    }
    let userId;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice("Bearer ".length).trim();
      if (token) {
        try {
          const decoded = await adminAuth.verifyIdToken(token);
          const dbUser = await getOrCreateUser(
            decoded.uid,
            decoded.email ?? "",
            typeof decoded.name === "string" ? decoded.name : null,
            extractNormalizedPhone(decoded.phone_number)
          );
          userId = dbUser.id;
        } catch {
        }
      }
    }
    const result = await validateCouponCode(parsed.data.code, parsed.data.subtotal, {
      userId,
      items: parsed.data.items
    });
    res.json(result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ valid: false, message: msg });
  }
});
var PUBLIC_SETTINGS_KEYS = ["contact", "shipping", "faqs", "policies", "banners"];
app.get("/api/settings/public", async (_req, res) => {
  try {
    const all = await getAllStoreSettings();
    const settings = {};
    for (const key of PUBLIC_SETTINGS_KEYS) {
      if (all[key]) {
        settings[key] = all[key];
      }
    }
    res.json({ settings });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.use("/api/admin", adminRouter);
app.get("/api/me", requireAuth, async (req, res) => {
  try {
    const user = await ensureUser(req);
    const ownerEmail = (process.env["ADMIN_OWNER_EMAIL"] || "hrn.master22@gmail.com").trim().toLowerCase();
    let effectiveUser = user;
    if (user.role !== "owner" && user.email && user.email.toLowerCase() === ownerEmail && req.user?.email_verified === true) {
      const [promoted] = await db.update(users).set({ role: "owner" }).where(eq3(users.id, user.id)).returning();
      if (promoted) effectiveUser = promoted;
    }
    const wishlistIds = await getUserWishlistIds(effectiveUser.id);
    res.json({ user: effectiveUser, wishlistIds });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.put("/api/me", requireAuth, async (req, res) => {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const user = await ensureUser(req);
    const updated = await updateUserProfile(user.id, {
      fullName: parsed.data.fullName ?? user.fullName,
      phone: parsed.data.phone === "" ? null : parsed.data.phone ?? user.phone,
      birthDate: parsed.data.birthDate ?? user.birthDate
    });
    res.json({ user: updated });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.post("/api/reviews", requireAuth, contentMutationLimit, async (req, res) => {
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
      comment: parsed.data.comment
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ review: result.review });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.get("/api/addresses", requireAuth, async (req, res) => {
  try {
    const user = await ensureUser(req);
    const rows = await listUserAddresses(user.id);
    res.json({ addresses: rows });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.post("/api/addresses", requireAuth, async (req, res) => {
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
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.put("/api/addresses/:id", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "\u0634\u0646\u0627\u0633\u0647 \u0622\u062F\u0631\u0633 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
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
      res.status(404).json({ error: "\u0622\u062F\u0631\u0633 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." });
      return;
    }
    res.json({ address: updated });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.delete("/api/addresses/:id", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "\u0634\u0646\u0627\u0633\u0647 \u0622\u062F\u0631\u0633 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
      return;
    }
    const user = await ensureUser(req);
    const deleted = await deleteUserAddress(user.id, id);
    if (!deleted) {
      res.status(404).json({ error: "\u0622\u062F\u0631\u0633 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.get("/api/wishlist", requireAuth, async (req, res) => {
  try {
    const user = await ensureUser(req);
    const productsList = await getUserWishlistProducts(user.id);
    res.json({ products: productsList });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.post("/api/wishlist/toggle", requireAuth, async (req, res) => {
  try {
    const parsed = z2.object({ productId: z2.number().int().positive() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "\u0634\u0646\u0627\u0633\u0647 \u0645\u062D\u0635\u0648\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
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
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.get("/api/orders", requireAuth, async (req, res) => {
  try {
    const user = await ensureUser(req);
    const rows = await listUserOrders(user.id);
    res.json({ orders: rows });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.get("/api/orders/:orderNumber", requireAuth, async (req, res) => {
  try {
    const user = await ensureUser(req);
    const order = await getUserOrderByNumber(user.id, String(req.params.orderNumber || ""));
    if (!order) {
      res.status(404).json({ error: "\u0633\u0641\u0627\u0631\u0634 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." });
      return;
    }
    res.json({ order });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.post("/api/orders", requireAuth, orderRateLimit, async (req, res) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    if (parsed.data.shippingMethod !== "store_pickup" && !parsed.data.shippingAddress) {
      res.status(400).json({ error: "\u0644\u0637\u0641\u0627\u064B \u06CC\u06A9 \u0622\u062F\u0631\u0633 \u0627\u0631\u0633\u0627\u0644 \u0627\u0646\u062A\u062E\u0627\u0628 \u06CC\u0627 \u062B\u0628\u062A \u06A9\u0646\u06CC\u062F." });
      return;
    }
    if (parsed.data.alternateRecipient) {
      if (!parsed.data.recipientName || parsed.data.recipientName.trim().length < 2) {
        res.status(400).json({ error: "\u0646\u0627\u0645 \u0648 \u0646\u0627\u0645 \u062E\u0627\u0646\u0648\u0627\u062F\u06AF\u06CC \u062A\u062D\u0648\u06CC\u0644\u200C\u06AF\u06CC\u0631\u0646\u062F\u0647 \u0627\u0644\u0632\u0627\u0645\u06CC \u0627\u0633\u062A." });
        return;
      }
      if (!parsed.data.recipientPhone || !/^09\d{9}$/.test(parsed.data.recipientPhone)) {
        res.status(400).json({ error: "\u0634\u0645\u0627\u0631\u0647 \u0645\u0648\u0628\u0627\u06CC\u0644 \u062A\u062D\u0648\u06CC\u0644\u200C\u06AF\u06CC\u0631\u0646\u062F\u0647 \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A." });
        return;
      }
    }
    if (parsed.data.needsInvoice && parsed.data.nationalCode) {
      if (!isValidIranNationalCode(parsed.data.nationalCode)) {
        res.status(400).json({ error: "\u06A9\u062F \u0645\u0644\u06CC \u0648\u0627\u0631\u062F\u0634\u062F\u0647 \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A." });
        return;
      }
    }
    const cleanAddress = parsed.data.shippingAddress ? {
      title: parsed.data.shippingAddress.title,
      recipientName: parsed.data.alternateRecipient && parsed.data.recipientName ? parsed.data.recipientName.trim() : parsed.data.shippingAddress.recipientName,
      phone: parsed.data.alternateRecipient && parsed.data.recipientPhone ? parsed.data.recipientPhone : parsed.data.shippingAddress.phone,
      province: parsed.data.shippingAddress.province,
      city: parsed.data.shippingAddress.city,
      addressLine: parsed.data.shippingAddress.addressLine,
      postalCode: parsed.data.shippingAddress.postalCode,
      ...parsed.data.shippingAddress.plaque?.trim() ? { plaque: toEnglishDigits(parsed.data.shippingAddress.plaque.trim()) } : {},
      ...parsed.data.shippingAddress.floor?.trim() ? { floor: toEnglishDigits(parsed.data.shippingAddress.floor.trim()) } : {},
      ...parsed.data.shippingAddress.unit?.trim() ? { unit: toEnglishDigits(parsed.data.shippingAddress.unit.trim()) } : {},
      ...parsed.data.shippingAddress.landmark?.trim() ? { landmark: parsed.data.shippingAddress.landmark.trim() } : {}
    } : null;
    const noteLines = [];
    if (parsed.data.alternateRecipient && parsed.data.recipientName && parsed.data.recipientPhone) {
      noteLines.push(
        `\u062A\u062D\u0648\u06CC\u0644\u200C\u06AF\u06CC\u0631\u0646\u062F\u0647 \u062C\u0627\u06CC\u06AF\u0632\u06CC\u0646: ${parsed.data.recipientName.trim()} (${parsed.data.recipientPhone})`
      );
    }
    if (parsed.data.shippingMethod === "tehran_courier" && parsed.data.deliveryTimeSlot) {
      noteLines.push(`\u0628\u0627\u0632\u0647 \u0632\u0645\u0627\u0646\u06CC \u0627\u0631\u0633\u0627\u0644: ${DELIVERY_TIME_SLOT_LABELS[parsed.data.deliveryTimeSlot]}`);
    }
    if (parsed.data.shippingMethod !== "store_pickup" && parsed.data.callBeforeDelivery) {
      noteLines.push("\u0647\u0645\u0627\u0647\u0646\u06AF\u06CC \u062A\u0644\u0641\u0646\u06CC \u0642\u0628\u0644 \u0627\u0632 \u0627\u0631\u0633\u0627\u0644: \u0628\u0644\u0647");
    }
    if (parsed.data.isGift) {
      noteLines.push("\u0628\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u0647\u062F\u06CC\u0647 (\u0631\u0627\u06CC\u06AF\u0627\u0646): \u0628\u0644\u0647");
      if (parsed.data.giftMessage?.trim()) {
        noteLines.push(`\u0645\u062A\u0646 \u06A9\u0627\u0631\u062A \u0647\u062F\u06CC\u0647: ${parsed.data.giftMessage.trim()}`);
      }
    }
    if (parsed.data.needsInvoice) {
      noteLines.push(
        parsed.data.nationalCode ? `\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0641\u0627\u06A9\u062A\u0648\u0631 \u0631\u0633\u0645\u06CC \u2014 \u06A9\u062F \u0645\u0644\u06CC: ${parsed.data.nationalCode}` : "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0641\u0627\u06A9\u062A\u0648\u0631 \u0631\u0633\u0645\u06CC: \u0628\u0644\u0647"
      );
    }
    if (parsed.data.notes?.trim()) {
      noteLines.push(`\u062A\u0648\u0636\u06CC\u062D\u0627\u062A \u0645\u0634\u062A\u0631\u06CC: ${parsed.data.notes.trim()}`);
    }
    const combinedNotes = noteLines.length > 0 ? noteLines.join("\n").slice(0, 1200) : null;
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
      notes: combinedNotes
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ order: result.order });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.post("/api/orders/:orderNumber/simulate-payment", requireAuth, paymentRateLimit, async (req, res) => {
  try {
    const parsed = paymentActionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "\u0639\u0645\u0644\u06CC\u0627\u062A \u067E\u0631\u062F\u0627\u062E\u062A \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
      return;
    }
    const user = await ensureUser(req);
    const result = await processSimulatedPayment(
      user.id,
      String(req.params.orderNumber || ""),
      parsed.data.action
    );
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ order: result.order });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.get("/api/tickets", requireAuth, async (req, res) => {
  try {
    const user = await ensureUser(req);
    const rows = await listUserTickets(user.id);
    res.json({ tickets: rows });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.post("/api/tickets", requireAuth, contentMutationLimit, async (req, res) => {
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
    const msg = error instanceof Error ? error.message : "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631";
    res.status(500).json({ error: msg });
  }
});
app.use("/api/*", (_req, res) => {
  res.status(404).json({ error: "\u0645\u0633\u06CC\u0631 \u062F\u0631\u062E\u0648\u0627\u0633\u062A\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." });
});
app.use((err, _req, res, _next) => {
  if (err && typeof err === "object" && "type" in err && err.type === "entity.parse.failed") {
    res.status(400).json({ error: "\u0641\u0631\u0645\u062A \u062F\u0627\u062F\u0647\u200C\u0647\u0627\u06CC \u0627\u0631\u0633\u0627\u0644\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." });
    return;
  }
  console.error("Unhandled server error:", err);
  res.status(500).json({ error: "\u062E\u0637\u0627\u06CC \u062F\u0627\u062E\u0644\u06CC \u0633\u0631\u0648\u0631 \u0631\u062E \u062F\u0627\u062F. \u0644\u0637\u0641\u0627\u064B \u0644\u062D\u0638\u0627\u062A\u06CC \u062F\u06CC\u06AF\u0631 \u062F\u0648\u0628\u0627\u0631\u0647 \u062A\u0644\u0627\u0634 \u06A9\u0646\u06CC\u062F." });
});
var serverApp_default = app;
export {
  app,
  serverApp_default as default
};
