import { useState } from 'react';
import { GripVertical, Plus, Trash2, X } from 'lucide-react';
import type { SizeGuideRow } from '../../db/schema.ts';
import { authFetch } from '../../lib/firebase.ts';
import {
  CURATED_LOOKBOOK_IMAGES,
  type AdminCategoryDTO,
  type AdminProductDTO,
  type AdminProductVariant,
} from '../adminTypes.ts';

interface ProductEditorModalProps {
  product: AdminProductDTO | null; // null = create new
  categories: AdminCategoryDTO[];
  onClose: () => void;
  onSaved: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const ALL_SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;

const DEFAULT_SIZE_GUIDE: SizeGuideRow[] = [
  { size: 'S', chest: 52, length: 69, shoulder: 45, sleeve: 62 },
  { size: 'M', chest: 55, length: 71, shoulder: 47, sleeve: 63 },
  { size: 'L', chest: 58, length: 73, shoulder: 49, sleeve: 65 },
  { size: 'XL', chest: 61, length: 75, shoulder: 51, sleeve: 66 },
  { size: 'XXL', chest: 64, length: 77, shoulder: 53, sleeve: 67 },
];

export function ProductEditorModal({
  product,
  categories,
  onClose,
  onSaved,
  showToast,
}: ProductEditorModalProps) {
  const isEdit = Boolean(product);
  const [saving, setSaving] = useState(false);

  const [titleFa, setTitleFa] = useState(product?.titleFa ?? '');
  const [titleEn, setTitleEn] = useState(product?.titleEn ?? '');
  const [slug, setSlug] = useState(product?.slug ?? '');
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? categories[0]?.id ?? 1);
  const [subtitle, setSubtitle] = useState(product?.subtitle ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [price, setPrice] = useState(product?.price ?? 1950000);
  const [compareAtPrice, setCompareAtPrice] = useState(product?.compareAtPrice?.toString() ?? '');
  const [costPrice, setCostPrice] = useState(product?.costPrice?.toString() ?? '');
  const [fabric, setFabric] = useState(product?.fabric ?? '۱۰۰٪ پنبه / لینن طبیعی');
  const [fit, setFit] = useState(product?.fit ?? 'آزاد و مینیمال (Relaxed Fit)');
  const [careInstructions, setCareInstructions] = useState(
    product?.careInstructions ?? 'شستشو با آب سرد ۳۰ درجه و خشک‌کردن روی سطح صاف',
  );
  const [tagsInput, setTagsInput] = useState((product?.tags ?? []).join(', '));
  const [relatedInput, setRelatedInput] = useState((product?.relatedSlugs ?? []).join(', '));
  const [seoTitle, setSeoTitle] = useState(product?.seoTitle ?? '');
  const [seoDescription, setSeoDescription] = useState(product?.seoDescription ?? '');
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false);
  const [isNew, setIsNew] = useState(product?.isNew ?? true);
  const [isBestSeller, setIsBestSeller] = useState(product?.isBestSeller ?? false);
  const [isArchived, setIsArchived] = useState(product?.isArchived ?? false);

  // Images with Drag & Drop ordering (index 0 = primary, index 1 = hover)
  const [images, setImages] = useState<string[]>(
    product?.images?.length ? product.images : [CURATED_LOOKBOOK_IMAGES[1]],
  );
  const [newImageUrl, setNewImageUrl] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  // Variants Matrix
  const [variants, setVariants] = useState<AdminProductVariant[]>(
    product?.variants?.length
      ? product.variants
      : ALL_SIZES.map((size) => ({
          colorName: 'شنی',
          colorHex: '#CFC2B0',
          size,
          sku: `SND-${size}-${Date.now().toString(36).slice(-3).toUpperCase()}`,
          barcode: '',
          priceOverride: null,
          stock: 6,
          imageUrl: CURATED_LOOKBOOK_IMAGES[1],
        })),
  );

  // Quick matrix color generator
  const [genColorName, setGenColorName] = useState('');
  const [genColorHex, setGenColorHex] = useState('#1A1A1A');
  const [genStock, setGenStock] = useState(5);

  // Size Guide rows
  const [sizeGuide, setSizeGuide] = useState<SizeGuideRow[]>(
    product?.sizeGuide?.length ? product.sizeGuide : DEFAULT_SIZE_GUIDE,
  );

