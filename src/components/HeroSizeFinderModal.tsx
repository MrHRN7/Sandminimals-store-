import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Check, Minus, Plus, RotateCcw, Ruler, X } from 'lucide-react';
import { useStore } from '../store/useStore.ts';

interface HeroSizeFinderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSavedProfile?: (summary: { topSize: string; trouserSize: string }) => void;
}

type CategoryKey = 'tops' | 'knitwear' | 'trousers';
type BodyBuild = 'slim' | 'standard' | 'athletic' | 'broad';
type FitPreference = 'slim' | 'regular' | 'relaxed';

interface SavedSizeData {
  category: CategoryKey;
  height: number;
  weight: number;
  build: BodyBuild;
  fit: FitPreference;
  chestFlatCm: string;
  waistFlatCm: string;
}

const STORAGE_KEY = 'sand-size-profile-v1';
const LUXE_CURVE = [0.16, 1, 0.3, 1] as const;

const CATEGORIES: { id: CategoryKey; label: string; shopSlug: string; note: string }[] = [
  { id: 'tops', label: 'پیراهن و تیشرت', shopSlug: 'shirt', note: 'لینن، پوپلین و پنبه سنگین' },
  { id: 'knitwear', label: 'بافت و پالتو', shopSlug: 'autumn-winter', note: 'مرینو، پافر و اورشرت' },
  { id: 'trousers', label: 'شلوار', shopSlug: 'trousers', note: 'پیلی‌دار، کتان و اسلش' },
];

const BODY_BUILDS: { id: BodyBuild; label: string; desc: string }[] = [
  { id: 'slim', label: 'لاغر و کشیده', desc: 'شانه و سینه باریک' },
  { id: 'standard', label: 'متناسب', desc: 'اندام استاندارد' },
  { id: 'athletic', label: 'ورزشی و چهارشانه', desc: 'سینه و سرشانه پهن' },
  { id: 'broad', label: 'درشت‌اندام', desc: 'راحتی بیشتر در کمر و سینه' },
];

const FIT_OPTIONS: { id: FitPreference; label: string; desc: string }[] = [
  { id: 'slim', label: 'فیت و جذب', desc: 'ایستایی نزدیک به بدن' },
  { id: 'regular', label: 'استاندارد', desc: 'تعادل کلاسیک سند مینیمالز' },
  { id: 'relaxed', label: 'آزاد و ریلکس', desc: 'برش راحت و مینیمال' },
];

interface GarmentSpec {
  size: string;
  euCode: string;
  chestOrWaist: number;
  length: number;
  shoulderOrThigh: number;
  sleeveOrHem: number;
}

const GARMENT_TABLES: Record<CategoryKey, GarmentSpec[]> = {
  tops: [
    { size: 'S', euCode: '۳۸', chestOrWaist: 52, length: 70, shoulderOrThigh: 44, sleeveOrHem: 62 },
    { size: 'M', euCode: '۴۰', chestOrWaist: 55, length: 72, shoulderOrThigh: 46, sleeveOrHem: 63 },
    { size: 'L', euCode: '۴۲', chestOrWaist: 58, length: 74, shoulderOrThigh: 48, sleeveOrHem: 64 },
    { size: 'XL', euCode: '۴۴', chestOrWaist: 61, length: 76, shoulderOrThigh: 50, sleeveOrHem: 65 },
    { size: 'XXL', euCode: '۴۶', chestOrWaist: 64, length: 78, shoulderOrThigh: 52, sleeveOrHem: 66 },
  ],
  knitwear: [
    { size: 'S', euCode: '۴۶', chestOrWaist: 54, length: 68, shoulderOrThigh: 46, sleeveOrHem: 62 },
    { size: 'M', euCode: '۴۸', chestOrWaist: 57, length: 70, shoulderOrThigh: 48, sleeveOrHem: 63 },
    { size: 'L', euCode: '۵۰', chestOrWaist: 60, length: 72, shoulderOrThigh: 50, sleeveOrHem: 64 },
    { size: 'XL', euCode: '۵۲', chestOrWaist: 63, length: 74, shoulderOrThigh: 52, sleeveOrHem: 65 },
    { size: 'XXL', euCode: '۵۴', chestOrWaist: 66, length: 76, shoulderOrThigh: 54, sleeveOrHem: 66 },
  ],
  trousers: [
    { size: 'S', euCode: '۳۰ / ۳۸', chestOrWaist: 39, length: 100, shoulderOrThigh: 30, sleeveOrHem: 18 },
    { size: 'M', euCode: '۳۲ / ۴۰', chestOrWaist: 41.5, length: 102, shoulderOrThigh: 31.5, sleeveOrHem: 19 },
    { size: 'L', euCode: '۳۴ / ۴۲', chestOrWaist: 44, length: 103, shoulderOrThigh: 33, sleeveOrHem: 20 },
    { size: 'XL', euCode: '۳۶ / ۴۴', chestOrWaist: 46.5, length: 104, shoulderOrThigh: 34.5, sleeveOrHem: 21 },
    { size: 'XXL', euCode: '۳۸ / ۴۶', chestOrWaist: 49, length: 105, shoulderOrThigh: 36, sleeveOrHem: 22 },
  ],
};

