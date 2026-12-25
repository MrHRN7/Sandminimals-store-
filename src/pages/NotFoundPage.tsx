import { usePageSeo } from '../lib/seo.ts';
import { useStore } from '../store/useStore.ts';

interface NotFoundPageProps {
  path?: string;
}

export function NotFoundPage({ path }: NotFoundPageProps) {
  const navigate = useStore((s) => s.navigate);

  usePageSeo({
    title: 'صفحه مورد نظر یافت نشد (۴۰۴) | SAND MINIMALS',
    description: 'صفحه‌ای که به دنبال آن هستید در فروشگاه سند مینیمالز یافت نشد.',
    canonicalPath: path || '/404',
    noIndex: true,
  });

  return (
    <div className="max-w-2xl mx-auto px-5 py-24 sm:py-32 text-center space-y-6">
      <div className="font-display text-5xl sm:text-6xl tracking-[0.2em] text-[#B9AC98]">404</div>
      <div className="space-y-2">
        <h1 className="text-xl sm:text-2xl font-semibold text-[#1C211D]">
          صفحه مورد نظر یافت نشد
        </h1>
        <p className="text-sm text-[#4E5249] leading-7">
          ممکن است آدرس واردشده تغییر کرده یا محصول مورد نظر از دسترس خارج شده باشد.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className="w-full sm:w-auto px-8 py-3 min-h-[44px] bg-[#1C211D] text-white text-sm font-medium hover:bg-[#2D4739] transition-colors"
        >
          بازگشت به صفحه اصلی
        </button>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop', category: 'all' })}
          className="w-full sm:w-auto px-8 py-3 min-h-[44px] border border-[#1C211D] text-sm font-medium text-[#1C211D] hover:bg-[#ECE6DB] transition-colors"
        >
          مشاهده همه محصولات
        </button>
      </div>
    </div>
  );
}
