import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  CreditCard,
  FileText,
  Gift,
  MapPin,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
  Store,
  Tag,
  Truck,
  UserCheck,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage.tsx';
import { authFetch } from '../lib/firebase.ts';
import {
  DELIVERY_TIME_SLOT_LABELS,
  DELIVERY_TIME_SLOT_OPTIONS,
  PAYMENT_METHOD_LABELS,
  SHIPPING_METHOD_LABELS,
  formatAddressFull,
  formatPrice,
  isValidIranNationalCode,
  normalizeIranPhone,
  toEnglishDigits,
  type DeliveryTimeSlot,
} from '../lib/format.ts';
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

  // Alternate recipient (optional)
  const [alternateRecipient, setAlternateRecipient] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');

  // Inline new address
  const [addrTitle, setAddrTitle] = useState('منزل');
  const [province, setProvince] = useState('تهران');
  const [city, setCity] = useState('تهران');
  const [addressLine, setAddressLine] = useState('');
  const [plaque, setPlaque] = useState('');
  const [floor, setFloor] = useState('');
  const [unit, setUnit] = useState('');
  const [landmark, setLandmark] = useState('');
  const [postalCode, setPostalCode] = useState('');

  // Official invoice / national code (optional)
  const [needsInvoice, setNeedsInvoice] = useState(false);
  const [nationalCode, setNationalCode] = useState('');

  // Step 2: Shipping, preferences & Coupon
  const [shippingMethod, setShippingMethod] = useState<
    'tehran_courier' | 'post_express' | 'store_pickup'
  >('tehran_courier');
  const [deliveryTimeSlot, setDeliveryTimeSlot] = useState<DeliveryTimeSlot>('afternoon');
  const [callBeforeDelivery, setCallBeforeDelivery] = useState(true);
  const [isGift, setIsGift] = useState(false);
  const [giftMessage, setGiftMessage] = useState('');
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
        <h1 className="text-xl font-semibold text-[#1C211D]">سبد خرید شما خالی است</h1>
        <p className="text-sm text-[#4E5249]">
          برای ثبت سفارش ابتدا محصول مورد نظر خود را به سبد خرید اضافه کنید.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop', category: 'all' })}
          className="px-6 py-3 bg-[#1C211D] text-white text-sm"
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
    const cleanCustomerPhone = normalizeIranPhone(customerPhone);
    if (!/^09\d{9}$/.test(cleanCustomerPhone)) {
      showToast('شماره موبایل معتبر وارد کنید (مثلاً 09123456789).', 'info');
      return false;
    }
    if (alternateRecipient) {
      if (recipientName.trim().length < 2) {
        showToast('لطفاً نام و نام خانوادگی تحویل‌گیرنده را وارد کنید.', 'info');
        return false;
      }
      if (!/^09\d{9}$/.test(normalizeIranPhone(recipientPhone))) {
        showToast('شماره موبایل تحویل‌گیرنده معتبر نیست (مثلاً 09123456789).', 'info');
        return false;
      }
    }
    if (needsInvoice && nationalCode.trim()) {
      if (!isValidIranNationalCode(nationalCode)) {
        showToast('کد ملی ۱۰ رقمی واردشده معتبر نیست.', 'info');
        return false;
      }
    }
    if (requireAddress && shippingMethod !== 'store_pickup') {
      if (selectedAddressId === 'new') {
        const cleanPostal = toEnglishDigits(postalCode).replace(/\D/g, '');
        if (addressLine.trim().length < 8 || !/^\d{10}$/.test(cleanPostal)) {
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

  const getActiveAddressSnapshot = () => {
    if (shippingMethod === 'store_pickup') return null;
    if (selectedAddressId !== 'new') {
      const found = addresses.find((a) => a.id === selectedAddressId);
      if (!found) return null;
      return {
        title: found.title,
        recipientName: alternateRecipient ? recipientName.trim() : found.recipientName,
        phone: alternateRecipient ? normalizeIranPhone(recipientPhone) : found.phone,
        province: found.province,
        city: found.city,
        addressLine: found.addressLine,
        postalCode: found.postalCode,
      };
    }
    return {
      title: addrTitle.trim() || 'منزل',
      recipientName: alternateRecipient ? recipientName.trim() : customerName.trim(),
      phone: alternateRecipient ? normalizeIranPhone(recipientPhone) : normalizeIranPhone(customerPhone),
      province: province.trim(),
      city: city.trim(),
      addressLine: addressLine.trim(),
      postalCode: toEnglishDigits(postalCode).replace(/\D/g, ''),
      ...(plaque.trim() ? { plaque: toEnglishDigits(plaque.trim()) } : {}),
      ...(floor.trim() ? { floor: toEnglishDigits(floor.trim()) } : {}),
      ...(unit.trim() ? { unit: toEnglishDigits(unit.trim()) } : {}),
      ...(landmark.trim() ? { landmark: landmark.trim() } : {}),
    };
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
      const cleanCustomerPhone = normalizeIranPhone(customerPhone);
      const shippingAddressPayload = getActiveAddressSnapshot();
      const shouldSaveNewAddress = shippingMethod !== 'store_pickup' && selectedAddressId === 'new';

      if (shippingMethod !== 'store_pickup' && !shippingAddressPayload) {
        showToast('آدرس انتخاب‌شده یافت نشد؛ لطفاً آدرس را دوباره انتخاب کنید.', 'info');
        setStep(1);
        submitLockRef.current = false;
        setSubmitting(false);
        return;
      }

      const res = await authFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: cart.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          customerName: customerName.trim(),
          customerPhone: cleanCustomerPhone,
          shippingMethod,
          shippingAddress: shippingAddressPayload,
          paymentMethod,
          couponCode: appliedCoupon?.code || null,
          notes: notes.trim() || null,
          alternateRecipient,
          recipientName: alternateRecipient ? recipientName.trim() : null,
          recipientPhone: alternateRecipient ? normalizeIranPhone(recipientPhone) : null,
          deliveryTimeSlot: shippingMethod === 'tehran_courier' ? deliveryTimeSlot : null,
          callBeforeDelivery: shippingMethod !== 'store_pickup' ? callBeforeDelivery : false,
          isGift,
          giftMessage: isGift && giftMessage.trim() ? giftMessage.trim() : null,
          needsInvoice,
          nationalCode: needsInvoice && nationalCode.trim() ? toEnglishDigits(nationalCode).replace(/\D/g, '') : null,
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
        const savedLineParts = [shippingAddressPayload.addressLine];
        const extras: string[] = [];
        if (shippingAddressPayload.plaque) extras.push(`پلاک ${shippingAddressPayload.plaque}`);
        if (shippingAddressPayload.floor) extras.push(`طبقه ${shippingAddressPayload.floor}`);
        if (shippingAddressPayload.unit) extras.push(`واحد ${shippingAddressPayload.unit}`);
        if (extras.length > 0) savedLineParts.push(extras.join('، '));
        authFetch('/api/addresses', {
          method: 'POST',
          body: JSON.stringify({
            title: shippingAddressPayload.title,
            recipientName: shippingAddressPayload.recipientName,
            phone: shippingAddressPayload.phone,
            province: shippingAddressPayload.province,
            city: shippingAddressPayload.city,
            addressLine: savedLineParts.join('، ').slice(0, 300),
            postalCode: shippingAddressPayload.postalCode,
            isDefault: addresses.length === 0,
          }),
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
      <div className="pb-8 border-b border-[#E3DBCC] space-y-6">
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#1C211D]">تکمیل و ثبت سفارش</h1>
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
                  ? 'text-[#1C211D] font-semibold'
                  : step > s.num
                    ? 'text-[#2D4739]'
                    : 'text-[#827F74]'
              }`}
            >
              <span
                className={`w-6 h-6 flex items-center justify-center text-xs tabular-nums border ${
                  step === s.num
                    ? 'bg-[#1C211D] text-white border-[#1C211D]'
                    : step > s.num
                      ? 'bg-[#2D4739] text-white border-[#2D4739]'
                      : 'border-[#C5B9A7]'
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
            <div className="bg-[#ECE6DB] border border-[#D7CEC0] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-[#1C211D]">
                  برای ادامه تسویه حساب وارد شوید
                </div>
                <p className="text-xs text-[#4E5249]">
                  سفارش شما به حساب کاربری‌تان متصل می‌شود تا امکان رهگیری و تعویض سایز داشته باشید.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-5 py-2.5 bg-[#1C211D] text-white text-xs font-medium whitespace-nowrap shrink-0"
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
                  <label className="text-xs font-medium text-[#1C211D]">نام و نام خانوادگی</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="مثلاً: آرش مرادی"
                    className="w-full h-11 px-3 border border-[#C5B9A7] text-sm bg-[#FCFBF8]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#1C211D]">شماره موبایل</label>
                  <input
                    type="tel"
                    dir="ltr"
                    inputMode="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(toEnglishDigits(e.target.value).replace(/[^\d+\s-]/g, ''))}
                    placeholder="09123456789"
                    className="w-full h-11 px-3 border border-[#C5B9A7] text-sm text-right tabular-nums bg-[#FCFBF8]"
                  />
                </div>
              </div>

              {/* Alternate recipient toggle */}
              <div className="space-y-3 bg-[#F6F3ED] border border-[#E3DBCC] p-4">
                <label className="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-[#1C211D]">
                  <input
                    type="checkbox"
                    checked={alternateRecipient}
                    onChange={(e) => setAlternateRecipient(e.target.checked)}
                    className="accent-[#1C211D] w-4 h-4"
                  />
                  <UserCheck className="w-4 h-4 text-[#765836]" />
                  <span>تحویل‌گیرنده سفارش فرد دیگری است (مثلاً هدیه یا تحویل در محل کار)</span>
                </label>
                {alternateRecipient && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label className="text-[11px] text-[#4E5249]">نام و نام خانوادگی گیرنده</label>
                      <input
                        type="text"
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder="نام کامل تحویل‌گیرنده"
                        className="w-full h-10 px-3 border border-[#C5B9A7] text-sm bg-[#FCFBF8]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-[#4E5249]">شماره موبایل گیرنده</label>
                      <input
                        type="tel"
                        dir="ltr"
                        inputMode="tel"
                        value={recipientPhone}
                        onChange={(e) =>
                          setRecipientPhone(toEnglishDigits(e.target.value).replace(/[^\d+\s-]/g, ''))
                        }
                        placeholder="09123456789"
                        className="w-full h-10 px-3 border border-[#C5B9A7] text-sm text-right tabular-nums bg-[#FCFBF8]"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-4 border-t border-[#E3DBCC]">
                <h2 className="text-sm font-semibold text-[#1C211D] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#765836]" />
                  <span>انتخاب یا ثبت آدرس ارسال</span>
                </h2>

                {addresses.length > 0 && (
                  <div className="space-y-2.5">
                    {addresses.map((addr) => (
                      <label
                        key={addr.id}
                        className={`flex items-start gap-3 p-4 border cursor-pointer transition-colors ${
                          selectedAddressId === addr.id
                            ? 'border-[#1C211D] bg-[#FAF7F1]'
                            : 'border-[#D7CEC0] hover:border-[#8B6A44]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="address"
                          checked={selectedAddressId === addr.id}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="mt-1 accent-[#1C211D]"
                        />
                        <div className="text-xs space-y-1 leading-6">
                          <div className="font-semibold text-[#1C211D]">
                            {addr.title} — {addr.recipientName}
                          </div>
                          <div className="text-[#4E5249]">
                            {addr.province}، {addr.city}، {addr.addressLine}
                          </div>
                          <div className="text-[#69675E] tabular-nums">
                            کد پستی: {addr.postalCode} · تماس: {addr.phone}
                          </div>
                        </div>
                      </label>
                    ))}
                    <label
                      className={`flex items-center gap-3 p-3.5 border cursor-pointer text-xs ${
                        selectedAddressId === 'new'
                          ? 'border-[#1C211D] bg-[#FAF7F1]'
                          : 'border-[#D7CEC0]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="address"
                        checked={selectedAddressId === 'new'}
                        onChange={() => setSelectedAddressId('new')}
                        className="accent-[#1C211D]"
                      />
                      <span>ثبت آدرس جدید</span>
                    </label>
                  </div>
                )}

                {selectedAddressId === 'new' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="space-y-1.5">
                      <label className="text-xs text-[#4E5249]">عنوان آدرس</label>
                      <input
                        type="text"
                        value={addrTitle}
                        onChange={(e) => setAddrTitle(e.target.value)}
                        placeholder="منزل / محل کار"
                        className="w-full h-11 px-3 border border-[#C5B9A7] text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs text-[#4E5249]">کد پستی ۱۰ رقمی</label>
                      <input
                        type="text"
                        dir="ltr"
                        inputMode="numeric"
                        maxLength={10}
                        value={postalCode}
                        onChange={(e) => setPostalCode(toEnglishDigits(e.target.value).replace(/\D/g, ''))}
                        placeholder="1234567890"
                        className="w-full h-11 px-3 border border-[#C5B9A7] text-sm text-right tabular-nums"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs text-[#4E5249]">استان</label>
                      <input
                        type="text"
                        value={province}
                        onChange={(e) => setProvince(e.target.value)}
                        className="w-full h-11 px-3 border border-[#C5B9A7] text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs text-[#4E5249]">شهر</label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full h-11 px-3 border border-[#C5B9A7] text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="text-xs text-[#4E5249]">نشانی دقیق پستی</label>
                      <textarea
                        rows={2}
                        value={addressLine}
                        onChange={(e) => setAddressLine(e.target.value)}
                        placeholder="خیابان اصلی، فرعی، کوچه..."
                        className="w-full p-3 border border-[#C5B9A7] text-sm resize-none"
                      />
                    </div>
                    <div className="sm:col-span-2 grid grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] text-[#4E5249]">پلاک (اختیاری)</label>
                        <input
                          type="text"
                          value={plaque}
                          onChange={(e) => setPlaque(toEnglishDigits(e.target.value).slice(0, 20))}
                          placeholder="۱۲"
                          className="w-full h-10 px-3 border border-[#C5B9A7] text-sm tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-[#4E5249]">طبقه (اختیاری)</label>
                        <input
                          type="text"
                          value={floor}
                          onChange={(e) => setFloor(toEnglishDigits(e.target.value).slice(0, 20))}
                          placeholder="۳"
                          className="w-full h-10 px-3 border border-[#C5B9A7] text-sm tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-[#4E5249]">واحد (اختیاری)</label>
                        <input
                          type="text"
                          value={unit}
                          onChange={(e) => setUnit(toEnglishDigits(e.target.value).slice(0, 20))}
                          placeholder="۶"
                          className="w-full h-10 px-3 border border-[#C5B9A7] text-sm tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[11px] text-[#4E5249]">نشانه یا راهنمای مسیر برای پیک (اختیاری)</label>
                      <input
                        type="text"
                        maxLength={150}
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder="مثلاً: نبش داروخانه، درب چوبی قهوه‌ای"
                        className="w-full h-10 px-3 border border-[#C5B9A7] text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Official invoice / National code */}
              <div className="space-y-3 bg-[#F6F3ED] border border-[#E3DBCC] p-4">
                <label className="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-[#1C211D]">
                  <input
                    type="checkbox"
                    checked={needsInvoice}
                    onChange={(e) => setNeedsInvoice(e.target.checked)}
                    className="accent-[#1C211D] w-4 h-4"
                  />
                  <FileText className="w-4 h-4 text-[#765836]" />
                  <span>نیاز به فاکتور رسمی با درج کد ملی دارم (اختیاری)</span>
                </label>
                {needsInvoice && (
                  <div className="space-y-1 max-w-xs pt-1">
                    <label className="text-[11px] text-[#4E5249]">کد ملی ۱۰ رقمی</label>
                    <input
                      type="text"
                      dir="ltr"
                      inputMode="numeric"
                      maxLength={10}
                      value={nationalCode}
                      onChange={(e) => setNationalCode(toEnglishDigits(e.target.value).replace(/\D/g, ''))}
                      placeholder="0012345678"
                      className="w-full h-10 px-3 border border-[#C5B9A7] text-sm text-right tabular-nums bg-[#FCFBF8]"
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleContinueStep1}
                className="w-full sm:w-auto px-10 py-3.5 bg-[#1C211D] text-white text-sm font-medium hover:bg-[#2D4739] transition-colors"
              >
                ادامه و انتخاب روش ارسال
              </button>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-[#1C211D]">روش ارسال را انتخاب کنید</h2>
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
                            ? 'border-[#1C211D] bg-[#FAF7F1]'
                            : 'border-[#D7CEC0] hover:border-[#8B6A44]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="shipping"
                            checked={shippingMethod === opt.id}
                            onChange={() => setShippingMethod(opt.id)}
                            className="mt-1 accent-[#1C211D]"
                          />
                          <Icon className="w-4 h-4 mt-0.5 text-[#765836] shrink-0" />
                          <div className="space-y-1">
                            <div className="text-sm font-medium text-[#1C211D]">{opt.title}</div>
                            <div className="text-xs text-[#4E5249]">{opt.desc}</div>
                          </div>
                        </div>
                        <span className="text-xs font-semibold tabular-nums whitespace-nowrap text-[#1C211D]">
                          {isFree ? 'رایگان' : formatPrice(opt.price)}
                        </span>
                      </label>
                    );
                  })}
              </div>

              {/* Tehran courier time slot */}
              {shippingMethod === 'tehran_courier' && (
                <div className="pt-4 border-t border-[#E3DBCC] space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1C211D]">
                    <Clock className="w-3.5 h-3.5 text-[#765836]" />
                    <span>بازه زمانی ترجیحی تحویل در تهران</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {DELIVERY_TIME_SLOT_OPTIONS.map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => setDeliveryTimeSlot(slot.id)}
                        className={`min-h-[42px] px-2.5 py-2 border text-xs transition-colors ${
                          deliveryTimeSlot === slot.id
                            ? 'border-[#1C211D] bg-[#1C211D] text-white font-medium'
                            : 'border-[#D7CEC0] bg-[#FCFBF8] text-[#454A42] hover:border-[#8B6A44]'
                        }`}
                      >
                        {slot.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Delivery coordination & gift wrapping */}
              <div className="pt-4 border-t border-[#E3DBCC] space-y-3">
                {shippingMethod !== 'store_pickup' && (
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs text-[#1C211D]">
                    <input
                      type="checkbox"
                      checked={callBeforeDelivery}
                      onChange={(e) => setCallBeforeDelivery(e.target.checked)}
                      className="accent-[#1C211D] w-4 h-4"
                    />
                    <PhoneCall className="w-3.5 h-3.5 text-[#765836]" />
                    <span>قبل از ارسال پیک یا مأمور، تلفنی هماهنگ شود</span>
                  </label>
                )}

                <div className="bg-[#F6F3ED] border border-[#E3DBCC] p-4 space-y-3">
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-[#1C211D]">
                    <input
                      type="checkbox"
                      checked={isGift}
                      onChange={(e) => setIsGift(e.target.checked)}
                      className="accent-[#1C211D] w-4 h-4"
                    />
                    <Gift className="w-4 h-4 text-[#765836]" />
                    <span>بسته‌بندی هدیه مینیمال و کارت تبریک (رایگان)</span>
                  </label>
                  {isGift && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[#4E5249]">
                        <span>متن دلخواه روی کارت هدیه (اختیاری)</span>
                        <span className="tabular-nums">{giftMessage.length}/250</span>
                      </div>
                      <textarea
                        rows={2}
                        maxLength={250}
                        value={giftMessage}
                        onChange={(e) => setGiftMessage(e.target.value)}
                        placeholder="مثلاً: تولدت مبارک! با آرزوی روزهای روشن..."
                        className="w-full p-3 border border-[#C5B9A7] text-sm bg-[#FCFBF8] resize-none"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Coupon code */}
              <div className="pt-4 border-t border-[#E3DBCC] space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1C211D]">
                  <Tag className="w-3.5 h-3.5 text-[#765836]" />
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
                    className="flex-1 h-11 px-3 border border-[#C5B9A7] text-sm uppercase text-left"
                  />
                  <button
                    type="button"
                    disabled={couponLoading}
                    onClick={handleApplyCoupon}
                    className="px-6 h-11 border border-[#1C211D] text-xs font-medium text-[#1C211D] hover:bg-[#1C211D] hover:text-white transition-colors"
                  >
                    {couponLoading ? '...' : 'اعمال کد'}
                  </button>
                </div>
                {couponError && <p className="text-xs text-[#7F2D28]">{couponError}</p>}
                {appliedCoupon && (
                  <div className="flex items-center justify-between text-xs bg-[#ECE6DB] px-3 py-2 text-[#244F38]">
                    <span>
                      کد {appliedCoupon.code} اعمال شد (− {formatPrice(appliedCoupon.discountAmount)})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput('');
                      }}
                      className="underline text-[#4E5249]"
                    >
                      حذف
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[#4E5249]">توضیحات تکمیلی سفارش (اختیاری)</label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="هر نکته مهم دیگر برای آماده‌سازی یا تحویل سفارش..."
                  className="w-full p-3 border border-[#C5B9A7] text-sm resize-none"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-6 py-3.5 border border-[#C5B9A7] text-sm text-[#454A42] hover:border-[#1C211D]"
                >
                  بازگشت
                </button>
                <button
                  type="button"
                  onClick={handleContinueStep2}
                  className="px-10 py-3.5 bg-[#1C211D] text-white text-sm font-medium hover:bg-[#2D4739]"
                >
                  ادامه و انتخاب روش پرداخت
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-6">
              <h2 className="text-sm font-semibold text-[#1C211D]">روش پرداخت را انتخاب کنید</h2>

              <div className="space-y-3">
                <label
                  className={`flex items-start gap-3 p-5 border cursor-pointer ${
                    paymentMethod === 'zarinpal'
                      ? 'border-[#1C211D] bg-[#FAF7F1]'
                      : 'border-[#D7CEC0]'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'zarinpal'}
                    onChange={() => setPaymentMethod('zarinpal')}
                    className="mt-1 accent-[#1C211D]"
                  />
                  <CreditCard className="w-4 h-4 mt-0.5 text-[#765836]" />
                  <div className="space-y-1">
                    <div className="text-sm font-medium text-[#1C211D]">
                      پرداخت آنلاین (شبیه‌ساز درگاه زرین‌پال)
                    </div>
                    <p className="text-xs text-[#4E5249]">
                      انتقال به صفحه شبیه‌سازی‌شده پرداخت با صدور فوری کد رهگیری تراکنش.
                    </p>
                  </div>
                </label>

                {shippingMethod === 'tehran_courier' && (
                  <label
                    className={`flex items-start gap-3 p-5 border cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'border-[#1C211D] bg-[#FAF7F1]'
                        : 'border-[#D7CEC0]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="mt-1 accent-[#1C211D]"
                    />
                    <Truck className="w-4 h-4 mt-0.5 text-[#765836]" />
                    <div className="space-y-1">
                      <div className="text-sm font-medium text-[#1C211D]">
                        پرداخت در محل (ویژه پیک تهران)
                      </div>
                      <p className="text-xs text-[#4E5249]">
                        تسویه سفارش هنگام تحویل توسط پیک با کارتخوان سیار.
                      </p>
                    </div>
                  </label>
                )}

                {shippingMethod === 'store_pickup' && (
                  <label
                    className={`flex items-start gap-3 p-5 border cursor-pointer ${
                      paymentMethod === 'in_store'
                        ? 'border-[#1C211D] bg-[#FAF7F1]'
                        : 'border-[#D7CEC0]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'in_store'}
                      onChange={() => setPaymentMethod('in_store')}
                      className="mt-1 accent-[#1C211D]"
                    />
                    <Store className="w-4 h-4 mt-0.5 text-[#765836]" />
                    <div className="space-y-1">
                      <div className="text-sm font-medium text-[#1C211D]">
                        رزرو و پرداخت در فروشگاه حضوری
                      </div>
                      <p className="text-xs text-[#4E5249]">
                        اقلام به مدت ۴۸ ساعت در فروشگاه تهران برای شما رزرو می‌مانند.
                      </p>
                    </div>
                  </label>
                )}
              </div>

              {/* Pre-submit Review Card */}
              {(() => {
                const reviewAddress = getActiveAddressSnapshot();
                return (
                  <div className="bg-[#F6F3ED] border border-[#D7CEC0] p-5 space-y-3 text-xs">
                    <div className="flex items-center justify-between pb-2 border-b border-[#D7CEC0]">
                      <span className="font-semibold text-[#1C211D]">بازبینی نهایی اطلاعات سفارش</span>
                      <div className="flex items-center gap-3 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="text-[#765836] hover:text-[#1C211D] underline underline-offset-4"
                        >
                          ویرایش آدرس
                        </button>
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="text-[#765836] hover:text-[#1C211D] underline underline-offset-4"
                        >
                          ویرایش ارسال
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[#4E5249] leading-6">
                      <div>
                        <span className="text-[#69675E]">خریدار: </span>
                        <strong className="text-[#1C211D] font-medium">{customerName}</strong>{' '}
                        <span className="tabular-nums" dir="ltr">
                          ({normalizeIranPhone(customerPhone)})
                        </span>
                      </div>
                      {alternateRecipient && recipientName && (
                        <div>
                          <span className="text-[#69675E]">تحویل‌گیرنده: </span>
                          <strong className="text-[#1C211D] font-medium">{recipientName}</strong>{' '}
                          <span className="tabular-nums" dir="ltr">
                            ({normalizeIranPhone(recipientPhone)})
                          </span>
                        </div>
                      )}
                      <div>
                        <span className="text-[#69675E]">روش ارسال: </span>
                        <span className="text-[#1C211D]">{SHIPPING_METHOD_LABELS[shippingMethod]}</span>
                      </div>
                      <div>
                        <span className="text-[#69675E]">روش پرداخت: </span>
                        <span className="text-[#1C211D]">{PAYMENT_METHOD_LABELS[paymentMethod]}</span>
                      </div>
                      {shippingMethod === 'tehran_courier' && (
                        <div>
                          <span className="text-[#69675E]">بازه تحویل: </span>
                          <span className="text-[#1C211D]">{DELIVERY_TIME_SLOT_LABELS[deliveryTimeSlot]}</span>
                        </div>
                      )}
                      {shippingMethod !== 'store_pickup' && callBeforeDelivery && (
                        <div>
                          <span className="text-[#69675E]">هماهنگی: </span>
                          <span className="text-[#1C211D]">تماس تلفنی قبل از ارسال</span>
                        </div>
                      )}
                      {isGift && (
                        <div className="sm:col-span-2 text-[#1C211D]">
                          بسته‌بندی هدیه رایگان{giftMessage.trim() ? ` — «${giftMessage.trim()}»` : ''}
                        </div>
                      )}
                      {needsInvoice && (
                        <div className="sm:col-span-2">
                          <span className="text-[#69675E]">فاکتور رسمی: </span>
                          <span className="text-[#1C211D] tabular-nums">
                            بله{nationalCode.trim() ? ` (کد ملی: ${toEnglishDigits(nationalCode).replace(/\D/g, '')})` : ''}
                          </span>
                        </div>
                      )}
                      <div className="sm:col-span-2">
                        <span className="text-[#69675E]">نشانی: </span>
                        <span className="text-[#1C211D]">
                          {reviewAddress
                            ? `${formatAddressFull(reviewAddress)} · کد پستی: ${reviewAddress.postalCode}`
                            : 'تحویل حضوری در فروشگاه تهران'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-2 pt-1 text-xs text-[#69675E]">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#765836] shrink-0" />
                  <span>مبلغ نهایی و تخفیف‌ها به‌صورت امن در سرور محاسبه و تایید می‌شوند.</span>
                </div>
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-[#765836] shrink-0" />
                  <span>ضمانت ۷ روزه تعویض سایز بدون دردسر برای تمام سفارش‌ها فعال است.</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-6 py-3.5 border border-[#C5B9A7] text-sm text-[#454A42] hover:border-[#1C211D]"
                >
                  بازگشت
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitOrder}
                  className="flex-1 sm:flex-none px-10 py-3.5 bg-[#2D4739] text-[#FCFBF8] text-sm font-medium hover:bg-[#22372C] transition-colors disabled:opacity-60"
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
        <aside className="lg:col-span-5 bg-[#ECE6DB] p-6 sm:p-8 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-sm font-semibold text-[#1C211D] pb-3 border-b border-[#D7CEC0]">
            خلاصه سفارش
          </h2>

          <ul className="space-y-4 max-h-72 overflow-y-auto pl-1">
            {cart.map((item) => (
              <li key={item.variantId} className="flex items-center gap-3 text-xs">
                <div className="w-14 h-18 bg-[#FCFBF8] shrink-0 overflow-hidden">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.titleFa}
                    variant="thumb"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="font-medium text-[#1C211D] truncate">{item.titleFa}</div>
                  <div className="text-[#69675E]">
                    {item.colorName} · {item.size} · ×{item.quantity.toLocaleString('fa-IR')}
                  </div>
                </div>
                <div className="font-medium text-[#1C211D] tabular-nums whitespace-nowrap">
                  {formatPrice(item.unitPrice * item.quantity)}
                </div>
              </li>
            ))}
          </ul>

          <div className="pt-4 border-t border-[#D7CEC0] space-y-2.5 text-xs tabular-nums">
            <div className="flex justify-between text-[#4E5249]">
              <span>جمع کل کالاها</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#244F38]">
                <span>تخفیف ({appliedCoupon?.code})</span>
                <span>− {formatPrice(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#4E5249]">
              <span>هزینه ارسال</span>
              <span>{shippingCost === 0 ? 'رایگان' : formatPrice(shippingCost)}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#D8D1C7] text-base font-semibold text-[#1C211D]">
              <span>مبلغ قابل پرداخت</span>
              <span>{formatPrice(totalAmount)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
