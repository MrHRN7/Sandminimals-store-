-- SAND MINIMALS - Neon / PostgreSQL Setup & Public Catalog Seed
-- Paste this entire file into Neon SQL Editor (or run with psql) and click Run.
-- Safe & idempotent: uses CREATE TABLE IF NOT EXISTS and ON CONFLICT DO NOTHING.

BEGIN;

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  full_name TEXT,
  phone TEXT,
  birth_date TEXT,
  role TEXT NOT NULL DEFAULT 'customer',
  crm_note TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_fa TEXT NOT NULL,
  name_en TEXT NOT NULL,
  description TEXT,
  image_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT,
  seo_description TEXT
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  title_fa TEXT NOT NULL,
  title_en TEXT NOT NULL,
  subtitle TEXT,
  description TEXT NOT NULL,
  price INTEGER NOT NULL,
  compare_at_price INTEGER,
  cost_price INTEGER,
  fabric TEXT NOT NULL,
  care_instructions TEXT NOT NULL,
  fit TEXT NOT NULL,
  images JSONB NOT NULL,
  size_guide JSONB NOT NULL,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  related_slugs JSONB NOT NULL DEFAULT '[]'::jsonb,
  seo_title TEXT,
  seo_description TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_new BOOLEAN NOT NULL DEFAULT FALSE,
  is_best_seller BOOLEAN NOT NULL DEFAULT FALSE,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  sales_count INTEGER NOT NULL DEFAULT 0,
  rating_avg REAL NOT NULL DEFAULT 5,
  review_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_variants (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  color_name TEXT NOT NULL,
  color_hex TEXT NOT NULL,
  size TEXT NOT NULL,
  sku TEXT NOT NULL UNIQUE,
  barcode TEXT,
  price_override INTEGER,
  stock INTEGER NOT NULL DEFAULT 0,
  image_url TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  city TEXT,
  rating INTEGER NOT NULL,
  comment TEXT NOT NULL,
  photo_url TEXT,
  is_verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
  is_approved BOOLEAN NOT NULL DEFAULT TRUE,
  is_featured_social BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS addresses (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  province TEXT NOT NULL,
  city TEXT NOT NULL,
  address_line TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wishlist (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS wishlist_user_product_idx ON wishlist (user_id, product_id);

CREATE TABLE IF NOT EXISTS coupons (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  discount_type TEXT NOT NULL,
  discount_value INTEGER NOT NULL,
  min_order_amount INTEGER NOT NULL DEFAULT 0,
  max_discount_amount INTEGER,
  usage_limit INTEGER,
  per_user_limit INTEGER,
  category_slug TEXT,
  product_id INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  shipping_method TEXT NOT NULL,
  shipping_address JSONB,
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending',
  status TEXT NOT NULL DEFAULT 'pending_payment',
  subtotal INTEGER NOT NULL,
  discount_amount INTEGER NOT NULL DEFAULT 0,
  shipping_cost INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER NOT NULL,
  coupon_code TEXT,
  payment_ref_id TEXT,
  tracking_code TEXT,
  notes TEXT,
  internal_note TEXT,
  stock_deducted BOOLEAN NOT NULL DEFAULT FALSE,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  variant_id INTEGER NOT NULL REFERENCES product_variants(id),
  product_title TEXT NOT NULL,
  color_name TEXT NOT NULL,
  size TEXT NOT NULL,
  unit_price INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  image_url TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_number TEXT,
  ticket_type TEXT NOT NULL,
  requested_size TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  admin_response TEXT,
  handled_by_user_id INTEGER,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stock_notifications (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id INTEGER REFERENCES product_variants(id) ON DELETE SET NULL,
  contact TEXT NOT NULL,
  size TEXT,
  color_name TEXT,
  is_notified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  actor_email TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  diff JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS store_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Categories
INSERT INTO categories (id, slug, name_fa, name_en, description, image_url, sort_order, seo_title, seo_description) VALUES (1, 'shirt', 'پیراهن', 'Shirts', 'پیراهن‌های لینن و کتان با تن‌خور آزاد و دوخت دقیق', '/src/assets/images/product_linen_shirt_1797965921441.jpg', 1, NULL, NULL) ON CONFLICT (slug) DO NOTHING;
INSERT INTO categories (id, slug, name_fa, name_en, description, image_url, sort_order, seo_title, seo_description) VALUES (2, 'trousers', 'شلوار', 'Trousers', 'شلوارهای پیلی‌دار و پارچه‌ای مینیمال با ایستایی بی‌نقص', '/src/assets/images/product_tailored_trousers_1797965923376.jpg', 2, NULL, NULL) ON CONFLICT (slug) DO NOTHING;
INSERT INTO categories (id, slug, name_fa, name_en, description, image_url, sort_order, seo_title, seo_description) VALUES (3, 'tshirt', 'تیشرت', 'T-Shirts', 'تیشرت‌های سنگین‌پنبه با یقه ساختاری و فرم جعبه‌ای', '/src/assets/images/product_heavy_tshirt_1797965921945.jpg', 3, NULL, NULL) ON CONFLICT (slug) DO NOTHING;
INSERT INTO categories (id, slug, name_fa, name_en, description, image_url, sort_order, seo_title, seo_description) VALUES (4, 'knitwear', 'بافت', 'Knitwear', 'بافت‌های مرینو و کاموایی نرم در طیف رنگ‌های شنی و خاکی', '/src/assets/images/product_merino_knitwear_1797965922563.jpg', 4, NULL, NULL) ON CONFLICT (slug) DO NOTHING;
INSERT INTO categories (id, slug, name_fa, name_en, description, image_url, sort_order, seo_title, seo_description) VALUES (5, 'autumn-winter', 'پاییزه و زمستانه', 'Autumn / Winter', 'پالتوهای پشمی و اورشرت‌های گرم مناسب لایه‌پوشی', '/src/assets/images/product_autumn_coat_1797965922972.jpg', 5, NULL, NULL) ON CONFLICT (slug) DO NOTHING;

-- Products
INSERT INTO products (id, slug, category_id, title_fa, title_en, subtitle, description, price, compare_at_price, cost_price, fabric, care_instructions, fit, images, size_guide, tags, related_slugs, seo_title, seo_description, is_featured, is_new, is_best_seller, is_archived, sales_count, rating_avg, review_count, created_at) VALUES (1, 'sand-organic-linen-shirt', 1, 'پیراهن لینن ارگانیک سند', 'Sand Organic Linen Shirt', 'لینن طبیعی تنفس‌پذیر با دکمه‌های صدفی', 'پیراهن مردانه دوخته‌شده از پارچه لینن ارگانیک با بافت نرم و ایستایی سبک. طراحی دو جیب سینه با برش آزاد برای استایل کژوال و لایه‌پوشی روی تیشرت سفید ایده‌آل است.', 2150000, 2490000, NULL, '۱۰۰٪ لینن ارگانیک سنگ‌شور شده (۱۸۵ گرم)', 'شستشو با آب سرد (۳۰ درجه) و شوینده ملایم · خشک کردن روی آویز · اتوکشی با بخار ملایم از پشت کار', 'آزاد و مدرن (Relaxed Fit)', '["/src/assets/images/product_linen_shirt_1797965921441.jpg","/src/assets/images/hero_sand_collection_1797965920786.jpg"]'::jsonb, '[{"size":"S","chest":52,"length":72,"sleeve":62,"shoulder":44},{"size":"M","chest":55,"length":74,"sleeve":63,"shoulder":46},{"size":"L","chest":58,"length":76,"sleeve":64,"shoulder":48},{"size":"XL","chest":61,"length":78,"sleeve":65,"shoulder":50},{"size":"XXL","chest":64,"length":80,"sleeve":66,"shoulder":52}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL, NULL, TRUE, TRUE, TRUE, FALSE, 148, 4.9, 2, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (slug) DO NOTHING;
INSERT INTO products (id, slug, category_id, title_fa, title_en, subtitle, description, price, compare_at_price, cost_price, fabric, care_instructions, fit, images, size_guide, tags, related_slugs, seo_title, seo_description, is_featured, is_new, is_best_seller, is_archived, sales_count, rating_avg, review_count, created_at) VALUES (2, 'ecru-double-pleat-trousers', 2, 'شلوار پیلی‌دار کرم اکرُو', 'Ecru Double-Pleat Trousers', 'پارچه پشم‌کتان لطیف با دو پیلی جلو', 'شلوار کلاسیک مدرن با کمر استاندارد و دو پیلی ظریف در جلو که حرکت راحت و فرم شکیل را همزمان فراهم می‌کند. پاچه دم‌پا دوزی‌شده به‌خوبی با لوفر چرمی و کتانی مینیمال ست می‌شود.', 2680000, NULL, NULL, '۶۵٪ کتان شانه‌شده · ۳۵٪ پشم مرینو سبک', 'خشک‌شویی پیشنهادی یا شستشوی ملایم دستی · آویزان کردن با گیره از دم‌پا · اتو با پارچه محافظ', 'راسته و کمی آزاد (Tailored Relaxed)', '["/src/assets/images/product_tailored_trousers_1797965923376.jpg","/src/assets/images/hero_sand_collection_1797965920786.jpg"]'::jsonb, '[{"size":"S","chest":38,"length":99,"sleeve":18,"shoulder":30},{"size":"M","chest":40,"length":101,"sleeve":19,"shoulder":31},{"size":"L","chest":42,"length":103,"sleeve":19,"shoulder":32},{"size":"XL","chest":44,"length":105,"sleeve":20,"shoulder":33},{"size":"XXL","chest":46,"length":106,"sleeve":20,"shoulder":34}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL, NULL, TRUE, TRUE, TRUE, FALSE, 132, 4.8, 2, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (slug) DO NOTHING;
INSERT INTO products (id, slug, category_id, title_fa, title_en, subtitle, description, price, compare_at_price, cost_price, fabric, care_instructions, fit, images, size_guide, tags, related_slugs, seo_title, seo_description, is_featured, is_new, is_best_seller, is_archived, sales_count, rating_avg, review_count, created_at) VALUES (3, 'stone-heavyweight-boxy-tee', 3, 'تیشرت سنگین‌پنبه استون', 'Stone Heavyweight Boxy Tee', 'پنبه ۲۸۰ گرمی با یقه ریب‌دار ضخیم', 'تیشرت پایه‌ای و لوکس برای کمد مینیمال مردانه. بافت متراکم ۲۸۰ گرمی باعث می‌شود هیچ‌گونه دید نداشته باشد و فرم شانه افتاده و یقه ضخیم پس از شستشوهای متعدد تغییر شکل ندهد.', 980000, NULL, NULL, '۱۰۰٪ پنبه ارگانیک کامب‌شده (۲۸۰ گرم بر متر مربع)', 'شستشو پشت‌ورو با آب ۳۰ درجه · عدم استفاده از خشک‌کن حرارتی · خشک کردن در سایه روی سطح صاف', 'باکسی و اوورسایز متعادل (Boxy Fit)', '["/src/assets/images/product_heavy_tshirt_1797965921945.jpg","/src/assets/images/product_tailored_trousers_1797965923376.jpg"]'::jsonb, '[{"size":"S","chest":54,"length":68,"sleeve":22,"shoulder":49},{"size":"M","chest":57,"length":70,"sleeve":23,"shoulder":51},{"size":"L","chest":60,"length":72,"sleeve":24,"shoulder":53},{"size":"XL","chest":63,"length":74,"sleeve":25,"shoulder":55},{"size":"XXL","chest":66,"length":76,"sleeve":26,"shoulder":57}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL, NULL, TRUE, FALSE, TRUE, FALSE, 214, 4.9, 2, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (slug) DO NOTHING;
INSERT INTO products (id, slug, category_id, title_fa, title_en, subtitle, description, price, compare_at_price, cost_price, fabric, care_instructions, fit, images, size_guide, tags, related_slugs, seo_title, seo_description, is_featured, is_new, is_best_seller, is_archived, sales_count, rating_avg, review_count, created_at) VALUES (4, 'camel-ribbed-merino-knit', 4, 'بافت مرینو کِمل راه‌راه', 'Camel Ribbed Merino Sweater', 'پشم مرینو نرم با بافت فیشرمن برجسته', 'بافت گرم و تنفس‌پذیر با طرح راه‌راه برجسته در رنگ شنی گرم. سرآستین‌ها و کشباف پایین کار با بافت فشرده طراحی شده‌اند تا گرمای بدن را حفظ کنند و حس لطیفی روی پوست داشته باشند.', 3150000, 3590000, NULL, '۸۰٪ پشم مرینو لطیف · ۲۰٪ الیاف مقاوم پلی‌آمید', 'شستشوی دستی با آب سرد و شامپو مخصوص پشم · خشک کردن افقی روی حوله · نگهداری تاشده در کمد', 'استاندارد راحت (Regular Fit)', '["/src/assets/images/product_merino_knitwear_1797965922563.jpg","/src/assets/images/product_autumn_coat_1797965922972.jpg"]'::jsonb, '[{"size":"S","chest":51,"length":67,"sleeve":61,"shoulder":43},{"size":"M","chest":54,"length":69,"sleeve":62,"shoulder":45},{"size":"L","chest":57,"length":71,"sleeve":63,"shoulder":47},{"size":"XL","chest":60,"length":73,"sleeve":64,"shoulder":49},{"size":"XXL","chest":63,"length":75,"sleeve":65,"shoulder":51}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL, NULL, TRUE, TRUE, TRUE, FALSE, 165, 5, 1, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (slug) DO NOTHING;
INSERT INTO products (id, slug, category_id, title_fa, title_en, subtitle, description, price, compare_at_price, cost_price, fabric, care_instructions, fit, images, size_guide, tags, related_slugs, seo_title, seo_description, is_featured, is_new, is_best_seller, is_archived, sales_count, rating_avg, review_count, created_at) VALUES (5, 'charcoal-wool-overcoat', 5, 'پالتو پشمی ذغالی ساختارمند', 'Charcoal Structured Wool Overcoat', 'ترکیب پشم طبیعی با آستر ساتن تنفس‌پذیر', 'پالتو شاخص کالکشن پاییزه و زمستانه سند مینیمالز. برش تمیز شانه، یقه برگردان متعادل و دکمه‌های مات همرنگ آن را به انتخابی جاودانه برای استایل روزمره و رسمی تبدیل می‌کند.', 5890000, 6450000, NULL, '۷۵٪ پشم طبیعی برس‌خورده · ۲۵٪ پلی‌استر مقاوم در برابر چروک', 'فقط خشک‌شویی تخصصی · برس‌کشی نرم پس از استفاده · نگهداری روی چوب‌لباسی پهن', 'استاندارد لایه‌پوشی (Tailored Fit)', '["/src/assets/images/product_autumn_coat_1797965922972.jpg","/src/assets/images/product_merino_knitwear_1797965922563.jpg"]'::jsonb, '[{"size":"S","chest":54,"length":98,"sleeve":63,"shoulder":45},{"size":"M","chest":57,"length":100,"sleeve":64,"shoulder":47},{"size":"L","chest":60,"length":102,"sleeve":65,"shoulder":49},{"size":"XL","chest":63,"length":104,"sleeve":66,"shoulder":51},{"size":"XXL","chest":66,"length":106,"sleeve":67,"shoulder":53}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL, NULL, TRUE, TRUE, FALSE, FALSE, 89, 4.9, 1, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (slug) DO NOTHING;
INSERT INTO products (id, slug, category_id, title_fa, title_en, subtitle, description, price, compare_at_price, cost_price, fabric, care_instructions, fit, images, size_guide, tags, related_slugs, seo_title, seo_description, is_featured, is_new, is_best_seller, is_archived, sales_count, rating_avg, review_count, created_at) VALUES (6, 'travertine-linen-overshirt', 5, 'اورشرت تراورتن سند', 'Travertine Linen Overshirt', 'گزینه ایده‌آل برای استایل لایه‌لایه بهار و پاییز', 'اورشرت نیمه‌سنگین با ظاهر مینیمال و جیب سینه کاربردی. طراحی‌شده برای پوشیدن روی تیشرت سنگین‌پنبه یا بافت یقه‌اسکی نازک در روزهای خنک.', 2890000, NULL, NULL, '۶۰٪ لینن ضخیم · ۴۰٪ کتان ارگانیک', 'شستشو با آب سرد · خشک کردن در هوای آزاد · اتوی بخار با دمای متوسط', 'آزاد لایه‌پوشی (Overshirt Fit)', '["/src/assets/images/hero_sand_collection_1797965920786.jpg","/src/assets/images/product_linen_shirt_1797965921441.jpg"]'::jsonb, '[{"size":"S","chest":53,"length":72,"sleeve":62,"shoulder":46},{"size":"M","chest":56,"length":74,"sleeve":63,"shoulder":48},{"size":"L","chest":59,"length":76,"sleeve":64,"shoulder":50},{"size":"XL","chest":62,"length":78,"sleeve":65,"shoulder":52},{"size":"XXL","chest":65,"length":80,"sleeve":66,"shoulder":54}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL, NULL, TRUE, TRUE, TRUE, FALSE, 118, 4.8, 1, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (slug) DO NOTHING;
INSERT INTO products (id, slug, category_id, title_fa, title_en, subtitle, description, price, compare_at_price, cost_price, fabric, care_instructions, fit, images, size_guide, tags, related_slugs, seo_title, seo_description, is_featured, is_new, is_best_seller, is_archived, sales_count, rating_avg, review_count, created_at) VALUES (7, 'oatmeal-mockneck-knit', 4, 'بافت یقه‌اسکی کوتاه جو‌دوسر', 'Oatmeal Ribbed Mock-Neck', 'مناسب زیر پالتو و استایل مونوکروم زمستانه', 'بافت یقه‌نیم‌اسکی نرم با تراکم متوسط که بدون ایجاد حجیم‌شدگی زیر پالتو یا اورشرت می‌نشیند و رنگ خنثی آن با تمام طیف‌های مشکی، سرمه‌ای و کرم هماهنگ است.', 2450000, NULL, NULL, '۷۰٪ مرینو اکسترافاین · ۳۰٪ پنبه ارگانیک', 'شستشوی دستی ملایم با آب سرد · خشک کردن افقی', 'جذب استاندارد (Slim Regular)', '["/src/assets/images/product_autumn_coat_1797965922972.jpg","/src/assets/images/product_merino_knitwear_1797965922563.jpg"]'::jsonb, '[{"size":"S","chest":49,"length":66,"sleeve":61,"shoulder":42},{"size":"M","chest":52,"length":68,"sleeve":62,"shoulder":44},{"size":"L","chest":55,"length":70,"sleeve":63,"shoulder":46},{"size":"XL","chest":58,"length":72,"sleeve":64,"shoulder":48},{"size":"XXL","chest":61,"length":74,"sleeve":65,"shoulder":50}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL, NULL, FALSE, TRUE, FALSE, FALSE, 74, 4.9, 0, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (slug) DO NOTHING;
INSERT INTO products (id, slug, category_id, title_fa, title_en, subtitle, description, price, compare_at_price, cost_price, fabric, care_instructions, fit, images, size_guide, tags, related_slugs, seo_title, seo_description, is_featured, is_new, is_best_seller, is_archived, sales_count, rating_avg, review_count, created_at) VALUES (8, 'obsidian-tailored-trousers', 2, 'شلوار پارچه‌ای مشکی مات', 'Obsidian Tailored Trousers', 'فرم کشیده و تمیز برای استایل شهری و کاری', 'شلوار فاق‌متوسط با دوخت دقیق، جیب‌های جانبی مخفی و پارچه ضدچروک سبک با افت بی‌نقص روی کفش.', 2490000, NULL, NULL, '۶۰٪ ویسکوز تنفس‌پذیر · ۳۶٪ پلی‌استر · ۴٪ الاستین', 'شستشو با آب سرد یا خشک‌شویی · آویزان کردن با چوب‌لباسی مخصوص شلوار', 'راسته مدرن (Modern Straight)', '["/src/assets/images/product_heavy_tshirt_1797965921945.jpg","/src/assets/images/product_tailored_trousers_1797965923376.jpg"]'::jsonb, '[{"size":"S","chest":38,"length":98,"sleeve":17,"shoulder":29},{"size":"M","chest":40,"length":100,"sleeve":18,"shoulder":30},{"size":"L","chest":42,"length":102,"sleeve":18,"shoulder":31},{"size":"XL","chest":44,"length":104,"sleeve":19,"shoulder":32},{"size":"XXL","chest":46,"length":105,"sleeve":19,"shoulder":33}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL, NULL, FALSE, FALSE, TRUE, FALSE, 96, 4.7, 0, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (slug) DO NOTHING;
INSERT INTO products (id, slug, category_id, title_fa, title_en, subtitle, description, price, compare_at_price, cost_price, fabric, care_instructions, fit, images, size_guide, tags, related_slugs, seo_title, seo_description, is_featured, is_new, is_best_seller, is_archived, sales_count, rating_avg, review_count, created_at) VALUES (9, 'ivory-everyday-tee', 3, 'تیشرت کژوال عاجی روزمره', 'Ivory Everyday Cotton Tee', 'لایه پایه ضروری زیر پیراهن، اورشرت و بافت', 'تیشرت یقه گرد نرم و سبک با پنبه سوپیمای تنفس‌پذیر که ایستایی تمیزی داخل شلوار پیلی‌دار یا بیرون آن دارد.', 890000, NULL, NULL, '۱۰۰٪ پنبه سوپیما (۲۲۰ گرم)', 'شستشو با آب ۳۰ درجه · اتو با بخار ملایم', 'استاندارد (Classic Fit)', '["/src/assets/images/product_tailored_trousers_1797965923376.jpg","/src/assets/images/product_heavy_tshirt_1797965921945.jpg"]'::jsonb, '[{"size":"S","chest":51,"length":67,"sleeve":21,"shoulder":44},{"size":"M","chest":54,"length":69,"sleeve":22,"shoulder":46},{"size":"L","chest":57,"length":71,"sleeve":23,"shoulder":48},{"size":"XL","chest":60,"length":73,"sleeve":24,"shoulder":50},{"size":"XXL","chest":63,"length":75,"sleeve":25,"shoulder":52}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL, NULL, FALSE, FALSE, FALSE, FALSE, 108, 4.8, 0, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (slug) DO NOTHING;
INSERT INTO products (id, slug, category_id, title_fa, title_en, subtitle, description, price, compare_at_price, cost_price, fabric, care_instructions, fit, images, size_guide, tags, related_slugs, seo_title, seo_description, is_featured, is_new, is_best_seller, is_archived, sales_count, rating_avg, review_count, created_at) VALUES (10, 'sand-matte-puffer-jacket', 5, 'کاپشن پافر مات سند', 'Sand Matte Down Puffer', 'پافر سبک زمستانه با رویه ضدآب و دکمه مخفی', 'کاپشن پافر مینیمال طراحی‌شده با رویه مات بدون براقیت اضافه و عایق حرارتی سبک. یقه ایستاده گرم و جیب‌های زیپ‌دار مخفی آن را به همراهی بی‌دردسر برای روزهای سرد شهری تبدیل می‌کند.', 4490000, 5600000, NULL, 'رویه پلی‌آمید مات ضدآب · عایق الیاف پرمانند حرارتی', 'شستشو با آب سرد روی دور ملایم · خشک کردن روی سطح صاف با چرخش ملایم', 'آزاد و مناسب لایه‌پوشی (Relaxed Winter Fit)', '["/src/assets/images/winter_puffer_jacket_1797967081465.jpg","/src/assets/images/product_autumn_coat_1797965922972.jpg"]'::jsonb, '[{"size":"S","chest":56,"length":69,"sleeve":62,"shoulder":47},{"size":"M","chest":59,"length":71,"sleeve":63,"shoulder":49},{"size":"L","chest":62,"length":73,"sleeve":64,"shoulder":51},{"size":"XL","chest":65,"length":75,"sleeve":65,"shoulder":53},{"size":"XXL","chest":68,"length":77,"sleeve":66,"shoulder":55}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL, NULL, TRUE, TRUE, TRUE, FALSE, 64, 4.9, 1, '2026-12-22T19:18:22.584Z'::timestamp) ON CONFLICT (slug) DO NOTHING;
INSERT INTO products (id, slug, category_id, title_fa, title_en, subtitle, description, price, compare_at_price, cost_price, fabric, care_instructions, fit, images, size_guide, tags, related_slugs, seo_title, seo_description, is_featured, is_new, is_best_seller, is_archived, sales_count, rating_avg, review_count, created_at) VALUES (11, 'oatmeal-shawl-merino-cardigan', 4, 'کاردیگان یقه شال مرینو اوتمیل', 'Oatmeal Shawl Merino Cardigan', 'بافت ضخیم دکمه‌دار با دکمه‌های شاخ طبیعی', 'ژاکت کاردیگان مجلسی و کژوال دوخته‌شده از کاموای مرینو نرم با بافت راه‌راه ضخیم و یقه شال کلاسیک. انتخابی گرم و لوکس برای پوشیدن روی تیشرت سنگین‌پنبه یا پیراهن لینن.', 2850000, 3550000, NULL, '۸۰٪ پشم مرینو اکسترافاین · ۲۰٪ الیاف مقاوم پلی‌آمید', 'شستشوی دستی ملایم با آب سرد · خشک کردن افقی روی حوله تمیز · نگهداری تاشده', 'استاندارد گرم (Regular Fit)', '["/src/assets/images/winter_wool_cardigan_1797967083830.jpg","/src/assets/images/product_merino_knitwear_1797965922563.jpg"]'::jsonb, '[{"size":"S","chest":52,"length":68,"sleeve":61,"shoulder":44},{"size":"M","chest":55,"length":70,"sleeve":62,"shoulder":46},{"size":"L","chest":58,"length":72,"sleeve":63,"shoulder":48},{"size":"XL","chest":61,"length":74,"sleeve":64,"shoulder":50},{"size":"XXL","chest":64,"length":76,"sleeve":65,"shoulder":52}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL, NULL, TRUE, TRUE, TRUE, FALSE, 52, 5, 1, '2026-12-22T19:18:22.584Z'::timestamp) ON CONFLICT (slug) DO NOTHING;
INSERT INTO products (id, slug, category_id, title_fa, title_en, subtitle, description, price, compare_at_price, cost_price, fabric, care_instructions, fit, images, size_guide, tags, related_slugs, seo_title, seo_description, is_featured, is_new, is_best_seller, is_archived, sales_count, rating_avg, review_count, created_at) VALUES (12, 'camel-double-faced-cashmere-coat', 5, 'پالتو کمل ترمه‌پشم دبل‌فیس', 'Camel Cashmere-Wool Coat', 'شاهکار کالکشن زمستانه با برش خیاطی دقیق', 'پالتو بلند زمستانه در رنگ شنی‌کمل کلاسیک از ترکیب لطیف پشم طبیعی و ترمه کشمیر. آستر سبک و دوخت دست‌دوز لبه‌ها ایستایی مجسمه‌واری به شانه و یقه می‌بخشد.', 6950000, 8900000, NULL, '۷۰٪ پشم طبیعی برس‌خورده · ۲۰٪ کشمیر نرم · ۱۰٪ پلی‌آمید', 'فقط خشک‌شویی تخصصی · برس‌کشی نرم پس از استفاده · آویز روی چوب‌لباسی پهن', 'خیاطی‌شده استاندارد (Tailored Fit)', '["/src/assets/images/winter_cashmere_coat_1797967082445.jpg","/src/assets/images/product_autumn_coat_1797965922972.jpg"]'::jsonb, '[{"size":"S","chest":54,"length":99,"sleeve":63,"shoulder":45},{"size":"M","chest":57,"length":101,"sleeve":64,"shoulder":47},{"size":"L","chest":60,"length":103,"sleeve":65,"shoulder":49},{"size":"XL","chest":63,"length":105,"sleeve":66,"shoulder":51},{"size":"XXL","chest":66,"length":107,"sleeve":67,"shoulder":53}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL, NULL, TRUE, TRUE, TRUE, FALSE, 41, 5, 1, '2026-12-22T19:18:22.584Z'::timestamp) ON CONFLICT (slug) DO NOTHING;
INSERT INTO products (id, slug, category_id, title_fa, title_en, subtitle, description, price, compare_at_price, cost_price, fabric, care_instructions, fit, images, size_guide, tags, related_slugs, seo_title, seo_description, is_featured, is_new, is_best_seller, is_archived, sales_count, rating_avg, review_count, created_at) VALUES (13, 'navy-brushed-flannel-overshirt', 5, 'اورشرت فلانل پشمی سرمه‌ای', 'Midnight Navy Flannel Overshirt', 'بافت برس‌خورده سنگین مناسب پاییز و زمستان', 'اورشرت گرم و بادوام در رنگ سرمه‌ای نیمه‌شب با دو جیب سینه کاربردی و بافت فلانل برس‌خورده. برای لایه‌پوشی روی تیشرت عاجی یا هودی نازک در روزهای سرد طراحی شده است.', 2790000, 3490000, NULL, '۵۵٪ پشم برس‌خورده · ۳۵٪ کتان ارگانیک · ۱۰٪ پلی‌استر مقاوم', 'خشک‌شویی ملایم یا شستشو با آب سرد پشت‌ورو · اتوی بخار متوسط', 'آزاد لایه‌پوشی (Overshirt Fit)', '["/src/assets/images/winter_flannel_overshirt_1797967083564.jpg","/src/assets/images/hero_sand_collection_1797965920786.jpg"]'::jsonb, '[{"size":"S","chest":54,"length":72,"sleeve":62,"shoulder":46},{"size":"M","chest":57,"length":74,"sleeve":63,"shoulder":48},{"size":"L","chest":60,"length":76,"sleeve":64,"shoulder":50},{"size":"XL","chest":63,"length":78,"sleeve":65,"shoulder":52},{"size":"XXL","chest":66,"length":80,"sleeve":66,"shoulder":54}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL, NULL, TRUE, TRUE, FALSE, FALSE, 47, 4.9, 1, '2026-12-22T19:18:22.584Z'::timestamp) ON CONFLICT (slug) DO NOTHING;

-- Product Variants
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (1, 1, 'شنی', '#CFC2B0', 'S', 'SANDOR-SND-S', NULL, NULL, 4, '/src/assets/images/product_linen_shirt_1797965921441.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (2, 1, 'سفید عاجی', '#F2EFE9', 'S', 'SANDOR-IVR-S', NULL, NULL, 4, '/src/assets/images/hero_sand_collection_1797965920786.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (3, 1, 'شنی', '#CFC2B0', 'M', 'SANDOR-SND-M', NULL, NULL, 9, '/src/assets/images/product_linen_shirt_1797965921441.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (4, 1, 'سفید عاجی', '#F2EFE9', 'M', 'SANDOR-IVR-M', NULL, NULL, 9, '/src/assets/images/hero_sand_collection_1797965920786.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (5, 1, 'شنی', '#CFC2B0', 'L', 'SANDOR-SND-L', NULL, NULL, 12, '/src/assets/images/product_linen_shirt_1797965921441.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (6, 1, 'سفید عاجی', '#F2EFE9', 'L', 'SANDOR-IVR-L', NULL, NULL, 12, '/src/assets/images/hero_sand_collection_1797965920786.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (7, 1, 'شنی', '#CFC2B0', 'XL', 'SANDOR-SND-XL', NULL, NULL, 6, '/src/assets/images/product_linen_shirt_1797965921441.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (8, 1, 'سفید عاجی', '#F2EFE9', 'XL', 'SANDOR-IVR-XL', NULL, NULL, 6, '/src/assets/images/hero_sand_collection_1797965920786.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (9, 1, 'شنی', '#CFC2B0', 'XXL', 'SANDOR-SND-XXL', NULL, NULL, 3, '/src/assets/images/product_linen_shirt_1797965921441.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (10, 1, 'سفید عاجی', '#F2EFE9', 'XXL', 'SANDOR-IVR-XXL', NULL, NULL, 3, '/src/assets/images/hero_sand_collection_1797965920786.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (11, 2, 'کرم', '#ECE5D8', 'S', 'TROUS-CRM-S', NULL, NULL, 5, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (12, 2, 'ذغالی', '#2F3133', 'S', 'TROUS-CHR-S', NULL, NULL, 5, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (13, 2, 'کرم', '#ECE5D8', 'M', 'TROUS-CRM-M', NULL, NULL, 8, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (14, 2, 'ذغالی', '#2F3133', 'M', 'TROUS-CHR-M', NULL, NULL, 8, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (15, 2, 'کرم', '#ECE5D8', 'L', 'TROUS-CRM-L', NULL, NULL, 10, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (16, 2, 'ذغالی', '#2F3133', 'L', 'TROUS-CHR-L', NULL, NULL, 10, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (17, 2, 'کرم', '#ECE5D8', 'XL', 'TROUS-CRM-XL', NULL, NULL, 4, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (18, 2, 'ذغالی', '#2F3133', 'XL', 'TROUS-CHR-XL', NULL, NULL, 4, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (19, 2, 'کرم', '#ECE5D8', 'XXL', 'TROUS-CRM-XXL', NULL, NULL, 2, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (20, 2, 'ذغالی', '#2F3133', 'XXL', 'TROUS-CHR-XXL', NULL, NULL, 2, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (21, 3, 'طوسی سنگی', '#8E8A84', 'S', 'BTEE-STN-S', NULL, NULL, 7, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (22, 3, 'سفید عاجی', '#F2EFE9', 'S', 'BTEE-IVR-S', NULL, NULL, 7, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (23, 3, 'مشکی مات', '#1C1C1C', 'S', 'BTEE-BLK-S', NULL, NULL, 7, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (24, 3, 'طوسی سنگی', '#8E8A84', 'M', 'BTEE-STN-M', NULL, NULL, 14, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (25, 3, 'سفید عاجی', '#F2EFE9', 'M', 'BTEE-IVR-M', NULL, NULL, 14, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (26, 3, 'مشکی مات', '#1C1C1C', 'M', 'BTEE-BLK-M', NULL, NULL, 14, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (27, 3, 'طوسی سنگی', '#8E8A84', 'L', 'BTEE-STN-L', NULL, NULL, 15, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (28, 3, 'سفید عاجی', '#F2EFE9', 'L', 'BTEE-IVR-L', NULL, NULL, 15, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (29, 3, 'مشکی مات', '#1C1C1C', 'L', 'BTEE-BLK-L', NULL, NULL, 15, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (30, 3, 'طوسی سنگی', '#8E8A84', 'XL', 'BTEE-STN-XL', NULL, NULL, 9, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (31, 3, 'سفید عاجی', '#F2EFE9', 'XL', 'BTEE-IVR-XL', NULL, NULL, 9, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (32, 3, 'مشکی مات', '#1C1C1C', 'XL', 'BTEE-BLK-XL', NULL, NULL, 9, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (33, 3, 'طوسی سنگی', '#8E8A84', 'XXL', 'BTEE-STN-XXL', NULL, NULL, 4, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (34, 3, 'سفید عاجی', '#F2EFE9', 'XXL', 'BTEE-IVR-XXL', NULL, NULL, 4, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (35, 3, 'مشکی مات', '#1C1C1C', 'XXL', 'BTEE-BLK-XXL', NULL, NULL, 4, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (36, 4, 'شنی گرم', '#BFA382', 'S', 'KNIT-CML-S', NULL, NULL, 3, '/src/assets/images/product_merino_knitwear_1797965922563.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (37, 4, 'کرم', '#D8CEC0', 'S', 'KNIT-OAT-S', NULL, NULL, 3, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (38, 4, 'شنی گرم', '#BFA382', 'M', 'KNIT-CML-M', NULL, NULL, 7, '/src/assets/images/product_merino_knitwear_1797965922563.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (39, 4, 'کرم', '#D8CEC0', 'M', 'KNIT-OAT-M', NULL, NULL, 7, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (40, 4, 'شنی گرم', '#BFA382', 'L', 'KNIT-CML-L', NULL, NULL, 9, '/src/assets/images/product_merino_knitwear_1797965922563.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (41, 4, 'کرم', '#D8CEC0', 'L', 'KNIT-OAT-L', NULL, NULL, 9, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (42, 4, 'شنی گرم', '#BFA382', 'XL', 'KNIT-CML-XL', NULL, NULL, 5, '/src/assets/images/product_merino_knitwear_1797965922563.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (43, 4, 'کرم', '#D8CEC0', 'XL', 'KNIT-OAT-XL', NULL, NULL, 5, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (44, 4, 'شنی گرم', '#BFA382', 'XXL', 'KNIT-CML-XXL', NULL, NULL, 2, '/src/assets/images/product_merino_knitwear_1797965922563.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (45, 4, 'کرم', '#D8CEC0', 'XXL', 'KNIT-OAT-XXL', NULL, NULL, 2, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (46, 5, 'مشکی ذغالی', '#222426', 'S', 'COAT-CHR-S', NULL, NULL, 2, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (47, 5, 'سرمه‌ای تیره', '#1E2A3A', 'S', 'COAT-NVY-S', NULL, NULL, 2, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (48, 5, 'مشکی ذغالی', '#222426', 'M', 'COAT-CHR-M', NULL, NULL, 5, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (49, 5, 'سرمه‌ای تیره', '#1E2A3A', 'M', 'COAT-NVY-M', NULL, NULL, 5, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (50, 5, 'مشکی ذغالی', '#222426', 'L', 'COAT-CHR-L', NULL, NULL, 6, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (51, 5, 'سرمه‌ای تیره', '#1E2A3A', 'L', 'COAT-NVY-L', NULL, NULL, 6, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (52, 5, 'مشکی ذغالی', '#222426', 'XL', 'COAT-CHR-XL', NULL, NULL, 3, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (53, 5, 'سرمه‌ای تیره', '#1E2A3A', 'XL', 'COAT-NVY-XL', NULL, NULL, 3, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (54, 5, 'مشکی ذغالی', '#222426', 'XXL', 'COAT-CHR-XXL', NULL, NULL, 1, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (55, 5, 'سرمه‌ای تیره', '#1E2A3A', 'XXL', 'COAT-NVY-XXL', NULL, NULL, 1, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (56, 6, 'شنی', '#C8B9A6', 'S', 'OVR-SND-S', NULL, NULL, 4, '/src/assets/images/hero_sand_collection_1797965920786.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (57, 6, 'کرم', '#ECE5D8', 'S', 'OVR-CRM-S', NULL, NULL, 4, '/src/assets/images/product_linen_shirt_1797965921441.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (58, 6, 'شنی', '#C8B9A6', 'M', 'OVR-SND-M', NULL, NULL, 8, '/src/assets/images/hero_sand_collection_1797965920786.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (59, 6, 'کرم', '#ECE5D8', 'M', 'OVR-CRM-M', NULL, NULL, 8, '/src/assets/images/product_linen_shirt_1797965921441.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (60, 6, 'شنی', '#C8B9A6', 'L', 'OVR-SND-L', NULL, NULL, 11, '/src/assets/images/hero_sand_collection_1797965920786.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (61, 6, 'کرم', '#ECE5D8', 'L', 'OVR-CRM-L', NULL, NULL, 11, '/src/assets/images/product_linen_shirt_1797965921441.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (62, 6, 'شنی', '#C8B9A6', 'XL', 'OVR-SND-XL', NULL, NULL, 5, '/src/assets/images/hero_sand_collection_1797965920786.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (63, 6, 'کرم', '#ECE5D8', 'XL', 'OVR-CRM-XL', NULL, NULL, 5, '/src/assets/images/product_linen_shirt_1797965921441.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (64, 6, 'شنی', '#C8B9A6', 'XXL', 'OVR-SND-XXL', NULL, NULL, 2, '/src/assets/images/hero_sand_collection_1797965920786.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (65, 6, 'کرم', '#ECE5D8', 'XXL', 'OVR-CRM-XXL', NULL, NULL, 2, '/src/assets/images/product_linen_shirt_1797965921441.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (66, 7, 'کرم', '#CFC4B4', 'S', 'MOCK-OAT-S', NULL, NULL, 4, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (67, 7, 'طوسی سنگی', '#8E8A84', 'S', 'MOCK-STN-S', NULL, NULL, 4, '/src/assets/images/product_merino_knitwear_1797965922563.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (68, 7, 'کرم', '#CFC4B4', 'M', 'MOCK-OAT-M', NULL, NULL, 6, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (69, 7, 'طوسی سنگی', '#8E8A84', 'M', 'MOCK-STN-M', NULL, NULL, 6, '/src/assets/images/product_merino_knitwear_1797965922563.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (70, 7, 'کرم', '#CFC4B4', 'L', 'MOCK-OAT-L', NULL, NULL, 8, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (71, 7, 'طوسی سنگی', '#8E8A84', 'L', 'MOCK-STN-L', NULL, NULL, 8, '/src/assets/images/product_merino_knitwear_1797965922563.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (72, 7, 'کرم', '#CFC4B4', 'XL', 'MOCK-OAT-XL', NULL, NULL, 4, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (73, 7, 'طوسی سنگی', '#8E8A84', 'XL', 'MOCK-STN-XL', NULL, NULL, 4, '/src/assets/images/product_merino_knitwear_1797965922563.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (74, 7, 'کرم', '#CFC4B4', 'XXL', 'MOCK-OAT-XXL', NULL, NULL, 0, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (75, 7, 'طوسی سنگی', '#8E8A84', 'XXL', 'MOCK-STN-XXL', NULL, NULL, 0, '/src/assets/images/product_merino_knitwear_1797965922563.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (76, 8, 'مشکی مات', '#1A1A1A', 'S', 'OBTR-BLK-S', NULL, NULL, 3, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (77, 8, 'سرمه‌ای تیره', '#1E2A3A', 'S', 'OBTR-NVY-S', NULL, NULL, 3, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (78, 8, 'مشکی مات', '#1A1A1A', 'M', 'OBTR-BLK-M', NULL, NULL, 9, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (79, 8, 'سرمه‌ای تیره', '#1E2A3A', 'M', 'OBTR-NVY-M', NULL, NULL, 9, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (80, 8, 'مشکی مات', '#1A1A1A', 'L', 'OBTR-BLK-L', NULL, NULL, 10, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (81, 8, 'سرمه‌ای تیره', '#1E2A3A', 'L', 'OBTR-NVY-L', NULL, NULL, 10, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (82, 8, 'مشکی مات', '#1A1A1A', 'XL', 'OBTR-BLK-XL', NULL, NULL, 5, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (83, 8, 'سرمه‌ای تیره', '#1E2A3A', 'XL', 'OBTR-NVY-XL', NULL, NULL, 5, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (84, 8, 'مشکی مات', '#1A1A1A', 'XXL', 'OBTR-BLK-XXL', NULL, NULL, 3, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (85, 8, 'سرمه‌ای تیره', '#1E2A3A', 'XXL', 'OBTR-NVY-XXL', NULL, NULL, 3, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (86, 9, 'سفید عاجی', '#F2EFE9', 'S', 'IVTE-IVR-S', NULL, NULL, 6, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (87, 9, 'شنی', '#C8B9A6', 'S', 'IVTE-SND-S', NULL, NULL, 6, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (88, 9, 'سفید عاجی', '#F2EFE9', 'M', 'IVTE-IVR-M', NULL, NULL, 12, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (89, 9, 'شنی', '#C8B9A6', 'M', 'IVTE-SND-M', NULL, NULL, 12, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (90, 9, 'سفید عاجی', '#F2EFE9', 'L', 'IVTE-IVR-L', NULL, NULL, 14, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (91, 9, 'شنی', '#C8B9A6', 'L', 'IVTE-SND-L', NULL, NULL, 14, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (92, 9, 'سفید عاجی', '#F2EFE9', 'XL', 'IVTE-IVR-XL', NULL, NULL, 8, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (93, 9, 'شنی', '#C8B9A6', 'XL', 'IVTE-SND-XL', NULL, NULL, 8, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (94, 9, 'سفید عاجی', '#F2EFE9', 'XXL', 'IVTE-IVR-XXL', NULL, NULL, 5, '/src/assets/images/product_tailored_trousers_1797965923376.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (95, 9, 'شنی', '#C8B9A6', 'XXL', 'IVTE-SND-XXL', NULL, NULL, 5, '/src/assets/images/product_heavy_tshirt_1797965921945.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (96, 10, 'شنی', '#B7A99A', 'S', 'PUFF-SND-S', NULL, NULL, 3, '/src/assets/images/winter_puffer_jacket_1797967081465.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (97, 10, 'ذغالی', '#2F3133', 'S', 'PUFF-CHR-S', NULL, NULL, 3, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (98, 10, 'شنی', '#B7A99A', 'M', 'PUFF-SND-M', NULL, NULL, 6, '/src/assets/images/winter_puffer_jacket_1797967081465.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (99, 10, 'ذغالی', '#2F3133', 'M', 'PUFF-CHR-M', NULL, NULL, 6, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (100, 10, 'شنی', '#B7A99A', 'L', 'PUFF-SND-L', NULL, NULL, 8, '/src/assets/images/winter_puffer_jacket_1797967081465.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (101, 10, 'ذغالی', '#2F3133', 'L', 'PUFF-CHR-L', NULL, NULL, 8, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (102, 10, 'شنی', '#B7A99A', 'XL', 'PUFF-SND-XL', NULL, NULL, 5, '/src/assets/images/winter_puffer_jacket_1797967081465.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (103, 10, 'ذغالی', '#2F3133', 'XL', 'PUFF-CHR-XL', NULL, NULL, 5, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (104, 10, 'شنی', '#B7A99A', 'XXL', 'PUFF-SND-XXL', NULL, NULL, 2, '/src/assets/images/winter_puffer_jacket_1797967081465.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (105, 10, 'ذغالی', '#2F3133', 'XXL', 'PUFF-CHR-XXL', NULL, NULL, 2, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (106, 11, 'کرم', '#E3DACB', 'S', 'CARD-OAT-S', NULL, NULL, 4, '/src/assets/images/winter_wool_cardigan_1797967083830.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (107, 11, 'شنی گرم', '#BFA382', 'S', 'CARD-CML-S', NULL, NULL, 4, '/src/assets/images/product_merino_knitwear_1797965922563.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (108, 11, 'کرم', '#E3DACB', 'M', 'CARD-OAT-M', NULL, NULL, 7, '/src/assets/images/winter_wool_cardigan_1797967083830.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (109, 11, 'شنی گرم', '#BFA382', 'M', 'CARD-CML-M', NULL, NULL, 7, '/src/assets/images/product_merino_knitwear_1797965922563.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (110, 11, 'کرم', '#E3DACB', 'L', 'CARD-OAT-L', NULL, NULL, 9, '/src/assets/images/winter_wool_cardigan_1797967083830.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (111, 11, 'شنی گرم', '#BFA382', 'L', 'CARD-CML-L', NULL, NULL, 9, '/src/assets/images/product_merino_knitwear_1797965922563.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (112, 11, 'کرم', '#E3DACB', 'XL', 'CARD-OAT-XL', NULL, NULL, 4, '/src/assets/images/winter_wool_cardigan_1797967083830.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (113, 11, 'شنی گرم', '#BFA382', 'XL', 'CARD-CML-XL', NULL, NULL, 4, '/src/assets/images/product_merino_knitwear_1797965922563.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (114, 11, 'کرم', '#E3DACB', 'XXL', 'CARD-OAT-XXL', NULL, NULL, 2, '/src/assets/images/winter_wool_cardigan_1797967083830.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (115, 11, 'شنی گرم', '#BFA382', 'XXL', 'CARD-CML-XXL', NULL, NULL, 2, '/src/assets/images/product_merino_knitwear_1797965922563.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (116, 12, 'شنی گرم', '#C5A989', 'S', 'CCOT-CML-S', NULL, NULL, 2, '/src/assets/images/winter_cashmere_coat_1797967082445.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (117, 12, 'مشکی مات', '#1C1C1C', 'S', 'CCOT-BLK-S', NULL, NULL, 2, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (118, 12, 'شنی گرم', '#C5A989', 'M', 'CCOT-CML-M', NULL, NULL, 4, '/src/assets/images/winter_cashmere_coat_1797967082445.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (119, 12, 'مشکی مات', '#1C1C1C', 'M', 'CCOT-BLK-M', NULL, NULL, 4, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (120, 12, 'شنی گرم', '#C5A989', 'L', 'CCOT-CML-L', NULL, NULL, 5, '/src/assets/images/winter_cashmere_coat_1797967082445.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (121, 12, 'مشکی مات', '#1C1C1C', 'L', 'CCOT-BLK-L', NULL, NULL, 5, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (122, 12, 'شنی گرم', '#C5A989', 'XL', 'CCOT-CML-XL', NULL, NULL, 3, '/src/assets/images/winter_cashmere_coat_1797967082445.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (123, 12, 'مشکی مات', '#1C1C1C', 'XL', 'CCOT-BLK-XL', NULL, NULL, 3, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (124, 12, 'شنی گرم', '#C5A989', 'XXL', 'CCOT-CML-XXL', NULL, NULL, 1, '/src/assets/images/winter_cashmere_coat_1797967082445.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (125, 12, 'مشکی مات', '#1C1C1C', 'XXL', 'CCOT-BLK-XXL', NULL, NULL, 1, '/src/assets/images/product_autumn_coat_1797965922972.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (126, 13, 'سرمه‌ای تیره', '#182438', 'S', 'FLNL-NVY-S', NULL, NULL, 4, '/src/assets/images/winter_flannel_overshirt_1797967083564.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (127, 13, 'شنی', '#C8B9A6', 'S', 'FLNL-SND-S', NULL, NULL, 4, '/src/assets/images/hero_sand_collection_1797965920786.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (128, 13, 'سرمه‌ای تیره', '#182438', 'M', 'FLNL-NVY-M', NULL, NULL, 8, '/src/assets/images/winter_flannel_overshirt_1797967083564.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (129, 13, 'شنی', '#C8B9A6', 'M', 'FLNL-SND-M', NULL, NULL, 8, '/src/assets/images/hero_sand_collection_1797965920786.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (130, 13, 'سرمه‌ای تیره', '#182438', 'L', 'FLNL-NVY-L', NULL, NULL, 10, '/src/assets/images/winter_flannel_overshirt_1797967083564.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (131, 13, 'شنی', '#C8B9A6', 'L', 'FLNL-SND-L', NULL, NULL, 10, '/src/assets/images/hero_sand_collection_1797965920786.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (132, 13, 'سرمه‌ای تیره', '#182438', 'XL', 'FLNL-NVY-XL', NULL, NULL, 6, '/src/assets/images/winter_flannel_overshirt_1797967083564.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (133, 13, 'شنی', '#C8B9A6', 'XL', 'FLNL-SND-XL', NULL, NULL, 6, '/src/assets/images/hero_sand_collection_1797965920786.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (134, 13, 'سرمه‌ای تیره', '#182438', 'XXL', 'FLNL-NVY-XXL', NULL, NULL, 2, '/src/assets/images/winter_flannel_overshirt_1797967083564.jpg') ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, barcode, price_override, stock, image_url) VALUES (135, 13, 'شنی', '#C8B9A6', 'XXL', 'FLNL-SND-XXL', NULL, NULL, 2, '/src/assets/images/hero_sand_collection_1797965920786.jpg') ON CONFLICT (sku) DO NOTHING;

-- Public Approved Reviews (anonymized, no user_id)
INSERT INTO reviews (id, product_id, user_id, author_name, city, rating, comment, photo_url, is_verified_purchase, is_approved, is_featured_social, sort_order, created_at) VALUES (1, 1, NULL, 'آرش مرادی', 'تهران', 5, 'کیفیت لینن و دوخت دکمه‌های صدفی فوق‌العاده است. با پیک فوری همون روز تحویل گرفتم، رنگ شنی دقیقاً مثل عکس بود.', NULL, TRUE, TRUE, FALSE, 0, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (id) DO NOTHING;
INSERT INTO reviews (id, product_id, user_id, author_name, city, rating, comment, photo_url, is_verified_purchase, is_approved, is_featured_social, sort_order, created_at) VALUES (2, 1, NULL, 'سهراب فرهادی', 'اصفهان', 5, 'تن‌خور آزاد و شیکی داره. طبق جدول سایز سفارش دادم و دقیق اندازه شد.', NULL, TRUE, TRUE, FALSE, 0, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (id) DO NOTHING;
INSERT INTO reviews (id, product_id, user_id, author_name, city, rating, comment, photo_url, is_verified_purchase, is_approved, is_featured_social, sort_order, created_at) VALUES (3, 2, NULL, 'امیرحسین نادری', 'تهران', 5, 'ایستایی پیلی‌ها بی‌نقصه، حضوری از فروشگاه سلطان آباد خرید کردم و برخورد پرسنل خیلی حرفه‌ای بود.', NULL, TRUE, TRUE, FALSE, 0, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (id) DO NOTHING;
INSERT INTO reviews (id, product_id, user_id, author_name, city, rating, comment, photo_url, is_verified_purchase, is_approved, is_featured_social, sort_order, created_at) VALUES (4, 2, NULL, 'پویا شریفی', 'شیراز', 4, 'پارچه خیلی خوش‌فرمه و بسته‌بندی مینیمال و مرتب داشت.', NULL, TRUE, TRUE, FALSE, 0, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (id) DO NOTHING;
INSERT INTO reviews (id, product_id, user_id, author_name, city, rating, comment, photo_url, is_verified_purchase, is_approved, is_featured_social, sort_order, created_at) VALUES (5, 3, NULL, 'کیان رحیمی', 'کرج', 5, 'چندین بار شستم، یقه اصلاً وا نرفته. ضخامت پارچه دقیقاً حس برندهای خارجی رو میده.', NULL, TRUE, TRUE, FALSE, 0, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (id) DO NOTHING;
INSERT INTO reviews (id, product_id, user_id, author_name, city, rating, comment, photo_url, is_verified_purchase, is_approved, is_featured_social, sort_order, created_at) VALUES (6, 3, NULL, 'میلاد کاظمی', 'مشهد', 5, 'دو رنگ طوسی سنگی و عاجی خریدم، هر دو عالی هستن و ارسال سریع بود.', NULL, TRUE, TRUE, FALSE, 0, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (id) DO NOTHING;
INSERT INTO reviews (id, product_id, user_id, author_name, city, rating, comment, photo_url, is_verified_purchase, is_approved, is_featured_social, sort_order, created_at) VALUES (7, 4, NULL, 'فرزاد یگانه', 'تهران', 5, 'بسیار گرم و لطیف بدون هیچ‌گونه خارش روی پوست. برای پاییز و زمستان انتخاب اولمه.', NULL, TRUE, TRUE, FALSE, 0, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (id) DO NOTHING;
INSERT INTO reviews (id, product_id, user_id, author_name, city, rating, comment, photo_url, is_verified_purchase, is_approved, is_featured_social, sort_order, created_at) VALUES (8, 5, NULL, 'نیما توکلی', 'تبریز', 5, 'برش شانه و کیفیت آستر عالیه. روی بافت کرم فوق‌العاده شیک میشه.', NULL, TRUE, TRUE, FALSE, 0, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (id) DO NOTHING;
INSERT INTO reviews (id, product_id, user_id, author_name, city, rating, comment, photo_url, is_verified_purchase, is_approved, is_featured_social, sort_order, created_at) VALUES (9, 6, NULL, 'دانیال خسروی', 'تهران', 5, 'بهترین اورشرت مینیمالی که تا حالا خریدم، خیلی کاربردی و خوش‌دوخته.', NULL, TRUE, TRUE, FALSE, 0, '2026-12-22T19:02:10.879Z'::timestamp) ON CONFLICT (id) DO NOTHING;
INSERT INTO reviews (id, product_id, user_id, author_name, city, rating, comment, photo_url, is_verified_purchase, is_approved, is_featured_social, sort_order, created_at) VALUES (10, 13, NULL, 'علیرضا فلاح', 'تبریز', 5, 'ضخامت پارچه فلانل برای هوای سرد عالیه و روی تیشرت سفید خیلی مرتب می‌شینه.', NULL, TRUE, TRUE, FALSE, 0, '2026-12-22T19:18:22.584Z'::timestamp) ON CONFLICT (id) DO NOTHING;
INSERT INTO reviews (id, product_id, user_id, author_name, city, rating, comment, photo_url, is_verified_purchase, is_approved, is_featured_social, sort_order, created_at) VALUES (11, 12, NULL, 'مهدی ساعدی', 'تهران', 5, 'دوخت و رنگ کمل این پالتو با مدل‌های خارجی برابری می‌کنه. با ارسال فوری همون روز رسید.', NULL, TRUE, TRUE, TRUE, 0, '2026-12-22T19:18:22.584Z'::timestamp) ON CONFLICT (id) DO NOTHING;
INSERT INTO reviews (id, product_id, user_id, author_name, city, rating, comment, photo_url, is_verified_purchase, is_approved, is_featured_social, sort_order, created_at) VALUES (12, 11, NULL, 'بابک محسنی', 'شیراز', 5, 'یقه شال و دکمه‌های چوبی ظاهر فوق‌العاده لوکسی میدن، بسیار گرم و نرمه.', NULL, TRUE, TRUE, FALSE, 0, '2026-12-22T19:18:22.584Z'::timestamp) ON CONFLICT (id) DO NOTHING;
INSERT INTO reviews (id, product_id, user_id, author_name, city, rating, comment, photo_url, is_verified_purchase, is_approved, is_featured_social, sort_order, created_at) VALUES (13, 10, NULL, 'رضا اکبری', 'تهران', 5, 'رویه مات خیلی شیکی داره و اصلاً پف بیش از حد نداره. در تخفیف زمستانه ارزش خریدش عالیه.', NULL, TRUE, TRUE, FALSE, 0, '2026-12-22T19:18:22.584Z'::timestamp) ON CONFLICT (id) DO NOTHING;

-- Public Store Settings
INSERT INTO store_settings (key, value, updated_at) VALUES ('contact', '{"phone":"09037892124","address":"تهران، سلطان آباد، چهارراه، خیابان مدرسه","whatsapp":"989037892124","instagram":"sandminimals","hoursFriday":"جمعه ۱۶:۰۰ تا ۲۱:۳۰","hoursWeekday":"شنبه تا پنجشنبه ۱۱:۰۰ تا ۲۱:۳۰"}'::jsonb, '2026-12-22T19:32:35.438Z'::timestamp) ON CONFLICT (key) DO NOTHING;
INSERT INTO store_settings (key, value, updated_at) VALUES ('shipping', '{"postExpressRate":120000,"tehranCourierRate":95000,"postExpressEnabled":true,"storePickupEnabled":true,"tehranCourierEnabled":true,"freeShippingThreshold":3500000}'::jsonb, '2026-12-22T19:32:35.438Z'::timestamp) ON CONFLICT (key) DO NOTHING;
INSERT INTO store_settings (key, value, updated_at) VALUES ('faqs', '{"items":[{"answer":"سفارش‌های تهران با پیک فوری همان‌روز یا روز کاری بعد و سفارش‌های شهرستان با پست پیشتاز/تیپاکس ظرف ۲ تا ۴ روز کاری ارسال می‌شوند.","question":"نحوه ارسال فوری در تهران و شهرستان چگونه است؟"},{"answer":"تا ۷ روز پس از تحویل، در صورت استفاده نشدن و سالم بودن تگ، می‌توانید از پنل کاربری درخواست تعویض سایز ثبت کنید.","question":"شرایط تعویض سایز چیست؟"},{"answer":"بله، همه روزه در شعبه حضوری تهران، سلطان آباد، چهارراه، خیابان مدرسه میزبان شما هستیم.","question":"آیا امکان خرید حضوری وجود دارد؟"}]}'::jsonb, '2026-12-22T19:32:35.438Z'::timestamp) ON CONFLICT (key) DO NOTHING;
INSERT INTO store_settings (key, value, updated_at) VALUES ('policies', '{"privacy":"اطلاعات تماس، نشانی و تاریخچه سفارش‌های مشتریان صرفاً برای پردازش سفارش و پشتیبانی نگهداری می‌شود و در اختیار اشخاص ثالث قرار نمی‌گیرد.","returns":"امکان تعویض سایز و مرجوعی تا ۷ روز پس از تحویل کالا با حفظ شرایط اولیه و تگ برند فراهم است."}'::jsonb, '2026-12-22T19:32:35.438Z'::timestamp) ON CONFLICT (key) DO NOTHING;
INSERT INTO store_settings (key, value, updated_at) VALUES ('banners', '{"items":[{"id":"hero-main","title":"کالکشن جدید سند مینیمالز","endsAt":"","ctaLabel":"مشاهده کالکشن","isActive":true,"startsAt":"","subtitle":"استایل مینیمال مردانه در پالت شنی و خنثی","targetCategory":"all"},{"id":"winter-sale","title":"تخفیف ویژه کالکشن زمستانه","endsAt":"","ctaLabel":"مشاهده تخفیف‌ها","isActive":true,"startsAt":"","subtitle":"پالتو، پافر مات و کاردیگان مرینو","targetCategory":"autumn-winter"}],"highlights":[{"id":"h1","label":"پاییزه","category":"autumn-winter","isActive":true},{"id":"h2","label":"بافت","category":"knitwear","isActive":true},{"id":"h3","label":"پیراهن","category":"shirt","isActive":true},{"id":"h4","label":"شلوار","category":"trousers","isActive":true},{"id":"h5","label":"تیشرت","category":"tshirt","isActive":true}]}'::jsonb, '2026-12-22T19:32:35.438Z'::timestamp) ON CONFLICT (key) DO NOTHING;

-- Sync sequences
SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1), (SELECT COUNT(*) > 0 FROM users));
SELECT setval(pg_get_serial_sequence('categories', 'id'), COALESCE((SELECT MAX(id) FROM categories), 1), (SELECT COUNT(*) > 0 FROM categories));
SELECT setval(pg_get_serial_sequence('products', 'id'), COALESCE((SELECT MAX(id) FROM products), 1), (SELECT COUNT(*) > 0 FROM products));
SELECT setval(pg_get_serial_sequence('product_variants', 'id'), COALESCE((SELECT MAX(id) FROM product_variants), 1), (SELECT COUNT(*) > 0 FROM product_variants));
SELECT setval(pg_get_serial_sequence('reviews', 'id'), COALESCE((SELECT MAX(id) FROM reviews), 1), (SELECT COUNT(*) > 0 FROM reviews));
SELECT setval(pg_get_serial_sequence('addresses', 'id'), COALESCE((SELECT MAX(id) FROM addresses), 1), (SELECT COUNT(*) > 0 FROM addresses));
SELECT setval(pg_get_serial_sequence('wishlist', 'id'), COALESCE((SELECT MAX(id) FROM wishlist), 1), (SELECT COUNT(*) > 0 FROM wishlist));
SELECT setval(pg_get_serial_sequence('coupons', 'id'), COALESCE((SELECT MAX(id) FROM coupons), 1), (SELECT COUNT(*) > 0 FROM coupons));
SELECT setval(pg_get_serial_sequence('orders', 'id'), COALESCE((SELECT MAX(id) FROM orders), 1), (SELECT COUNT(*) > 0 FROM orders));
SELECT setval(pg_get_serial_sequence('order_items', 'id'), COALESCE((SELECT MAX(id) FROM order_items), 1), (SELECT COUNT(*) > 0 FROM order_items));
SELECT setval(pg_get_serial_sequence('support_tickets', 'id'), COALESCE((SELECT MAX(id) FROM support_tickets), 1), (SELECT COUNT(*) > 0 FROM support_tickets));
SELECT setval(pg_get_serial_sequence('stock_notifications', 'id'), COALESCE((SELECT MAX(id) FROM stock_notifications), 1), (SELECT COUNT(*) > 0 FROM stock_notifications));
SELECT setval(pg_get_serial_sequence('audit_logs', 'id'), COALESCE((SELECT MAX(id) FROM audit_logs), 1), (SELECT COUNT(*) > 0 FROM audit_logs));

COMMIT;
