import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Ruler, X } from 'lucide-react';
import type { SizeGuideRow } from '../db/schema.ts';

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  titleFa: string;
  categorySlug: string;
  rows: SizeGuideRow[];
  onSelectSize?: (size: string) => void;
}

type FitPreference = 'slim' | 'regular' | 'relaxed';

const FIT_OPTIONS: { id: FitPreference; label: string }[] = [
  { id: 'slim', label: 'فیت و جذب' },
  { id: 'regular', label: 'معمولی و استاندارد' },
  { id: 'relaxed', label: 'آزاد و ریلکس' },
];

function computeRecommendedSize(
  heightCm: number,
  weightKg: number,
  fit: FitPreference,
  availableSizes: string[],
): { size: string; confidence: string; note: string } {
  // BMI-adjusted menswear sizing index calibrated to standard Iranian/EU casual tailoring
  const heightM = heightCm / 100;
  const bmi = heightM > 0 ? weightKg / (heightM * heightM) : 23;
  let score = 0;

  // Baseline from weight + height
  if (weightKg < 63 && heightCm < 174) score = 0; // S
  else if (weightKg < 73 && heightCm < 180) score = 1; // M
  else if (weightKg < 83 && heightCm < 186) score = 2; // L
  else if (weightKg < 94) score = 3; // XL
  else score = 4; // XXL

  // Fine-tune by BMI
  if (bmi >= 28 && score < 4) score += 1;
  else if (bmi < 20 && score > 0) score -= 1;

  // Fit preference adjustment
  if (fit === 'relaxed' && score < 4) score += 1;
  else if (fit === 'slim' && score > 0) score -= 1;

  const order = ['S', 'M', 'L', 'XL', 'XXL'];
  const clamped = Math.max(0, Math.min(order.length - 1, score));
  let recommended = order[clamped];

  if (availableSizes.length > 0 && !availableSizes.includes(recommended)) {
    const nearest = availableSizes.reduce((best, cur) => {
      const bi = Math.abs(order.indexOf(best) - clamped);
      const ci = Math.abs(order.indexOf(cur) - clamped);
      return ci < bi ? cur : best;
    }, availableSizes[0]);
    recommended = nearest;
  }

  const note =
    fit === 'relaxed'
      ? 'بر اساس فرم آزاد انتخابی شما، یک سایز راحت‌تر در سرشانه و عرض سینه پیشنهاد شده است.'
      : fit === 'slim'
        ? 'برای ایستایی جمع‌تر روی بدن، نزدیک‌ترین سایز فیت به قد و وزن شما محاسبه شده است.'
        : 'مناسب‌ترین تعادل بین آزادی حرکت و ایستایی مینیمال بر اساس قد و وزن شما.';

  return {
    size: recommended,
    confidence: bmi >= 18 && bmi <= 31 ? 'تطابق بالا' : 'پیشنهاد تقریبی',
    note,
  };
}

