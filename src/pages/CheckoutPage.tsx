import { useEffect, useRef, useState } from 'react';
import {
  Check,
  CreditCard,
  MapPin,
  ShieldCheck,
  Store,
  Tag,
  Truck,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage.tsx';
import { authFetch } from '../lib/firebase.ts';
import { formatPrice } from '../lib/format.ts';
import { usePublicSettings } from '../lib/publicSettings.ts';
import { usePageSeo } from '../lib/seo.ts';
import { useStore } from '../store/useStore.ts';
import type { AddressDTO, OrderDTO } from '../types/store.ts';

export function CheckoutPage() {
  usePageSeo({
    title: 'تسویه حساب | SAND MINIMALS',
    description: 'تکمیل سفارش و انتخاب روش ارسال.',
    canonicalPath: '/checkout',
    noIndex: true,
  });

  const cart = useStore((s) => s.cart);
  const clearCart = useStore((s) => s.clearCart);
  const syncCartWithServer = useStore((s) => s.syncCartWithServer);
  const navigate = useStore((s) => s.navigate);
  const userProfile = useStore((s) => s.userProfile);
  const setAuthModalOpen = useStore((s) => s.setAuthModalOpen);
  const showToast = useStore((s) => s.showToast);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [addresses, setAddresses] = useState<AddressDTO[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | 'new'>('new');

  // Customer info
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');

  // Inline new address
  const [addrTitle, setAddrTitle] = useState('منزل');
  const [province, setProvince] = useState('تهران');
  const [city, setCity] = useState('تهران');
  const [addressLine, setAddressLine] = useState('');
  const [postalCode, setPostalCode] = useState('');

  // Step 2: Shipping & Coupon
  const [shippingMethod, setShippingMethod] = useState<
    'tehran_courier' | 'post_express' | 'store_pickup'
  >('tehran_courier');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    forSubtotal: number;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');

  const { contact, shipping: shippingCfg } = usePublicSettings();

  // Step 3: Payment
  const [paymentMethod, setPaymentMethod] = useState<'zarinpal' | 'cod' | 'in_store'>('zarinpal');
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const activeShippingRate =
    shippingMethod === 'tehran_courier'
      ? shippingCfg.tehranCourierRate
      : shippingMethod === 'post_express'
        ? shippingCfg.postExpressRate
        : 0;
  const shippingCost =
    shippingMethod === 'store_pickup' || subtotal - discountAmount >= shippingCfg.freeShippingThreshold
      ? 0
      : activeShippingRate;
  const totalAmount = Math.max(0, subtotal - discountAmount + shippingCost);

  useEffect(() => {
    void syncCartWithServer();
    // Validate live stock/price once when entering checkout
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (shippingMethod === 'tehran_courier' && !shippingCfg.tehranCourierEnabled) {
      if (shippingCfg.postExpressEnabled) setShippingMethod('post_express');
      else if (shippingCfg.storePickupEnabled) setShippingMethod('store_pickup');
    } else if (shippingMethod === 'post_express' && !shippingCfg.postExpressEnabled) {
      if (shippingCfg.tehranCourierEnabled) setShippingMethod('tehran_courier');
      else if (shippingCfg.storePickupEnabled) setShippingMethod('store_pickup');
    } else if (shippingMethod === 'store_pickup' && !shippingCfg.storePickupEnabled) {
      if (shippingCfg.tehranCourierEnabled) setShippingMethod('tehran_courier');
      else if (shippingCfg.postExpressEnabled) setShippingMethod('post_express');
    }
  }, [shippingMethod, shippingCfg]);

  useEffect(() => {
    if (appliedCoupon && appliedCoupon.forSubtotal !== subtotal) {
      setAppliedCoupon(null);
      setCouponError('به دلیل تغییر مبلغ سبد خرید، لطفاً کد تخفیف را مجدداً اعمال کنید.');
    }
  }, [subtotal, appliedCoupon]);

  useEffect(() => {
    if (userProfile) {
      setCustomerName((prev) => prev || userProfile.fullName || '');
      setCustomerPhone((prev) => prev || userProfile.phone || '');
      authFetch('/api/addresses')
        .then((r) => (r.ok ? r.json() : { addresses: [] }))
        .then((data: { addresses?: AddressDTO[] }) => {
          const list = data.addresses ?? [];
          setAddresses(list);
          if (list.length > 0) {
            const def = list.find((a) => a.isDefault) ?? list[0];
            setSelectedAddressId(def.id);
          }
        })
        .catch(() => {});
    }
  }, [userProfile]);

  useEffect(() => {
    if (shippingMethod === 'store_pickup') {
      setPaymentMethod('in_store');
    } else if (paymentMethod === 'in_store') {
      setPaymentMethod('zarinpal');
    }
  }, [shippingMethod, paymentMethod]);

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-5 py-24 text-center space-y-4">
        <h1 className="text-xl font-semibold text-[#1A1A1A]">سبد خرید شما خالی است</h1>
        <p className="text-sm text-[#5A5550]">
          برای ثبت سفارش ابتدا محصول مورد نظر خود را به سبد خرید اضافه کنید.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop', category: 'all' })}
          className="px-6 py-3 bg-[#1A1A1A] text-white text-sm"
        >
          مشاهده فروشگاه
        </button>
      </div>
    );
  }

  const handleApplyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return;
    setCouponLoading(true);
    setCouponError('');
    try {
      const payload = JSON.stringify({
        code,
        subtotal,
        items: cart.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      });
      const res = userProfile
        ? await authFetch('/api/coupons/validate', { method: 'POST', body: payload })
        : await fetch('/api/coupons/validate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload,
          });
      const data = (await res.json()) as {
        valid: boolean;
        code?: string;
        discountAmount?: number;
        message: string;
      };
      if (!data.valid || !data.code || typeof data.discountAmount !== 'number') {
        setAppliedCoupon(null);
        setCouponError(data.message);
      } else {
        setAppliedCoupon({
          code: data.code,
          discountAmount: data.discountAmount,
          forSubtotal: subtotal,
        });
        showToast(data.message, 'success');
      }
    } catch {
      setCouponError('خطا در بررسی کد تخفیف.');
    } finally {
      setCouponLoading(false);
    }
  };

  const validateContactAndAddress = (requireAddress: boolean): boolean => {
    if (!userProfile) {
      setAuthModalOpen(true);
      return false;
    }
    if (customerName.trim().length < 2) {
      showToast('لطفاً نام و نام خانوادگی خود را وارد کنید.', 'info');
      return false;
    }
    if (!/^09\d{9}$/.test(customerPhone.trim())) {
      showToast('شماره موبایل معتبر وارد کنید (مثلاً 09123456789).', 'info');
      return false;
    }
    if (requireAddress && shippingMethod !== 'store_pickup') {
      if (selectedAddressId === 'new') {
        if (addressLine.trim().length < 8 || !/^\d{10}$/.test(postalCode.trim())) {
          showToast('نشانی دقیق و کد پستی ۱۰ رقمی را وارد کنید یا روش تحویل حضوری را برگزینید.', 'info');
          return false;
        }
      } else if (!addresses.some((a) => a.id === selectedAddressId)) {
        showToast('آدرس انتخاب‌شده معتبر نیست؛ لطفاً آدرس ارسال را بررسی کنید.', 'info');
        return false;
      }
    }
    return true;
  };

  const handleContinueStep1 = () => {
    if (!validateContactAndAddress(true)) return;
    setStep(2);
  };

  const handleContinueStep2 = () => {
    if (!validateContactAndAddress(shippingMethod !== 'store_pickup')) {
      setStep(1);
      return;
    }
    setStep(3);
  };

  const handleSubmitOrder = async () => {
    if (submitLockRef.current) return;
    if (!validateContactAndAddress(shippingMethod !== 'store_pickup')) {
      setStep(1);
      return;
    }
    submitLockRef.current = true;
    setSubmitting(true);
    try {
      let shippingAddressPayload = null;
      let shouldSaveNewAddress = false;
      if (shippingMethod !== 'store_pickup') {
        if (selectedAddressId !== 'new') {
          const found = addresses.find((a) => a.id === selectedAddressId);
          if (!found) {
            showToast('آدرس انتخاب‌شده یافت نشد؛ لطفاً آدرس را دوباره انتخاب کنید.', 'info');
            setStep(1);
            submitLockRef.current = false;
            setSubmitting(false);
            return;
          }
          shippingAddressPayload = {
            title: found.title,
            recipientName: found.recipientName,
            phone: found.phone,
            province: found.province,
            city: found.city,
            addressLine: found.addressLine,
            postalCode: found.postalCode,
          };
        } else {
          shippingAddressPayload = {
            title: addrTitle.trim() || 'منزل',
            recipientName: customerName.trim(),
            phone: customerPhone.trim(),
            province: province.trim(),
            city: city.trim(),
            addressLine: addressLine.trim(),
            postalCode: postalCode.trim(),
          };
          shouldSaveNewAddress = true;
        }
      }

      const res = await authFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: cart.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          shippingMethod,
          shippingAddress: shippingAddressPayload,
          paymentMethod,
          couponCode: appliedCoupon?.code || null,
          notes: notes.trim() || null,
        }),
      });
      const data = (await res.json()) as { order?: OrderDTO; error?: string };
      if (!res.ok || !data.order) {
        if (res.status === 409) {
          void syncCartWithServer();
        }
        throw new Error(data.error || 'خطا در ثبت سفارش');
      }

      if (shouldSaveNewAddress && shippingAddressPayload) {
        authFetch('/api/addresses', {
          method: 'POST',
          body: JSON.stringify({ ...shippingAddressPayload, isDefault: addresses.length === 0 }),
        }).catch(() => {});
      }

      clearCart();
      if (paymentMethod === 'zarinpal') {
        navigate({ page: 'payment', orderNumber: data.order.orderNumber });
      } else {
        navigate({ page: 'order-success', orderNumber: data.order.orderNumber });
      }
    } catch (err) {
      const msg =
        err instanceof TypeError
          ? 'ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کنید.'
          : err instanceof Error
            ? err.message
            : 'ثبت سفارش با خطا مواجه شد.';
      showToast(msg, 'error');
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-10 sm:py-14">
      {/* Header & Progress Steps */}
      <div className="pb-8 border-b border-[#EFECE6] space-y-6">
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#1A1A1A]">تکمیل و ثبت سفارش</h1>
        <div className="flex items-center gap-4 sm:gap-8 text-xs sm:text-sm overflow-x-auto no-scrollbar">
          {[
            { num: 1, label: 'اطلاعات و آدرس' },
            { num: 2, label: 'روش ارسال و کد تخفیف' },
            { num: 3, label: 'پرداخت و نهایی‌سازی' },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => {
                if (s.num < step) setStep(s.num as 1 | 2 | 3);
              }}
              className={`flex items-center gap-2 whitespace-nowrap shrink-0 ${
                step === s.num
                  ? 'text-[#1A1A1A] font-semibold'
                  : step > s.num
                    ? 'text-[#4F5D4E]'
                    : 'text-[#968E84]'
              }`}
            >
              <span
                className={`w-6 h-6 flex items-center justify-center text-xs tabular-nums border ${
                  step === s.num
                    ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                    : step > s.num
                      ? 'bg-[#4F5D4E] text-white border-[#4F5D4E]'
                      : 'border-[#DED8CE]'
                }`}
              >
                {step > s.num ? <Check className="w-3.5 h-3.5" /> : s.num.toLocaleString('fa-IR')}
              </span>
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left / Main form area */}
        <div className="lg:col-span-7 space-y-6">
          {!userProfile && (
            <div className="bg-[#F7F5F2] border border-[#E4DFD7] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-[#1A1A1A]">
                  برای ادامه تسویه حساب وارد شوید
                </div>
                <p className="text-xs text-[#5A5550]">
                  سفارش شما به حساب کاربری‌تان متصل می‌شود تا امکان رهگیری و تعویض سایز داشته باشید.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-5 py-2.5 bg-[#1A1A1A] text-white text-xs font-medium whitespace-nowrap shrink-0"
              >
                ورود با حساب کاربری
              </button>
            </div>
          )}

          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#1A1A1A]">نام و نام خانوادگی</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="مثلاً: آرش مرادی"
                    className="w-full h-11 px-3 border border-[#DED8CE] text-sm bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#1A1A1A]">شماره موبایل</label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="09123456789"
                    className="w-full h-11 px-3 border border-[#DED8CE] text-sm text-right tabular-nums bg-white"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-[#EFECE6]">
                <h2 className="text-sm font-semibold text-[#1A1A1A] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#8C7A6B]" />
                  <span>انتخاب یا ثبت آدرس ارسال</span>
                </h2>

                {addresses.length > 0 && (
                  <div className="space-y-2.5">
                    {addresses.map((addr) => (
                      <label
                        key={addr.id}
                        className={`flex items-start gap-3 p-4 border cursor-pointer transition-colors ${
                          selectedAddressId === addr.id
                            ? 'border-[#1A1A1A] bg-[#FAF9F7]'
                            : 'border-[#E4DFD7] hover:border-[#8C7A6B]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="address"
                          checked={selectedAddressId === addr.id}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="mt-1 accent-[#1A1A1A]"
                        />
                        <div className="text-xs space-y-1 leading-6">
                          <div className="font-semibold text-[#1A1A1A]">
                            {addr.title} — {addr.recipientName}
                          </div>
                          <div className="text-[#5A5550]">
                            {addr.province}، {addr.city}، {addr.addressLine}
                          </div>
                          <div className="text-[#78716A] tabular-nums">
                            کد پستی: {addr.postalCode} · تماس: {addr.phone}
                          </div>
                        </div>
                      </label>
                    ))}
                    <label
                      className={`flex items-center gap-3 p-3.5 border cursor-pointer text-xs ${
                        selectedAddressId === 'new'
                          ? 'border-[#1A1A1A] bg-[#FAF9F7]'
                          : 'border-[#E4DFD7]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="address"
                        checked={selectedAddressId === 'new'}
                        onChange={() => setSelectedAddressId('new')}
                        className="accent-[#1A1A1A]"
                      />
                      <span>ثبت آدرس جدید</span>
                    </label>
                  </div>
                )}

                {selectedAddressId === 'new' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="space-y-1.5">
                      <label className="text-xs text-[#5A5550]">عنوان آدرس</label>
                      <input
                        type="text"
                        value={addrTitle}
                        onChange={(e) => setAddrTitle(e.target.value)}
                        placeholder="منزل / محل کار"
                        className="w-full h-11 px-3 border border-[#DED8CE] text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs text-[#5A5550]">کد پستی ۱۰ رقمی</label>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={10}
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="1234567890"
                        className="w-full h-11 px-3 border border-[#DED8CE] text-sm text-right tabular-nums"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs text-[#5A5550]">استان</label>
                      <input
                        type="text"
                        value={province}
                        onChange={(e) => setProvince(e.target.value)}
                        className="w-full h-11 px-3 border border-[#DED8CE] text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs text-[#5A5550]">شهر</label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full h-11 px-3 border border-[#DED8CE] text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="text-xs text-[#5A5550]">نشانی دقیق پستی</label>
                      <textarea
                        rows={2}
                        value={addressLine}
                        onChange={(e) => setAddressLine(e.target.value)}
                        placeholder="خیابان، کوچه، پلاک، واحد"
                        className="w-full p-3 border border-[#DED8CE] text-sm resize-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleContinueStep1}
                className="w-full sm:w-auto px-10 py-3.5 bg-[#1A1A1A] text-white text-sm font-medium hover:bg-[#333333] transition-colors"
              >
                ادامه و انتخاب روش ارسال
              </button>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">روش ارسال را انتخاب کنید</h2>
                {[
                  {
                    id: 'tehran_courier' as const,
                    enabled: shippingCfg.tehranCourierEnabled,
                    title: 'پیک فوری تهران',
                    desc: 'ارسال سریع همان‌روز یا روز کاری بعد در محدوده تهران',
                    price: shippingCfg.tehranCourierRate,
                    icon: Truck,
                  },
                  {
                    id: 'post_express' as const,
                    enabled: shippingCfg.postExpressEnabled,
                    title: 'پست پیشتاز / تیپاکس شهرستان',
                    desc: 'تحویل ۲ تا ۴ روز کاری با کد رهگیری پستی معتبر',
                    price: shippingCfg.postExpressRate,
                    icon: Truck,
                  },
                  {
                    id: 'store_pickup' as const,
                    enabled: shippingCfg.storePickupEnabled,
                    title: 'تحویل حضوری در فروشگاه تهران',
                    desc: `${contact.address} — بدون هزینه ارسال`,
                    price: 0,
                    icon: Store,
                  },
                ]
                  .filter((opt) => opt.enabled)
                  .map((opt) => {
                    const Icon = opt.icon;
                    const isFree =
                      opt.price === 0 || subtotal - discountAmount >= shippingCfg.freeShippingThreshold;
                    return (
                      <label
                        key={opt.id}
                        className={`flex items-start justify-between gap-4 p-5 border cursor-pointer transition-colors ${
                          shippingMethod === opt.id
                            ? 'border-[#1A1A1A] bg-[#FAF9F7]'
                            : 'border-[#E4DFD7] hover:border-[#8C7A6B]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="shipping"
                            checked={shippingMethod === opt.id}
                            onChange={() => setShippingMethod(opt.id)}
                            className="mt-1 accent-[#1A1A1A]"
                          />
                          <Icon className="w-4 h-4 mt-0.5 text-[#8C7A6B] shrink-0" />
                          <div className="space-y-1">
                            <div className="text-sm font-medium text-[#1A1A1A]">{opt.title}</div>
                            <div className="text-xs text-[#5A5550]">{opt.desc}</div>
                          </div>
                        </div>
                        <span className="text-xs font-semibold tabular-nums whitespace-nowrap text-[#1A1A1A]">
                          {isFree ? 'رایگان' : formatPrice(opt.price)}
                        </span>
                      </label>
                    );
                  })}
              </div>

              {/* Coupon code */}
              <div className="pt-4 border-t border-[#EFECE6] space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1A1A1A]">
                  <Tag className="w-3.5 h-3.5 text-[#8C7A6B]" />
                  <span>کد تخفیف (کدهای فعال نمونه: SAND10 یا WELCOME)</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value);
                      if (couponError) setCouponError('');
                    }}
                    placeholder="SAND10"
                    className="flex-1 h-11 px-3 border border-[#DED8CE] text-sm uppercase text-left"
                  />
                  <button
                    type="button"
                    disabled={couponLoading}
                    onClick={handleApplyCoupon}
                    className="px-6 h-11 border border-[#1A1A1A] text-xs font-medium text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white transition-colors"
                  >
                    {couponLoading ? '...' : 'اعمال کد'}
                  </button>
                </div>
                {couponError && <p className="text-xs text-[#8B3A3A]">{couponError}</p>}
                {appliedCoupon && (
                  <div className="flex items-center justify-between text-xs bg-[#F7F5F2] px-3 py-2 text-[#1F5132]">
                    <span>
                      کد {appliedCoupon.code} اعمال شد (− {formatPrice(appliedCoupon.discountAmount)})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput('');
                      }}
                      className="underline text-[#5A5550]"
                    >
                      حذف
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[#5A5550]">توضیحات سفارش (اختیاری)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="زمان مناسب تحویل یا یادداشت برای فروشگاه..."
                  className="w-full p-3 border border-[#DED8CE] text-sm resize-none"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-6 py-3.5 border border-[#DED8CE] text-sm text-[#4A4A4A] hover:border-[#1A1A1A]"
                >
                  بازگشت
                </button>
                <button
                  type="button"
                  onClick={handleContinueStep2}
                  className="px-10 py-3.5 bg-[#1A1A1A] text-white text-sm font-medium hover:bg-[#333333]"
                >
                  ادامه و انتخاب روش پرداخت
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-6">
              <h2 className="text-sm font-semibold text-[#1A1A1A]">روش پرداخت را انتخاب کنید</h2>

              <div className="space-y-3">
                <label
                  className={`flex items-start gap-3 p-5 border cursor-pointer ${
                    paymentMethod === 'zarinpal'
                      ? 'border-[#1A1A1A] bg-[#FAF9F7]'
                      : 'border-[#E4DFD7]'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'zarinpal'}
                    onChange={() => setPaymentMethod('zarinpal')}
                    className="mt-1 accent-[#1A1A1A]"
                  />
                  <CreditCard className="w-4 h-4 mt-0.5 text-[#8C7A6B]" />
                  <div className="space-y-1">
                    <div className="text-sm font-medium text-[#1A1A1A]">
                      پرداخت آنلاین (شبیه‌ساز درگاه زرین‌پال)
                    </div>
                    <p className="text-xs text-[#5A5550]">
                      انتقال به صفحه شبیه‌سازی‌شده پرداخت با صدور فوری کد رهگیری تراکنش.
                    </p>
                  </div>
                </label>

                {shippingMethod === 'tehran_courier' && (
                  <label
                    className={`flex items-start gap-3 p-5 border cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'border-[#1A1A1A] bg-[#FAF9F7]'
                        : 'border-[#E4DFD7]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="mt-1 accent-[#1A1A1A]"
                    />
                    <Truck className="w-4 h-4 mt-0.5 text-[#8C7A6B]" />
                    <div className="space-y-1">
                      <div className="text-sm font-medium text-[#1A1A1A]">
                        پرداخت در محل (ویژه پیک تهران)
                      </div>
                      <p className="text-xs text-[#5A5550]">
                        تسویه سفارش هنگام تحویل توسط پیک با کارتخوان سیار.
                      </p>
                    </div>
                  </label>
                )}

                {shippingMethod === 'store_pickup' && (
                  <label
                    className={`flex items-start gap-3 p-5 border cursor-pointer ${
                      paymentMethod === 'in_store'
                        ? 'border-[#1A1A1A] bg-[#FAF9F7]'
                        : 'border-[#E4DFD7]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'in_store'}
                      onChange={() => setPaymentMethod('in_store')}
                      className="mt-1 accent-[#1A1A1A]"
                    />
                    <Store className="w-4 h-4 mt-0.5 text-[#8C7A6B]" />
                    <div className="space-y-1">
                      <div className="text-sm font-medium text-[#1A1A1A]">
                        رزرو و پرداخت در فروشگاه حضوری
                      </div>
                      <p className="text-xs text-[#5A5550]">
                        اقلام به مدت ۴۸ ساعت در فروشگاه تهران برای شما رزرو می‌مانند.
                      </p>
                    </div>
                  </label>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs text-[#78716A] pt-2">
                <ShieldCheck className="w-4 h-4 text-[#8C7A6B]" />
                <span>مبلغ نهایی و تخفیف‌ها به‌صورت امن در سرور محاسبه و تایید می‌شوند.</span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-6 py-3.5 border border-[#DED8CE] text-sm text-[#4A4A4A] hover:border-[#1A1A1A]"
                >
                  بازگشت
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitOrder}
                  className="flex-1 sm:flex-none px-10 py-3.5 bg-[#1A1A1A] text-white text-sm font-medium hover:bg-[#333333] disabled:opacity-60"
                >
                  {submitting
                    ? 'در حال ثبت سفارش...'
                    : paymentMethod === 'zarinpal'
                      ? 'ورود به درگاه پرداخت'
                      : 'ثبت نهایی سفارش'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right / Order Summary */}
        <aside className="lg:col-span-5 bg-[#F7F5F2] p-6 sm:p-8 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-sm font-semibold text-[#1A1A1A] pb-3 border-b border-[#E4DFD7]">
            خلاصه سفارش
          </h2>

          <ul className="space-y-4 max-h-72 overflow-y-auto pl-1">
            {cart.map((item) => (
              <li key={item.variantId} className="flex items-center gap-3 text-xs">
                <div className="w-14 h-18 bg-white shrink-0 overflow-hidden">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.titleFa}
                    variant="thumb"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="font-medium text-[#1A1A1A] truncate">{item.titleFa}</div>
                  <div className="text-[#78716A]">
                    {item.colorName} · {item.size} · ×{item.quantity.toLocaleString('fa-IR')}
                  </div>
                </div>
                <div className="font-medium text-[#1A1A1A] tabular-nums whitespace-nowrap">
                  {formatPrice(item.unitPrice * item.quantity)}
                </div>
              </li>
            ))}
          </ul>

          <div className="pt-4 border-t border-[#E4DFD7] space-y-2.5 text-xs tabular-nums">
            <div className="flex justify-between text-[#5A5550]">
              <span>جمع کل کالاها</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#1F5132]">
                <span>تخفیف ({appliedCoupon?.code})</span>
                <span>− {formatPrice(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5A5550]">
              <span>هزینه ارسال</span>
              <span>{shippingCost === 0 ? 'رایگان' : formatPrice(shippingCost)}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#D8D1C7] text-base font-semibold text-[#1A1A1A]">
              <span>مبلغ قابل پرداخت</span>
              <span>{formatPrice(totalAmount)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
