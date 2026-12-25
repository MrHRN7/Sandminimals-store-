import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Save, Tag, Trash2, X } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { formatDateFa, formatPrice } from '../../lib/format.ts';
import type { AdminCouponDTO, AdminPermission } from '../adminTypes.ts';
import { ConfirmModal } from '../components/ConfirmModal.tsx';

interface BannerItem {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetCategory: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
}

interface HighlightItem {
  id: string;
  label: string;
  category: string;
  isActive: boolean;
}

interface AdminPromotionsPageProps {
  permissions: AdminPermission[];
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function AdminPromotionsPage({ permissions, showToast }: AdminPromotionsPageProps) {
  const canWrite = permissions.includes('promotions:write');
  const [tab, setTab] = useState<'coupons' | 'banners'>('coupons');

  // Coupons
  const [coupons, setCoupons] = useState<AdminCouponDTO[]>([]);
  const [loadingCoupons, setLoadingCoupons] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [savingCoupon, setSavingCoupon] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminCouponDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    id: undefined as number | undefined,
    code: '',
    description: '',
    discountType: 'percent' as 'percent' | 'fixed',
    discountValue: '10',
    minOrderAmount: '0',
    maxDiscountAmount: '',
    usageLimit: '',
    perUserLimit: '',
    categorySlug: '',
    expiresAt: '',
    isActive: true,
  });

  // Banners & Highlights
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [highlights, setHighlights] = useState<HighlightItem[]>([]);
  const [savingBanners, setSavingBanners] = useState(false);

  const loadAll = useCallback(async () => {
    setLoadingCoupons(true);
    try {
      const [cRes, sRes] = await Promise.all([
        authFetch('/api/admin/coupons'),
        authFetch('/api/admin/settings'),
      ]);
      if (cRes.ok) {
        const j = (await cRes.json()) as { coupons: AdminCouponDTO[] };
        setCoupons(j.coupons);
      }
      if (sRes.ok) {
        const j = (await sRes.json()) as {
          settings: Record<string, { items?: BannerItem[]; highlights?: HighlightItem[] }>;
        };
        setBanners(j.settings.banners?.items ?? []);
        setHighlights(j.settings.banners?.highlights ?? []);
      }
    } catch {
      showToast('خطا در دریافت تخفیف‌ها و بنرها', 'error');
    } finally {
      setLoadingCoupons(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !savingCoupon) setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, savingCoupon]);

  const openNewCoupon = () => {
    setForm({
      id: undefined,
      code: '',
      description: '',
      discountType: 'percent',
      discountValue: '10',
      minOrderAmount: '0',
      maxDiscountAmount: '',
      usageLimit: '',
      perUserLimit: '',
      categorySlug: '',
      expiresAt: '',
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEditCoupon = (c: AdminCouponDTO) => {
    setForm({
      id: c.id,
      code: c.code,
      description: c.description ?? '',
      discountType: c.discountType,
      discountValue: String(c.discountValue),
      minOrderAmount: String(c.minOrderAmount),
      maxDiscountAmount: c.maxDiscountAmount ? String(c.maxDiscountAmount) : '',
      usageLimit: c.usageLimit ? String(c.usageLimit) : '',
      perUserLimit: c.perUserLimit ? String(c.perUserLimit) : '',
      categorySlug: c.categorySlug ?? '',
      expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : '',
      isActive: c.isActive,
    });
    setModalOpen(true);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericVal = Number(form.discountValue);
    if (!Number.isFinite(numericVal) || numericVal <= 0) {
      showToast('مقدار تخفیف باید عددی بزرگ‌تر از صفر باشد.', 'error');
      return;
    }
    if (form.discountType === 'percent' && numericVal > 100) {
      showToast('تخفیف درصدی نمی‌تواند بیشتر از ۱۰۰ درصد باشد.', 'error');
      return;
    }
    setSavingCoupon(true);
    try {
      const res = await authFetch('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          id: form.id,
          code: form.code.trim().toUpperCase(),
          description: form.description.trim() || null,
          discountType: form.discountType,
          discountValue: Number(form.discountValue),
          minOrderAmount: Number(form.minOrderAmount) || 0,
          maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : null,
          usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
          perUserLimit: form.perUserLimit ? Number(form.perUserLimit) : null,
          categorySlug: form.categorySlug.trim() || null,
          isActive: form.isActive,
          expiresAt: form.expiresAt || null,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'ذخیره کد تخفیف انجام نشد.');
      showToast('کد تخفیف با موفقیت ذخیره شد.', 'success');
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleDeleteCoupon = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await authFetch(`/api/admin/coupons/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('حذف کد تخفیف انجام نشد.');
      showToast('کد تخفیف حذف شد.', 'info');
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveBanners = async () => {
    setSavingBanners(true);
    try {
      const res = await authFetch('/api/admin/settings/banners', {
        method: 'PUT',
        body: JSON.stringify({ items: banners, highlights }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'ذخیره بنرها انجام نشد.');
      showToast('بنرها و هایلایت‌های صفحه اصلی ذخیره شدند.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    } finally {
      setSavingBanners(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D7CEC0] dark:border-[#222A24] pb-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTab('coupons')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium ${
              tab === 'coupons'
                ? 'bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D]'
                : 'text-[#4E5249] dark:text-[#9E998E]'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>کدهای تخفیف ({coupons.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('banners')}
            className={`px-4 py-2 text-xs font-medium ${
              tab === 'banners'
                ? 'bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D]'
                : 'text-[#4E5249] dark:text-[#9E998E]'
            }`}
          >
            بنرها و هایلایت‌های صفحه اصلی
          </button>
        </div>

        {tab === 'coupons' && canWrite && (
          <button
            type="button"
            onClick={openNewCoupon}
            className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D] text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>کد تخفیف جدید</span>
          </button>
        )}
      </div>

      {tab === 'coupons' && (
        <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] overflow-hidden">
          {loadingCoupons ? (
            <div className="p-12 text-center text-xs text-[#69675E]">در حال بارگذاری...</div>
          ) : coupons.length === 0 ? (
            <div className="p-12 text-center text-xs text-[#69675E]">کد تخفیفی ثبت نشده است.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right min-w-[720px]">
                <thead>
                  <tr className="border-b border-[#E3DBCC] dark:border-[#222A24] bg-[#F6F3ED] dark:bg-[#1A211B] text-[#69675E]">
                    <th className="py-3 px-4 font-medium">کد</th>
                    <th className="py-3 px-4 font-medium">مقدار تخفیف</th>
                    <th className="py-3 px-4 font-medium">حداقل سبد / سقف</th>
                    <th className="py-3 px-4 font-medium">مصرف</th>
                    <th className="py-3 px-4 font-medium">انقضا</th>
                    <th className="py-3 px-4 font-medium">وضعیت</th>
                    {canWrite && <th className="py-3 px-4 font-medium text-left">عملیات</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE6DB] dark:divide-[#1B221D]">
                  {coupons.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 px-4">
                        <div className="font-semibold font-mono tracking-wide" dir="ltr">
                          {c.code}
                        </div>
                        {c.categorySlug && (
                          <div className="text-[10px] text-[#765836]">دسته: {c.categorySlug}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 tabular-nums font-medium">
                        {c.discountType === 'percent'
                          ? `${c.discountValue}%`
                          : formatPrice(c.discountValue)}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-[#4E5249] dark:text-[#9E998E]">
                        <div>حداقل: {formatPrice(c.minOrderAmount)}</div>
                        {c.maxDiscountAmount && (
                          <div className="text-[10px]">سقف: {formatPrice(c.maxDiscountAmount)}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        {c.usedCount} / {c.usageLimit ?? '∞'}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-[#69675E]">
                        {c.expiresAt ? formatDateFa(c.expiresAt) : 'بدون انقضا'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={
                            c.isActive
                              ? 'text-[#244F38] dark:text-[#8BC6A5] font-medium'
                              : 'text-[#7F2D28] dark:text-[#E08B7C]'
                          }
                        >
                          {c.isActive ? 'فعال' : 'غیرفعال'}
                        </span>
                      </td>
                      {canWrite && (
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditCoupon(c)}
                              className="p-2 border border-[#C5B9A7] dark:border-[#2F3A31] hover:border-[#1C211D] dark:hover:border-white"
                              aria-label="ویرایش کد"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(c)}
                              className="p-2 border border-[#C5B9A7] dark:border-[#2F3A31] text-[#7F2D28] dark:text-[#E08B7C] hover:border-[#7F2D28]"
                              aria-label="حذف کد"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'banners' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">بنرهای کمپین صفحه اصلی</h3>
              {canWrite && (
                <button
                  type="button"
                  onClick={() =>
                    setBanners((prev) => [
                      ...prev,
                      {
                        id: `banner-${Date.now()}`,
                        title: 'کمپین جدید',
                        subtitle: '',
                        ctaLabel: 'مشاهده',
                        targetCategory: 'all',
                        startsAt: '',
                        endsAt: '',
                        isActive: true,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#C5B9A7] text-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>افزودن بنر</span>
                </button>
              )}
            </div>
            <div className="space-y-3">
              {banners.map((b, idx) => (
                <div
                  key={b.id}
                  className="grid grid-cols-1 md:grid-cols-6 gap-2.5 p-3.5 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#D7CEC0] dark:border-[#2B352D] text-xs"
                >
                  <input
                    value={b.title}
                    onChange={(e) =>
                      setBanners((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)),
                      )
                    }
                    placeholder="تیتر بنر"
                    className="md:col-span-2 h-9 px-2.5 bg-white dark:bg-[#141915] border border-[#C5B9A7] dark:border-[#2F3A31]"
                  />
                  <input
                    value={b.subtitle}
                    onChange={(e) =>
                      setBanners((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, subtitle: e.target.value } : x)),
                      )
                    }
                    placeholder="زیرتیتر"
                    className="md:col-span-2 h-9 px-2.5 bg-white dark:bg-[#141915] border border-[#C5B9A7] dark:border-[#2F3A31]"
                  />
                  <input
                    value={b.targetCategory}
                    onChange={(e) =>
                      setBanners((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, targetCategory: e.target.value } : x,
                        ),
                      )
                    }
                    placeholder="slug دسته"
                    dir="ltr"
                    className="h-9 px-2.5 bg-white dark:bg-[#141915] border border-[#C5B9A7] dark:border-[#2F3A31]"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={b.isActive}
                        onChange={(e) =>
                          setBanners((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, isActive: e.target.checked } : x,
                            ),
                          )
                        }
                        className="accent-[#1C211D]"
                      />
                      <span>فعال</span>
                    </label>
                    {canWrite && (
                      <button
                        type="button"
                        onClick={() => setBanners((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 text-[#7F2D28] dark:text-[#E08B7C]"
                        aria-label="حذف بنر"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <input
                    type="date"
                    value={b.startsAt}
                    onChange={(e) =>
                      setBanners((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, startsAt: e.target.value } : x)),
                      )
                    }
                    aria-label="شروع نمایش"
                    className="md:col-span-2 h-9 px-2.5 bg-white dark:bg-[#141915] border border-[#C5B9A7] dark:border-[#2F3A31]"
                  />
                  <input
                    type="date"
                    value={b.endsAt}
                    onChange={(e) =>
                      setBanners((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, endsAt: e.target.value } : x)),
                      )
                    }
                    aria-label="پایان نمایش"
                    className="md:col-span-2 h-9 px-2.5 bg-white dark:bg-[#141915] border border-[#C5B9A7] dark:border-[#2F3A31]"
                  />
                  <input
                    value={b.ctaLabel}
                    onChange={(e) =>
                      setBanners((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, ctaLabel: e.target.value } : x)),
                      )
                    }
                    placeholder="متن دکمه"
                    className="md:col-span-2 h-9 px-2.5 bg-white dark:bg-[#141915] border border-[#C5B9A7] dark:border-[#2F3A31]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">هایلایت‌های دایره‌ای (سبک اینستاگرام)</h3>
              {canWrite && (
                <button
                  type="button"
                  onClick={() =>
                    setHighlights((prev) => [
                      ...prev,
                      { id: `h-${Date.now()}`, label: 'جدید', category: 'all', isActive: true },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#C5B9A7] text-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>افزودن</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {highlights.map((h, idx) => (
                <div
                  key={h.id}
                  className="p-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#D7CEC0] dark:border-[#2B352D] flex items-center gap-2"
                >
                  <input
                    value={h.label}
                    onChange={(e) =>
                      setHighlights((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)),
                      )
                    }
                    className="w-24 h-8 px-2 bg-white dark:bg-[#141915] border border-[#C5B9A7] dark:border-[#2F3A31]"
                  />
                  <input
                    value={h.category}
                    onChange={(e) =>
                      setHighlights((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, category: e.target.value } : x)),
                      )
                    }
                    dir="ltr"
                    className="flex-1 min-w-0 h-8 px-2 bg-white dark:bg-[#141915] border border-[#C5B9A7] dark:border-[#2F3A31]"
                  />
                  <input
                    type="checkbox"
                    checked={h.isActive}
                    onChange={(e) =>
                      setHighlights((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, isActive: e.target.checked } : x)),
                      )
                    }
                    className="accent-[#1C211D]"
                    aria-label="فعال"
                  />
                  {canWrite && (
                    <button
                      type="button"
                      onClick={() => setHighlights((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-[#7F2D28] dark:text-[#E08B7C]"
                      aria-label="حذف"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {canWrite && (
            <button
              type="button"
              disabled={savingBanners}
              onClick={() => void handleSaveBanners()}
              className="inline-flex items-center gap-2 px-6 h-11 bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D] text-xs font-medium disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{savingBanners ? 'در حال ذخیره...' : 'ذخیره بنرها و هایلایت‌ها'}</span>
            </button>
          )}
        </div>
      )}

      {/* Coupon Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 no-print">
          <div className="absolute inset-0 bg-black/50" onClick={() => setModalOpen(false)} />
          <form
            onSubmit={handleSaveCoupon}
            className="relative w-full max-w-lg bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#2B352D] p-6 space-y-4 z-10 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                {form.id ? 'ویرایش کد تخفیف' : 'ساخت کد تخفیف جدید'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="بستن">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="کد (مثال: SAND15)"
                value={form.code}
                onChange={(e) =>
                  setForm({ ...form, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '') })
                }
                dir="ltr"
                className="h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] font-mono"
              />
              <select
                value={form.discountType}
                onChange={(e) =>
                  setForm({ ...form, discountType: e.target.value as 'percent' | 'fixed' })
                }
                className="h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31]"
              >
                <option value="percent">درصدی (%)</option>
                <option value="fixed">مبلغ ثابت (تومان)</option>
              </select>
              <input
                required
                type="number"
                min={1}
                max={form.discountType === 'percent' ? 100 : undefined}
                placeholder="مقدار تخفیف"
                value={form.discountValue}
                onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                className="h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] tabular-nums"
              />
              <input
                type="number"
                min={0}
                placeholder="حداقل مبلغ سبد (تومان)"
                value={form.minOrderAmount}
                onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                className="h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] tabular-nums"
              />
              <input
                type="number"
                min={1}
                placeholder="سقف تخفیف (اختیاری)"
                value={form.maxDiscountAmount}
                onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
                className="h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] tabular-nums"
              />
              <input
                type="number"
                min={1}
                placeholder="سقف استفاده کل (اختیاری)"
                value={form.usageLimit}
                onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
                className="h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] tabular-nums"
              />
              <input
                type="number"
                min={1}
                placeholder="محدودیت هر کاربر (اختیاری)"
                value={form.perUserLimit}
                onChange={(e) => setForm({ ...form, perUserLimit: e.target.value })}
                className="h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] tabular-nums"
              />
              <input
                type="text"
                placeholder="محدود به دسته (slug)"
                value={form.categorySlug}
                onChange={(e) => setForm({ ...form, categorySlug: e.target.value })}
                dir="ltr"
                className="h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31]"
              />
              <input
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                className="h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31]"
              />
              <label className="flex items-center gap-2 px-1">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="accent-[#1C211D]"
                />
                <span>کد تخفیف فعال باشد</span>
              </label>
            </div>
            <input
              placeholder="توضیحات کمپین (اختیاری)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31]"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 h-10 border border-[#C5B9A7] dark:border-[#2F3A31]"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={savingCoupon}
                className="px-5 h-10 bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D] font-medium disabled:opacity-60"
              >
                {savingCoupon ? 'در حال ذخیره...' : 'ذخیره کد'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="حذف کد تخفیف"
        description={`آیا مطمئن هستید که می‌خواهید کد تخفیف «${deleteTarget?.code}» را حذف کنید؟`}
        confirmLabel="حذف نهایی"
        danger
        loading={deleting}
        onConfirm={() => void handleDeleteCoupon()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
