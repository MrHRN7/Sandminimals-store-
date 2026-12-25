import { useEffect, useRef, useState } from 'react';
import { CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { formatPrice } from '../lib/format.ts';
import { usePageSeo } from '../lib/seo.ts';
import { useStore } from '../store/useStore.ts';
import type { OrderDTO } from '../types/store.ts';

interface PaymentSimulatorPageProps {
  orderNumber: string;
}

export function PaymentSimulatorPage({ orderNumber }: PaymentSimulatorPageProps) {
  usePageSeo({
    title: 'درگاه پرداخت امن | SAND MINIMALS',
    description: 'شبیه‌ساز پرداخت آنلاین سفارش سند مینیمالز.',
    canonicalPath: `/payment/${orderNumber}`,
    noIndex: true,
  });

  const navigate = useStore((s) => s.navigate);
  const showToast = useStore((s) => s.showToast);
  const userProfile = useStore((s) => s.userProfile);
  const authLoading = useStore((s) => s.authLoading);
  const setAuthModalOpen = useStore((s) => s.setAuthModalOpen);

  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const actionLockRef = useRef(false);

  const [cardNumber, setCardNumber] = useState('6037-9971-0000-1234');
  const [cvv2, setCvv2] = useState('482');
  const [expMonth, setExpMonth] = useState('08');
  const [expYear, setExpYear] = useState('08');
  const [pin, setPin] = useState('123456');

  useEffect(() => {
    if (authLoading) return;
    if (!userProfile) {
      setLoading(false);
      setOrder(null);
      return;
    }
    let active = true;
    setLoading(true);
    authFetch(`/api/orders/${encodeURIComponent(orderNumber)}`)
      .then(async (r) => {
        if (!r.ok) return null;
        const data = (await r.json()) as { order?: OrderDTO };
        return data.order ?? null;
      })
      .then((found) => {
        if (active) setOrder(found);
      })
      .catch(() => {
        if (active) setOrder(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderNumber, authLoading, userProfile]);

  const handleAction = async (action: 'approve' | 'cancel') => {
    if (action === 'approve') {
      const cardDigits = cardNumber.replace(/\D/g, '');
      const cvvDigits = cvv2.replace(/\D/g, '');
      const monthNum = Number(expMonth);
      const yearDigits = expYear.replace(/\D/g, '');
      const pinDigits = pin.replace(/\D/g, '');

      if (cardDigits.length !== 16) {
        showToast('شماره کارت باید ۱۶ رقم باشد.', 'info');
        return;
      }
      if (cvvDigits.length < 3 || cvvDigits.length > 4) {
        showToast('کد CVV2 باید ۳ یا ۴ رقم باشد.', 'info');
        return;
      }
      if (!Number.isInteger(monthNum) || monthNum < 1 || monthNum > 12 || yearDigits.length !== 2) {
        showToast('تاریخ انقضای کارت نامعتبر است.', 'info');
        return;
      }
      if (pinDigits.length < 4) {
        showToast('رمز دوم آزمایشی باید حداقل ۴ رقم باشد.', 'info');
        return;
      }
    }

    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setProcessing(true);
    try {
      const res = await authFetch(
        `/api/orders/${encodeURIComponent(orderNumber)}/simulate-payment`,
        {
          method: 'POST',
          body: JSON.stringify({ action }),
        },
      );
      const data = (await res.json()) as { order?: OrderDTO; error?: string };
      if (!res.ok || !data.order) {
        throw new Error(data.error || 'خطا در پردازش تراکنش');
      }
      if (action === 'approve') {
        showToast('پرداخت شبیه‌سازی‌شده با موفقیت تایید شد.', 'success');
        navigate({ page: 'order-success', orderNumber: data.order.orderNumber });
      } else {
        showToast('تراکنش لغو شد.', 'info');
        navigate({ page: 'account', tab: 'orders' });
      }
    } catch (err) {
      const msg =
        err instanceof TypeError
          ? 'ارتباط با درگاه برقرار نشد. لطفاً اتصال اینترنت را بررسی کنید.'
          : err instanceof Error
            ? err.message
            : 'خطا در درگاه پرداخت';
      showToast(msg, 'error');
    } finally {
      actionLockRef.current = false;
      setProcessing(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="max-w-lg mx-auto px-5 py-24 text-center text-sm text-[#69675E]">
        در حال اتصال به درگاه پرداخت...
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="max-w-lg mx-auto px-5 py-24 text-center space-y-4">
        <p className="text-base font-medium text-[#1C211D]">
          برای ورود به صفحه پرداخت این سفارش لطفاً وارد حساب کاربری خود شوید.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-3 min-h-[44px] bg-[#1C211D] text-white text-sm"
        >
          ورود به حساب کاربری
        </button>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-lg mx-auto px-5 py-24 text-center space-y-4">
        <p className="text-base font-medium text-[#1C211D]">سفارش مورد نظر یافت نشد.</p>
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className="px-6 py-3 min-h-[44px] bg-[#1C211D] text-white text-sm"
        >
          بازگشت به صفحه اصلی
        </button>
      </div>
    );
  }

  if (order.paymentStatus === 'paid') {
    return (
      <div className="max-w-lg mx-auto px-5 py-24 text-center space-y-4">
        <p className="text-base font-medium text-[#244F38]">
          این سفارش قبلاً با موفقیت پرداخت شده است.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'order-success', orderNumber: order.orderNumber })}
          className="px-6 py-3 min-h-[44px] bg-[#1C211D] text-white text-sm"
        >
          مشاهده رسید سفارش
        </button>
      </div>
    );
  }

  if (order.status !== 'pending_payment' || order.paymentMethod !== 'zarinpal') {
    return (
      <div className="max-w-lg mx-auto px-5 py-24 text-center space-y-4">
        <p className="text-base font-medium text-[#7F2D28]">
          امکان پرداخت آنلاین برای این سفارش وجود ندارد.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'account', tab: 'orders' })}
          className="px-6 py-3 min-h-[44px] bg-[#1C211D] text-white text-sm"
        >
          مشاهده وضعیت سفارش‌ها
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] bg-[#ECE6DB] py-12 px-5">
      <div className="max-w-lg mx-auto bg-[#FCFBF8] border border-[#D7CEC0] shadow-sm">
        {/* Gateway Top Bar */}
        <div className="bg-[#1C211D] text-white px-6 py-5 flex items-center justify-between">
          <div className="space-y-0.5">
            <div className="text-sm font-semibold">شبیه‌ساز درگاه پرداخت زرین‌پال</div>
            <div className="text-[11px] text-white/75">محیط آزمایشی امن — مبلغ واقعی کسر نمی‌شود</div>
          </div>
          <Lock className="w-5 h-5 text-[#E3C86A]" />
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Merchant & Amount summary */}
          <div className="bg-[#ECE6DB] p-4 space-y-2 text-xs tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#4E5249]">پذیرنده</span>
              <span className="font-semibold text-[#1C211D]">SAND MINIMALS (سند مینیمالز)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#4E5249]">شماره سفارش</span>
              <span className="font-medium text-[#1C211D]" dir="ltr">
                {order.orderNumber}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#D7CEC0] text-sm font-semibold text-[#1C211D]">
              <span>مبلغ قابل پرداخت</span>
              <span>{formatPrice(order.totalAmount)}</span>
            </div>
          </div>

          {/* Card form */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#1C211D] flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-[#765836]" />
                <span>شماره کارت (تستی)</span>
              </label>
              <input
                type="text"
                dir="ltr"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                className="w-full h-11 px-3 border border-[#C5B9A7] text-sm text-center tabular-nums tracking-widest"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-[#4E5249]">CVV2</label>
                <input
                  type="text"
                  dir="ltr"
                  value={cvv2}
                  onChange={(e) => setCvv2(e.target.value)}
                  className="w-full h-10 px-2 border border-[#C5B9A7] text-sm text-center tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-[#4E5249]">ماه</label>
                <input
                  type="text"
                  dir="ltr"
                  value={expMonth}
                  onChange={(e) => setExpMonth(e.target.value)}
                  className="w-full h-10 px-2 border border-[#C5B9A7] text-sm text-center tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-[#4E5249]">سال</label>
                <input
                  type="text"
                  dir="ltr"
                  value={expYear}
                  onChange={(e) => setExpYear(e.target.value)}
                  className="w-full h-10 px-2 border border-[#C5B9A7] text-sm text-center tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#4E5249]">رمز دوم پویا (آزمایشی)</label>
              <input
                type="password"
                dir="ltr"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full h-10 px-3 border border-[#C5B9A7] text-sm text-center tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              disabled={processing}
              onClick={() => handleAction('approve')}
              className="flex-1 py-3.5 bg-[#244F38] text-white text-sm font-medium hover:bg-[#173D26] transition-colors disabled:opacity-60"
            >
              {processing ? 'در حال تایید...' : 'تایید پرداخت و صدور کد رهگیری'}
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={() => handleAction('cancel')}
              className="px-6 py-3.5 border border-[#C5B9A7] text-sm text-[#7F2D28] hover:border-[#7F2D28] transition-colors"
            >
              انصراف
            </button>
          </div>

          <div className="flex items-center justify-center gap-2 text-[11px] text-[#69675E] pt-2 border-t border-[#E3DBCC]">
            <ShieldCheck className="w-4 h-4 text-[#765836]" />
            <span>این صفحه صرفاً برای شبیه‌سازی جریان درگاه زرین‌پال طراحی شده است.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