function calculateTailoredResult(params: {
  category: CategoryKey;
  height: number;
  weight: number;
  build: BodyBuild;
  fit: FitPreference;
  chestFlatCm: string;
  waistFlatCm: string;
}) {
  const { category, height, weight, build, fit, chestFlatCm, waistFlatCm } = params;
  const table = GARMENT_TABLES[category];
  const sizes = ['S', 'M', 'L', 'XL', 'XXL'];

  // If tape measurement matches category, prioritize exact garment width
  const manualChest = Number(chestFlatCm);
  const manualWaist = Number(waistFlatCm);
  const manualTarget =
    category === 'trousers'
      ? Number.isFinite(manualWaist) && manualWaist >= 34 && manualWaist <= 58
        ? manualWaist
        : null
      : Number.isFinite(manualChest) && manualChest >= 44 && manualChest <= 75
        ? manualChest
        : null;

  let indexFloat = 1.5;
  let usedManual = false;

  if (manualTarget !== null) {
    usedManual = true;
    const adjusted =
      fit === 'relaxed' ? manualTarget + 1.5 : fit === 'slim' ? manualTarget - 1 : manualTarget;
    let bestIdx = 0;
    let minDiff = Infinity;
    table.forEach((row, idx) => {
      const diff = Math.abs(row.chestOrWaist - adjusted);
      if (diff < minDiff) {
        minDiff = diff;
        bestIdx = idx;
      }
    });
    indexFloat = bestIdx;
  } else {
    const heightM = height / 100;
    const bmi = heightM > 0 ? weight / (heightM * heightM) : 23;

    // Continuous scoring calibrated for menswear tailoring
    let base = 0;
    if (weight < 62 && height < 174) base = 0.1;
    else if (weight < 72 && height < 180) base = 1.05;
    else if (weight < 82 && height < 186) base = 2.05;
    else if (weight < 93) base = 3.05;
    else base = 4.05;

    if (bmi >= 28.5) base += 0.55;
    else if (bmi >= 26) base += 0.25;
    else if (bmi < 19.5) base -= 0.4;

    if (build === 'slim') base -= 0.25;
    else if (build === 'athletic') base += category === 'trousers' ? 0.15 : 0.35;
    else if (build === 'broad') base += 0.45;

    if (fit === 'slim') base -= 0.35;
    else if (fit === 'relaxed') base += 0.4;

    indexFloat = Math.max(0, Math.min(4, base));
  }

  const primaryIdx = Math.max(0, Math.min(4, Math.round(indexFloat)));
  const primarySpec = table[primaryIdx];
  const distanceFromCenter = Math.abs(indexFloat - primaryIdx);
  const altIdx =
    !usedManual && distanceFromCenter > 0.28
      ? Math.max(0, Math.min(4, indexFloat > primaryIdx ? primaryIdx + 1 : primaryIdx - 1))
      : null;

  const confidencePct = usedManual
    ? 98
    : Math.max(84, Math.min(97, Math.round(97 - distanceFromCenter * 22)));

  let tailoringAdvice = '';
  if (usedManual) {
    tailoringAdvice = `محاسبه بر اساس اندازه واقعی لباس شما (${manualTarget} سانتی‌متر) با تلورانس استاندارد دوخت سند مینیمالز.`;
  } else if (altIdx !== null && altIdx !== primaryIdx) {
    const altSize = sizes[altIdx];
    tailoringAdvice = `سایز شما در مرز بین ${primarySpec.size} و ${altSize} است؛ برای ایستایی ${
      fit === 'relaxed' ? 'آزادتر' : 'دقیق‌تر'
    }، سایز ${primarySpec.size} بهترین تعادل را دارد.`;
  } else {
    tailoringAdvice =
      fit === 'relaxed'
        ? 'برای استایل مینیمال و افت طبیعی پارچه روی تن، سایز پیشنهادی آزادی حرکت ایده‌آلی ایجاد می‌کند.'
        : fit === 'slim'
          ? 'برش جمع‌تر در سرشانه و کمر برای فرم‌گیری مرتب و کلاسیک.'
          : 'دقیق‌ترین تعادل میان تن‌خور مرتب سرشانه و راحتی روزمره.';
  }

  return {
    spec: primarySpec,
    altSize: altIdx !== null && altIdx !== primaryIdx ? sizes[altIdx] : null,
    confidencePct,
    usedManual,
    tailoringAdvice,
  };
}