  const [activeTab, setActiveTab] = useState<'basic' | 'media' | 'variants' | 'size' | 'seo'>('basic');

  const handleAddImage = (url: string) => {
    const trimmed = url.trim();
    if (!trimmed || images.includes(trimmed)) return;
    setImages([...images, trimmed]);
    setNewImageUrl('');
  };

  const handleDropImage = (targetIdx: number) => {
    if (dragIndex === null || dragIndex === targetIdx) return;
    const next = [...images];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(targetIdx, 0, moved);
    setImages(next);
    setDragIndex(null);
  };

  const handleGenerateColorRow = () => {
    const name = genColorName.trim();
    if (!name) return;
    const prefix = (slug || 'item').slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, 'X');
    const code = Math.random().toString(36).slice(2, 5).toUpperCase();
    const added: AdminProductVariant[] = ALL_SIZES.map((size) => ({
      colorName: name,
      colorHex: genColorHex,
      size,
      sku: `${prefix}-${code}-${size}`,
      barcode: '',
      priceOverride: null,
      stock: Math.max(0, genStock),
      imageUrl: images[0] || CURATED_LOOKBOOK_IMAGES[1],
    }));
    setVariants([...variants, ...added]);
    setGenColorName('');
  };

  const updateVariant = (idx: number, patch: Partial<AdminProductVariant>) => {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const removeVariant = (idx: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (variants.length === 0) {
      showToast('حداقل یک تنوع (رنگ/سایز) لازم است.', 'info');
      setActiveTab('variants');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        slug: slug.trim().toLowerCase(),
        categoryId: Number(categoryId),
        titleFa: titleFa.trim(),
        titleEn: titleEn.trim(),
        subtitle: subtitle.trim() || null,
        description: description.trim(),
        price: Number(price),
        compareAtPrice: compareAtPrice.trim() ? Number(compareAtPrice) : null,
        costPrice: costPrice.trim() ? Number(costPrice) : null,
        fabric: fabric.trim(),
        fit: fit.trim(),
        careInstructions: careInstructions.trim(),
        images,
        sizeGuide,
        tags: tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        relatedSlugs: relatedInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
        isFeatured,
        isNew,
        isBestSeller,
        isArchived,
        variants: variants.map((v) => ({
          ...(v.id ? { id: v.id } : {}),
          colorName: v.colorName.trim(),
          colorHex: v.colorHex,
          size: v.size,
          sku: v.sku.trim().toUpperCase(),
          barcode: v.barcode?.trim() || null,
          priceOverride: v.priceOverride ? Number(v.priceOverride) : null,
          stock: Math.max(0, Number(v.stock) || 0),
          imageUrl: v.imageUrl || images[0] || '',
        })),
      };

      const url = isEdit ? `/api/admin/products/${product!.id}` : '/api/admin/products';
      const res = await authFetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'خطا در ذخیره محصول');
      showToast(isEdit ? 'محصول با موفقیت ویرایش شد.' : 'محصول جدید ایجاد شد.', 'success');
      onSaved();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره محصول', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-3 sm:p-6 bg-black/50 backdrop-blur-[1px]">
      <form
        onSubmit={handleSave}
        className="w-full max-w-5xl max-h-[92dvh] bg-white dark:bg-[#151A16] text-[#1C211D] dark:text-[#ECE6DB] border border-[#D7CEC0] dark:border-[#2B352D] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E3DBCC] dark:border-[#242D26]">
          <h2 className="text-base sm:text-lg font-semibold">
            {isEdit ? `ویرایش محصول: ${product!.titleFa}` : 'افزودن محصول جدید'}
          </h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="p-1.5 text-[#69675E] hover:text-[#1C211D] dark:hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-1 px-6 border-b border-[#E3DBCC] dark:border-[#242D26] overflow-x-auto no-scrollbar bg-[#FAF7F1] dark:bg-[#141312]">
          {[
            { id: 'basic' as const, label: 'اطلاعات پایه و قیمت' },
            { id: 'media' as const, label: `تصاویر (${images.length})` },
            { id: 'variants' as const, label: `ماتریس رنگ و سایز (${variants.length})` },
            { id: 'size' as const, label: 'جدول راهنمای سایز' },
            { id: 'seo' as const, label: 'سئو و ست پیشنهادی' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-3 text-xs whitespace-nowrap border-b-2 transition-colors ${
                activeTab === t.id
                  ? 'border-[#1C211D] dark:border-white font-semibold text-[#1C211D] dark:text-white'
                  : 'border-transparent text-[#69675E] hover:text-[#1C211D] dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          {activeTab === 'basic' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="font-medium">نام فارسی محصول</label>
                <input
                  required
                  value={titleFa}
                  onChange={(e) => setTitleFa(e.target.value)}
                  className="w-full h-10 px-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-medium">دسته‌بندی</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                  className="w-full h-10 px-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameFa}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="font-medium">نام انگلیسی</label>
                <input
                  required
                  dir="ltr"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  className="w-full h-10 px-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="font-medium">نامک آدرس (Slug — فقط حروف کوچک انگلیسی، عدد و -)</label>
                <input
                  required
                  dir="ltr"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                  placeholder="sand-linen-shirt"
                  className="w-full h-10 px-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-medium">قیمت فروش (تومان)</label>
                <input
                  type="number"
                  required
                  dir="ltr"
                  min={1000}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="w-full h-10 px-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34] tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-medium">قیمت قبل از تخفیف (اختیاری)</label>
                <input
                  type="number"
                  dir="ltr"
                  value={compareAtPrice}
                  onChange={(e) => setCompareAtPrice(e.target.value)}
                  className="w-full h-10 px-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34] tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-medium">بهای تمام‌شده (برای محاسبه سود)</label>
                <input
                  type="number"
                  dir="ltr"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  className="w-full h-10 px-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34] tabular-nums"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-3">
                <label className="font-medium">زیرعنوان کوتاه</label>
                <input
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full h-10 px-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-3">
                <label className="font-medium">توضیحات کامل محصول</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-medium">جنس پارچه</label>
                <input
                  required
                  value={fabric}
                  onChange={(e) => setFabric(e.target.value)}
                  className="w-full h-10 px-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-medium">فرم و تن‌خور</label>
                <input
                  required
                  value={fit}
                  onChange={(e) => setFit(e.target.value)}
                  className="w-full h-10 px-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-medium">نحوه شستشو و نگهداری</label>
                <input
                  required
                  value={careInstructions}
                  onChange={(e) => setCareInstructions(e.target.value)}
                  className="w-full h-10 px-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                />
              </div>
              <div className="sm:col-span-3 flex flex-wrap gap-5 pt-2">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isNew} onChange={(e) => setIsNew(e.target.checked)} className="accent-[#1C211D]" />
                  <span>جدید (New)</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="accent-[#1C211D]" />
                  <span>ویژه صفحه اصلی</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isBestSeller} onChange={(e) => setIsBestSeller(e.target.checked)} className="accent-[#1C211D]" />
                  <span>پرفروش</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer text-[#7F2D28]">
                  <input type="checkbox" checked={isArchived} onChange={(e) => setIsArchived(e.target.checked)} className="accent-[#7F2D28]" />
                  <span>بایگانی (مخفی از فروشگاه)</span>
                </label>
              </div>
            </div>
          )}

          {activeTab === 'media' && (
            <div className="space-y-5">
              <p className="text-[#4E5249] dark:text-[#9E998E]">
                تصاویر را با کشیدن و رها کردن (Drag & Drop) مرتب کنید. تصویر اول «تصویر اصلی» و تصویر دوم «تصویر Hover» در کارت محصول است.
              </p>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  dir="ltr"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="https://... یا /src/assets/images/..."
                  className="flex-1 h-10 px-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                />
                <button
                  type="button"
                  onClick={() => handleAddImage(newImageUrl)}
                  className="px-4 h-10 bg-[#1C211D] text-white font-medium whitespace-nowrap"
                >
                  افزودن تصویر
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {images.map((img, idx) => (
                  <div
                    key={`${img}-${idx}`}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropImage(idx)}
                    className="relative group border border-[#D7CEC0] dark:border-[#2B352D] bg-[#ECE6DB] dark:bg-[#1A211B] cursor-move"
                  >
                    <div className="aspect-[3/4] overflow-hidden">
                      <img src={img} alt="" className="w-full h-full object-cover object-top" />
                    </div>
                    <div className="flex items-center justify-between px-2 py-1.5 text-[10px]">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <GripVertical className="w-3 h-3 text-[#765836]" />
                        {idx === 0 ? 'اصلی' : idx === 1 ? 'Hover' : `#${idx + 1}`}
                      </span>
                      {images.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setImages(images.filter((_, i) => i !== idx))}
                          className="text-[#7F2D28] hover:opacity-75"
                        >
                          حذف
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-3 border-t border-[#E3DBCC] dark:border-[#242D26]">
                <div className="font-medium text-[#4E5249] dark:text-[#9E998E]">افزودن سریع از گالری لوک‌بوک فروشگاه:</div>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {CURATED_LOOKBOOK_IMAGES.map((img) => (
                    <button
                      key={img}
                      type="button"
                      onClick={() => handleAddImage(img)}
                      className="w-16 h-20 shrink-0 border border-[#C5B9A7] overflow-hidden hover:border-[#1C211D]"
                    >
                      <img src={img} alt="" className="w-full h-full object-cover object-top" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'variants' && (
            <div className="space-y-4">
              {/* Quick color row generator */}
              <div className="bg-[#ECE6DB] dark:bg-[#1A211B] border border-[#D7CEC0] dark:border-[#2B352D] p-4 flex flex-wrap items-end gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium">افزودن رنگ جدید (سایزهای S تا XXL)</label>
                  <input
                    value={genColorName}
                    onChange={(e) => setGenColorName(e.target.value)}
                    placeholder="مثلاً: مشکی مات"
                    className="h-9 px-3 bg-white dark:bg-[#151A16] border border-[#C5B9A7] dark:border-[#313C34]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium">کد رنگ</label>
                  <input
                    type="color"
                    value={genColorHex}
                    onChange={(e) => setGenColorHex(e.target.value)}
                    className="h-9 w-12 p-0.5 bg-white border border-[#C5B9A7]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium">موجودی اولیه</label>
                  <input
                    type="number"
                    min={0}
                    value={genStock}
                    onChange={(e) => setGenStock(Number(e.target.value))}
                    className="h-9 w-20 px-2 bg-white dark:bg-[#151A16] border border-[#C5B9A7] dark:border-[#313C34] tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleGenerateColorRow}
                  className="inline-flex items-center gap-1.5 px-4 h-9 bg-[#1C211D] text-white font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>ساخت ماتریس رنگ</span>
                </button>
              </div>

              <div className="overflow-x-auto border border-[#E3DBCC] dark:border-[#242D26]">
                <table className="w-full text-right border-collapse min-w-[780px]">
                  <thead className="bg-[#FAF7F1] dark:bg-[#1A211B] border-b border-[#E3DBCC] dark:border-[#242D26]">
                    <tr>
                      <th className="p-2.5">رنگ</th>
                      <th className="p-2.5">سایز</th>
                      <th className="p-2.5">SKU</th>
                      <th className="p-2.5">بارکد</th>
                      <th className="p-2.5">قیمت مستقل</th>
                      <th className="p-2.5">موجودی</th>
                      <th className="p-2.5">حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3DBCC] dark:divide-[#242D26]">
                    {variants.map((v, idx) => (
                      <tr key={v.id ?? `new-${idx}`}>
                        <td className="p-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-3.5 h-3.5 border border-black/15 shrink-0"
                              style={{ backgroundColor: v.colorHex }}
                            />
                            <input
                              value={v.colorName}
                              onChange={(e) => updateVariant(idx, { colorName: e.target.value })}
                              className="w-24 h-8 px-2 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                            />
                          </div>
                        </td>
                        <td className="p-2">
                          <select
                            dir="ltr"
                            value={v.size}
                            onChange={(e) => updateVariant(idx, { size: e.target.value })}
                            className="h-8 px-1.5 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                          >
                            {ALL_SIZES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-2">
                          <input
                            dir="ltr"
                            value={v.sku}
                            onChange={(e) => updateVariant(idx, { sku: e.target.value })}
                            className="w-32 h-8 px-2 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34] font-mono text-[11px]"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            dir="ltr"
                            value={v.barcode ?? ''}
                            onChange={(e) => updateVariant(idx, { barcode: e.target.value })}
                            placeholder="اختیاری"
                            className="w-28 h-8 px-2 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34] font-mono text-[11px]"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            dir="ltr"
                            value={v.priceOverride ?? ''}
                            onChange={(e) =>
                              updateVariant(idx, {
                                priceOverride: e.target.value ? Number(e.target.value) : null,
                              })
                            }
                            placeholder="قیمت پایه"
                            className="w-28 h-8 px-2 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34] tabular-nums"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min={0}
                            dir="ltr"
                            value={v.stock}
                            onChange={(e) => updateVariant(idx, { stock: Math.max(0, Number(e.target.value)) })}
                            className={`w-18 h-8 px-2 border tabular-nums ${
                              v.stock <= 2
                                ? 'border-[#7F2D28] text-[#7F2D28] bg-[#FFF9F8] dark:bg-[#2A1D1B]'
                                : 'bg-white dark:bg-[#1A211B] border-[#C5B9A7] dark:border-[#313C34]'
                            }`}
                          />
                        </td>
                        <td className="p-2">
                          <button
                            type="button"
                            onClick={() => removeVariant(idx)}
                            aria-label="حذف تنوع"
                            className="p-1 text-[#827F74] hover:text-[#7F2D28]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'size' && (
            <div className="space-y-3">
              <p className="text-[#4E5249] dark:text-[#9E998E]">اندازه‌ها بر حسب سانتی‌متر (سطح صاف لباس):</p>
              <div className="overflow-x-auto border border-[#E3DBCC] dark:border-[#242D26]">
                <table className="w-full text-right border-collapse min-w-[520px]">
                  <thead className="bg-[#FAF7F1] dark:bg-[#1A211B]">
                    <tr>
                      <th className="p-2.5">سایز</th>
                      <th className="p-2.5">عرض سینه / کمر</th>
                      <th className="p-2.5">قد کل</th>
                      <th className="p-2.5">سرشانه / ران</th>
                      <th className="p-2.5">آستین / دم‌پا</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3DBCC] dark:divide-[#242D26]">
                    {sizeGuide.map((row, i) => (
                      <tr key={row.size}>
                        <td className="p-2 font-semibold" dir="ltr">{row.size}</td>
                        {(['chest', 'length', 'shoulder', 'sleeve'] as const).map((field) => (
                          <td key={field} className="p-2">
                            <input
                              type="number"
                              dir="ltr"
                              value={row[field]}
                              onChange={(e) =>
                                setSizeGuide((prev) =>
                                  prev.map((r, idx) =>
                                    idx === i ? { ...r, [field]: Number(e.target.value) || 0 } : r,
                                  ),
                                )
                              }
                              className="w-20 h-8 px-2 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34] tabular-nums"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'seo' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="font-medium">برچسب‌ها (Tags — جداشده با کاما)</label>
                <input
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="زمستانه, مینیمال, لینن, ترند"
                  className="w-full h-10 px-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-medium">اسلاگ محصولات ست پیشنهادی (جداشده با کاما)</label>
                <input
                  dir="ltr"
                  value={relatedInput}
                  onChange={(e) => setRelatedInput(e.target.value)}
                  placeholder="pleated-sand-trousers, heavyweight-ivory-tee"
                  className="w-full h-10 px-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-medium">عنوان سئو اختصاصی (Meta Title)</label>
                <input
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder="[نام محصول] | خرید ... مردانه سند مینیمالز"
                  className="w-full h-10 px-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-medium">توضیحات سئو (Meta Description)</label>
                <textarea
                  rows={3}
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  className="w-full p-3 bg-white dark:bg-[#1A211B] border border-[#C5B9A7] dark:border-[#313C34]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-[#E3DBCC] dark:border-[#242D26] bg-[#FAF7F1] dark:bg-[#141312]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 min-h-[40px] border border-[#C5B9A7] dark:border-[#313C34] text-xs"
          >
            انصراف
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-7 py-2.5 min-h-[40px] bg-[#1C211D] dark:bg-white text-white dark:text-[#1C211D] text-xs font-medium disabled:opacity-60"
          >
            {saving ? 'در حال ذخیره...' : isEdit ? 'ذخیره تغییرات محصول' : 'انتشار محصول'}
          </button>
        </div>
      </form>
    </div>
  );
}
