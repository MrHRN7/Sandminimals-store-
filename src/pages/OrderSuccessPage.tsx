import { useEffect, useState } from 'react';
import { Check, MessageCircle, Printer } from 'lucide-react';
import { InvoiceModal } from '../components/InvoiceModal.tsx';
import { authFetch } from '../lib/firebase.ts';
import {
  BRAND_WHATSAPP_URL,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  SHIPPING_METHOD_LABELS,
  formatPrice,
} from '../lib/format.ts';
import { usePageSeo } from '../lib/seo.ts';
import { useStore } from '../store/useStore.ts';
import type { OrderDTO } from '../types/store.ts';

interface OrderSuccessPageProps {
  orderNumber: string;
}

export function OrderSuccessPage({ orderNumber }: OrderSuccessPageProps) {
  usePageSeo({
    title: 'تایید ثبت سفارش | SAND MINIMALS',
    description: 'رسید ثبت سفارش در فروشگاه سند مینیمالز.',
    canonicalPath: `/order-success/${orderNumber}`,
    noIndex: true,
  });

  const navigate = useStore((s) => s.navigate);
  const userProfile = useStore((s) => s.userProfile);
  const authLoading = useStore((s) => s.authLoading);
  const setAuthModalOpen = useStore((s) => s.setAuthModalOpen);
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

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
        const d = (await r.json()) as { order?: OrderDTO };
        return d.order ?? null;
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

  if (authLoading || loading) {
    return (
      <div className="max-w-xl mx-auto px-5 py-24 text-center text-sm text-[#69675E]">
        در حال دریافت اطلاعات سفارش...
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="max-w-xl mx-auto px-5 py-24 text-center space-y-4">
        <p className="text-base font-medium text-[#1C211D]">
          برای مشاهده رسید این سفارش لطفاً وارد حساب کاربری خود شوید.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-3 bg-[#1C211D] text-white text-sm"
        >
          ورود به حساب کاربری
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
      <div className="border border-[#D7CEC0] bg-[#FCFBF8] p-8 sm:p-12 text-center space-y-6">
        <div className="w-12 h-12 mx-auto bg-[#1C211D] text-white flex items-center justify-center">
          <Check className="w-6 h-6 stroke-[1.8]" />
        </div>

        <div className="space-y-2">
          <div className="text-xs text-[#765836]">سفارش شما ثبت شد</div>
          <h1 className="text-2xl font-semibold text-[#1C211D]">
            سپاس از خرید شما از SAND MINIMALS
          </h1>
          <p className="text-sm text-[#4E5249] leading-7">
            سفارش شما با موفقیت در سیستم ثبت شد و همکاران ما در حال آماده‌سازی بسته هستند.
          </p>
        </div>

        {order && (
          <div className="bg-[#ECE6DB] p-6 text-right space-y-2.5 text-xs tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#4E5249]">شماره سفارش</span>
              <span className="font-semibold text-[#1C211D]" dir="ltr">
                {order.orderNumber}
              </span>
            </div>
            {order.paymentRefId && (
              <div className="flex justify-between">
                <span className="text-[#4E5249]">کد پیگیری پرداخت</span>
                <span className="font-medium text-[#1C211D]" dir="ltr">
                  {order.paymentRefId}
                </span>
              </div>
            )}
            {order.trackingCode && (
              <div className="flex justify-between">
                <span className="text-[#4E5249]">کد رهگیری مرسوله</span>
                <span className="font-medium text-[#1C211D]" dir="ltr">
                  {order.trackingCode}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#4E5249]">روش ارسال</span>
              <span className="text-[#1C211D]">{SHIPPING_METHOD_LABELS[order.shippingMethod]}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#4E5249]">روش و وضعیت پرداخت</span>
              <span className="text-[#1C211D]">
                {PAYMENT_METHOD_LABELS[order.paymentMethod]} · {PAYMENT_STATUS_LABELS[order.paymentStatus]}
              </span>
            </div>
            <div className="flex justify-between pt-2.5 border-t border-[#D7CEC0] text-sm font-semibold text-[#1C211D]">
              <span>مبلغ نهایی</span>
              <span>{formatPrice(order.totalAmount)}</span>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
          {order && (
            <button
              type="button"
              onClick={() => setInvoiceOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#1C211D] text-white text-xs font-medium hover:bg-[#2D4739]"
            >
              <Printer className="w-4 h-4" />
              <span>مشاهده و چاپ فاکتور رسمی</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate({ page: 'account', tab: 'orders' })}
            className="px-6 py-3 border border-[#1C211D] text-xs font-medium text-[#1C211D] hover:bg-[#ECE6DB]"
          >
            پیگیری سفارش‌ها
          </button>
          <a
            href={BRAND_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-[#C5B9A7] text-xs text-[#454A42] hover:border-[#1C211D]"
          >
            <MessageCircle className="w-4 h-4" />
            <span>پشتیبانی واتساپ</span>
          </a>
        </div>
      </div>

      {invoiceOpen && <InvoiceModal order={order} onClose={() => setInvoiceOpen(false)} />}
    </div>
  );
}