export function getSavedTopSizeLabel(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedSizeData>;
    if (typeof parsed.height !== 'number' || typeof parsed.weight !== 'number') return null;
    const res = calculateTailoredResult({
      category: 'tops',
      height: parsed.height,
      weight: parsed.weight,
      build: parsed.build ?? 'standard',
      fit: parsed.fit ?? 'regular',
      chestFlatCm: parsed.chestFlatCm ?? '',
      waistFlatCm: parsed.waistFlatCm ?? '',
    });
    return res.spec.size;
  } catch {
    return null;
  }
}

export function HeroSizeFinderModal({
  isOpen,
  onClose,
  onSavedProfile,
}: HeroSizeFinderModalProps) {
  const navigate = useStore((s) => s.navigate);
  const showToast = useStore((s) => s.showToast);

  const [category, setCategory] = useState<CategoryKey>('tops');
  const [height, setHeight] = useState(178);
  const [weight, setWeight] = useState(76);
  const [build, setBuild] = useState<BodyBuild>('standard');
  const [fit, setFit] = useState<FitPreference>('regular');
  const [tapeOpen, setTapeOpen] = useState(false);
  const [chestFlatCm, setChestFlatCm] = useState('');
  const [waistFlatCm, setWaistFlatCm] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<SavedSizeData>;
      if (saved.category && ['tops', 'knitwear', 'trousers'].includes(saved.category)) {
        setCategory(saved.category);
      }
      if (typeof saved.height === 'number' && saved.height >= 150 && saved.height <= 210) {
        setHeight(saved.height);
      }
      if (typeof saved.weight === 'number' && saved.weight >= 45 && saved.weight <= 135) {
        setWeight(saved.weight);
      }
      if (saved.build && ['slim', 'standard', 'athletic', 'broad'].includes(saved.build)) {
        setBuild(saved.build);
      }
      if (saved.fit && ['slim', 'regular', 'relaxed'].includes(saved.fit)) {
        setFit(saved.fit);
      }
      if (typeof saved.chestFlatCm === 'string') setChestFlatCm(saved.chestFlatCm);
      if (typeof saved.waistFlatCm === 'string') setWaistFlatCm(saved.waistFlatCm);
    } catch {
      // ignore storage errors
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const result = useMemo(
    () =>
      calculateTailoredResult({
        category,
        height,
        weight,
        build,
        fit,
        chestFlatCm,
        waistFlatCm,
      }),
    [category, height, weight, build, fit, chestFlatCm, waistFlatCm],
  );

  const tableRows = GARMENT_TABLES[category];
  const isTrousers = category === 'trousers';
  const activeCatMeta = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];

  const handleReset = () => {
    setHeight(178);
    setWeight(76);
    setBuild('standard');
    setFit('regular');
    setChestFlatCm('');
    setWaistFlatCm('');
  };

  const persistAndBrowse = () => {
    const payload: SavedSizeData = {
      category,
      height,
      weight,
      build,
      fit,
      chestFlatCm,
      waistFlatCm,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
    const topRes = calculateTailoredResult({ ...payload, category: 'tops' });
    const trouserRes = calculateTailoredResult({ ...payload, category: 'trousers' });
    onSavedProfile?.({ topSize: topRes.spec.size, trouserSize: trouserRes.spec.size });
    showToast(`پروفایل سایز شما (${result.spec.size}) ذخیره شد.`, 'success');
    onClose();
    navigate({ page: 'shop', category: activeCatMeta.shopSlug });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 no-print">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: LUXE_CURVE }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="hero-size-finder-title"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.24, ease: LUXE_CURVE }}
            className="relative z-10 w-full max-w-4xl bg-[#FCFBF8] border border-[#D7CEC0] max-h-[92dvh] overflow-y-auto shadow-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-20 bg-[#FCFBF8]/95 backdrop-blur-md px-5 sm:px-8 py-5 border-b border-[#E3DBCC] flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-[#765836]">
                  <Ruler className="w-3.5 h-3.5 stroke-[1.5]" />
                  <span>سند مینیمالز</span>
                </div>
                <h2 id="hero-size-finder-title" className="text-lg sm:text-xl font-semibold text-[#141915]">
                  راهنمای سایز
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleReset}
                  title="بازنشانی مقادیر"
                  className="inline-flex items-center gap-1 px-2.5 h-9 text-xs text-[#69675E] hover:text-[#141915] hover:bg-[#EAE3D6] transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">بازنشانی</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="بستن راهنمای سایز"
                  className="w-9 h-9 flex items-center justify-center text-[#4E5249] hover:text-[#141915] hover:bg-[#EAE3D6] transition-colors"
                >
                  <X className="w-5 h-5 stroke-[1.4]" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-8 space-y-8">
              {/* Step 1: Garment Category */}
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-[#4E5249]">۱. دسته‌بندی لباس مورد نظر</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {CATEGORIES.map((cat) => {
                    const active = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`p-3.5 text-right border transition-all duration-150 ${
                          active
                            ? 'bg-[#141915] text-[#FCFBF8] border-[#141915]'
                            : 'bg-[#FCFBF8] text-[#141915] border-[#D7CEC0] hover:border-[#8B6A44]'
                        }`}
                      >
                        <div className="text-xs font-semibold">{cat.label}</div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            active ? 'text-white/75' : 'text-[#69675E]'
                          }`}
                        >
                          {cat.note}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Main 2-column Calculator + Live Result */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left/Right Input Controls */}
                <div className="lg:col-span-7 space-y-6">
                  {/* Height & Weight Precision Sliders + Steppers */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 bg-[#ECE6DB] border border-[#E3DBCC] p-4 sm:p-5">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label htmlFor="hero-finder-height" className="text-xs font-medium text-[#4E5249]">
                          قد شما
                        </label>
                        <div className="flex items-center gap-1.5 tabular-nums">
                          <button
                            type="button"
                            onClick={() => setHeight((h) => Math.max(155, h - 1))}
                            aria-label="کاهش قد"
                            className="w-6 h-6 border border-[#C5B9A7] bg-[#FCFBF8] flex items-center justify-center text-[#141915] hover:border-[#141915]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-sm font-semibold text-[#141915] min-w-[66px] text-center">
                            {height.toLocaleString('fa-IR')} سم
                          </span>
                          <button
                            type="button"
                            onClick={() => setHeight((h) => Math.min(205, h + 1))}
                            aria-label="افزایش قد"
                            className="w-6 h-6 border border-[#C5B9A7] bg-[#FCFBF8] flex items-center justify-center text-[#141915] hover:border-[#141915]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <input
                        id="hero-finder-height"
                        type="range"
                        min={155}
                        max={205}
                        value={height}
                        onChange={(e) => setHeight(Number(e.target.value))}
                        className="w-full accent-[#141915]"
                      />
                      <div className="flex justify-between text-[10px] text-[#765836] tabular-nums">
                        <span>۱۵۵ سانتی‌متر</span>
                        <span>۲۰۵ سانتی‌متر</span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label htmlFor="hero-finder-weight" className="text-xs font-medium text-[#4E5249]">
                          وزن شما
                        </label>
                        <div className="flex items-center gap-1.5 tabular-nums">
                          <button
                            type="button"
                            onClick={() => setWeight((w) => Math.max(48, w - 1))}
                            aria-label="کاهش وزن"
                            className="w-6 h-6 border border-[#C5B9A7] bg-[#FCFBF8] flex items-center justify-center text-[#141915] hover:border-[#141915]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-sm font-semibold text-[#141915] min-w-[66px] text-center">
                            {weight.toLocaleString('fa-IR')} کگ
                          </span>
                          <button
                            type="button"
                            onClick={() => setWeight((w) => Math.min(130, w + 1))}
                            aria-label="افزایش وزن"
                            className="w-6 h-6 border border-[#C5B9A7] bg-[#FCFBF8] flex items-center justify-center text-[#141915] hover:border-[#141915]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <input
                        id="hero-finder-weight"
                        type="range"
                        min={48}
                        max={130}
                        value={weight}
                        onChange={(e) => setWeight(Number(e.target.value))}
                        className="w-full accent-[#141915]"
                      />
                      <div className="flex justify-between text-[10px] text-[#765836] tabular-nums">
                        <span>۴۸ کیلوگرم</span>
                        <span>۱۳۰ کیلوگرم</span>
                      </div>
                    </div>
                  </div>

                  {/* Body Build */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-medium text-[#4E5249]">۲. فرم استخوان‌بندی و اندام</div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {BODY_BUILDS.map((b) => {
                        const active = build === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setBuild(b.id)}
                            className={`p-2.5 text-right border transition-all duration-150 ${
                              active
                                ? 'border-[#141915] bg-[#ECE6DB] text-[#141915]'
                                : 'border-[#D7CEC0] bg-[#FCFBF8] text-[#4E5249] hover:border-[#8B6A44]'
                            }`}
                          >
                            <div className="text-xs font-medium text-[#141915]">{b.label}</div>
                            <div className="text-[10px] text-[#69675E] mt-0.5 leading-4">{b.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Fit Preference */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-medium text-[#4E5249]">۳. تن‌خور دلخواه روی بدن</div>
                    <div className="grid grid-cols-3 gap-2">
                      {FIT_OPTIONS.map((f) => {
                        const active = fit === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setFit(f.id)}
                            className={`p-3 text-right border transition-all duration-150 ${
                              active
                                ? 'border-[#141915] bg-[#141915] text-white'
                                : 'border-[#D7CEC0] bg-[#FCFBF8] text-[#454A42] hover:border-[#8B6A44]'
                            }`}
                          >
                            <div className="text-xs font-medium">{f.label}</div>
                            <div className={`text-[10px] mt-0.5 ${active ? 'text-white/75' : 'text-[#765836]'}`}>
                              {f.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Optional Tape Measure Precision Mode */}
                  <div className="border border-[#D7CEC0] bg-[#FCFBF8]">
                    <button
                      type="button"
                      onClick={() => setTapeOpen((o) => !o)}
                      className="w-full px-4 py-3 flex items-center justify-between text-xs font-medium text-[#141915] hover:bg-[#F6F3ED] transition-colors"
                    >
                      <span>اندازه‌گیری دقیق با متر روی لباس فعلی (اختیاری)</span>
                      <span className="text-[#765836]">{tapeOpen ? 'بستن' : 'افزودن سانتی‌متر'}</span>
                    </button>
                    {tapeOpen && (
                      <div className="px-4 pb-4 pt-2 border-t border-[#E3DBCC] space-y-3">
                        <p className="text-[11px] text-[#4E5249] leading-6">
                          {isTrousers
                            ? 'یک شلوار خوش‌فرم خود را روی سطح صاف پهن کنید و عرض کمر را در حالت دکمه بسته از لبه چپ تا راست (سانتی‌متر) وارد نمایید.'
                            : 'یکی از لباس‌های مورد علاقه‌تان را صاف روی میز بگذارید و فاصله زیر بغل تا زیر بغل را (یک سمت، نه دور کامل) به سانتی‌متر وارد کنید.'}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] text-[#69675E]">
                              عرض سینه لباس (سانتی‌متر)
                            </label>
                            <input
                              type="number"
                              min={44}
                              max={75}
                              step={0.5}
                              dir="ltr"
                              value={chestFlatCm}
                              onChange={(e) => setChestFlatCm(e.target.value)}
                              placeholder="مثلاً 57"
                              className="w-full h-9 px-3 bg-[#ECE6DB] border border-[#C5B9A7] text-xs tabular-nums"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] text-[#69675E]">
                              عرض کمر شلوار (سانتی‌متر)
                            </label>
                            <input
                              type="number"
                              min={34}
                              max={58}
                              step={0.5}
                              dir="ltr"
                              value={waistFlatCm}
                              onChange={(e) => setWaistFlatCm(e.target.value)}
                              placeholder="مثلاً 44"
                              className="w-full h-9 px-3 bg-[#ECE6DB] border border-[#C5B9A7] text-xs tabular-nums"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Result Card */}
                <div className="lg:col-span-5 bg-[#ECE6DB] border border-[#D7CEC0] p-5 sm:p-6 space-y-5">
                  <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#D7CEC0]">
                    <div className="space-y-1">
                      <div className="text-[11px] text-[#765836]">سایز پیشنهادی برای {activeCatMeta.label}</div>
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-display text-4xl font-bold text-[#141915] tracking-wide" dir="ltr">
                          {result.spec.size}
                        </span>
                        <span className="text-xs text-[#4E5249] tabular-nums">
                          (معادل {result.spec.euCode})
                        </span>
                      </div>
                    </div>
                    <div className="text-left tabular-nums">
                      <div className="text-[11px] text-[#69675E]">دقت تطابق</div>
                      <div className="text-sm font-semibold text-[#244F38]">
                        {result.confidencePct.toLocaleString('fa-IR')}٪
                      </div>
                    </div>
                  </div>

                  {/* Visual Garment Schematic + Dimensions */}
                  <div className="flex items-center gap-4 bg-[#FCFBF8] border border-[#E3DBCC] p-3.5">
                    <svg
                      viewBox="0 0 80 88"
                      className="w-16 h-18 shrink-0 text-[#141915]"
                      fill="none"
                      aria-hidden="true"
                    >
                      {isTrousers ? (
                        <>
                          <path
                            d="M22 10H58L62 78H45L40 38L35 78H18L22 10Z"
                            stroke="currentColor"
                            strokeWidth="1.3"
                            fill="#F7F5F2"
                          />
                          <line x1="22" y1="16" x2="58" y2="16" stroke="#8C7A6B" strokeWidth="1" strokeDasharray="2 2" />
                          <line x1="67" y1="10" x2="67" y2="78" stroke="#8C7A6B" strokeWidth="1" strokeDasharray="2 2" />
                        </>
                      ) : (
                        <>
                          <path
                            d="M26 12L10 22L16 38L23 34V76H57V34L64 38L70 22L54 12C50 17 30 17 26 12Z"
                            stroke="currentColor"
                            strokeWidth="1.3"
                            fill="#F7F5F2"
                          />
                          <line x1="23" y1="36" x2="57" y2="36" stroke="#8C7A6B" strokeWidth="1" strokeDasharray="2 2" />
                          <line x1="40" y1="16" x2="40" y2="76" stroke="#8C7A6B" strokeWidth="1" strokeDasharray="2 2" />
                        </>
                      )}
                    </svg>
                    <dl className="flex-1 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] tabular-nums">
                      <div>
                        <dt className="text-[#765836]">{isTrousers ? 'عرض کمر' : 'عرض سینه'}</dt>
                        <dd className="font-semibold text-[#141915]">
                          {result.spec.chestOrWaist.toLocaleString('fa-IR')} سم
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#765836]">قد لباس</dt>
                        <dd className="font-semibold text-[#141915]">
                          {result.spec.length.toLocaleString('fa-IR')} سم
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#765836]">{isTrousers ? 'عرض ران' : 'سرشانه'}</dt>
                        <dd className="font-semibold text-[#141915]">
                          {result.spec.shoulderOrThigh.toLocaleString('fa-IR')} سم
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#765836]">{isTrousers ? 'دم‌پا' : 'قد آستین'}</dt>
                        <dd className="font-semibold text-[#141915]">
                          {result.spec.sleeveOrHem.toLocaleString('fa-IR')} سم
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <p className="text-xs text-[#454A42] leading-6">{result.tailoringAdvice}</p>

                  {result.altSize && (
                    <div className="text-[11px] text-[#69675E] border-t border-[#D7CEC0] pt-3">
                      سایز جایگزین نزدیک: <strong className="text-[#141915]" dir="ltr">{result.altSize}</strong>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={persistAndBrowse}
                    className="w-full h-11 bg-[#141915] text-[#FCFBF8] text-xs font-medium inline-flex items-center justify-center gap-2 hover:bg-[#2F2B27] active:scale-[0.985] transition-all"
                  >
                    <Check className="w-4 h-4" />
                    <span>ذخیره سایز و مشاهده {activeCatMeta.label}</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Reference Table with Active Recommendation Highlighted */}
              <div className="space-y-3 pt-2 border-t border-[#E3DBCC]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#141915]">جدول کامل مقایسه سایز ({activeCatMeta.label})</span>
                  <span className="text-[#765836]">تمام ابعاد به سانتی‌متر</span>
                </div>
                <div className="overflow-x-auto border border-[#E3DBCC]">
                  <table className="w-full text-xs text-right border-collapse tabular-nums">
                    <thead>
                      <tr className="bg-[#ECE6DB] text-[#4E5249] border-b border-[#D7CEC0]">
                        <th className="py-2.5 px-3 font-semibold">سایز</th>
                        <th className="py-2.5 px-3 font-semibold">کد معادل</th>
                        <th className="py-2.5 px-3 font-semibold">{isTrousers ? 'عرض کمر' : 'عرض سینه'}</th>
                        <th className="py-2.5 px-3 font-semibold">قد کل</th>
                        <th className="py-2.5 px-3 font-semibold">{isTrousers ? 'عرض ران' : 'سرشانه'}</th>
                        <th className="py-2.5 px-3 font-semibold">{isTrousers ? 'دم‌پا' : 'قد آستین'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3DBCC]">
                      {tableRows.map((row) => {
                        const isMatch = row.size === result.spec.size;
                        return (
                          <tr
                            key={row.size}
                            className={
                              isMatch
                                ? 'bg-[#E3DBCC]/75 font-semibold text-[#141915]'
                                : 'bg-[#FCFBF8] text-[#454A42]'
                            }
                          >
                            <td className="py-2.5 px-3" dir="ltr">
                              {row.size} {isMatch ? '✓' : ''}
                            </td>
                            <td className="py-2.5 px-3">{row.euCode}</td>
                            <td className="py-2.5 px-3">{row.chestOrWaist.toLocaleString('fa-IR')}</td>
                            <td className="py-2.5 px-3">{row.length.toLocaleString('fa-IR')}</td>
                            <td className="py-2.5 px-3">{row.shoulderOrThigh.toLocaleString('fa-IR')}</td>
                            <td className="py-2.5 px-3">{row.sleeveOrHem.toLocaleString('fa-IR')}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
