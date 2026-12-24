import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpLeft,
  Bell,
  Clock,
  RefreshCcw,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { authFetch } from '../../lib/firebase.ts';
import { SHIPPING_METHOD_LABELS, formatDateFa, formatPrice } from '../../lib/format.ts';
import type { AdminSection } from '../../types/store.ts';
import { ADMIN_ORDER_STATUS_LABELS, type AdminPermission } from '../adminTypes.ts';

interface OverviewPayload {
  kpis: {
    salesToday: number;
    salesWeek: number;
    salesMonth: number;
    currentRangeSales: number;
    prevRangeSales: number;
    growthPct: number;
    pendingOrdersCount: number;
    totalOrdersCount: number;
    completionRate: number;
    aov: number;
    lowStockCount: number;
    openRmaCount: number;
    pendingBackInStockCount: number;
  };
  salesTrend: { label: string; sales: number; orders: number }[];
  categoryBreakdown: { name: string; sales: number; units: number }[];
  urgentOrders: {
    id: number;
    orderNumber: string;
    customerName: string;
    shippingMethod: string;
    paymentMethod: string;
    paymentStatus: string;
    status: string;
    totalAmount: number;
    createdAt: string;
  }[];
  lowStock: {
    variantId: number;
    productId: number;
    productTitle: string;
    slug: string;
    colorName: string;
    size: string;
    sku: string;
    stock: number;
    imageUrl: string;
  }[];
}

