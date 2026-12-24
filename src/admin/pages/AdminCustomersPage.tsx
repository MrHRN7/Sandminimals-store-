import { useCallback, useEffect, useState } from 'react';
import { Download, Eye, Search, Shield, X } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { formatDateFa, formatPrice } from '../../lib/format.ts';
import {
  ROLE_LABELS_FA,
  exportToCsv,
  type AdminCustomerDTO,
  type AdminPermission,
} from '../adminTypes.ts';
import { ConfirmModal } from '../components/ConfirmModal.tsx';

interface AdminCustomersPageProps {
  permissions: AdminPermission[];
  currentUserId: number;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const ALL_ROLES = ['customer', 'support', 'warehouse', 'sales_manager', 'owner'] as const;

export function AdminCustomersPage({
  permissions,
  currentUserId,
  showToast,
}: AdminCustomersPageProps) {
  const canWrite = permissions.includes('customers:write');
  const canManageRoles = permissions.includes('roles:manage');

  const [customers, setCustomers] = useState<AdminCustomerDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [active, setActive] = useState<AdminCustomerDTO | null>(null);
  const [crmNote, setCrmNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const [pendingRole, setPendingRole] = useState<string | null>(null);
  const [savingRole, setSavingRole] = useState(false);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      try {
        const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
        const res = await authFetch(`/api/admin/customers${qs}`, { signal });
        const json = (await res.json()) as { customers?: AdminCustomerDTO[]; error?: string };
        if (!res.ok) throw new Error(json.error || 'خطا در دریافت مشتریان');
        setCustomers(json.customers ?? []);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        showToast(err instanceof Error ? err.message : 'خطا در بارگذاری مشتریان', 'error');
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [search, showToast],
  );

  useEffect(() => {
    const controller = new AbortController();
    const t = window.setTimeout(() => void load(controller.signal), 220);
    return () => {
      window.clearTimeout(t);
      controller.abort();
    };
  }, [load]);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pendingRole) setActive(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, pendingRole]);

  const openProfile = (c: AdminCustomerDTO) => {
    setActive(c);
    setCrmNote(c.crmNote ?? '');
  };

