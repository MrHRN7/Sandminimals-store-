import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Bell,
  Check,
  Copy,
  Download,
  FolderOpen,
  Pencil,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { formatDateFa, formatPrice } from '../../lib/format.ts';
import {
  CURATED_LOOKBOOK_IMAGES,
  exportToCsv,
  type AdminCategoryDTO,
  type AdminPermission,
  type AdminProductDTO,
} from '../adminTypes.ts';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { ProductEditorModal } from '../components/ProductEditorModal.tsx';

interface StockNotificationRow {
  id: number;
  productId: number;
  variantId: number | null;
  contact: string;
  size: string;
  colorName: string;
  isNotified: boolean;
  createdAt: string;
  productTitleFa: string;
  productSlug: string;
}

interface AdminProductsPageProps {
  permissions: AdminPermission[];
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function AdminProductsPage({ permissions, showToast }: AdminProductsPageProps) {
  const canWrite = permissions.includes('products:write');
  const [tab, setTab] = useState<'products' | 'categories' | 'notifications'>('products');

  const [products, setProducts] = useState<AdminProductDTO[]>([]);
  const [categories, setCategories] = useState<AdminCategoryDTO[]>([]);
  const [notifications, setNotifications] = useState<StockNotificationRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [archiveFilter, setArchiveFilter] = useState<'active' | 'archived' | 'all'>('active');

  // Selection & bulk edit
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkAction, setBulkAction] = useState<
    'price_percent' | 'discount_percent' | 'stock_delta' | 'archive' | 'restore'
  >('price_percent');
  const [bulkValue, setBulkValue] = useState('10');
  const [bulkBusy, setBulkBusy] = useState(false);

  // Editor / Archive modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProductDTO | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<AdminProductDTO | null>(null);
  const [archiving, setArchiving] = useState(false);

