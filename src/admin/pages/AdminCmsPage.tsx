import { useCallback, useEffect, useState } from 'react';
import { Check, Plus, Save, Star, Trash2 } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { invalidatePublicSettingsCache } from '../../lib/publicSettings.ts';
import type { AdminPermission, AdminProductDTO, AdminReviewDTO } from '../adminTypes.ts';

interface FaqItem {
  question: string;
  answer: string;
}

interface AdminCmsPageProps {
  permissions: AdminPermission[];
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function AdminCmsPage({ permissions, showToast }: AdminCmsPageProps) {
  const canWrite = permissions.includes('cms:write');
  const [tab, setTab] = useState<'reviews' | 'faqs' | 'policies' | 'contact' | 'shipping'>('reviews');

  const [reviews, setReviews] = useState<AdminReviewDTO[]>([]);
  const [products, setProducts] = useState<AdminProductDTO[]>([]);
  const [newReview, setNewReview] = useState({
    productId: '',
    authorName: '',
    city: 'تهران',
    rating: 5,
    comment: '',
    photoUrl: '',
    isFeaturedSocial: true,
    sortOrder: 0,
  });
  const [addingReview, setAddingReview] = useState(false);

  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [policies, setPolicies] = useState({ returns: '', privacy: '' });
  const [contact, setContact] = useState({
    phone: '',
    whatsapp: '',
    instagram: '',
    address: '',
    hoursWeekday: '',
    hoursFriday: '',
  });
  const [shipping, setShipping] = useState({
    tehranCourierEnabled: true,
    tehranCourierRate: 95000,
    postExpressEnabled: true,
    postExpressRate: 120000,
    storePickupEnabled: true,
    freeShippingThreshold: 3500000,
  });
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [revRes, setRes, prodRes] = await Promise.all([
        authFetch('/api/admin/reviews'),
        authFetch('/api/admin/settings'),
        authFetch('/api/admin/products'),
      ]);
      if (revRes.ok) {
        const j = (await revRes.json()) as { reviews: AdminReviewDTO[] };
        setReviews(j.reviews);
      }
      if (prodRes.ok) {
        const j = (await prodRes.json()) as { products: AdminProductDTO[] };
        setProducts(j.products);
        if (j.products.length > 0) {
          setNewReview((prev) =>
            prev.productId ? prev : { ...prev, productId: String(j.products[0].id) },
          );
        }
      }
      if (setRes.ok) {
        const j = (await setRes.json()) as { settings: Record<string, Record<string, unknown>> };
        const s = j.settings;
        if (Array.isArray(s.faqs?.items)) setFaqs(s.faqs.items as FaqItem[]);
        if (s.policies) {
          setPolicies({
            returns: String(s.policies.returns ?? ''),
            privacy: String(s.policies.privacy ?? ''),
          });
        }
        if (s.contact) {
          setContact({
            phone: String(s.contact.phone ?? ''),
            whatsapp: String(s.contact.whatsapp ?? ''),
            instagram: String(s.contact.instagram ?? ''),
            address: String(s.contact.address ?? ''),
            hoursWeekday: String(s.contact.hoursWeekday ?? s.contact.hoursSatThu ?? ''),
            hoursFriday: String(s.contact.hoursFriday ?? s.contact.hoursFri ?? ''),
          });
        }
        if (s.shipping) {
          setShipping({
            tehranCourierEnabled: Boolean(s.shipping.tehranCourierEnabled ?? true),
            tehranCourierRate: Number(s.shipping.tehranCourierRate ?? 95000),
            postExpressEnabled: Boolean(s.shipping.postExpressEnabled ?? true),
            postExpressRate: Number(s.shipping.postExpressRate ?? 120000),
            storePickupEnabled: Boolean(s.shipping.storePickupEnabled ?? true),
            freeShippingThreshold: Number(s.shipping.freeShippingThreshold ?? 3500000),
          });
        }
      }
    } catch {
      showToast('خطا در بارگذاری محتوا و تنظیمات', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleToggleReview = async (
    r: AdminReviewDTO,
    patch: { isApproved?: boolean; isFeaturedSocial?: boolean; sortOrder?: number },
  ) => {
    try {
      const res = await authFetch(`/api/admin/reviews/${r.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error('به‌روزرسانی نظر انجام نشد.');
      setReviews((prev) => prev.map((x) => (x.id === r.id ? { ...x, ...patch } : x)));
      showToast('وضعیت نظر ذخیره شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    }
  };

  const handleAddSocialReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReview.productId) {
      showToast('لطفاً یک محصول را انتخاب کنید.', 'info');
      return;
    }
    setAddingReview(true);
    try {
      const res = await authFetch('/api/admin/reviews', {
        method: 'POST',
        body: JSON.stringify({
          productId: Number(newReview.productId),
          authorName: newReview.authorName.trim(),
          city: newReview.city.trim() || null,
          rating: Number(newReview.rating),
          comment: newReview.comment.trim(),
          photoUrl: newReview.photoUrl.trim() || null,
          isFeaturedSocial: newReview.isFeaturedSocial,
          sortOrder: Number(newReview.sortOrder) || 0,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'ثبت نظر انجام نشد.');
      showToast('نظر جدید به بخش «اعتماد شما» اضافه شد.', 'success');
      setNewReview((prev) => ({ ...prev, authorName: '', comment: '', photoUrl: '' }));
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    } finally {
      setAddingReview(false);
    }
  };

  const saveSetting = async (key: string, body: Record<string, unknown>) => {
    setSavingKey(key);
    try {
      const res = await authFetch(`/api/admin/settings/${key}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'ذخیره تنظیمات انجام نشد.');
      invalidatePublicSettingsCache();
      showToast('تنظیمات با موفقیت ذخیره شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-[#E4DFD7] dark:border-[#2C2925] pb-3">
        {[
          { id: 'reviews', label: 'اعتماد شما (نظرات)' },
          { id: 'faqs', label: 'سوالات متداول' },
          { id: 'policies', label: 'قوانین و مرجوعی' },
          { id: 'contact', label: 'اطلاعات تماس و شعب' },
          { id: 'shipping', label: 'تنظیمات ارسال' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 text-xs font-medium whitespace-nowrap ${
              tab === t.id
                ? 'bg-[#1A1A1A] dark:bg-[#F5F3EF] text-white dark:text-[#1A1A1A]'
                : 'text-[#5A5550] dark:text-[#B8B0A6]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && reviews.length === 0 && (
        <div className="bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-10 text-center text-xs text-[#78716A]">
          در حال بارگذاری محتوا و تنظیمات...
        </div>
      )}

      {/* REVIEWS */}
      {!loading && tab === 'reviews' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-3">
            {reviews.map((r) => (
              <div
                key={r.id}
                className="bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-4 space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold">{r.authorName}</span>
                    {r.city && <span className="text-[#8C7A6B] mr-1.5">· {r.city}</span>}
                    <div className="text-[11px] text-[#78716A] mt-0.5">{r.productTitleFa}</div>
                  </div>
                  <div className="inline-flex items-center gap-0.5 text-[#8C6D3F] tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span>{r.rating}</span>
                  </div>
                </div>
                <p className="text-[#4A4A4A] dark:text-[#D5CFC6] leading-6">{r.comment}</p>
                {r.photoUrl && (
                  <img src={r.photoUrl} alt={r.authorName} className="w-16 h-16 object-cover bg-[#EFECE6]" />
                )}
                {canWrite && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#F4F1EC] dark:border-[#262420]">
                    <button
                      type="button"
                      onClick={() => void handleToggleReview(r, { isApproved: !r.isApproved })}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 border text-[11px] ${
                        r.isApproved
                          ? 'border-[#BFD6C7] text-[#1F5132] dark:text-[#74C69D] bg-[#F2F7F4] dark:bg-[#1E2B23]'
                          : 'border-[#DED8CE] dark:border-[#3B3732] text-[#78716A] dark:text-[#A39B91]'
                      }`}
                    >
                      {r.isApproved && <Check className="w-3 h-3" />}
                      <span>{r.isApproved ? 'تاییدشده' : 'عدم نمایش'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleToggleReview(r, { isFeaturedSocial: !r.isFeaturedSocial })
                      }
                      className={`px-2.5 py-1 border text-[11px] ${
                        r.isFeaturedSocial
                          ? 'border-[#1A1A1A] dark:border-[#F5F3EF] bg-[#1A1A1A] dark:bg-[#F5F3EF] text-white dark:text-[#1A1A1A]'
                          : 'border-[#DED8CE] dark:border-[#3B3732] text-[#5A5550] dark:text-[#B8B0A6]'
                      }`}
                    >
                      {r.isFeaturedSocial ? 'ویژه «اعتماد شما»' : 'افزودن به اعتماد شما'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {canWrite && (
            <form
              onSubmit={handleAddSocialReview}
              className="lg:col-span-5 bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-5 space-y-3 h-fit text-xs"
            >
              <h3 className="text-sm font-semibold">افزودن بازخورد «اعتماد شما»</h3>
              <select
                required
                value={newReview.productId}
                onChange={(e) => setNewReview({ ...newReview, productId: e.target.value })}
                className="w-full h-10 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732]"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.titleFa}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="نام مشتری"
                  value={newReview.authorName}
                  onChange={(e) => setNewReview({ ...newReview, authorName: e.target.value })}
                  className="h-10 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732]"
                />
                <input
                  placeholder="شهر"
                  value={newReview.city}
                  onChange={(e) => setNewReview({ ...newReview, city: e.target.value })}
                  className="h-10 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newReview.rating}
                  onChange={(e) => setNewReview({ ...newReview, rating: Number(e.target.value) })}
                  className="h-10 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732]"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} ستاره
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  placeholder="ترتیب نمایش"
                  value={newReview.sortOrder}
                  onChange={(e) => setNewReview({ ...newReview, sortOrder: Number(e.target.value) })}
                  className="h-10 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732] tabular-nums"
                />
              </div>
              <input
                placeholder="لینک عکس (اختیاری - استوری/رضایت)"
                value={newReview.photoUrl}
                onChange={(e) => setNewReview({ ...newReview, photoUrl: e.target.value })}
                dir="ltr"
                className="w-full h-10 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732]"
              />
              <textarea
                required
                rows={3}
                placeholder="متن بازخورد مشتری..."
                value={newReview.comment}
                onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                className="w-full p-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732] resize-none"
              />
              <button
                type="submit"
                disabled={addingReview}
                className="w-full h-10 bg-[#1A1A1A] dark:bg-[#F5F3EF] text-white dark:text-[#1A1A1A] font-medium disabled:opacity-60"
              >
                {addingReview ? 'در حال ثبت...' : 'افزودن به اعتماد شما'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* FAQs */}
      {tab === 'faqs' && (
        <div className="bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">سوالات متداول</h3>
            {canWrite && (
              <button
                type="button"
                onClick={() => setFaqs((prev) => [...prev, { question: '', answer: '' }])}
                className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#DED8CE]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن سوال</span>
              </button>
            )}
          </div>
          {faqs.map((item, idx) => (
            <div key={idx} className="p-3 bg-[#F7F5F2] dark:bg-[#262420] space-y-2">
              <div className="flex items-center gap-2">
                <input
                  value={item.question}
                  onChange={(e) =>
                    setFaqs((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, question: e.target.value } : x)),
                    )
                  }
                  placeholder="سوال"
                  className="flex-1 h-9 px-3 bg-white dark:bg-[#1C1B19] border border-[#DED8CE] dark:border-[#3B3732]"
                />
                {canWrite && (
                  <button
                    type="button"
                    onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-2 text-[#7A2F26] dark:text-[#E07A5F]"
                    aria-label="حذف سوال"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <textarea
                rows={2}
                value={item.answer}
                onChange={(e) =>
                  setFaqs((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, answer: e.target.value } : x)),
                  )
                }
                placeholder="پاسخ"
                className="w-full p-2.5 bg-white dark:bg-[#1C1B19] border border-[#DED8CE] dark:border-[#3B3732] resize-none"
              />
            </div>
          ))}
          {canWrite && (
            <button
              type="button"
              disabled={savingKey === 'faqs'}
              onClick={() => void saveSetting('faqs', { items: faqs })}
              className="inline-flex items-center gap-2 px-6 h-10 bg-[#1A1A1A] dark:bg-[#F5F3EF] text-white dark:text-[#1A1A1A] font-medium disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{savingKey === 'faqs' ? 'در حال ذخیره...' : 'ذخیره سوالات'}</span>
            </button>
          )}
        </div>
      )}

      {/* POLICIES */}
      {tab === 'policies' && (
        <div className="bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-5 space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-sm block">قوانین تعویض سایز و مرجوعی</label>
            <textarea
              rows={5}
              value={policies.returns}
              onChange={(e) => setPolicies({ ...policies, returns: e.target.value })}
              className="w-full p-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732] leading-6"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-sm block">حریم خصوصی مشتریان</label>
            <textarea
              rows={5}
              value={policies.privacy}
              onChange={(e) => setPolicies({ ...policies, privacy: e.target.value })}
              className="w-full p-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732] leading-6"
            />
          </div>
          {canWrite && (
            <button
              type="button"
              disabled={savingKey === 'policies'}
              onClick={() => void saveSetting('policies', policies)}
              className="inline-flex items-center gap-2 px-6 h-10 bg-[#1A1A1A] dark:bg-[#F5F3EF] text-white dark:text-[#1A1A1A] font-medium disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{savingKey === 'policies' ? 'در حال ذخیره...' : 'ذخیره قوانین'}</span>
            </button>
          )}
        </div>
      )}

      {/* CONTACT */}
      {tab === 'contact' && (
        <div className="bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-5 space-y-4 text-xs max-w-2xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[#78716A]">شماره تماس</label>
              <input
                dir="ltr"
                value={contact.phone}
                onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                className="w-full h-10 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732] tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[#78716A]">شماره واتساپ (با کد کشور)</label>
              <input
                dir="ltr"
                value={contact.whatsapp}
                onChange={(e) => setContact({ ...contact, whatsapp: e.target.value })}
                className="w-full h-10 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732] tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[#78716A]">شناسه اینستاگرام</label>
              <input
                dir="ltr"
                value={contact.instagram}
                onChange={(e) => setContact({ ...contact, instagram: e.target.value })}
                className="w-full h-10 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[#78716A]">ساعت کاری شنبه تا پنجشنبه</label>
              <input
                value={contact.hoursWeekday}
                onChange={(e) => setContact({ ...contact, hoursWeekday: e.target.value })}
                className="w-full h-10 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732]"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-[#78716A]">ساعت کاری جمعه</label>
              <input
                value={contact.hoursFriday}
                onChange={(e) => setContact({ ...contact, hoursFriday: e.target.value })}
                className="w-full h-10 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732]"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-[#78716A]">آدرس فروشگاه حضوری</label>
              <textarea
                rows={2}
                value={contact.address}
                onChange={(e) => setContact({ ...contact, address: e.target.value })}
                className="w-full p-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732] resize-none"
              />
            </div>
          </div>
          {canWrite && (
            <button
              type="button"
              disabled={savingKey === 'contact'}
              onClick={() => void saveSetting('contact', contact)}
              className="inline-flex items-center gap-2 px-6 h-10 bg-[#1A1A1A] dark:bg-[#F5F3EF] text-white dark:text-[#1A1A1A] font-medium disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{savingKey === 'contact' ? 'در حال ذخیره...' : 'ذخیره اطلاعات تماس'}</span>
            </button>
          )}
        </div>
      )}

      {/* SHIPPING */}
      {tab === 'shipping' && (
        <div className="bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#2C2925] p-5 space-y-4 text-xs max-w-2xl">
          <div className="space-y-3">
            <label className="flex items-center justify-between p-3 bg-[#F7F5F2] dark:bg-[#262420]">
              <span className="font-medium">فعال‌سازی پیک فوری تهران</span>
              <input
                type="checkbox"
                checked={shipping.tehranCourierEnabled}
                onChange={(e) =>
                  setShipping({ ...shipping, tehranCourierEnabled: e.target.checked })
                }
                className="accent-[#1A1A1A]"
              />
            </label>
            <div className="space-y-1">
              <label className="text-[#78716A]">تعرفه پیک تهران (تومان)</label>
              <input
                type="number"
                value={shipping.tehranCourierRate}
                onChange={(e) =>
                  setShipping({ ...shipping, tehranCourierRate: Number(e.target.value) })
                }
                className="w-full h-10 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732] tabular-nums"
              />
            </div>
            <label className="flex items-center justify-between p-3 bg-[#F7F5F2] dark:bg-[#262420]">
              <span className="font-medium">فعال‌سازی پست پیشتاز / تیپاکس</span>
              <input
                type="checkbox"
                checked={shipping.postExpressEnabled}
                onChange={(e) =>
                  setShipping({ ...shipping, postExpressEnabled: e.target.checked })
                }
                className="accent-[#1A1A1A]"
              />
            </label>
            <div className="space-y-1">
              <label className="text-[#78716A]">تعرفه پست پیشتاز (تومان)</label>
              <input
                type="number"
                value={shipping.postExpressRate}
                onChange={(e) =>
                  setShipping({ ...shipping, postExpressRate: Number(e.target.value) })
                }
                className="w-full h-10 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732] tabular-nums"
              />
            </div>
            <label className="flex items-center justify-between p-3 bg-[#F7F5F2] dark:bg-[#262420]">
              <span className="font-medium">فعال‌سازی تحویل حضوری در شعبه</span>
              <input
                type="checkbox"
                checked={shipping.storePickupEnabled}
                onChange={(e) =>
                  setShipping({ ...shipping, storePickupEnabled: e.target.checked })
                }
                className="accent-[#1A1A1A]"
              />
            </label>
            <div className="space-y-1">
              <label className="text-[#78716A]">حداقل مبلغ برای ارسال رایگان (تومان)</label>
              <input
                type="number"
                value={shipping.freeShippingThreshold}
                onChange={(e) =>
                  setShipping({ ...shipping, freeShippingThreshold: Number(e.target.value) })
                }
                className="w-full h-10 px-3 bg-[#F7F5F2] dark:bg-[#262420] border border-[#DED8CE] dark:border-[#3B3732] tabular-nums"
              />
            </div>
          </div>
          {canWrite && (
            <button
              type="button"
              disabled={savingKey === 'shipping'}
              onClick={() => void saveSetting('shipping', shipping)}
              className="inline-flex items-center gap-2 px-6 h-10 bg-[#1A1A1A] dark:bg-[#F5F3EF] text-white dark:text-[#1A1A1A] font-medium disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{savingKey === 'shipping' ? 'در حال ذخیره...' : 'ذخیره تنظیمات ارسال'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