interface AdminOverviewPageProps {
  permissions: AdminPermission[];
  onNavigateSection: (section: AdminSection) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const RANGES = [7, 14, 30, 90] as const;

export function AdminOverviewPage({
  permissions,
  onNavigateSection,
  showToast,
}: AdminOverviewPageProps) {
  const [rangeDays, setRangeDays] = useState<number>(30);
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch(`/api/admin/overview?days=${rangeDays}`);
      const json = (await res.json()) as OverviewPayload & { error?: string };
      if (!res.ok) throw new Error(json.error || 'خطا در دریافت آمار داشبورد');
      setData(json);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در بارگذاری داشبورد', 'error');
    } finally {
      setLoading(false);
    }
  }, [rangeDays, showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 h-80 bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] animate-pulse" />
          <div className="lg:col-span-4 h-80 bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] animate-pulse" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-12 text-center space-y-4">
        <p className="text-sm text-[#5A5550] dark:text-[#B8B0A6]">داده‌ای برای نمایش یافت نشد.</p>
        <button
          type="button"
          onClick={() => void load()}
          className="px-5 py-2.5 bg-[#1A1A1A] text-white text-xs"
        >
          تلاش مجدد
        </button>
      </div>
    );
  }

  const { kpis } = data;
  const canOrders = permissions.includes('orders:read');
  const canProducts = permissions.includes('products:read');
  const canRma = permissions.includes('rma:read');

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#8C7A6B]">خلاصه عملکرد فروشگاه در یک نگاه</p>
        </div>
        <div className="flex items-center gap-1.5 bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-1">
          {RANGES.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setRangeDays(d)}
              className={`px-3 py-1.5 text-xs tabular-nums transition-colors ${
                rangeDays === d
                  ? 'bg-[#1A1A1A] dark:bg-[#F5F3EF] text-white dark:text-[#1A1A1A] font-medium'
                  : 'text-[#5A5550] dark:text-[#B8B0A6] hover:text-[#1A1A1A] dark:hover:text-white'
              }`}
            >
              {d} روز
            </button>
          ))}
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-5 space-y-2">
          <div className="text-xs text-[#78716A] dark:text-[#A39B91]">فروش امروز</div>
          <div className="text-xl font-semibold tabular-nums">{formatPrice(kpis.salesToday)}</div>
          <div className="text-[11px] text-[#8C7A6B] tabular-nums">
            هفته اخیر: {formatPrice(kpis.salesWeek)}
          </div>
        </div>

        <div className="bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#78716A] dark:text-[#A39B91]">
            <span>فروش {rangeDays} روز اخیر</span>
            <span
              className={`inline-flex items-center gap-0.5 tabular-nums font-medium ${
                kpis.growthPct >= 0
                  ? 'text-[#1F5132] dark:text-[#74C69D]'
                  : 'text-[#8B3A3A] dark:text-[#E5989B]'
              }`}
            >
              {kpis.growthPct >= 0 ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              {kpis.growthPct}%
            </span>
          </div>
          <div className="text-xl font-semibold tabular-nums">
            {formatPrice(kpis.currentRangeSales)}
          </div>
          <div className="text-[11px] text-[#8C7A6B] tabular-nums">
            میانگین سبد خرید (AOV): {formatPrice(kpis.aov)}
          </div>
        </div>

        <div className="bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#78716A] dark:text-[#A39B91]">
            <span>سفارش‌های در انتظار</span>
            <Clock className="w-4 h-4 text-[#8C6D3F]" />
          </div>
          <div className="text-2xl font-semibold tabular-nums">{kpis.pendingOrdersCount}</div>
          <div className="text-[11px] text-[#8C7A6B] tabular-nums">
            نرخ تکمیل: {kpis.completionRate}% از {kpis.totalOrdersCount} سفارش
          </div>
        </div>

        <div className="bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#78716A] dark:text-[#A39B91]">
            <span>هشدارهای عملیاتی</span>
            <AlertTriangle className="w-4 h-4 text-[#8B3A3A]" />
          </div>
          <div className="flex items-baseline gap-4 pt-0.5">
            <div>
              <span className="text-2xl font-semibold tabular-nums">{kpis.lowStockCount}</span>
              <span className="text-[11px] text-[#78716A] mr-1">کم‌موجود</span>
            </div>
            <div className="text-[#DED8CE]">|</div>
            <div>
              <span className="text-2xl font-semibold tabular-nums">{kpis.openRmaCount}</span>
              <span className="text-[11px] text-[#78716A] mr-1">تیکت/RMA</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#8C7A6B] tabular-nums">
            <Bell className="w-3 h-3" />
            <span>{kpis.pendingBackInStockCount} درخواست خبرم کن در انتظار</span>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">روند فروش ({rangeDays} روز گذشته)</h2>
            <span className="text-[11px] text-[#8C7A6B]">بر حسب تومان</span>
          </div>
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.salesTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="sandSalesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8C7A6B" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#8C7A6B" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD7" strokeOpacity={0.5} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: '#78716A' }}
                  axisLine={{ stroke: '#E4DFD7' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#78716A' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) =>
                    v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : `${Math.round(v / 1000)}k`
                  }
                />
                <Tooltip
                  formatter={(value) => [formatPrice(Number(value ?? 0)), 'فروش']}
                  contentStyle={{
                    borderRadius: 0,
                    border: '1px solid #E4DFD7',
                    fontSize: 12,
                    direction: 'rtl',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#1A1A1A"
                  strokeWidth={2}
                  fill="url(#sandSalesGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">فروش به تفکیک دسته‌بندی</h2>
          </div>
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.categoryBreakdown}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD7" strokeOpacity={0.4} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 10, fill: '#78716A' }}
                  tickFormatter={(v: number) =>
                    v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : `${Math.round(v / 1000)}k`
                  }
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={90}
                  tick={{ fontSize: 11, fill: '#5A5550' }}
                />
                <Tooltip
                  formatter={(value) => [formatPrice(Number(value ?? 0)), 'فروش']}
                  contentStyle={{
                    borderRadius: 0,
                    border: '1px solid #E4DFD7',
                    fontSize: 12,
                    direction: 'rtl',
                  }}
                />
                <Bar dataKey="sales" fill="#8C7A6B" radius={[0, 2, 2, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Actionable Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#8C7A6B]" />
              <h2 className="text-sm font-semibold">سفارش‌های فوری و در حال پیگیری</h2>
            </div>
            {canOrders && (
              <button
                type="button"
                onClick={() => onNavigateSection('orders')}
                className="inline-flex items-center gap-1 text-xs text-[#8C7A6B] hover:text-[#1A1A1A] dark:hover:text-white"
              >
                <span>مشاهده همه</span>
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {data.urgentOrders.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#78716A]">
              سفارش فوری در انتظار پردازش وجود ندارد.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead>
                  <tr className="border-b border-[#EFECE6] dark:border-[#2C2925] text-[#78716A] dark:text-[#A39B91]">
                    <th className="py-2.5 px-2 font-medium">شماره</th>
                    <th className="py-2.5 px-2 font-medium">مشتری</th>
                    <th className="py-2.5 px-2 font-medium">روش ارسال</th>
                    <th className="py-2.5 px-2 font-medium">وضعیت</th>
                    <th className="py-2.5 px-2 font-medium">مبلغ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F1EC] dark:divide-[#262420]">
                  {data.urgentOrders.map((o) => {
                    const meta = ADMIN_ORDER_STATUS_LABELS[o.status] ?? {
                      label: o.status,
                      tone: 'text-[#5A5550]',
                    };
                    return (
                      <tr key={o.id} className="hover:bg-[#FAF8F5] dark:hover:bg-[#23211E]">
                        <td className="py-3 px-2 font-medium tabular-nums" dir="ltr">
                          {o.orderNumber}
                        </td>
                        <td className="py-3 px-2">
                          <div>{o.customerName}</div>
                          <div className="text-[10px] text-[#8C7A6B] tabular-nums">
                            {formatDateFa(o.createdAt)}
                          </div>
                        </td>
                        <td className="py-3 px-2 text-[#5A5550] dark:text-[#B8B0A6]">
                          {SHIPPING_METHOD_LABELS[
                            o.shippingMethod as keyof typeof SHIPPING_METHOD_LABELS
                          ] ?? o.shippingMethod}
                        </td>
                        <td className={`py-3 px-2 font-medium ${meta.tone}`}>{meta.label}</td>
                        <td className="py-3 px-2 tabular-nums font-medium whitespace-nowrap">
                          {formatPrice(o.totalAmount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#8B3A3A]" />
              <h2 className="text-sm font-semibold">هشدار اتمام موجودی (≤۳ عدد)</h2>
            </div>
            {canProducts && (
              <button
                type="button"
                onClick={() => onNavigateSection('products')}
                className="inline-flex items-center gap-1 text-xs text-[#8C7A6B] hover:text-[#1A1A1A] dark:hover:text-white"
              >
                <span>مدیریت انبار</span>
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {data.lowStock.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#78716A]">
              موجودی تمام تنوع‌ها در وضعیت مناسب است.
            </div>
          ) : (
            <div className="divide-y divide-[#F4F1EC] dark:divide-[#262420] max-h-80 overflow-y-auto">
              {data.lowStock.map((v) => (
                <div key={v.variantId} className="py-2.5 flex items-center gap-3">
                  <img
                    src={v.imageUrl}
                    alt={v.productTitle}
                    className="w-10 h-12 object-cover bg-[#EFECE6] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium truncate">{v.productTitle}</div>
                    <div className="text-[11px] text-[#78716A] dark:text-[#A39B91]">
                      {v.colorName} · سایز {v.size} ·{' '}
                      <span dir="ltr" className="tabular-nums">
                        {v.sku}
                      </span>
                    </div>
                  </div>
                  <div
                    className={`text-xs font-semibold tabular-nums px-2 py-1 border ${
                      v.stock === 0
                        ? 'text-[#7A2F26] border-[#E5B8B2] bg-[#FBF3F2] dark:bg-[#2B1F1E]'
                        : 'text-[#8C6D3F] border-[#E6D5B8] bg-[#FAF6EE] dark:bg-[#2A251B]'
                    }`}
                  >
                    {v.stock === 0 ? 'ناموجود' : `${v.stock} عدد`}
                  </div>
                </div>
              ))}
            </div>
          )}

          {canRma && kpis.openRmaCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigateSection('rma')}
              className="w-full py-2.5 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#E4DFD7] dark:border-[#33302B] flex items-center justify-between text-xs hover:border-[#8C7A6B]"
            >
              <span className="inline-flex items-center gap-2">
                <RefreshCcw className="w-3.5 h-3.5 text-[#8C7A6B]" />
                <span>{kpis.openRmaCount} درخواست تعویض سایز / مرجوعی باز</span>
              </span>
              <ArrowUpLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