  // Category form
  const [catForm, setCatForm] = useState({
    id: undefined as number | undefined,
    slug: '',
    nameFa: '',
    nameEn: '',
    description: '',
    imageUrl: CURATED_LOOKBOOK_IMAGES[0],
    sortOrder: 0,
    seoTitle: '',
    seoDescription: '',
  });
  const [savingCat, setSavingCat] = useState(false);
  const catFormRef = useRef<HTMLFormElement>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, notRes] = await Promise.all([
        authFetch('/api/admin/products'),
        authFetch('/api/admin/categories'),
        authFetch('/api/admin/stock-notifications'),
      ]);
      if (prodRes.ok) {
        const j = (await prodRes.json()) as { products: AdminProductDTO[] };
        setProducts(j.products);
      }
      if (catRes.ok) {
        const j = (await catRes.json()) as { categories: AdminCategoryDTO[] };
        setCategories(j.categories);
      }
      if (notRes.ok) {
        const j = (await notRes.json()) as { notifications: StockNotificationRow[] };
        setNotifications(j.notifications);
      }
    } catch {
      showToast('خطا در دریافت اطلاعات کاتالوگ.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (archiveFilter === 'active' && p.isArchived) return false;
      if (archiveFilter === 'archived' && !p.isArchived) return false;
      if (categoryFilter !== 'all' && p.categorySlug !== categoryFilter) return false;
      if (q) {
        const hit =
          p.titleFa.toLowerCase().includes(q) ||
          p.titleEn.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          p.variants.some((v) => v.sku.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [products, search, categoryFilter, archiveFilter]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredProducts.map((p) => p.id));
    }
  };

  const handleBulkSubmit = async () => {
    if (selectedIds.length === 0) return;
    const needsVal = ['price_percent', 'discount_percent', 'stock_delta'].includes(bulkAction);
    const parsedVal = Number(bulkValue);
    if (needsVal && !Number.isFinite(parsedVal)) {
      showToast('لطفاً یک عدد معتبر وارد کنید.', 'info');
      return;
    }
    if (bulkAction === 'discount_percent' && (parsedVal < 0 || parsedVal > 90)) {
      showToast('درصد تخفیف گروهی باید بین ۰ تا ۹۰ درصد باشد.', 'info');
      return;
    }
    setBulkBusy(true);
    try {
      const res = await authFetch('/api/admin/products/bulk', {
        method: 'POST',
        body: JSON.stringify({
          productIds: selectedIds,
          action: bulkAction,
          value: needsVal ? parsedVal : undefined,
        }),
      });
      const json = (await res.json()) as { error?: string; count?: number };
      if (!res.ok) throw new Error(json.error || 'خطا در ویرایش گروهی');
      showToast(`عملیات گروهی روی ${json.count ?? selectedIds.length} محصول انجام شد.`, 'success');
      setSelectedIds([]);
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در عملیات گروهی', 'error');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleDuplicate = async (product: AdminProductDTO) => {
    try {
      const res = await authFetch(`/api/admin/products/${product.id}/duplicate`, {
        method: 'POST',
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'تکثیر محصول انجام نشد.');
      showToast(`نسخه کپی از «${product.titleFa}» ساخته شد.`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در کپی محصول', 'error');
    }
  };

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      const next = !archiveTarget.isArchived;
      const res = await authFetch(`/api/admin/products/${archiveTarget.id}/archive`, {
        method: 'PATCH',
        body: JSON.stringify({ isArchived: next }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'تغییر وضعیت آرشیو انجام نشد.');
      showToast(next ? 'محصول آرشیو شد و از فروشگاه مخفی شد.' : 'محصول بازیابی شد.', 'success');
      setArchiveTarget(null);
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    } finally {
      setArchiving(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCat(true);
    try {
      const res = await authFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          id: catForm.id,
          slug: catForm.slug.trim(),
          nameFa: catForm.nameFa.trim(),
          nameEn: catForm.nameEn.trim(),
          description: catForm.description.trim() || null,
          imageUrl: catForm.imageUrl.trim(),
          sortOrder: Number(catForm.sortOrder) || 0,
          seoTitle: catForm.seoTitle.trim() || null,
          seoDescription: catForm.seoDescription.trim() || null,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'ذخیره دسته‌بندی انجام نشد.');
      showToast('دسته‌بندی ذخیره شد.', 'success');
      setCatForm({
        id: undefined,
        slug: '',
        nameFa: '',
        nameEn: '',
        description: '',
        imageUrl: CURATED_LOOKBOOK_IMAGES[0],
        sortOrder: 0,
        seoTitle: '',
        seoDescription: '',
      });
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره دسته‌بندی', 'error');
    } finally {
      setSavingCat(false);
    }
  };

  const handleToggleNotify = async (row: StockNotificationRow) => {
    try {
      const res = await authFetch(`/api/admin/stock-notifications/${row.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isNotified: !row.isNotified }),
      });
      if (!res.ok) throw new Error('تغییر وضعیت انجام نشد.');
      setNotifications((prev) =>
        prev.map((n) => (n.id === row.id ? { ...n, isNotified: !n.isNotified } : n)),
      );
      showToast('وضعیت اطلاع‌رسانی به‌روزرسانی شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    }
  };

  const handleExportCsv = () => {
    exportToCsv(
      `sand-products-${new Date().toISOString().slice(0, 10)}`,
      ['ID', 'نام محصول', 'نامک', 'دسته‌بندی', 'قیمت (تومان)', 'قیمت قبل تخفیف', 'بهای تمام‌شده', 'موجودی کل', 'تعداد فروش', 'وضعیت'],
      filteredProducts.map((p) => [
        p.id,
        p.titleFa,
        p.slug,
        p.categoryNameFa,
        p.price,
        p.compareAtPrice ?? '',
        p.costPrice ?? '',
        p.totalStock,
        p.salesCount,
        p.isArchived ? 'آرشیو' : 'فعال',
      ]),
    );
  };

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D7CEC0] dark:border-[#222A24] pb-3">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setTab('products')}
            className={`px-4 py-2 text-xs font-medium whitespace-nowrap ${
              tab === 'products'
                ? 'bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D]'
                : 'text-[#4E5249] dark:text-[#9E998E] hover:bg-white dark:hover:bg-[#141915]'
            }`}
          >
            محصولات ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('categories')}
            className={`px-4 py-2 text-xs font-medium whitespace-nowrap inline-flex items-center gap-1.5 ${
              tab === 'categories'
                ? 'bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D]'
                : 'text-[#4E5249] dark:text-[#9E998E] hover:bg-white dark:hover:bg-[#141915]'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>دسته‌بندی‌ها ({categories.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('notifications')}
            className={`px-4 py-2 text-xs font-medium whitespace-nowrap inline-flex items-center gap-1.5 ${
              tab === 'notifications'
                ? 'bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D]'
                : 'text-[#4E5249] dark:text-[#9E998E] hover:bg-white dark:hover:bg-[#141915]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>خبرم کن ({notifications.filter((n) => !n.isNotified).length})</span>
          </button>
        </div>

        {tab === 'products' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 h-9 px-3 bg-white dark:bg-[#141915] border border-[#C5B9A7] dark:border-[#2F3A31] text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>خروجی Excel</span>
            </button>
            {canWrite && (
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setEditorOpen(true);
                }}
                className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D] text-xs font-medium"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>محصول جدید</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* PRODUCTS TAB */}
      {tab === 'products' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2.5 bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#765836]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجوی نام محصول، slug یا SKU..."
                className="w-full h-9 pr-9 pl-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#D7CEC0] dark:border-[#2B352D] text-xs"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#D7CEC0] dark:border-[#2B352D] text-xs"
            >
              <option value="all">همه دسته‌بندی‌ها</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.nameFa}
                </option>
              ))}
            </select>
            <select
              value={archiveFilter}
              onChange={(e) => setArchiveFilter(e.target.value as 'active' | 'archived' | 'all')}
              className="h-9 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#D7CEC0] dark:border-[#2B352D] text-xs"
            >
              <option value="active">فقط فعال</option>
              <option value="archived">فقط آرشیوشده</option>
              <option value="all">همه محصولات</option>
            </select>
          </div>

          {/* Bulk action bar */}
          {canWrite && selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5 bg-[#1C211D] text-white p-3 text-xs">
              <span className="font-medium tabular-nums">{selectedIds.length} محصول انتخاب شده:</span>
              <select
                value={bulkAction}
                onChange={(e) => setBulkAction(e.target.value as typeof bulkAction)}
                className="h-8 px-2.5 bg-[#2B2926] border border-[#45413B] text-white text-xs"
              >
                <option value="price_percent">تغییر درصدی قیمت (+/-)</option>
                <option value="discount_percent">اعمال تخفیف درصدی</option>
                <option value="stock_delta">افزایش/کاهش موجودی تنوع‌ها</option>
                <option value="archive">آرشیو کردن</option>
                <option value="restore">بازیابی از آرشیو</option>
              </select>
              {['price_percent', 'discount_percent', 'stock_delta'].includes(bulkAction) && (
                <input
                  type="number"
                  value={bulkValue}
                  onChange={(e) => setBulkValue(e.target.value)}
                  className="w-20 h-8 px-2 bg-[#2B2926] border border-[#45413B] text-white text-xs tabular-nums"
                  dir="ltr"
                />
              )}
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => void handleBulkSubmit()}
                className="h-8 px-4 bg-[#8B6A44] text-white font-medium disabled:opacity-60"
              >
                {bulkBusy ? 'در حال اعمال...' : 'اجرای گروهی'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="h-8 px-3 text-[#B9AC98] hover:text-white mr-auto"
              >
                لغو انتخاب
              </button>
            </div>
          )}

          {/* Table */}
          <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-xs text-[#69675E]">در حال بارگذاری محصولات...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-12 text-center text-xs text-[#69675E]">
                محصولی با فیلترهای انتخابی یافت نشد.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right min-w-[780px]">
                  <thead>
                    <tr className="border-b border-[#E3DBCC] dark:border-[#222A24] bg-[#F6F3ED] dark:bg-[#1A211B] text-[#69675E] dark:text-[#8E8A7E]">
                      {canWrite && (
                        <th className="py-3 px-3 w-10">
                          <input
                            type="checkbox"
                            checked={
                              filteredProducts.length > 0 &&
                              selectedIds.length === filteredProducts.length
                            }
                            onChange={toggleSelectAll}
                            className="accent-[#1C211D]"
                          />
                        </th>
                      )}
                      <th className="py-3 px-3 font-medium">محصول</th>
                      <th className="py-3 px-3 font-medium">دسته‌بندی</th>
                      <th className="py-3 px-3 font-medium">قیمت فروش</th>
                      <th className="py-3 px-3 font-medium">موجودی کل</th>
                      <th className="py-3 px-3 font-medium">تنوع‌ها</th>
                      <th className="py-3 px-3 font-medium">وضعیت</th>
                      {canWrite && <th className="py-3 px-3 font-medium text-left">عملیات</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE6DB] dark:divide-[#1B221D]">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F6F3ED] dark:hover:bg-[#1A211B]">
                        {canWrite && (
                          <td className="py-3 px-3">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(p.id)}
                              onChange={() => toggleSelect(p.id)}
                              className="accent-[#1C211D]"
                            />
                          </td>
                        )}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.images[0]}
                              alt={p.titleFa}
                              className="w-10 h-12 object-cover bg-[#E3DBCC] shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-medium truncate max-w-[220px]">{p.titleFa}</div>
                              <div className="text-[11px] text-[#765836] truncate" dir="ltr">
                                {p.slug}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-[#4E5249] dark:text-[#9E998E]">
                          {p.categoryNameFa}
                        </td>
                        <td className="py-3 px-3 tabular-nums">
                          <div className="font-medium">{formatPrice(p.price)}</div>
                          {p.compareAtPrice && p.compareAtPrice > p.price && (
                            <div className="text-[10px] text-[#827F74] line-through">
                              {formatPrice(p.compareAtPrice)}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 tabular-nums">
                          <span
                            className={`font-semibold ${
                              p.totalStock === 0
                                ? 'text-[#7F2D28] dark:text-[#E08B7C]'
                                : p.totalStock <= 5
                                  ? 'text-[#8F6424] dark:text-[#D4B07A]'
                                  : ''
                            }`}
                          >
                            {p.totalStock} عدد
                          </span>
                        </td>
                        <td className="py-3 px-3 tabular-nums text-[#4E5249] dark:text-[#9E998E]">
                          {p.variants.length} SKU
                        </td>
                        <td className="py-3 px-3">
                          {p.isArchived ? (
                            <span className="text-[#7F2D28] dark:text-[#E08B7C] font-medium">آرشیوشده</span>
                          ) : (
                            <span className="text-[#244F38] dark:text-[#8BC6A5] font-medium">
                              فعال
                            </span>
                          )}
                        </td>
                        {canWrite && (
                          <td className="py-3 px-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProduct(p);
                                  setEditorOpen(true);
                                }}
                                title="ویرایش"
                                className="p-2 border border-[#D7CEC0] dark:border-[#2B352D] hover:border-[#1C211D] dark:hover:border-white"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDuplicate(p)}
                                title="تکثیر محصول"
                                className="p-2 border border-[#D7CEC0] dark:border-[#2B352D] hover:border-[#1C211D] dark:hover:border-white"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setArchiveTarget(p)}
                                title={p.isArchived ? 'بازیابی' : 'آرشیو'}
                                className="p-2 border border-[#D7CEC0] dark:border-[#2B352D] hover:border-[#7F2D28] text-[#7F2D28] dark:text-[#E08B7C]"
                              >
                                {p.isArchived ? (
                                  <RotateCcw className="w-3.5 h-3.5" />
                                ) : (
                                  <Archive className="w-3.5 h-3.5" />
                                )}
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
        </div>
      )}

      {/* CATEGORIES TAB */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] divide-y divide-[#ECE6DB] dark:divide-[#1B221D]">
            {categories.map((c) => (
              <div key={c.id} className="p-4 flex items-center gap-4">
                <img
                  src={c.imageUrl}
                  alt={c.nameFa}
                  className="w-12 h-14 object-cover bg-[#E3DBCC] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold">{c.nameFa}</div>
                  <div className="text-[11px] text-[#765836]" dir="ltr">
                    {c.slug} · {c.nameEn}
                  </div>
                  {c.description && (
                    <div className="text-xs text-[#4E5249] dark:text-[#9E998E] truncate mt-0.5">
                      {c.description}
                    </div>
                  )}
                </div>
                {canWrite && (
                  <button
                    type="button"
                    onClick={() => {
                      setCatForm({
                        id: c.id,
                        slug: c.slug,
                        nameFa: c.nameFa,
                        nameEn: c.nameEn,
                        description: c.description ?? '',
                        imageUrl: c.imageUrl,
                        sortOrder: c.sortOrder,
                        seoTitle: c.seoTitle ?? '',
                        seoDescription: c.seoDescription ?? '',
                      });
                      catFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }}
                    className="p-2 border border-[#C5B9A7] dark:border-[#2F3A31] hover:border-[#1C211D] dark:hover:border-white"
                    aria-label="ویرایش دسته"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {canWrite && (
            <form
              ref={catFormRef}
              onSubmit={handleSaveCategory}
              className="lg:col-span-5 bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-5 space-y-3 h-fit"
            >
              <h3 className="text-sm font-semibold">
                {catForm.id ? 'ویرایش دسته‌بندی' : 'افزودن دسته‌بندی جدید'}
              </h3>
              <input
                required
                placeholder="نام فارسی"
                value={catForm.nameFa}
                onChange={(e) => setCatForm({ ...catForm, nameFa: e.target.value })}
                className="w-full h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] text-xs"
              />
              <input
                required
                placeholder="نام انگلیسی (مثال: Shirts)"
                value={catForm.nameEn}
                onChange={(e) => setCatForm({ ...catForm, nameEn: e.target.value })}
                className="w-full h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] text-xs"
                dir="ltr"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  required
                  placeholder="slug (english)"
                  value={catForm.slug}
                  onChange={(e) =>
                    setCatForm({ ...catForm, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })
                  }
                  className="col-span-2 h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] text-xs"
                  dir="ltr"
                />
                <input
                  type="number"
                  placeholder="ترتیب"
                  value={catForm.sortOrder}
                  onChange={(e) => setCatForm({ ...catForm, sortOrder: Number(e.target.value) })}
                  className="h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] text-xs tabular-nums"
                />
              </div>
              <input
                required
                placeholder="آدرس تصویر"
                value={catForm.imageUrl}
                onChange={(e) => setCatForm({ ...catForm, imageUrl: e.target.value })}
                className="w-full h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] text-xs"
                dir="ltr"
              />
              <textarea
                rows={2}
                placeholder="توضیحات کوتاه"
                value={catForm.description}
                onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                className="w-full p-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] text-xs resize-none"
              />
              <input
                placeholder="عنوان سئو (SEO Title)"
                value={catForm.seoTitle}
                onChange={(e) => setCatForm({ ...catForm, seoTitle: e.target.value })}
                className="w-full h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] text-xs"
              />
              <textarea
                rows={2}
                placeholder="توضیحات متا سئو"
                value={catForm.seoDescription}
                onChange={(e) => setCatForm({ ...catForm, seoDescription: e.target.value })}
                className="w-full p-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] text-xs resize-none"
              />
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={savingCat}
                  className="flex-1 h-10 bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D] text-xs font-medium disabled:opacity-60"
                >
                  {savingCat ? 'در حال ذخیره...' : catForm.id ? 'ذخیره ویرایش' : 'ثبت دسته‌بندی'}
                </button>
                {catForm.id && (
                  <button
                    type="button"
                    onClick={() =>
                      setCatForm({
                        id: undefined,
                        slug: '',
                        nameFa: '',
                        nameEn: '',
                        description: '',
                        imageUrl: CURATED_LOOKBOOK_IMAGES[0],
                        sortOrder: 0,
                        seoTitle: '',
                        seoDescription: '',
                      })
                    }
                    className="px-4 h-10 border border-[#C5B9A7] text-xs"
                  >
                    انصراف
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      )}

      {/* BACK-IN-STOCK NOTIFICATIONS TAB */}
      {tab === 'notifications' && (
        <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] overflow-hidden">
          {notifications.length === 0 ? (
            <div className="p-12 text-center text-xs text-[#69675E]">
              هنوز درخواست «خبرم کن» ثبت نشده است.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right min-w-[640px]">
                <thead>
                  <tr className="border-b border-[#E3DBCC] dark:border-[#222A24] bg-[#F6F3ED] dark:bg-[#1A211B] text-[#69675E]">
                    <th className="py-3 px-4 font-medium">محصول</th>
                    <th className="py-3 px-4 font-medium">رنگ / سایز</th>
                    <th className="py-3 px-4 font-medium">اطلاعات تماس</th>
                    <th className="py-3 px-4 font-medium">تاریخ ثبت</th>
                    <th className="py-3 px-4 font-medium">وضعیت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE6DB] dark:divide-[#1B221D]">
                  {notifications.map((n) => (
                    <tr key={n.id}>
                      <td className="py-3 px-4 font-medium">{n.productTitleFa}</td>
                      <td className="py-3 px-4">
                        {n.colorName} · سایز {n.size}
                      </td>
                      <td className="py-3 px-4 tabular-nums" dir="ltr">
                        {n.contact}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-[#69675E]">
                        {formatDateFa(n.createdAt)}
                      </td>
                      <td className="py-3 px-4">
                        {canWrite ? (
                          <button
                            type="button"
                            onClick={() => void handleToggleNotify(n)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-[11px] font-medium ${
                              n.isNotified
                                ? 'border-[#BFD6C7] text-[#244F38] bg-[#F2F7F4] dark:bg-[#1E2B23]'
                                : 'border-[#C5B9A7] text-[#4E5249] hover:border-[#1C211D]'
                            }`}
                          >
                            {n.isNotified && <Check className="w-3 h-3" />}
                            <span>{n.isNotified ? 'اطلاع‌رسانی شد' : 'علامت‌گذاری انجام‌شده'}</span>
                          </button>
                        ) : (
                          <span>{n.isNotified ? 'اطلاع‌رسانی شد' : 'در انتظار'}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {editorOpen && (
        <ProductEditorModal
          product={editingProduct}
          categories={categories}
          onClose={() => setEditorOpen(false)}
          onSaved={() => {
            setEditorOpen(false);
            void loadAll();
          }}
          showToast={showToast}
        />
      )}

      <ConfirmModal
        open={Boolean(archiveTarget)}
        title={archiveTarget?.isArchived ? 'بازیابی محصول' : 'آرشیو کردن محصول'}
        description={
          archiveTarget?.isArchived
            ? `آیا مطمئن هستید که می‌خواهید «${archiveTarget.titleFa}» دوباره در فروشگاه نمایش داده شود؟`
            : `محصول «${archiveTarget?.titleFa}» از ویترین فروشگاه مخفی می‌شود اما تاریخچه سفارش‌های آن حفظ خواهد شد.`
        }
        confirmLabel={archiveTarget?.isArchived ? 'بازیابی محصول' : 'تایید آرشیو'}
        danger={!archiveTarget?.isArchived}
        loading={archiving}
        onConfirm={() => void handleConfirmArchive()}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
