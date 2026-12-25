import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Download, ShieldCheck } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { PAYMENT_METHOD_LABELS, formatDateFa, formatPrice } from '../../lib/format.ts';
import {
  ADMIN_ORDER_STATUS_LABELS,
  ROLE_LABELS_FA,
  exportToCsv,
  type AdminPermission,
  type AuditLogDTO,
} from '../adminTypes.ts';

interface ReportsPayload {
  summary: {
    grossSales: number;
    totalDiscounts: number;
    totalShipping: number;
    netRevenue: number;
    estimatedCost: number;
    estimatedProfit: number;
    cancelledCount: number;
    returnedCount: number;
  };
  byPaymentMethod: Record<string, { count: number; amount: number }>;
  byPaymentStatus: Record<string, { count: number; amount: number }>;
  byProduct: {
    productId: number;
    title: string;
    units: number;
    revenue: number;
    estCost: number;
    estProfit: number;
  }[];
  cancelledOrders: {
    orderNumber: string;
    customerName: string;
    status: string;
    totalAmount: number;
    paymentMethod: string;
    createdAt: string;
  }[];
}

interface AdminReportsPageProps {
  permissions: AdminPermission[];
  initialTab?: 'reports' | 'audit';
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function AdminReportsPage({
  permissions,
  initialTab = 'reports',
  showToast,
}: AdminReportsPageProps) {
  const canReports = permissions.includes('reports:read');
  const canAudit = permissions.includes('audit:read');

  const [tab, setTab] = useState<'reports' | 'audit'>(
    initialTab === 'audit' && canAudit ? 'audit' : canReports ? 'reports' : 'audit',
  );

  const [report, setReport] = useState<ReportsPayload | null>(null);
  const [logs, setLogs] = useState<AuditLogDTO[]>([]);
  const [entityFilter, setEntityFilter] = useState('all');
  const [actorFilter, setActorFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setTab(initialTab === 'audit' && canAudit ? 'audit' : canReports ? 'reports' : 'audit');
  }, [initialTab, canAudit, canReports]);