export function SizeGuideModal({
  isOpen,
  onClose,
  titleFa,
  categorySlug,
  rows,
  onSelectSize,
}: SizeGuideModalProps) {
  const isTrousers = categorySlug === 'trousers';
  const [tab, setTab] = useState<'table' | 'finder'>('table');
  const [height, setHeight] = useState(178);
  const [weight, setWeight] = useState(76);
  const [fit, setFit] = useState<FitPreference>('regular');

  const availableSizes = useMemo(() => rows.map((r) => r.size), [rows]);
  const recommendation = useMemo(
    () => computeRecommendedSize(height, weight, fit, availableSizes),
    [height, weight, fit, availableSizes],
  );
  const matchedRow = useMemo(
    () => rows.find((r) => r.size === recommendation.size),
    [rows, recommendation.size],
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="size-guide-title"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-2xl bg-[#FCFBF8] border border-[#D7CEC0] p-6 sm:p-8 z-10 max-h-[90dvh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#E3DBCC]">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#765836] mb-1">
                  <Ruler className="w-3.5 h-3.5" />
                  <span>راهنمای اندازه‌گیری دقیق و پیشنهاد سایز</span>
                </div>
                <h2 id="size-guide-title" className="text-lg font-semibold text-[#1C211D]">
                  جدول سایز {titleFa}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن راهنمای سایز"
                className="p-1.5 text-[#4E5249] hover:text-[#1C211D]"
              >
                <X className="w-5 h-5 stroke-[1.5]" />
              </button>
            </div>

            {/* Interactive Tab Switcher */}
            <div className="mt-5 flex items-center gap-1 p-1 bg-[#ECE6DB] w-fit">
              <button
                type="button"
                onClick={() => setTab('table')}
                className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === 'table'
                    ? 'bg-[#FCFBF8] text-[#1C211D] shadow-xs'
                    : 'text-[#4E5249] hover:text-[#1C211D]'
                }`}
              >
                جدول سانتی‌متر
              </button>
              <button
                type="button"
                onClick={() => setTab('finder')}
                className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === 'finder'
                    ? 'bg-[#FCFBF8] text-[#1C211D] shadow-xs'
                    : 'text-[#4E5249] hover:text-[#1C211D]'
                }`}
              >
                پیشنهاد سایز من
              </button>
            </div>

            {tab === 'table' ? (
              <>
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-sm text-right border-collapse">
                    <thead>
                      <tr className="bg-[#ECE6DB] text-[#1C211D] border-b border-[#D7CEC0]">
                        <th className="py-3 px-4 font-semibold">سایز</th>
                        <th className="py-3 px-4 font-semibold">{isTrousers ? 'عرض کمر' : 'عرض سینه'}</th>
                        <th className="py-3 px-4 font-semibold">قد کل</th>
                        <th className="py-3 px-4 font-semibold">{isTrousers ? 'عرض ران' : 'سرشانه'}</th>
                        <th className="py-3 px-4 font-semibold">{isTrousers ? 'عرض دم‌پا' : 'قد آستین'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3DBCC] tabular-nums">
                      {rows.map((row) => (
                        <tr key={row.size} className="hover:bg-[#FAF7F1] transition-colors">
                          <td className="py-3 px-4 font-semibold text-[#1C211D]" dir="ltr">
                            {row.size}
                          </td>
                          <td className="py-3 px-4 text-[#454A42]">{row.chest.toLocaleString('fa-IR')}</td>
                          <td className="py-3 px-4 text-[#454A42]">{row.length.toLocaleString('fa-IR')}</td>
                          <td className="py-3 px-4 text-[#454A42]">{row.shoulder.toLocaleString('fa-IR')}</td>
                          <td className="py-3 px-4 text-[#454A42]">{row.sleeve.toLocaleString('fa-IR')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-6 bg-[#ECE6DB] p-4 space-y-2 text-xs text-[#4E5249] leading-6">
                  <p className="font-semibold text-[#1C211D]">نکته برای انتخاب سایز مناسب:</p>
                  <p>
                    {isTrousers
                      ? 'یک شلوار مشابه را روی سطح صاف پهن کنید و عرض کمر را در حالت بسته از یک سمت تا سمت دیگر اندازه بگیرید.'
                      : 'یکی از لباس‌های مناسب خود را روی سطح صاف قرار دهید و عرض سینه را از زیر بغل تا زیر بغل (نه دور تا دور) اندازه بگیرید.'}
                  </p>
                  <p>احتمال تلورانس ۱ تا ۱.۵ سانتی‌متر در اندازه‌گیری دستی طبیعی است. امکان تعویض سایز بدون دردسر وجود دارد.</p>
                </div>
              </>
            ) : (
              <div className="mt-6 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="finder-height" className="text-[#4E5249]">
                        قد (سانتی‌متر)
                      </label>
                      <span className="font-semibold text-[#1C211D] tabular-nums">
                        {height.toLocaleString('fa-IR')} سانتی‌متر
                      </span>
                    </div>
                    <input
                      id="finder-height"
                      type="range"
                      min={155}
                      max={200}
                      value={height}
                      onChange={(e) => setHeight(Number(e.target.value))}
                      className="w-full accent-[#1C211D]"
                    />
                    <div className="flex justify-between text-[10px] text-[#827F74] tabular-nums">
                      <span>۱۵۵</span>
                      <span>۲۰۰</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="finder-weight" className="text-[#4E5249]">
                        وزن (کیلوگرم)
                      </label>
                      <span className="font-semibold text-[#1C211D] tabular-nums">
                        {weight.toLocaleString('fa-IR')} کیلوگرم
                      </span>
                    </div>
                    <input
                      id="finder-weight"
                      type="range"
                      min={48}
                      max={120}
                      value={weight}
                      onChange={(e) => setWeight(Number(e.target.value))}
                      className="w-full accent-[#1C211D]"
                    />
                    <div className="flex justify-between text-[10px] text-[#827F74] tabular-nums">
                      <span>۴۸</span>
                      <span>۱۲۰</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs text-[#4E5249]">فرم و ایستایی دلخواه</div>
                  <div className="grid grid-cols-3 gap-2">
                    {FIT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFit(opt.id)}
                        className={`h-10 text-xs font-medium border transition-colors ${
                          fit === opt.id
                            ? 'bg-[#1C211D] text-white border-[#1C211D]'
                            : 'bg-[#FCFBF8] text-[#454A42] border-[#C5B9A7] hover:border-[#8B6A44]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-[#ECE6DB] border border-[#D7CEC0] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs text-[#765836]">
                      پیشنهاد ما · {recommendation.confidence}
                    </div>
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-2xl font-semibold text-[#1C211D]" dir="ltr">
                        Size {recommendation.size}
                      </span>
                      {matchedRow && (
                        <span className="text-xs text-[#4E5249] tabular-nums">
                          {isTrousers ? 'کمر' : 'عرض سینه'}: {matchedRow.chest.toLocaleString('fa-IR')} · قد:{' '}
                          {matchedRow.length.toLocaleString('fa-IR')} سانتی‌متر
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#4E5249] leading-6">{recommendation.note}</p>
                  </div>

                  {onSelectSize && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSize(recommendation.size);
                        onClose();
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-5 h-11 bg-[#1C211D] text-white text-xs font-medium whitespace-nowrap hover:bg-[#2D4739] transition-colors shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>انتخاب سایز {recommendation.size}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
