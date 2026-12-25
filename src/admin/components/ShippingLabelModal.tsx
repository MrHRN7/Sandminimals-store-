import { useState } from 'react';
import { Printer, X } from 'lucide-react';
import {
  BRAND_ADDRESS,
  BRAND_PHONE,
  PAYMENT_METHOD_LABELS,
  SHIPPING_METHOD_LABELS,
  formatAddressFull,
  formatDateFa,
  formatPrice,
} from '../../lib/format.ts';
import type { AdminOrderDTO } from '../adminTypes.ts';

interface ShippingLabelModalProps {
  order: AdminOrderDTO | null;
  onClose: () => void;
}

export function ShippingLabelModal({ order, onClose }: ShippingLabelModalProps) {
  const [mode, setMode] = useState<'a4' | 'thermal'>('a4');

  if (!order) return null;

  const addr = order.shippingAddress;

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[1px]">
      <div className="bg-white text-[#1C211D] w-full max-w-3xl max-h-[92dvh] flex flex-col border border-[#D7CEC0] overflow-hidden">
        {/* Controls (hidden when printing) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#E3DBCC] bg-[#ECE6DB]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('a4')}
              className={`px-3.5 py-2 text-xs font-medium border transition-colors ${
                mode === 'a4'
                  ? 'bg-[#1C211D] text-white border-[#1C211D]'
                  : 'bg-white text-[#454A42] border-[#C5B9A7]'
              }`}
            >
              فاکتور رسمی (A4)
            </button>
            <button
              type="button"
              onClick={() => setMode('thermal')}
              className={`px-3.5 py-2 text-xs font-medium border transition-colors ${
                mode === 'thermal'
                  ? 'bg-[#1C211D] text-white border-[#1C211D]'
                  : 'bg-white text-[#454A42] border-[#C5B9A7]'
              }`}
            >
              لیبل پستی حرارتی (۱۰۰×۱۵۰)
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1C211D] text-white text-xs font-medium hover:bg-[#2D4739]"
            >
              <Printer className="w-4 h-4" />
              <span>چاپ</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن"
              className="p-2 text-[#4E5249] hover:text-[#1C211D]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable area */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#E3DBCC]/50">
          {mode === 'a4' ? (
            <div className="print-invoice bg-white border border-[#C5B9A7] p-8 max-w-2xl mx-auto space-y-6 text-xs">
              <div className="flex items-start justify-between border-b border-[#1C211D] pb-5">
                <div className="space-y-1">
                  <div className="font-display text-2xl tracking-[0.22em]">SAND</div>
                  <div className="text-[11px] text-[#4E5249]">SAND MINIMALS — سند مینیمالز</div>
                  <div className="text-[11px] text-[#4E5249]">{BRAND_ADDRESS}</div>
                  <div className="text-[11px] text-[#4E5249] tabular-nums">پشتیبانی: {BRAND_PHONE}</div>
                </div>
                <div className="text-left space-y-1 tabular-nums">
                  <div className="text-sm font-semibold">فاکتور فروش رسمی</div>
                  <div>
                    شماره سفارش: <strong dir="ltr">{order.orderNumber}</strong>
                  </div>
                  <div>تاریخ ثبت: {formatDateFa(order.createdAt)}</div>
                  {order.trackingCode && (
                    <div>
                      کد رهگیری: <strong dir="ltr">{order.trackingCode}</strong>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#ECE6DB] p-4 leading-6">
                <div>
                  <div className="font-semibold mb-1">مشخصات خریدار</div>
                  <div>نام: {order.customerName}</div>
                  <div className="tabular-nums">موبایل: {order.customerPhone}</div>
                  <div>روش ارسال: {SHIPPING_METHOD_LABELS[order.shippingMethod]}</div>
                  <div>روش پرداخت: {PAYMENT_METHOD_LABELS[order.paymentMethod]}</div>
                </div>
                <div>
                  <div className="font-semibold mb-1">نشانی تحویل</div>
                  {addr ? (
                    <>
                      <div>{formatAddressFull(addr)}</div>
                      <div className="tabular-nums">کد پستی: {addr.postalCode}</div>
                      {addr.recipientName !== order.customerName && (
                        <div>
                          گیرنده: {addr.recipientName} (<span className="tabular-nums" dir="ltr">{addr.phone}</span>)
                        </div>
                      )}
                    </>
                  ) : (
                    <div>تحویل حضوری در فروشگاه تهران ({BRAND_ADDRESS})</div>
                  )}
                  {order.notes && (
                    <div className="pt-1.5 mt-1.5 border-t border-[#D7CEC0] text-[#454A42] whitespace-pre-line">
                      {order.notes}
                    </div>
                  )}
                </div>
              </div>

              <table className="w-full border-collapse text-right">
                <thead>
                  <tr className="border-b border-[#1C211D] bg-[#FAF7F1]">
                    <th className="py-2.5 px-3">ردیف</th>
                    <th className="py-2.5 px-3">شرح کالا</th>
                    <th className="py-2.5 px-3">تنوع</th>
                    <th className="py-2.5 px-3">تعداد</th>
                    <th className="py-2.5 px-3">قیمت واحد</th>
                    <th className="py-2.5 px-3">مبلغ کل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3DBCC] tabular-nums">
                  {order.items.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="py-2.5 px-3">{(idx + 1).toLocaleString('fa-IR')}</td>
                      <td className="py-2.5 px-3 font-medium">{item.productTitle}</td>
                      <td className="py-2.5 px-3">
                        {item.colorName} / <span dir="ltr">{item.size}</span>
                      </td>
                      <td className="py-2.5 px-3">{item.quantity.toLocaleString('fa-IR')}</td>
                      <td className="py-2.5 px-3">{formatPrice(item.unitPrice)}</td>
                      <td className="py-2.5 px-3 font-medium">
                        {formatPrice(item.unitPrice * item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-end">
                <div className="w-64 space-y-2 tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#4E5249]">جمع کالاها</span>
                    <span>{formatPrice(order.subtotal)}</span>
                  </div>
                  {order.discountAmount > 0 && (
                    <div className="flex justify-between text-[#244F38]">
                      <span>تخفیف ({order.couponCode})</span>
                      <span>− {formatPrice(order.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[#4E5249]">هزینه ارسال</span>
                    <span>{order.shippingCost === 0 ? 'رایگان' : formatPrice(order.shippingCost)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#1C211D] text-sm font-semibold">
                    <span>مبلغ نهایی</span>
                    <span>{formatPrice(order.totalAmount)}</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="print-invoice bg-white border-2 border-[#1C211D] p-5 max-w-[380px] mx-auto space-y-4 text-xs">
              <div className="flex items-center justify-between border-b-2 border-[#1C211D] pb-3">
                <span className="font-display text-xl tracking-[0.2em]">SAND</span>
                <span className="font-semibold text-[11px] tabular-nums" dir="ltr">
                  {order.orderNumber}
                </span>
              </div>

              <div className="space-y-1 border-b border-dashed border-[#827F74] pb-3 leading-6">
                <div className="text-[11px] text-[#4E5249]">فرستنده:</div>
                <div className="font-semibold">فروشگاه SAND MINIMALS</div>
                <div>{BRAND_ADDRESS}</div>
                <div className="tabular-nums">تلفن: {BRAND_PHONE}</div>
              </div>

              <div className="space-y-1 border-b border-dashed border-[#827F74] pb-3 leading-6">
                <div className="text-[11px] text-[#4E5249]">گیرنده:</div>
                <div className="text-sm font-semibold">
                  {addr?.recipientName || order.customerName}
                </div>
                <div className="tabular-nums font-medium">
                  موبایل: {addr?.phone || order.customerPhone}
                </div>
                {addr ? (
                  <>
                    <div>{formatAddressFull(addr)}</div>
                    <div className="tabular-nums font-semibold">کد پستی: {addr.postalCode}</div>
                  </>
                ) : (
                  <div className="font-semibold">تحویل حضوری در شعبه تهران</div>
                )}
              </div>

              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span>روش ارسال:</span>
                  <strong>{SHIPPING_METHOD_LABELS[order.shippingMethod]}</strong>
                </div>
                <div className="flex justify-between">
                  <span>تعداد اقلام:</span>
                  <strong className="tabular-nums">
                    {order.items.reduce((s, i) => s + i.quantity, 0).toLocaleString('fa-IR')} عدد
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>مبلغ سفارش:</span>
                  <strong className="tabular-nums">{formatPrice(order.totalAmount)}</strong>
                </div>
                {order.paymentMethod === 'cod' && order.paymentStatus !== 'paid' && (
                  <div className="mt-2 py-1.5 text-center border border-[#1C211D] font-semibold">
                    پرداخت در محل — مبلغ قابل دریافت: {formatPrice(order.totalAmount)}
                  </div>
                )}
              </div>

              {order.trackingCode && (
                <div className="pt-3 border-t-2 border-[#1C211D] text-center space-y-1">
                  <div className="text-[10px] tracking-[0.25em] font-mono">||| |||| || ||| |||| |||</div>
                  <div className="font-mono text-xs font-semibold tracking-wider" dir="ltr">
                    {order.trackingCode}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
