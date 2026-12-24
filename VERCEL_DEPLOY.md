# راهنمای دیپلوی SAND MINIMALS روی Vercel

این پروژه برای اجرا روی **Vercel** (فرانت‌اند استاتیک Vite + بک‌اند Express به‌صورت Serverless Function در `api/index.mjs`) آماده شده است.

## ۱. ساخت / دریافت فایل پروژه
پس از دانلود ZIP پروژه (یا پوش کردن آن روی GitHub)، پوشه اصلی پروژه شامل فایل‌های زیر آماده است:
- `vercel.json` (تنظیمات build، routeهای `/api/*`، `/robots.txt`، `/sitemap.xml`، fallback صفحات SPA و هدرهای امنیتی)
- `api/index.mjs` (بک‌اند Express باندل‌شده که در هر build روی Vercel دوباره تولید می‌شود)
- `.vercelignore` (حذف فایل‌های اضافی و حساس از آپلود)

## ۲. روش دیپلوی در Vercel
داشبورد وب Vercel معمولاً به‌صورت مستقیم فایل ZIP را برای بیلد Full-Stack قبول نمی‌کند؛ یکی از این دو روش را استفاده کنید:
- **روش پیشنهادی (GitHub):** فایل‌های پروژه را در یک مخزن GitHub قرار دهید و از داشبورد Vercel گزینه **Add New → Project** را بزنید و مخزن را Import کنید.
- **روش مستقیم با CLI:** فایل ZIP را اکسترکت کنید، وارد پوشه پروژه شوید و اجرا کنید:
  ```bash
  npm i -g vercel
  vercel --prod
  ```

## ۳. متغیرهای محیطی الزامی در Vercel (Settings → Environment Variables)
- `DATABASE_URL`: لینک اتصال دیتابیس PostgreSQL ابری (مثل Neon، Supabase یا Vercel Postgres) همراه با `?sslmode=require`
- `APP_URL`: آدرس نهایی سایت (مثلاً `https://sandminimals.vercel.app` یا دامنه اختصاصی شما)
- `ADMIN_OWNER_EMAIL`: ایمیل مالک پنل ادمین (پیش‌فرض: `hrn.master22@gmail.com`)

> اختیاری: اگر پروژه Firebase جدیدی ساختید، `FIREBASE_PROJECT_ID` را تنظیم کنید (در غیر این صورت از `firebase-applet-config.json` خوانده می‌شود).

## ۴. راه‌اندازی جداول دیتابیس (فقط یک‌بار برای دیتابیس جدید)
```bash
DATABASE_URL="postgresql://..." npx drizzle-kit push --config=src/db/drizzle.config.ts
```

## ۵. نکته مهم درباره ورود با Google (Firebase Auth)
در کنسول Firebase بخش **Authentication → Settings → Authorized domains** دامنه نهایی Vercel (مثل `your-project.vercel.app` و دامنه اختصاصی) را اضافه کنید تا ورود با گوگل بدون خطا کار کند.