  const handleSaveNote = async () => {
    if (!active) return;
    setSavingNote(true);
    try {
      const res = await authFetch(`/api/admin/customers/${active.id}/crm`, {
        method: 'PATCH',
        body: JSON.stringify({ crmNote: crmNote.trim() }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'ذخیره یادداشت انجام نشد.');
      setCustomers((prev) =>
        prev.map((c) => (c.id === active.id ? { ...c, crmNote: crmNote.trim() } : c)),
      );
      setActive({ ...active, crmNote: crmNote.trim() });
      showToast('یادداشت CRM ذخیره شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    } finally {
      setSavingNote(false);
    }
  };

  const handleConfirmRoleChange = async () => {
    if (!active || !pendingRole) return;
    setSavingRole(true);
    try {
      const res = await authFetch(`/api/admin/customers/${active.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: pendingRole }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'تغییر نقش انجام نشد.');
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === active.id ? { ...c, role: pendingRole as AdminCustomerDTO['role'] } : c,
        ),
      );
      setActive({ ...active, role: pendingRole as AdminCustomerDTO['role'] });
      showToast(`نقش کاربر به «${ROLE_LABELS_FA[pendingRole] ?? pendingRole}» تغییر یافت.`, 'success');
      setPendingRole(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در تغییر نقش', 'error');
    } finally {
      setSavingRole(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      `sand-customers-${new Date().toISOString().slice(0, 10)}`,
      ['ID', 'نام', 'ایمیل', 'موبایل', 'نقش', 'تعداد سفارش', 'مجموع خرید', 'نرخ مرجوعی (%)', 'یادداشت CRM'],
      customers.map((c) => [
        c.id,
        c.fullName ?? '',
        c.email,
        c.phone ?? '',
        ROLE_LABELS_FA[c.role] ?? c.role,
        c.orderCount,
        c.totalSpent,
        c.returnRate,
        c.crmNote ?? '',
      ]),
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#8C7A6B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو بر اساس نام، موبایل، ایمیل یا شماره سفارش..."
            className="w-full h-9 pr-9 pl-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#E4DFD7] dark:border-[#33302B] text-xs"
          />
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 h-9 px-3 border border-[#DED8CE] dark:border-[#3B3732] text-xs"
        >
          <Download className="w-3.5 h-3.5" />
          <span>خروجی Excel</span>
        </button>
      </div>

      <div className="bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-[#78716A]">در حال بارگذاری مشتریان...</div>
        ) : customers.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#78716A]">کاربری یافت نشد.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right min-w-[760px]">
              <thead>
                <tr className="border-b border-[#EFECE6] dark:border-[#2C2925] bg-[#FAF8F5] dark:bg-[#23211E] text-[#78716A]">
                  <th className="py-3 px-3 font-medium">نام / ایمیل</th>
                  <th className="py-3 px-3 font-medium">موبایل</th>
                  <th className="py-3 px-3 font-medium">نقش</th>
                  <th className="py-3 px-3 font-medium">تعداد سفارش</th>
                  <th className="py-3 px-3 font-medium">مجموع خرید</th>
                  <th className="py-3 px-3 font-medium">نرخ مرجوعی</th>
                  <th className="py-3 px-3 font-medium text-left">پروفایل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F1EC] dark:divide-[#262420]">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FAF8F5] dark:hover:bg-[#23211E]">
                    <td className="py-3 px-3">
                      <div className="font-medium">{c.fullName || 'بدون نام'}</div>
                      <div className="text-[11px] text-[#8C7A6B]" dir="ltr">
                        {c.email}
                      </div>
                    </td>
                    <td className="py-3 px-3 tabular-nums" dir="ltr">
                      {c.phone || '—'}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-[11px] font-medium ${
                          c.role === 'owner'
                            ? 'text-[#1F5132] dark:text-[#74C69D]'
                            : c.role !== 'customer'
                              ? 'text-[#8C6D3F] dark:text-[#D4B07A]'
                              : 'text-[#5A5550] dark:text-[#B8B0A6]'
                        }`}
                      >
                        {ROLE_LABELS_FA[c.role] ?? c.role}
                      </span>
                    </td>
                    <td className="py-3 px-3 tabular-nums">{c.orderCount}</td>
                    <td className="py-3 px-3 tabular-nums font-medium whitespace-nowrap">
                      {formatPrice(c.totalSpent)}
                    </td>
                    <td className="py-3 px-3 tabular-nums">{c.returnRate}%</td>
                    <td className="py-3 px-3 text-left">
                      <button
                        type="button"
                        onClick={() => openProfile(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#DED8CE] dark:border-[#3B3732] hover:border-[#1A1A1A]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>مشاهده</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Profile Slide-Over */}
      {active && (
        <div className="fixed inset-0 z-[85] flex justify-end no-print">
          <div className="absolute inset-0 bg-black/50" onClick={() => setActive(null)} />
          <div className="relative w-full max-w-lg bg-white dark:bg-[#1C1B19] h-[100dvh] flex flex-col border-r border-[#E4DFD7] dark:border-[#2C2925] z-10 overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EFECE6] dark:border-[#2C2925] flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold">{active.fullName || 'پروفایل مشتری'}</h2>
                <div className="text-xs text-[#8C7A6B]" dir="ltr">
                  {active.email}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActive(null)}
                aria-label="بستن"
                className="p-2 text-[#5A5550]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-[#F7F5F2] dark:bg-[#262420] p-3">
                  <div className="text-[#8C7A6B]">سفارش‌ها</div>
                  <div className="text-lg font-semibold tabular-nums mt-0.5">{active.orderCount}</div>
                </div>
                <div className="bg-[#F7F5F2] dark:bg-[#262420] p-3">
                  <div className="text-[#8C7A6B]">مجموع خرید</div>
                  <div className="text-xs font-semibold tabular-nums mt-1.5">
                    {formatPrice(active.totalSpent)}
                  </div>
                </div>
                <div className="bg-[#F7F5F2] dark:bg-[#262420] p-3">
                  <div className="text-[#8C7A6B]">مرجوعی</div>
                  <div className="text-lg font-semibold tabular-nums mt-0.5">{active.returnRate}%</div>
                </div>
              </div>

              <div className="space-y-1 text-[#5A5550] dark:text-[#B8B0A6]">
                <div>موبایل: <span className="tabular-nums" dir="ltr">{active.phone || '—'}</span></div>
                <div>تاریخ تولد: <span className="tabular-nums">{active.birthDate || '—'}</span></div>
                <div>تاریخ عضویت: <span className="tabular-nums">{formatDateFa(active.createdAt)}</span></div>
              </div>

              {active.addresses.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-semibold text-sm">آدرس‌های ثبت‌شده</h3>
                  {active.addresses.map((a) => (
                    <div key={a.id} className="border border-[#E4DFD7] dark:border-[#2C2925] p-3 space-y-1">
                      <div className="font-medium">{a.title}</div>
                      <div className="text-[#5A5550] dark:text-[#B8B0A6]">
                        {a.province}، {a.city}، {a.addressLine}
                      </div>
                      <div className="text-[11px] text-[#8C7A6B] tabular-nums">
                        کد پستی: {a.postalCode}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {active.orderNumbers.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-semibold text-sm">شماره سفارش‌ها</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {active.orderNumbers.map((num) => (
                      <span
                        key={num}
                        dir="ltr"
                        className="px-2.5 py-1 bg-[#F7F5F2] dark:bg-[#262420] border border-[#E4DFD7] dark:border-[#33302B] tabular-nums"
                      >
                        {num}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {canWrite && (
                <div className="space-y-2 pt-3 border-t border-[#EFECE6] dark:border-[#2C2925]">
                  <label className="font-semibold text-sm block">یادداشت CRM داخلی</label>
                  <textarea
                    rows={3}
                    value={crmNote}
                    onChange={(e) => setCrmNote(e.target.value)}
                    placeholder="ترجیح سایز، یادآوری تماس یا نکات مهم مشتری..."
                    className="w-full p-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732] resize-none"
                  />
                  <button
                    type="button"
                    disabled={savingNote}
                    onClick={() => void handleSaveNote()}
                    className="px-5 h-10 bg-[#1A1A1A] dark:bg-[#F5F3EF] text-white dark:text-[#1A1A1A] font-medium disabled:opacity-60"
                  >
                    {savingNote ? 'در حال ذخیره...' : 'ذخیره یادداشت CRM'}
                  </button>
                </div>
              )}

              {canManageRoles && (
                <div className="space-y-2 pt-4 border-t border-[#EFECE6] dark:border-[#2C2925]">
                  <div className="flex items-center gap-1.5 font-semibold text-sm">
                    <Shield className="w-4 h-4 text-[#8C7A6B]" />
                    <span>مدیریت سطح دسترسی (فقط مالک)</span>
                  </div>
                  <select
                    value={active.role}
                    disabled={active.id === currentUserId}
                    onChange={(e) => setPendingRole(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732] disabled:opacity-60"
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS_FA[r]}
                      </option>
                    ))}
                  </select>
                  {active.id === currentUserId && (
                    <p className="text-[11px] text-[#8C7A6B]">
                      امکان تغییر نقش حساب کاربری خودتان وجود ندارد.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingRole)}
        title="تایید تغییر نقش کاربری"
        description={`آیا مطمئن هستید که می‌خواهید نقش «${
          active?.fullName || active?.email
        }» را به «${pendingRole ? ROLE_LABELS_FA[pendingRole] : ''}» تغییر دهید؟`}
        confirmLabel="اعمال نقش جدید"
        danger={pendingRole === 'owner' || active?.role === 'owner'}
        loading={savingRole}
        onConfirm={() => void handleConfirmRoleChange()}
        onCancel={() => setPendingRole(null)}
      />
    </div>
  );
}
