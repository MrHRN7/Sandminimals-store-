import { useCallback, useEffect, useState } from 'react';
import {
  Download,
  Eye,
  Printer,
  RefreshCcw,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import {
  PAYMENT_METHOD_LABELS,
  SHIPPING_METHOD_LABELS,
  TICKET_TYPE_LABELS,
  formatAddressFull,
  formatDateFa,
  formatPrice,
} from '../../lib/format.ts';
import {
  ADMIN_ORDER_STATUS_LABELS,
  ADMIN_TICKET_STATUS_LABELS,
  exportToCsv,
  type AdminOrderDTO,
  type AdminPermission,
  type AdminTicketDTO,
} from '../adminTypes.ts';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { ShippingLabelModal } from '../components/ShippingLabelModal.tsx';

interface AdminOrdersPageProps {
  permissions: AdminPermission[];
  initialTab?: 'orders' | 'rma';
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const ORDER_STATUSES = [
  'pending_payment',
  'confirmed',
  'preparing',
  'shipped',
  'completed',
  'returned',
  'cancelled',
] as const;

export function AdminOrdersPage({
  permissions,
  initialTab = 'orders',
  showToast,
}: AdminOrdersPageProps) {
  const canOrders = permissions.includes('orders:read');
  const canOrderWrite = permissions.includes('orders:write');
  const canFulfill = permissions.includes('orders:fulfill');
  const canCancel = permissions.includes('orders:cancel');
  const canRma = permissions.includes('rma:read');
  const canRmaWrite = permissions.includes('rma:write');

  const [tab, setTab] = useState<'orders' | 'rma'>(
    initialTab === 'rma' && canRma ? 'rma' : canOrders ? 'orders' : 'rma',
  );

  // Orders state
  const [orders, setOrders] = useState<AdminOrderDTO[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [shippingFilter, setShippingFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [activeOrder, setActiveOrder] = useState<AdminOrderDTO | null>(null);
  const [printOrder, setPrintOrder] = useState<AdminOrderDTO | null>(null);

  // Order detail form
  const [formStatus, setFormStatus] = useState('');
  const [formPaymentStatus, setFormPaymentStatus] = useState<'pending' | 'paid' | 'failed'>('pending');
  const [formTracking, setFormTracking] = useState('');
  const [formNote, setFormNote] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  // RMA tickets state
  const [tickets, setTickets] = useState<AdminTicketDTO[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [ticketStatusFilter, setTicketStatusFilter] = useState('all');
  const [ticketTypeFilter, setTicketTypeFilter] = useState('all');
  const [activeTicket, setActiveTicket] = useState<AdminTicketDTO | null>(null);
  const [ticketNextStatus, setTicketNextStatus] = useState('reviewing');
  const [ticketResponse, setTicketResponse] = useState('');
  const [savingTicket, setSavingTicket] = useState(false);

  useEffect(() => {
    setTab(initialTab === 'rma' && canRma ? 'rma' : canOrders ? 'orders' : 'rma');
  }, [initialTab, canOrders, canRma]);

  const loadOrders = useCallback(
    async (signal?: AbortSignal) => {
      if (!canOrders) return;
      setLoadingOrders(true);
      try {
        const qs = new URLSearchParams();
        if (statusFilter !== 'all') qs.set('status', statusFilter);
        if (shippingFilter !== 'all') qs.set('shippingMethod', shippingFilter);
        if (search.trim()) qs.set('search', search.trim());
        if (dateFrom) qs.set('dateFrom', dateFrom);
        if (dateTo) qs.set('dateTo', dateTo);

        const res = await authFetch(`/api/admin/orders?${qs.toString()}`, { signal });
        const json = (await res.json()) as { orders?: AdminOrderDTO[]; error?: string };
        if (!res.ok) throw new Error(json.error || 'خطا در دریافت سفارش‌ها');
        setOrders(json.orders ?? []);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        showToast(err instanceof Error ? err.message : 'خطا در دریافت سفارش‌ها', 'error');
      } finally {
        if (!signal?.aborted) setLoadingOrders(false);
      }
    },
    [canOrders, statusFilter, shippingFilter, search, dateFrom, dateTo, showToast],
  );

  const loadTickets = useCallback(
    async (signal?: AbortSignal) => {
      if (!canRma) return;
      setLoadingTickets(true);
      try {
        const qs = new URLSearchParams();
        if (ticketStatusFilter !== 'all') qs.set('status', ticketStatusFilter);
        if (ticketTypeFilter !== 'all') qs.set('ticketType', ticketTypeFilter);

        const res = await authFetch(`/api/admin/tickets?${qs.toString()}`, { signal });
        const json = (await res.json()) as { tickets?: AdminTicketDTO[]; error?: string };
        if (!res.ok) throw new Error(json.error || 'خطا در دریافت درخواست‌ها');
        setTickets(json.tickets ?? []);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        showToast(err instanceof Error ? err.message : 'خطا در دریافت درخواست‌ها', 'error');
      } finally {
        if (!signal?.aborted) setLoadingTickets(false);
      }
    },
    [canRma, ticketStatusFilter, ticketTypeFilter, showToast],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      if (tab === 'orders') void loadOrders(controller.signal);
      else void loadTickets(controller.signal);
    }, tab === 'orders' && search.trim() ? 200 : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [tab, search, loadOrders, loadTickets]);

  useEffect(() => {
    if (!activeOrder && !activeTicket) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (activeTicket && !savingTicket) {
        setActiveTicket(null);
      } else if (activeOrder && !confirmCancelOpen && !printOrder && !savingOrder) {
        setActiveOrder(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeOrder, activeTicket, confirmCancelOpen, printOrder, savingOrder, savingTicket]);

  const openOrderDrawer = (order: AdminOrderDTO) => {
    setActiveOrder(order);
    setFormStatus(order.status);
    setFormPaymentStatus(order.paymentStatus);
    setFormTracking(order.trackingCode ?? '');
    setFormNote(order.internalNote ?? '');
  };

  const executeOrderUpdate = async () => {
    if (!activeOrder) return;
    setSavingOrder(true);
    const snapshot = orders;
    // Optimistic UI update
    setOrders((prev) =>
      prev.map((o) =>
        o.id === activeOrder.id
          ? {
              ...o,
              status: formStatus,
              paymentStatus: formPaymentStatus,
              trackingCode: formTracking.trim() || null,
              internalNote: formNote.trim() || null,
            }
          : o,
      ),
    );
    try {
      const payload: Record<string, unknown> = {
        expectedVersion: activeOrder.version,
        trackingCode: formTracking.trim() || null,
        internalNote: formNote.trim() || null,
      };
      if (formStatus !== activeOrder.status) {
        payload.status = formStatus;
      }
      if (canOrderWrite && formPaymentStatus !== activeOrder.paymentStatus) {
        payload.paymentStatus = formPaymentStatus;
      }
      const res = await authFetch(`/api/admin/orders/${activeOrder.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { order?: AdminOrderDTO; error?: string };
      if (!res.ok) {
        // Rollback optimistic change on error / 409 conflict
        setOrders(snapshot);
        if (res.status === 409) {
          showToast(json.error || 'تداخل هم‌زمان رخ داد؛ فهرست تازه‌سازی شد.', 'error');
          await loadOrders();
          setActiveOrder(null);
          return;
        }
        throw new Error(json.error || 'به‌روزرسانی سفارش انجام نشد.');
      }
      if (json.order) {
        setOrders((prev) => prev.map((o) => (o.id === json.order!.id ? json.order! : o)));
        setActiveOrder(json.order);
      }
      showToast('سفارش با موفقیت به‌روزرسانی شد.', 'success');
      setConfirmCancelOpen(false);
    } catch (err) {
      setOrders(snapshot);
      showToast(err instanceof Error ? err.message : 'خطا در ثبت تغییرات سفارش', 'error');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleSaveOrderClick = () => {
    if (!activeOrder) return;
    const isDestructiveStatus =
      (formStatus === 'cancelled' || formStatus === 'returned') &&
      formStatus !== activeOrder.status;
    if (isDestructiveStatus) {
      setConfirmCancelOpen(true);
      return;
    }
    void executeOrderUpdate();
  };

  const handleUpdateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket) return;
    setSavingTicket(true);
    try {
      const res = await authFetch(`/api/admin/tickets/${activeTicket.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: ticketNextStatus,
          adminResponse: ticketResponse.trim() || null,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'ثبت پاسخ انجام نشد.');
      showToast('وضعیت و پاسخ درخواست ثبت شد.', 'success');
      setActiveTicket(null);
      await loadTickets();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    } finally {
      setSavingTicket(false);
    }
  };

  const handleExportOrders = () => {
    exportToCsv(
      `sand-orders-${new Date().toISOString().slice(0, 10)}`,
      ['شماره سفارش', 'مشتری', 'تلفن', 'روش ارسال', 'روش پرداخت', 'وضعیت پرداخت', 'وضعیت سفارش', 'مبلغ کل', 'کد رهگیری', 'تاریخ'],
      orders.map((o) => [
        o.orderNumber,
        o.customerName,
        o.customerPhone,
        SHIPPING_METHOD_LABELS[o.shippingMethod] ?? o.shippingMethod,
        PAYMENT_METHOD_LABELS[o.paymentMethod] ?? o.paymentMethod,
        o.paymentStatus,
        ADMIN_ORDER_STATUS_LABELS[o.status]?.label ?? o.status,
        o.totalAmount,
        o.trackingCode ?? '',
        formatDateFa(o.createdAt),
      ]),
    );
  };

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D7CEC0] dark:border-[#222A24] pb-3">
        <div className="flex items-center gap-1">
          {canOrders && (
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium ${
                tab === 'orders'
                  ? 'bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D]'
                  : 'text-[#4E5249] dark:text-[#9E998E] hover:bg-white dark:hover:bg-[#141915]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>سفارش‌ها ({orders.length})</span>
            </button>
          )}
          {canRma && (
            <button
              type="button"
              onClick={() => setTab('rma')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium ${
                tab === 'rma'
                  ? 'bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D]'
                  : 'text-[#4E5249] dark:text-[#9E998E] hover:bg-white dark:hover:bg-[#141915]'
              }`}
            >
              <RefreshCcw className="w-3.5 h-3.5" />
              <span>تعویض سایز و مرجوعی (RMA)</span>
            </button>
          )}
        </div>
        {tab === 'orders' && (
          <button
            type="button"
            onClick={handleExportOrders}
            className="inline-flex items-center gap-1.5 h-9 px-3 bg-white dark:bg-[#141915] border border-[#C5B9A7] dark:border-[#2F3A31] text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>خروجی Excel</span>
          </button>
        )}
      </div>

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#765836]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="شماره سفارش، نام مشتری، موبایل یا کد رهگیری..."
                className="w-full h-9 pr-9 pl-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#D7CEC0] dark:border-[#2B352D] text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-2.5 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#D7CEC0] dark:border-[#2B352D] text-xs"
            >
              <option value="all">همه وضعیت‌ها</option>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {ADMIN_ORDER_STATUS_LABELS[s]?.label ?? s}
                </option>
              ))}
            </select>
            <select
              value={shippingFilter}
              onChange={(e) => setShippingFilter(e.target.value)}
              className="h-9 px-2.5 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#D7CEC0] dark:border-[#2B352D] text-xs"
            >
              <option value="all">همه روش‌های ارسال</option>
              <option value="tehran_courier">پیک فوری تهران</option>
              <option value="post_express">پست پیشتاز / تیپاکس</option>
              <option value="store_pickup">تحویل حضوری</option>
            </select>
            <div className="flex gap-1.5">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label="از تاریخ"
                className="flex-1 min-w-0 h-9 px-2 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#D7CEC0] dark:border-[#2B352D] text-[11px]"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="تا تاریخ"
                className="flex-1 min-w-0 h-9 px-2 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#D7CEC0] dark:border-[#2B352D] text-[11px]"
              />
            </div>
          </div>

          <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] overflow-hidden">
            {loadingOrders ? (
              <div className="p-12 text-center text-xs text-[#69675E]">در حال بارگذاری سفارش‌ها...</div>
            ) : orders.length === 0 ? (
              <div className="p-12 text-center text-xs text-[#69675E]">
                سفارشی با فیلترهای فعلی پیدا نشد.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right min-w-[820px]">
                  <thead>
                    <tr className="border-b border-[#E3DBCC] dark:border-[#222A24] bg-[#F6F3ED] dark:bg-[#1A211B] text-[#69675E]">
                      <th className="py-3 px-3 font-medium">شماره سفارش</th>
                      <th className="py-3 px-3 font-medium">مشتری</th>
                      <th className="py-3 px-3 font-medium">اقلام</th>
                      <th className="py-3 px-3 font-medium">ارسال / پرداخت</th>
                      <th className="py-3 px-3 font-medium">وضعیت</th>
                      <th className="py-3 px-3 font-medium">مبلغ کل</th>
                      <th className="py-3 px-3 font-medium text-left">اقدامات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE6DB] dark:divide-[#1B221D]">
                    {orders.map((o) => {
                      const meta = ADMIN_ORDER_STATUS_LABELS[o.status] ?? {
                        label: o.status,
                        tone: 'text-[#4E5249]',
                      };
                      return (
                        <tr key={o.id} className="hover:bg-[#F6F3ED] dark:hover:bg-[#1A211B]">
                          <td className="py-3 px-3">
                            <div className="font-semibold tabular-nums" dir="ltr">
                              {o.orderNumber}
                            </div>
                            <div className="text-[10px] text-[#765836] tabular-nums">
                              {formatDateFa(o.createdAt)}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-medium">{o.customerName}</div>
                            <div className="text-[11px] text-[#69675E] tabular-nums" dir="ltr">
                              {o.customerPhone}
                            </div>
                          </td>
                          <td className="py-3 px-3 tabular-nums text-[#4E5249] dark:text-[#9E998E]">
                            {o.items.reduce((sum, i) => sum + i.quantity, 0)} عدد
                          </td>
                          <td className="py-3 px-3 text-[11px]">
                            <div>{SHIPPING_METHOD_LABELS[o.shippingMethod]}</div>
                            <div className="text-[#765836]">
                              {PAYMENT_METHOD_LABELS[o.paymentMethod]} ·{' '}
                              {o.paymentStatus === 'paid'
                                ? 'پرداخت‌شده'
                                : o.paymentStatus === 'failed'
                                  ? 'ناموفق'
                                  : 'در انتظار'}
                            </div>
                          </td>
                          <td className={`py-3 px-3 font-medium ${meta.tone}`}>
                            <div>{meta.label}</div>
                            <div className="text-[10px] text-[#765836] font-normal">
                              {o.stockDeducted ? 'کسر از انبار' : 'بدون کسر انبار'}
                            </div>
                          </td>
                          <td className="py-3 px-3 tabular-nums font-semibold whitespace-nowrap">
                            {formatPrice(o.totalAmount)}
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openOrderDrawer(o)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#C5B9A7] dark:border-[#2F3A31] hover:border-[#1C211D] text-[11px]"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>بررسی</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setPrintOrder(o)}
                                title="چاپ فاکتور / لیبل پستی"
                                className="p-1.5 border border-[#C5B9A7] dark:border-[#2F3A31] hover:border-[#1C211D]"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* RMA TAB */}
      {tab === 'rma' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2.5 bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-3">
            <select
              value={ticketStatusFilter}
              onChange={(e) => setTicketStatusFilter(e.target.value)}
              className="h-9 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#D7CEC0] dark:border-[#2B352D] text-xs"
            >
              <option value="all">همه وضعیت‌ها</option>
              {Object.entries(ADMIN_TICKET_STATUS_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <select
              value={ticketTypeFilter}
              onChange={(e) => setTicketTypeFilter(e.target.value)}
              className="h-9 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#D7CEC0] dark:border-[#2B352D] text-xs"
            >
              <option value="all">همه انواع درخواست</option>
              <option value="size_exchange">تعویض سایز</option>
              <option value="return">مرجوعی</option>
              <option value="support">پشتیبانی</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {loadingTickets ? (
              <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] p-12 text-center text-xs text-[#69675E]">
                در حال بارگذاری...
              </div>
            ) : tickets.length === 0 ? (
              <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-12 text-center text-xs text-[#69675E]">
                درخواست مرجوعی یا پشتیبانی با این فیلتر وجود ندارد.
              </div>
            ) : (
              tickets.map((t) => (
                <article
                  key={t.id}
                  className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-sm font-semibold">
                        {t.subject}
                        <span className="text-xs font-normal text-[#765836] mr-2">
                          · {TICKET_TYPE_LABELS[t.ticketType]}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#69675E] tabular-nums">
                        {t.customerName || t.customerEmail}
                        {t.orderNumber ? ` · سفارش ${t.orderNumber}` : ''}
                        {t.requestedSize ? ` · سایز درخواستی: ${t.requestedSize}` : ''}
                        {' · '}
                        {formatDateFa(t.createdAt)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-[#765836] px-2.5 py-1 border border-[#D7CEC0] dark:border-[#2B352D]">
                        {ADMIN_TICKET_STATUS_LABELS[t.status] ?? t.status}
                      </span>
                      {canRmaWrite && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTicket(t);
                            setTicketNextStatus(t.status);
                            setTicketResponse(t.adminResponse ?? '');
                          }}
                          className="px-3 py-1.5 bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D] text-xs font-medium"
                        >
                          پاسخ / بررسی
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-[#454A42] dark:text-[#C5B9A7] leading-6">{t.message}</p>
                  {t.adminResponse && (
                    <div className="bg-[#ECE6DB] dark:bg-[#1B221D] border-r-2 border-[#8B6A44] p-3 text-xs">
                      <span className="font-semibold text-[#765836] ml-1">پاسخ فروشگاه:</span>
                      {t.adminResponse}
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* Order Detail Slide-Over */}
      {activeOrder && (
        <div className="fixed inset-0 z-[85] flex justify-end no-print">
          <div className="absolute inset-0 bg-black/50" onClick={() => setActiveOrder(null)} />
          <div className="relative w-full max-w-xl bg-white dark:bg-[#141915] h-[100dvh] flex flex-col border-r border-[#D7CEC0] dark:border-[#222A24] overflow-hidden z-10">
            <div className="px-5 py-4 border-b border-[#E3DBCC] dark:border-[#222A24] flex items-center justify-between">
              <div>
                <div className="text-xs text-[#765836]">جزئیات سفارش</div>
                <h2 className="text-base font-semibold tabular-nums" dir="ltr">
                  {activeOrder.orderNumber}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPrintOrder(activeOrder)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#C5B9A7] dark:border-[#2F3A31] text-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>چاپ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOrder(null)}
                  className="p-2 text-[#4E5249] hover:text-[#1C211D] dark:hover:text-white"
                  aria-label="بستن"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-[#ECE6DB] dark:bg-[#1B221D] p-4">
                <div>
                  <div className="text-[#765836]">گیرنده</div>
                  <div className="font-semibold mt-0.5">{activeOrder.customerName}</div>
                </div>
                <div>
                  <div className="text-[#765836]">تلفن تماس</div>
                  <div className="font-semibold mt-0.5 tabular-nums" dir="ltr">
                    {activeOrder.customerPhone}
                  </div>
                </div>
                <div>
                  <div className="text-[#765836]">روش ارسال</div>
                  <div className="mt-0.5">{SHIPPING_METHOD_LABELS[activeOrder.shippingMethod]}</div>
                </div>
                <div>
                  <div className="text-[#765836]">موجودی انبار</div>
                  <div className="mt-0.5 font-medium">
                    {activeOrder.stockDeducted ? 'کسر شده از انبار' : 'کسر نشده'} (نسخه{' '}
                    <span className="tabular-nums">{activeOrder.version}</span>)
                  </div>
                </div>
                {activeOrder.shippingAddress && (
                  <div className="col-span-2 pt-2 border-t border-[#D7CEC0] dark:border-[#2B352D]">
                    <div className="text-[#765836]">نشانی تحویل</div>
                    <div className="mt-0.5 leading-6">
                      {formatAddressFull(activeOrder.shippingAddress)} — کد پستی:{' '}
                      <span className="tabular-nums">{activeOrder.shippingAddress.postalCode}</span>
                      {activeOrder.shippingAddress.recipientName !== activeOrder.customerName && (
                        <div className="text-[11px] text-[#4E5249] dark:text-[#9E998E] mt-0.5">
                          گیرنده: {activeOrder.shippingAddress.recipientName} (
                          <span className="tabular-nums" dir="ltr">
                            {activeOrder.shippingAddress.phone}
                          </span>
                          )
                        </div>
                      )}
                    </div>
                  </div>
                )}
                {activeOrder.notes && (
                  <div className="col-span-2 pt-2 border-t border-[#D7CEC0] dark:border-[#2B352D]">
                    <div className="text-[#765836]">جزئیات و یادداشت سفارش</div>
                    <div className="mt-1 whitespace-pre-line leading-6 text-[#1C211D] dark:text-[#EAE5DD]">
                      {activeOrder.notes}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold text-sm">اقلام سفارش</h3>
                <div className="border border-[#D7CEC0] dark:border-[#222A24] divide-y divide-[#ECE6DB] dark:divide-[#1B221D]">
                  {activeOrder.items.map((item) => (
                    <div key={item.id} className="p-3 flex items-center gap-3">
                      <img
                        src={item.imageUrl}
                        alt={item.productTitle}
                        className="w-10 h-12 object-cover bg-[#E3DBCC] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{item.productTitle}</div>
                        <div className="text-[#69675E] text-[11px]">
                          {item.colorName} · سایز {item.size} · ×{item.quantity}
                        </div>
                      </div>
                      <div className="tabular-nums font-medium whitespace-nowrap">
                        {formatPrice(item.unitPrice * item.quantity)}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-1 pt-2 text-xs tabular-nums">
                  <div className="flex justify-between text-[#4E5249] dark:text-[#9E998E]">
                    <span>جمع اقلام</span>
                    <span>{formatPrice(activeOrder.subtotal)}</span>
                  </div>
                  {activeOrder.discountAmount > 0 && (
                    <div className="flex justify-between text-[#244F38] dark:text-[#8BC6A5]">
                      <span>تخفیف ({activeOrder.couponCode || 'کد'})</span>
                      <span>-{formatPrice(activeOrder.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#4E5249] dark:text-[#9E998E]">
                    <span>هزینه ارسال</span>
                    <span>{formatPrice(activeOrder.shippingCost)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-sm pt-2 border-t border-[#D7CEC0] dark:border-[#222A24]">
                    <span>مبلغ نهایی</span>
                    <span>{formatPrice(activeOrder.totalAmount)}</span>
                  </div>
                </div>
              </div>

              {(canOrderWrite || canFulfill || canCancel) && (
                <div className="space-y-3 pt-4 border-t border-[#E3DBCC] dark:border-[#222A24]">
                  <h3 className="font-semibold text-sm">به‌روزرسانی وضعیت و ارسال</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[#69675E]">وضعیت سفارش</label>
                      <select
                        value={formStatus}
                        onChange={(e) => setFormStatus(e.target.value)}
                        className="w-full h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31]"
                      >
                        {ORDER_STATUSES.map((s) => {
                          const isCancelOrReturn = s === 'cancelled' || s === 'returned';
                          const disabled = isCancelOrReturn && !canCancel && s !== activeOrder.status;
                          return (
                            <option key={s} value={s} disabled={disabled}>
                              {ADMIN_ORDER_STATUS_LABELS[s]?.label ?? s}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    {canOrderWrite && (
                      <div className="space-y-1">
                        <label className="text-[#69675E]">وضعیت پرداخت</label>
                        <select
                          value={formPaymentStatus}
                          onChange={(e) =>
                            setFormPaymentStatus(e.target.value as 'pending' | 'paid' | 'failed')
                          }
                          className="w-full h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31]"
                        >
                          <option value="pending">در انتظار پرداخت</option>
                          <option value="paid">پرداخت‌شده</option>
                          <option value="failed">ناموفق</option>
                        </select>
                      </div>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-[#69675E]">کد رهگیری پستی / پیک</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={formTracking}
                      onChange={(e) => setFormTracking(e.target.value)}
                      placeholder="مثال: 245001928374"
                      className="w-full h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[#69675E]">یادداشت داخلی تیم (مخفی از مشتری)</label>
                    <textarea
                      rows={3}
                      value={formNote}
                      onChange={(e) => setFormNote(e.target.value)}
                      placeholder="توضیحات بسته‌بندی، هماهنگی پیک یا پیگیری مالی..."
                      className="w-full p-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] resize-none"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={savingOrder}
                    onClick={handleSaveOrderClick}
                    className="w-full h-11 bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D] font-medium disabled:opacity-60"
                  >
                    {savingOrder ? 'در حال ثبت اتمیک...' : 'ذخیره تغییرات سفارش'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RMA Reply Modal */}
      {activeTicket && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 no-print">
          <div className="absolute inset-0 bg-black/50" onClick={() => setActiveTicket(null)} />
          <form
            onSubmit={handleUpdateTicket}
            className="relative w-full max-w-lg bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#2B352D] p-6 space-y-4 z-10"
          >
            <div className="flex items-start justify-between">
              <h3 className="text-sm font-semibold">بررسی درخواست: {activeTicket.subject}</h3>
              <button
                type="button"
                onClick={() => setActiveTicket(null)}
                aria-label="بستن"
                className="p-1 text-[#69675E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#4E5249] dark:text-[#9E998E] bg-[#ECE6DB] dark:bg-[#1B221D] p-3 leading-6">
              {activeTicket.message}
            </p>
            <div className="space-y-1 text-xs">
              <label className="text-[#69675E]">وضعیت جدید</label>
              <select
                value={ticketNextStatus}
                onChange={(e) => setTicketNextStatus(e.target.value)}
                className="w-full h-10 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31]"
              >
                {Object.entries(ADMIN_TICKET_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1 text-xs">
              <label className="text-[#69675E]">پاسخ مدیر / پشتیبانی</label>
              <textarea
                rows={4}
                value={ticketResponse}
                onChange={(e) => setTicketResponse(e.target.value)}
                placeholder="نتیجه بررسی، هماهنگی ارسال سایز جدید یا دلیل رد درخواست..."
                className="w-full p-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#C5B9A7] dark:border-[#2F3A31] resize-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveTicket(null)}
                className="px-4 h-10 border border-[#C5B9A7] dark:border-[#2F3A31] text-xs"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={savingTicket}
                className="px-5 h-10 bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D] text-xs font-medium disabled:opacity-60"
              >
                {savingTicket ? 'در حال ثبت...' : 'ثبت پاسخ'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={confirmCancelOpen}
        title={formStatus === 'cancelled' ? 'تایید لغو سفارش' : 'تایید ثبت مرجوعی سفارش'}
        description={`آیا مطمئن هستید که می‌خواهید وضعیت سفارش ${activeOrder?.orderNumber ?? ''} را به «${
          ADMIN_ORDER_STATUS_LABELS[formStatus]?.label ?? formStatus
        }» تغییر دهید؟ در صورت کسر قبلی، موجودی اقلام به صورت اتمیک به انبار بازگردانده می‌شود.`}
        confirmLabel="تایید و اعمال"
        danger
        loading={savingOrder}
        onConfirm={() => void executeOrderUpdate()}
        onCancel={() => setConfirmCancelOpen(false)}
      />

      <ShippingLabelModal order={printOrder} onClose={() => setPrintOrder(null)} />
    </div>
  );
}
