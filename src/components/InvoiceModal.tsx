import { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  SHIPPING_METHOD_LABELS,
  formatAddressFull,
  formatDateFa,
  formatPrice,
} from '../lib/format.ts';
import { usePublicSettings } from '../lib/publicSettings.ts';
import type { OrderDTO } from '../types/store.ts';

interface InvoiceModalProps {
  order: OrderDTO | null;
  onClose: () => void;
}

export function InvoiceModal({ order, onClose }: InvoiceModalProps) {
  const { contact } = usePublicSettings();

  useEffect(() => {
    if (!order) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const statusMeta = ORDER_STATUS_LABELS[order.status] ?? {
    label: order.status,
    className: 'text-[#4E5249]',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="print-invoice relative w-full max-w-2xl bg-[#FCFBF8] border border-[#D7CEC0] p-6 sm:p-10 max-h-[92vh] overflow-y-auto">
        <div className="no-print flex items-center justify-between pb-4 mb-6 border-b border-[#E3DBCC]">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 bg-[#1C211D] text-white px-4 py-2 text-xs font-medium hover:bg-[#2D4739]"
          >
            <Printer className="w-4 h-4" />
            <span>چاپ / ذخیره PDF فاکتور</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن فاکتور"
            className="p-1.5 text-[#4E5249] hover:text-[#1C211D]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formal Invoice Content */}
        <div className="space-y-6 text-sm text-[#1C211D]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#1C211D]">
            <div>
              <div className="font-display text-2xl tracking-[0.22em]">SAND MINIMALS</div>
              <div className="text-xs text-[#4E5249] mt-1">{contact.address}</div>
              <div className="text-xs text-[#4E5249] mt-0.5 tabular-nums" dir="ltr">
                {contact.phone}
              </div>
            </div>
            <div className="sm:text-left space-y-1 text-xs">
              <div className="font-semibold text-sm">فاکتور فروش رسمی</div>
              <div className="tabular-nums text-[#4E5249]">شماره سفارش: {order.orderNumber}</div>
              <div className="text-[#4E5249]">تاریخ صدور: {formatDateFa(order.createdAt)}</div>
              <div className={`font-medium ${statusMeta.className}`}>وضعیت: {statusMeta.label}</div>
              {order.paymentRefId && (
                <div className="tabular-nums text-[#4E5249]">کد پیگیری پرداخت: {order.paymentRefId}</div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-[#ECE6DB] p-4 text-xs leading-6">
            <div className="space-y-1">
              <div className="font-semibold text-[#1C211D]">مشخصات خریدار</div>
              <div>{order.customerName}</div>
              <div className="tabular-nums" dir="ltr">
                {order.customerPhone}
              </div>
              {order.shippingAddress ? (
                <div>
                  {formatAddressFull(order.shippingAddress)} (کد پستی: {order.shippingAddress.postalCode})
                </div>
              ) : (
                <div>تحویل حضوری در فروشگاه تهران</div>
              )}
              {order.notes && (
                <div className="pt-1.5 mt-1.5 border-t border-[#D7CEC0] text-[#454A42] whitespace-pre-line">
                  {order.notes}
                </div>
              )}
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-[#1C211D]">اطلاعات ارسال و پرداخت</div>
              <div>روش ارسال: {SHIPPING_METHOD_LABELS[order.shippingMethod]}</div>
              <div>روش پرداخت: {PAYMENT_METHOD_LABELS[order.paymentMethod]}</div>
              <div>وضعیت پرداخت: {PAYMENT_STATUS_LABELS[order.paymentStatus]}</div>
              {order.trackingCode && (
                <div className="tabular-nums">کد رهگیری مرسوله: {order.trackingCode}</div>
              )}
            </div>
          </div>

          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#1C211D] text-right">
                <th className="py-2.5 px-2">شرح کالا</th>
                <th className="py-2.5 px-2">رنگ / سایز</th>
                <th className="py-2.5 px-2">تعداد</th>
                <th className="py-2.5 px-2">قیمت واحد</th>
                <th className="py-2.5 px-2 text-left">مبلغ کل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3DBCC] tabular-nums">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 px-2 font-medium">{item.productTitle}</td>
                  <td className="py-3 px-2 text-[#4E5249]">
                    {item.colorName} / {item.size}
                  </td>
                  <td className="py-3 px-2">{item.quantity.toLocaleString('fa-IR')}</td>
                  <td className="py-3 px-2">{item.unitPrice.toLocaleString('fa-IR')}</td>
                  <td className="py-3 px-2 text-left font-medium">
                    {(item.unitPrice * item.quantity).toLocaleString('fa-IR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mr-auto max-w-xs space-y-2 pt-3 border-t border-[#D7CEC0] text-xs tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#4E5249]">جمع کل کالاها:</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-[#244F38]">
                <span>تخفیف ({order.couponCode}):</span>
                <span>− {formatPrice(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#4E5249]">هزینه ارسال:</span>
              <span>{order.shippingCost === 0 ? 'رایگان' : formatPrice(order.shippingCost)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#1C211D] text-sm font-semibold">
              <span>مبلغ نهایی قابل پرداخت:</span>
              <span>{formatPrice(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