  const loadReports = useCallback(async () => {
    if (!canReports) return;
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/reports');
      const json = (await res.json()) as ReportsPayload & { error?: string };
      if (!res.ok) throw new Error(json.error || 'خطا در دریافت گزارش‌ها');
      setReport(json);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    } finally {
      setLoading(false);
    }
  }, [canReports, showToast]);

  const loadLogs = useCallback(async () => {
    if (!canAudit) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (entityFilter !== 'all') qs.set('entityType', entityFilter);
      if (actorFilter.trim()) qs.set('actorEmail', actorFilter.trim());
      const res = await authFetch(`/api/admin/audit-logs?${qs.toString()}`);
      const json = (await res.json()) as { logs?: AuditLogDTO[]; error?: string };
      if (!res.ok) throw new Error(json.error || 'خطا در دریافت لاگ فعالیت‌ها');
      setLogs(json.logs ?? []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    } finally {
      setLoading(false);
    }
  }, [canAudit, entityFilter, actorFilter, showToast]);

  useEffect(() => {
    if (tab === 'reports') void loadReports();
    else void loadLogs();
  }, [tab, loadReports, loadLogs]);

  const exportProductReport = () => {
    if (!report) return;
    exportToCsv(
      `sand-financial-report-${new Date().toISOString().slice(0, 10)}`,
      ['محصول', 'تعداد فروش', 'درآمد فروش (تومان)', 'بهای تمام‌شده تخمینی', 'سود تخمینی'],
      report.byProduct.map((p) => [p.title, p.units, p.revenue, p.estCost, p.estProfit]),
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D7CEC0] dark:border-[#222A24] pb-3">
        <div className="flex items-center gap-1">
          {canReports && (
            <button
              type="button"
              onClick={() => setTab('reports')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium ${
                tab === 'reports'
                  ? 'bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D]'
                  : 'text-[#4E5249] dark:text-[#9E998E]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>گزارش مالی و سود</span>
            </button>
          )}
          {canAudit && (
            <button
              type="button"
              onClick={() => setTab('audit')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium ${
                tab === 'audit'
                  ? 'bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D]'
                  : 'text-[#4E5249] dark:text-[#9E998E]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>گزارش فعالیت‌ها (Audit Log)</span>
            </button>
          )}
        </div>
        {tab === 'reports' && report && (
          <button
            type="button"
            onClick={exportProductReport}
            className="inline-flex items-center gap-1.5 h-9 px-3 bg-white dark:bg-[#141915] border border-[#C5B9A7] dark:border-[#2F3A31] text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>خروجی Excel سود و فروش</span>
          </button>
        )}
      </div>

      {/* REPORTS */}
      {tab === 'reports' && (
        loading && !report ? (
          <div className="p-12 text-center text-xs text-[#69675E]">در حال محاسبه گزارش...</div>
        ) : report ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-4 space-y-1">
                <div className="text-xs text-[#765836]">فروش ناخالص</div>
                <div className="text-base font-semibold tabular-nums">
                  {formatPrice(report.summary.grossSales)}
                </div>
              </div>
              <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-4 space-y-1">
                <div className="text-xs text-[#765836]">تخفیف‌های مصرف‌شده</div>
                <div className="text-base font-semibold tabular-nums text-[#7F2D28]">
                  {formatPrice(report.summary.totalDiscounts)}
                </div>
              </div>
              <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-4 space-y-1">
                <div className="text-xs text-[#765836]">درآمد خالص</div>
                <div className="text-base font-semibold tabular-nums">
                  {formatPrice(report.summary.netRevenue)}
                </div>
              </div>
              <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-4 space-y-1">
                <div className="text-xs text-[#765836]">سود تخمینی</div>
                <div className="text-base font-semibold tabular-nums text-[#244F38] dark:text-[#8BC6A5]">
                  {formatPrice(report.summary.estimatedProfit)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-5 space-y-3 text-xs">
                <h3 className="text-sm font-semibold">خلاصه بر اساس روش پرداخت</h3>
                <div className="divide-y divide-[#ECE6DB] dark:divide-[#1B221D]">
                  {Object.entries(report.byPaymentMethod).map(([k, v]) => (
                    <div key={k} className="py-2.5 flex items-center justify-between">
                      <span>
                        {PAYMENT_METHOD_LABELS[k as keyof typeof PAYMENT_METHOD_LABELS] ?? k} (
                        <span className="tabular-nums">{v.count}</span> سفارش)
                      </span>
                      <span className="font-medium tabular-nums">{formatPrice(v.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-5 space-y-3 text-xs">
                <h3 className="text-sm font-semibold">خلاصه بر اساس وضعیت پرداخت</h3>
                <div className="divide-y divide-[#ECE6DB] dark:divide-[#1B221D]">
                  {Object.entries(report.byPaymentStatus).map(([k, v]) => (
                    <div key={k} className="py-2.5 flex items-center justify-between">
                      <span>
                        {k === 'paid' ? 'پرداخت‌شده' : k === 'failed' ? 'ناموفق' : 'در انتظار'} (
                        <span className="tabular-nums">{v.count}</span> سفارش)
                      </span>
                      <span className="font-medium tabular-nums">{formatPrice(v.amount)}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-[#E3DBCC] dark:border-[#222A24] text-[11px] text-[#765836]">
                  سفارش‌های لغوشده: <span className="tabular-nums">{report.summary.cancelledCount}</span>{' '}
                  · مرجوعی: <span className="tabular-nums">{report.summary.returnedCount}</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E3DBCC] dark:border-[#222A24]">
                <h3 className="text-sm font-semibold">فروش و سود به تفکیک محصول</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right min-w-[620px]">
                  <thead>
                    <tr className="bg-[#F6F3ED] dark:bg-[#1A211B] border-b border-[#E3DBCC] dark:border-[#222A24] text-[#69675E]">
                      <th className="py-3 px-4 font-medium">محصول</th>
                      <th className="py-3 px-4 font-medium">تعداد فروش</th>
                      <th className="py-3 px-4 font-medium">درآمد</th>
                      <th className="py-3 px-4 font-medium">بهای تمام‌شده تخمینی</th>
                      <th className="py-3 px-4 font-medium">سود تخمینی</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE6DB] dark:divide-[#1B221D]">
                    {report.byProduct.map((p) => (
                      <tr key={p.productId}>
                        <td className="py-3 px-4 font-medium">{p.title}</td>
                        <td className="py-3 px-4 tabular-nums">{p.units}</td>
                        <td className="py-3 px-4 tabular-nums">{formatPrice(p.revenue)}</td>
                        <td className="py-3 px-4 tabular-nums text-[#69675E]">
                          {formatPrice(p.estCost)}
                        </td>
                        <td className="py-3 px-4 tabular-nums font-semibold text-[#244F38] dark:text-[#8BC6A5]">
                          {formatPrice(p.estProfit)}
                        </td>
                      </tr>
                    ))}
                    {report.byProduct.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-[#69675E]">
                          هنوز فروش فعالی ثبت نشده است.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {report.cancelledOrders.length > 0 && (
              <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E3DBCC] dark:border-[#222A24]">
                  <h3 className="text-sm font-semibold">سفارش‌های لغوشده و مرجوعی</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-right min-w-[540px]">
                    <thead>
                      <tr className="bg-[#F6F3ED] dark:bg-[#1A211B] border-b border-[#E3DBCC] dark:border-[#222A24] text-[#69675E]">
                        <th className="py-3 px-4 font-medium">شماره سفارش</th>
                        <th className="py-3 px-4 font-medium">مشتری</th>
                        <th className="py-3 px-4 font-medium">وضعیت</th>
                        <th className="py-3 px-4 font-medium">مبلغ</th>
                        <th className="py-3 px-4 font-medium">تاریخ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECE6DB] dark:divide-[#1B221D]">
                      {report.cancelledOrders.map((o) => (
                        <tr key={o.orderNumber}>
                          <td className="py-3 px-4 tabular-nums font-medium" dir="ltr">
                            {o.orderNumber}
                          </td>
                          <td className="py-3 px-4">{o.customerName}</td>
                          <td className="py-3 px-4 text-[#7F2D28]">
                            {ADMIN_ORDER_STATUS_LABELS[o.status]?.label ?? o.status}
                          </td>
                          <td className="py-3 px-4 tabular-nums">{formatPrice(o.totalAmount)}</td>
                          <td className="py-3 px-4 tabular-nums text-[#69675E]">
                            {formatDateFa(o.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ) : null
      )}

      {/* AUDIT LOG */}
      {tab === 'audit' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2.5 bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-3 text-xs">
            <select
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              className="h-9 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#D7CEC0] dark:border-[#2B352D]"
            >
              <option value="all">همه موجودیت‌ها</option>
              <option value="order">سفارش‌ها</option>
              <option value="product">محصولات</option>
              <option value="category">دسته‌بندی‌ها</option>
              <option value="user">کاربران و نقش‌ها</option>
              <option value="coupon">کدهای تخفیف</option>
              <option value="ticket">تیکت / RMA</option>
              <option value="review">نظرات</option>
              <option value="setting">تنظیمات</option>
            </select>
            <input
              type="text"
              value={actorFilter}
              onChange={(e) => setActorFilter(e.target.value)}
              placeholder="فیلتر ایمیل ادمین..."
              dir="ltr"
              className="h-9 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#D7CEC0] dark:border-[#2B352D]"
            />
          </div>

          <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-xs text-[#69675E]">در حال بارگذاری لاگ...</div>
            ) : logs.length === 0 ? (
              <div className="p-12 text-center text-xs text-[#69675E]">
                هنوز رویداد مدیریتی ثبت نشده است.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right min-w-[760px]">
                  <thead>
                    <tr className="border-b border-[#E3DBCC] dark:border-[#222A24] bg-[#F6F3ED] dark:bg-[#1A211B] text-[#69675E]">
                      <th className="py-3 px-3 font-medium">زمان</th>
                      <th className="py-3 px-3 font-medium">کاربر / نقش</th>
                      <th className="py-3 px-3 font-medium">عملیات</th>
                      <th className="py-3 px-3 font-medium">شرح</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE6DB] dark:divide-[#1B221D]">
                    {logs.map((l) => (
                      <tr key={l.id}>
                        <td className="py-3 px-3 tabular-nums text-[#69675E] whitespace-nowrap">
                          {formatDateFa(l.createdAt)}
                        </td>
                        <td className="py-3 px-3">
                          <div dir="ltr" className="text-right font-medium">
                            {l.actorEmail}
                          </div>
                          <div className="text-[10px] text-[#765836]">
                            {ROLE_LABELS_FA[l.actorRole] ?? l.actorRole}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px]" dir="ltr">
                          {l.action}
                        </td>
                        <td className="py-3 px-3 leading-5">{l.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
