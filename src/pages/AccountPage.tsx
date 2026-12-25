import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Heart,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Pencil,
  Printer,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import { InvoiceModal } from '../components/InvoiceModal.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { authFetch, logOut } from '../lib/firebase.ts';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  SHIPPING_METHOD_LABELS,
  TICKET_STATUS_LABELS,
  TICKET_TYPE_LABELS,
  formatAddressFull,
  formatDateFa,
  formatPrice,
} from '../lib/format.ts';
import { usePageSeo } from '../lib/seo.ts';
import { useStore } from '../store/useStore.ts';
import type { AddressDTO, OrderDTO, ProductDTO, SupportTicketDTO } from '../types/store.ts';

type AccountTab = 'profile' | 'addresses' | 'orders' | 'wishlist' | 'tickets';

export function AccountPage() {
  usePageSeo({
    title: 'حساب کاربری مشتریان | SAND MINIMALS',
    description: 'مدیریت سفارش‌ها، آدرس‌ها و درخواست‌های تعویض سایز.',
    canonicalPath: '/account',
    noIndex: true,
  });

  const route = useStore((s) => s.route);
  const navigate = useStore((s) => s.navigate);
  const userProfile = useStore((s) => s.userProfile);
  const authLoading = useStore((s) => s.authLoading);
  const wishlistIds = useStore((s) => s.wishlistIds);
  const setUserProfile = useStore((s) => s.setUserProfile);
  const setWishlistIds = useStore((s) => s.setWishlistIds);
  const setAuthModalOpen = useStore((s) => s.setAuthModalOpen);
  const showToast = useStore((s) => s.showToast);

  const initialTab = route.page === 'account' && route.tab ? route.tab : 'orders';
  const [tab, setTab] = useState<AccountTab>(initialTab);

  // Profile form
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Data lists
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [addresses, setAddresses] = useState<AddressDTO[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<ProductDTO[]>([]);
  const [tickets, setTickets] = useState<SupportTicketDTO[]>([]);
  const [loadingTab, setLoadingTab] = useState(false);
  const [tabError, setTabError] = useState<string | null>(null);

  // Invoice modal
  const [invoiceOrder, setInvoiceOrder] = useState<OrderDTO | null>(null);

  // Address form
  const addressFormRef = useRef<HTMLFormElement>(null);
  const [editingAddrId, setEditingAddrId] = useState<number | null>(null);
  const [confirmDeleteAddrId, setConfirmDeleteAddrId] = useState<number | null>(null);
  const [savingAddress, setSavingAddress] = useState(false);
  const addressLockRef = useRef(false);
  const [addrForm, setAddrForm] = useState({
    title: '',
    recipientName: '',
    phone: '',
    province: 'تهران',
    city: 'تهران',
    addressLine: '',
    postalCode: '',
    isDefault: false,
  });

  // Ticket form
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const ticketLockRef = useRef(false);
  const [ticketForm, setTicketForm] = useState({
    orderNumber: '',
    ticketType: 'size_exchange' as 'size_exchange' | 'return' | 'support',
    requestedSize: 'L',
    subject: '',
    message: '',
  });

  useEffect(() => {
    if (route.page === 'account' && route.tab) setTab(route.tab);
  }, [route]);

  useEffect(() => {
    if (userProfile) {
      setFullName(userProfile.fullName ?? '');
      setPhone(userProfile.phone ?? '');
      setBirthDate(userProfile.birthDate ?? '');
    }
  }, [userProfile]);

  const loadTabData = useCallback(
    async (signal?: AbortSignal) => {
      if (!userProfile || tab === 'profile') return;
      setLoadingTab(true);
      setTabError(null);
      try {
        if (tab === 'orders') {
          const res = await authFetch('/api/orders', { signal });
          if (!res.ok) throw new Error('دریافت لیست سفارش‌ها ناموفق بود.');
          const data = (await res.json()) as { orders?: OrderDTO[] };
          if (!signal?.aborted) setOrders(data.orders ?? []);
        } else if (tab === 'addresses') {
          const res = await authFetch('/api/addresses', { signal });
          if (!res.ok) throw new Error('دریافت آدرس‌ها ناموفق بود.');
          const data = (await res.json()) as { addresses?: AddressDTO[] };
          if (!signal?.aborted) setAddresses(data.addresses ?? []);
        } else if (tab === 'wishlist') {
          const res = await authFetch('/api/wishlist', { signal });
          if (!res.ok) throw new Error('دریافت لیست علاقه‌مندی‌ها ناموفق بود.');
          const data = (await res.json()) as { products?: ProductDTO[] };
          if (!signal?.aborted) setWishlistProducts(data.products ?? []);
        } else if (tab === 'tickets') {
          const res = await authFetch('/api/tickets', { signal });
          if (!res.ok) throw new Error('دریافت درخواست‌های پشتیبانی ناموفق بود.');
          const data = (await res.json()) as { tickets?: SupportTicketDTO[] };
          if (!signal?.aborted) setTickets(data.tickets ?? []);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        console.error('Account load error:', err);
        if (!signal?.aborted) {
          setTabError(err instanceof Error ? err.message : 'خطا در بارگذاری اطلاعات.');
        }
      } finally {
        if (!signal?.aborted) setLoadingTab(false);
      }
    },
    [tab, userProfile],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadTabData(controller.signal);
    return () => controller.abort();
  }, [loadTabData]);

  if (authLoading) {
    return (
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16 text-center text-sm text-[#69675E]">
        در حال بررسی وضعیت حساب کاربری...
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="max-w-xl mx-auto px-5 py-24 text-center space-y-5">
        <User className="w-10 h-10 mx-auto stroke-[1.2] text-[#765836]" />
        <div className="space-y-2">
          <h1 className="text-xl font-semibold text-[#1C211D]">حساب کاربری مشتریان</h1>
          <p className="text-sm text-[#4E5249] leading-7">
            برای مشاهده تاریخچه سفارش‌ها، پیگیری مرسوله‌ها، مدیریت آدرس‌ها و درخواست تعویض سایز وارد حساب کاربری خود شوید.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-8 py-3.5 bg-[#1C211D] text-white text-sm font-medium hover:bg-[#2D4739]"
        >
          ورود / عضویت
        </button>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPhone = phone.trim();
    if (trimmedPhone && !/^09\d{9}$/.test(trimmedPhone)) {
      showToast('شماره موبایل باید با 09 شروع شده و ۱۱ رقم باشد.', 'info');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await authFetch('/api/me', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: fullName.trim() || null,
          phone: phone.trim() || null,
          birthDate: birthDate.trim() || null,
        }),
      });
      const data = (await res.json()) as { user?: typeof userProfile; error?: string };
      if (!res.ok || !data.user) throw new Error(data.error || 'خطا در ذخیره پروفایل');
      setUserProfile(data.user);
      showToast('اطلاعات پروفایل با موفقیت ذخیره شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره اطلاعات', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^09\d{9}$/.test(addrForm.phone.trim())) {
      showToast('شماره موبایل گیرنده باید با 09 شروع شده و ۱۱ رقم باشد.', 'info');
      return;
    }
    if (!/^\d{10}$/.test(addrForm.postalCode.trim())) {
      showToast('کد پستی باید دقیقاً ۱۰ رقم باشد.', 'info');
      return;
    }
    if (addrForm.addressLine.trim().length < 8) {
      showToast('لطفاً نشانی دقیق پستی (حداقل ۸ کاراکتر) را وارد کنید.', 'info');
      return;
    }
    if (addressLockRef.current) return;
    addressLockRef.current = true;
    setSavingAddress(true);
    try {
      const url = editingAddrId ? `/api/addresses/${editingAddrId}` : '/api/addresses';
      const method = editingAddrId ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        body: JSON.stringify(addrForm),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'خطا در ذخیره آدرس');
      showToast(editingAddrId ? 'آدرس ویرایش شد.' : 'آدرس جدید ثبت شد.', 'success');
      setEditingAddrId(null);
      setAddrForm({
        title: '',
        recipientName: '',
        phone: '',
        province: 'تهران',
        city: 'تهران',
        addressLine: '',
        postalCode: '',
        isDefault: false,
      });
      void loadTabData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ثبت آدرس', 'error');
    } finally {
      addressLockRef.current = false;
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (id: number) => {
    try {
      const res = await authFetch(`/api/addresses/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('حذف آدرس انجام نشد.');
      setConfirmDeleteAddrId(null);
      if (editingAddrId === id) {
        setEditingAddrId(null);
      }
      showToast('آدرس حذف شد.', 'info');
      void loadTabData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ticketLockRef.current) return;
    ticketLockRef.current = true;
    setSubmittingTicket(true);
    try {
      const res = await authFetch('/api/tickets', {
        method: 'POST',
        body: JSON.stringify({
          orderNumber: ticketForm.orderNumber.trim() || null,
          ticketType: ticketForm.ticketType,
          requestedSize: ticketForm.ticketType === 'size_exchange' ? ticketForm.requestedSize : null,
          subject: ticketForm.subject.trim(),
          message: ticketForm.message.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'ثبت درخواست انجام نشد.');
      showToast('درخواست شما با موفقیت ثبت شد.', 'success');
      setTicketForm({
        orderNumber: '',
        ticketType: 'size_exchange',
        requestedSize: 'L',
        subject: '',
        message: '',
      });
      loadTabData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ثبت تیکت', 'error');
    } finally {
      ticketLockRef.current = false;
      setSubmittingTicket(false);
    }
  };

  const handleLogout = async () => {
    await logOut();
    setUserProfile(null);
    setWishlistIds([]);
    showToast('از حساب کاربری خود خارج شدید.', 'info');
    navigate({ page: 'home' });
  };

  const TABS: { id: AccountTab; label: string; icon: typeof User }[] = [
    { id: 'orders', label: 'تاریخچه سفارش‌ها', icon: Package },
    { id: 'profile', label: 'پروفایل کاربری', icon: User },
    { id: 'addresses', label: 'آدرس‌ها', icon: MapPin },
    { id: 'wishlist', label: 'علاقه‌مندی‌ها', icon: Heart },
    { id: 'tickets', label: 'پشتیبانی و تعویض سایز', icon: MessageSquare },
  ];

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-10 sm:py-14">
      <div className="pb-8 border-b border-[#E3DBCC] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-[#765836]">پنل مشتریان</div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1C211D]">
            {userProfile.fullName || 'خوش آمدید'}
          </h1>
          <p className="text-xs text-[#69675E] tabular-nums" dir="ltr">
            {userProfile.email || userProfile.phone || ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          {userProfile.role && userProfile.role !== 'customer' && (
            <button
              type="button"
              onClick={() => navigate({ page: 'admin', section: 'overview' })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#1C211D] text-xs font-medium text-[#1C211D] hover:bg-[#1C211D] hover:text-white transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>ورود به پنل مدیریت</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 text-xs text-[#7F2D28] hover:opacity-75"
          >
            <LogOut className="w-4 h-4" />
            <span>خروج از حساب</span>
          </button>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Sidebar nav */}
        <aside className="lg:col-span-3">
          <nav className="flex lg:flex-col gap-1 overflow-x-auto no-scrollbar pb-2 lg:pb-0">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id);
                    navigate({ page: 'account', tab: t.id });
                  }}
                  className={`flex items-center gap-2.5 px-4 py-3 text-sm whitespace-nowrap transition-colors text-right ${
                    active
                      ? 'bg-[#1C211D] text-white font-medium'
                      : 'text-[#454A42] hover:bg-[#ECE6DB]'
                  }`}
                >
                  <Icon className="w-4 h-4 stroke-[1.5] shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active panel */}
        <div className="lg:col-span-9 min-w-0">
          {loadingTab && tab !== 'profile' ? (
            <div className="py-16 text-center text-sm text-[#69675E]">در حال بارگذاری...</div>
          ) : tabError && tab !== 'profile' ? (
            <div className="bg-[#FAF6F5] border border-[#E6D5D2] p-10 text-center space-y-4">
              <p className="text-sm text-[#7F2D28]">{tabError}</p>
              <button
                type="button"
                onClick={() => void loadTabData()}
                className="px-6 py-2.5 bg-[#1C211D] text-white text-xs"
              >
                تلاش مجدد
              </button>
            </div>
          ) : null}

          {/* ORDERS */}
          {!loadingTab && !tabError && tab === 'orders' && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="bg-[#ECE6DB] p-12 text-center space-y-4">
                  <p className="text-sm font-medium text-[#1C211D]">هنوز سفارشی ثبت نکرده‌اید.</p>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'shop', category: 'all' })}
                    className="px-6 py-2.5 bg-[#1C211D] text-white text-xs"
                  >
                    مشاهده فروشگاه
                  </button>
                </div>
              ) : (
                orders.map((order) => {
                  const statusMeta = ORDER_STATUS_LABELS[order.status] ?? {
                    label: order.status,
                    className: 'text-[#4E5249]',
                  };
                  return (
                    <article key={order.id} className="border border-[#D7CEC0] p-4 sm:p-6 space-y-4 transition-colors duration-150 active:bg-[#F6F3ED]">
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E3DBCC] text-xs">
                        <div className="flex flex-wrap items-center gap-3 tabular-nums">
                          <span className="font-semibold text-[#1C211D]" dir="ltr">
                            {order.orderNumber}
                          </span>
                          <span className="text-[#B9AC98]" aria-hidden="true">·</span>
                          <span className="text-[#4E5249]">{formatDateFa(order.createdAt)}</span>
                          <span className="text-[#B9AC98]" aria-hidden="true">·</span>
                          <span className={`font-medium ${statusMeta.className}`}>
                            {statusMeta.label}
                          </span>
                        </div>
                        <span className="font-semibold text-sm text-[#1C211D] tabular-nums">
                          {formatPrice(order.totalAmount)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#4E5249]">
                        <div>ارسال: {SHIPPING_METHOD_LABELS[order.shippingMethod]}</div>
                        <div>پرداخت: {PAYMENT_METHOD_LABELS[order.paymentMethod]}</div>
                        {order.trackingCode && (
                          <div className="tabular-nums">
                            کد رهگیری پستی: <strong dir="ltr">{order.trackingCode}</strong>
                          </div>
                        )}
                        {order.shippingAddress && (
                          <div className="sm:col-span-2 leading-6">
                            نشانی: {formatAddressFull(order.shippingAddress)}
                          </div>
                        )}
                        {order.notes && (
                          <div className="sm:col-span-2 bg-[#F6F3ED] border border-[#E3DBCC] p-3 text-[#454A42] whitespace-pre-line leading-6">
                            {order.notes}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        {order.items.map((item) => (
                          <span
                            key={item.id}
                            className="text-xs bg-[#ECE6DB] px-3 py-1.5 text-[#1C211D]"
                          >
                            {item.productTitle} ({item.colorName}، {item.size}) ×{item.quantity}
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#ECE6DB]">
                        <button
                          type="button"
                          onClick={() => setInvoiceOrder(order)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#1C211D] text-xs font-medium text-[#1C211D] hover:bg-[#1C211D] hover:text-white transition-colors"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>دانلود / چاپ فاکتور</span>
                        </button>
                        {order.status === 'pending_payment' && order.paymentMethod === 'zarinpal' && (
                          <button
                            type="button"
                            onClick={() =>
                              navigate({ page: 'payment', orderNumber: order.orderNumber })
                            }
                            className="px-4 py-2 bg-[#244F38] text-white text-xs font-medium"
                          >
                            تکمیل پرداخت آنلاین
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* PROFILE */}
          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="max-w-lg space-y-5">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#1C211D]">
                  {userProfile.email ? 'ایمیل حساب کاربری' : 'شناسه حساب (شماره موبایل)'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  disabled
                  value={userProfile.email || userProfile.phone || '—'}
                  className="w-full h-11 px-3 border border-[#E8E3DA] bg-[#ECE6DB] text-sm text-[#69675E] text-right tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#1C211D]">نام و نام خانوادگی</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 px-3 border border-[#C5B9A7] text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#1C211D]">شماره موبایل</label>
                <input
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09123456789"
                  className="w-full h-11 px-3 border border-[#C5B9A7] text-sm text-right tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#1C211D]">
                  تاریخ تولد (برای دریافت هدیه و تخفیف تولد)
                </label>
                <input
                  type="text"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  placeholder="مثلاً: 1375/05/12"
                  className="w-full h-11 px-3 border border-[#C5B9A7] text-sm tabular-nums"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-8 py-3 bg-[#1C211D] text-white text-sm font-medium hover:bg-[#2D4739] disabled:opacity-60"
              >
                {savingProfile ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
              </button>
            </form>
          )}

          {/* ADDRESSES */}
          {!loadingTab && !tabError && tab === 'addresses' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {addresses.map((addr) => (
                  <div key={addr.id} className="border border-[#D7CEC0] p-4 sm:p-5 space-y-2.5 text-xs transition-colors duration-150 active:bg-[#F6F3ED]">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-[#1C211D]">
                        {addr.title}
                        {addr.isDefault && (
                          <span className="text-[#765836] font-normal text-xs mr-2">· پیش‌فرض</span>
                        )}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAddrId(addr.id);
                            setConfirmDeleteAddrId(null);
                            setAddrForm({
                              title: addr.title,
                              recipientName: addr.recipientName,
                              phone: addr.phone,
                              province: addr.province,
                              city: addr.city,
                              addressLine: addr.addressLine,
                              postalCode: addr.postalCode,
                              isDefault: addr.isDefault,
                            });
                            addressFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          }}
                          aria-label="ویرایش آدرس"
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#4E5249] hover:text-[#1C211D] active:bg-[#ECE6DB] active:scale-90 transition-all duration-150"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteAddrId === addr.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteAddress(addr.id)}
                              className="px-2.5 py-1.5 bg-[#7F2D28] text-white text-[11px] font-medium"
                            >
                              تایید حذف
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAddrId(null)}
                              className="px-2 py-1.5 border border-[#C5B9A7] text-[11px] text-[#4E5249]"
                            >
                              انصراف
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAddrId(addr.id)}
                            aria-label="حذف آدرس"
                            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#4E5249] hover:text-[#7F2D28] active:bg-[#FBF3F2] active:scale-90 transition-all duration-150"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="text-[#454A42]">{addr.recipientName}</div>
                    <div className="text-[#4E5249] leading-6">
                      {addr.province}، {addr.city}، {addr.addressLine}
                    </div>
                    <div className="text-[#69675E] tabular-nums">
                      کد پستی: {addr.postalCode} · موبایل: {addr.phone}
                    </div>
                  </div>
                ))}
              </div>

              <form ref={addressFormRef} onSubmit={handleSaveAddress} className="bg-[#ECE6DB] p-4 sm:p-6 space-y-4">
                <h2 className="text-sm font-semibold text-[#1C211D]">
                  {editingAddrId ? 'ویرایش آدرس' : 'افزودن آدرس جدید'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="عنوان (مثلاً: منزل)"
                    value={addrForm.title}
                    onChange={(e) => setAddrForm({ ...addrForm, title: e.target.value })}
                    className="h-10 px-3 bg-[#FCFBF8] border border-[#C5B9A7] text-sm"
                  />
                  <input
                    required
                    placeholder="نام گیرنده"
                    value={addrForm.recipientName}
                    onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })}
                    className="h-10 px-3 bg-[#FCFBF8] border border-[#C5B9A7] text-sm"
                  />
                  <input
                    required
                    dir="ltr"
                    placeholder="09123456789"
                    value={addrForm.phone}
                    onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                    className="h-10 px-3 bg-[#FCFBF8] border border-[#C5B9A7] text-sm text-right tabular-nums"
                  />
                  <input
                    required
                    dir="ltr"
                    maxLength={10}
                    placeholder="کد پستی ۱۰ رقمی"
                    value={addrForm.postalCode}
                    onChange={(e) =>
                      setAddrForm({ ...addrForm, postalCode: e.target.value.replace(/\D/g, '') })
                    }
                    className="h-10 px-3 bg-[#FCFBF8] border border-[#C5B9A7] text-sm text-right tabular-nums"
                  />
                  <input
                    required
                    placeholder="استان"
                    value={addrForm.province}
                    onChange={(e) => setAddrForm({ ...addrForm, province: e.target.value })}
                    className="h-10 px-3 bg-[#FCFBF8] border border-[#C5B9A7] text-sm"
                  />
                  <input
                    required
                    placeholder="شهر"
                    value={addrForm.city}
                    onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    className="h-10 px-3 bg-[#FCFBF8] border border-[#C5B9A7] text-sm"
                  />
                  <textarea
                    required
                    rows={2}
                    placeholder="نشانی دقیق پستی"
                    value={addrForm.addressLine}
                    onChange={(e) => setAddrForm({ ...addrForm, addressLine: e.target.value })}
                    className="sm:col-span-2 p-3 bg-[#FCFBF8] border border-[#C5B9A7] text-sm resize-none"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-[#454A42]">
                  <input
                    type="checkbox"
                    checked={addrForm.isDefault}
                    onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })}
                    className="accent-[#1C211D]"
                  />
                  <span>ثبت به‌عنوان آدرس پیش‌فرض</span>
                </label>
                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={savingAddress}
                    className="px-6 py-2.5 min-h-[44px] bg-[#1C211D] text-white text-xs font-medium disabled:opacity-60"
                  >
                    {savingAddress ? 'در حال ذخیره...' : editingAddrId ? 'ذخیره ویرایش' : 'ثبت آدرس'}
                  </button>
                  {editingAddrId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAddrId(null);
                        setAddrForm({
                          title: '',
                          recipientName: '',
                          phone: '',
                          province: 'تهران',
                          city: 'تهران',
                          addressLine: '',
                          postalCode: '',
                          isDefault: false,
                        });
                      }}
                      className="px-4 py-2.5 border border-[#C5B9A7] text-xs"
                    >
                      انصراف
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}

          {/* WISHLIST */}
          {!loadingTab && !tabError && tab === 'wishlist' && (
            <div>
              {wishlistProducts.filter((p) => wishlistIds.includes(p.id)).length === 0 ? (
                <div className="bg-[#ECE6DB] p-12 text-center space-y-4">
                  <p className="text-sm font-medium text-[#1C211D]">
                    لیست علاقه‌مندی‌های شما خالی است.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'shop', category: 'all' })}
                    className="px-6 py-2.5 bg-[#1C211D] text-white text-xs"
                  >
                    مرور محصولات
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-x-5 gap-y-10">
                  {wishlistProducts
                    .filter((p) => wishlistIds.includes(p.id))
                    .map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                </div>
              )}
            </div>
          )}

          {/* TICKETS / SIZE EXCHANGE */}
          {!loadingTab && !tabError && tab === 'tickets' && (
            <div className="space-y-8">
              <form onSubmit={handleCreateTicket} className="bg-[#ECE6DB] p-4 sm:p-6 space-y-4">
                <h2 className="text-sm font-semibold text-[#1C211D]">
                  ثبت درخواست تعویض سایز، مرجوعی یا پشتیبانی
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={ticketForm.ticketType}
                    onChange={(e) =>
                      setTicketForm({
                        ...ticketForm,
                        ticketType: e.target.value as 'size_exchange' | 'return' | 'support',
                      })
                    }
                    className="h-10 px-3 bg-[#FCFBF8] border border-[#C5B9A7] text-sm"
                  >
                    <option value="size_exchange">تعویض سایز</option>
                    <option value="return">درخواست مرجوعی</option>
                    <option value="support">پشتیبانی عمومی</option>
                  </select>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="شماره سفارش (اختیاری)"
                    value={ticketForm.orderNumber}
                    onChange={(e) => setTicketForm({ ...ticketForm, orderNumber: e.target.value })}
                    className="h-10 px-3 bg-[#FCFBF8] border border-[#C5B9A7] text-sm text-right"
                  />
                  {ticketForm.ticketType === 'size_exchange' && (
                    <select
                      value={ticketForm.requestedSize}
                      onChange={(e) =>
                        setTicketForm({ ...ticketForm, requestedSize: e.target.value })
                      }
                      className="h-10 px-3 bg-[#FCFBF8] border border-[#C5B9A7] text-sm"
                      dir="ltr"
                    >
                      {['S', 'M', 'L', 'XL', 'XXL'].map((s) => (
                        <option key={s} value={s}>
                          سایز درخواستی: {s}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <input
                  required
                  placeholder="موضوع درخواست"
                  value={ticketForm.subject}
                  onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                  className="w-full h-10 px-3 bg-[#FCFBF8] border border-[#C5B9A7] text-sm"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="توضیحات کامل درخواست خود را بنویسید..."
                  value={ticketForm.message}
                  onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
                  className="w-full p-3 bg-[#FCFBF8] border border-[#C5B9A7] text-sm resize-none"
                />
                <button
                  type="submit"
                  disabled={submittingTicket}
                  className="px-6 py-2.5 min-h-[44px] bg-[#1C211D] text-white text-xs font-medium disabled:opacity-60"
                >
                  {submittingTicket ? 'در حال ارسال...' : 'ارسال درخواست'}
                </button>
              </form>

              <div className="space-y-3">
                {tickets.length === 0 ? (
                  <p className="text-xs text-[#69675E]">هنوز درخواستی ثبت نکرده‌اید.</p>
                ) : (
                  tickets.map((t) => (
                    <div key={t.id} className="border border-[#D7CEC0] p-4 sm:p-5 space-y-2 text-xs transition-colors duration-150 active:bg-[#F6F3ED]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-semibold text-[#1C211D]">
                          {t.subject}
                          <span className="text-[#765836] font-normal mr-2">
                            · {TICKET_TYPE_LABELS[t.ticketType]}
                          </span>
                        </div>
                        <span
                          className={`font-medium ${
                            t.status === 'approved' || t.status === 'resolved'
                              ? 'text-[#244F38]'
                              : t.status === 'rejected'
                                ? 'text-[#7F2D28]'
                                : 'text-[#8F6424]'
                          }`}
                        >
                          {TICKET_STATUS_LABELS[t.status] ?? t.status}
                        </span>
                      </div>
                      <p className="text-[#4E5249] leading-6">{t.message}</p>
                      {t.adminResponse && (
                        <div className="bg-[#ECE6DB] border border-[#D7CEC0] p-3 text-[#1C211D] leading-6">
                          <span className="font-semibold text-[#765836] ml-1.5">پاسخ فروشگاه:</span>
                          {t.adminResponse}
                        </div>
                      )}
                      <div className="text-[#827F74] tabular-nums">
                        {formatDateFa(t.createdAt)}
                        {t.orderNumber ? ` · سفارش ${t.orderNumber}` : ''}
                        {t.requestedSize ? ` · سایز جدید: ${t.requestedSize}` : ''}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {invoiceOrder && <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />}
    </div>
  );
}
