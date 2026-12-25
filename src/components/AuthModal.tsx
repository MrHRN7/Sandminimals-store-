import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, Smartphone, X } from 'lucide-react';
import {
  createRecaptchaVerifier,
  sendPhoneOtp,
  signInWithGoogle,
  type ConfirmationResult,
  type RecaptchaVerifier,
} from '../lib/firebase.ts';
import { normalizeIranPhone, normalizeIranPhoneToE164, toEnglishDigits } from '../lib/format.ts';
import { useStore } from '../store/useStore.ts';

type AuthTab = 'phone' | 'google';
type PhoneStep = 'enter_phone' | 'enter_code';

function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Instagram|FBAN|FBAV|Telegram|WhatsApp|Line\/|TikTok|WebView|wv\)/i.test(ua);
}

function mapPhoneAuthError(code: string): string {
  switch (code) {
    case 'auth/invalid-phone-number':
      return 'شماره موبایل واردشده معتبر نیست. لطفاً شماره ۱۱ رقمی با شروع 09 وارد کنید.';
    case 'auth/missing-phone-number':
      return 'لطفاً شماره موبایل خود را وارد کنید.';
    case 'auth/invalid-verification-code':
      return 'کد تایید واردشده اشتباه است. لطفاً دوباره بررسی کنید.';
    case 'auth/code-expired':
      return 'اعتبار کد تایید به پایان رسیده است. لطفاً کد جدید دریافت کنید.';
    case 'auth/too-many-requests':
      return 'تعداد درخواست‌های ارسال پیامک بیش از حد مجاز بوده است. لطفاً چند دقیقه دیگر تلاش کنید.';
    case 'auth/operation-not-allowed':
      return 'ورود با پیامک در تنظیمات سیستم هنوز فعال نشده است. لطفاً فعلاً از ورود با گوگل استفاده کنید.';
    case 'auth/billing-not-enabled':
      return 'سهمیه ارسال پیامک برای این سرویس فعال نیست. لطفاً فعلاً از ورود با حساب گوگل استفاده کنید.';
    case 'auth/captcha-check-failed':
      return 'تایید امنیتی انجام نشد. لطفاً صفحه را تازه‌سازی کنید و دوباره تلاش کنید.';
    case 'auth/unauthorized-domain':
      return 'این دامنه هنوز در فهرست دامنه‌های مجاز ورود ثبت نشده است.';
    case 'auth/network-request-failed':
      return 'اتصال اینترنت برقرار نیست یا دسترسی به سرویس ارسال پیامک محدود شده است.';
    case 'auth/quota-exceeded':
      return 'سقف ارسال پیامک روزانه تکمیل شده است. لطفاً بعداً یا با حساب گوگل وارد شوید.';
    default:
      return 'ارسال یا تایید کد انجام نشد. لطفاً دوباره تلاش کنید.';
  }
}

export function AuthModal() {
  const isOpen = useStore((s) => s.isAuthModalOpen);
  const setOpen = useStore((s) => s.setAuthModalOpen);
  const showToast = useStore((s) => s.showToast);

  const [activeTab, setActiveTab] = useState<AuthTab>('phone');
  const [phoneStep, setPhoneStep] = useState<PhoneStep>('enter_phone');
  const [phoneInput, setPhoneInput] = useState('');
  const [sentPhoneDisplay, setSentPhoneDisplay] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);
  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);
  const otpInputRef = useRef<HTMLInputElement | null>(null);

  const inApp = isInAppBrowser();

  const destroyRecaptcha = () => {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // Ignore clear errors if node was already unmounted
      }
      recaptchaRef.current = null;
    }
    if (recaptchaContainerRef.current) {
      recaptchaContainerRef.current.innerHTML = '';
    }
  };

  useEffect(() => {
    if (!isOpen) {
      destroyRecaptcha();
      confirmationRef.current = null;
      setPhoneStep('enter_phone');
      setOtpCode('');
      setAuthError('');
      setLoading(false);
      setResendSeconds(0);
    }
    return () => {
      destroyRecaptcha();
    };
  }, [isOpen]);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setResendSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendSeconds]);

  useEffect(() => {
    if (isOpen && activeTab === 'phone' && phoneStep === 'enter_code') {
      window.setTimeout(() => otpInputRef.current?.focus(), 120);
    }
  }, [isOpen, activeTab, phoneStep]);

  const handleClose = () => {
    setOpen(false);
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const e164 = normalizeIranPhoneToE164(phoneInput);
    if (!e164) {
      setAuthError('شماره موبایل معتبر وارد کنید (مثلاً 09123456789).');
      return;
    }

    setLoading(true);
    setAuthError('');
    try {
      destroyRecaptcha();
      const container = recaptchaContainerRef.current;
      if (!container) {
        throw new Error('captcha-container-missing');
      }
      const mountNode = document.createElement('div');
      container.appendChild(mountNode);
      const verifier = createRecaptchaVerifier(mountNode);
      recaptchaRef.current = verifier;

      const result = await sendPhoneOtp(e164, verifier);
      confirmationRef.current = result;
      setSentPhoneDisplay(normalizeIranPhone(phoneInput));
      setOtpCode('');
      setPhoneStep('enter_code');
      setResendSeconds(60);
      showToast('کد تایید پیامکی ارسال شد.', 'success');
    } catch (error) {
      destroyRecaptcha();
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      const msg = mapPhoneAuthError(code);
      setAuthError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = toEnglishDigits(otpCode).replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      setAuthError('لطفاً کد تایید ۶ رقمی پیامک‌شده را کامل وارد کنید.');
      return;
    }
    if (!confirmationRef.current) {
      setAuthError('نشست ارسال کد منقضی شده است. لطفاً شماره خود را دوباره ثبت کنید.');
      setPhoneStep('enter_phone');
      return;
    }

    setLoading(true);
    setAuthError('');
    try {
      await confirmationRef.current.confirm(cleanCode);
      setOpen(false);
      showToast('با موفقیت وارد حساب کاربری خود شدید.', 'success');
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      const msg = mapPhoneAuthError(code);
      setAuthError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setAuthError('');
    try {
      await signInWithGoogle();
      setOpen(false);
      showToast('با موفقیت وارد حساب کاربری خود شدید.', 'success');
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      let msg = 'ورود انجام نشد. لطفاً دوباره تلاش کنید.';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        msg =
          'مرورگر فعلی اجازه باز کردن پنجره ورود را نداد. لطفاً لینک را در Safari یا Chrome باز کنید.';
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        msg = 'پنجره ورود قبل از تکمیل بسته شد.';
      } else if (code === 'auth/network-request-failed') {
        msg = 'اتصال اینترنت برقرار نیست یا دسترسی به سرویس ورود محدود شده است.';
      }
      setAuthError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md bg-[#FCFBF8] border border-[#D7CEC0] p-6 sm:p-8 z-10"
          >
            <button
              type="button"
              onClick={handleClose}
              aria-label="بستن"
              className="absolute top-3 left-3 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#4E5249] hover:text-[#1C211D] transition-colors"
            >
              <X className="w-5 h-5 stroke-[1.5]" />
            </button>

            <div className="text-center space-y-2.5 mb-6">
              <div className="font-display text-2xl tracking-[0.2em] text-[#1C211D]">SAND</div>
              <h2 id="auth-modal-title" className="text-lg font-semibold text-[#1C211D]">
                ورود یا عضویت در سند مینیمالز
              </h2>
              <p className="text-xs sm:text-sm text-[#4E5249] leading-6">
                برای ثبت سفارش، پیگیری ارسال و درخواست تعویض سایز با شماره موبایل یا حساب گوگل وارد شوید.
              </p>
            </div>

            {/* Method Switcher */}
            <div className="grid grid-cols-2 border border-[#D7CEC0] bg-[#F6F3ED] p-1 mb-5">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('phone');
                  setAuthError('');
                }}
                className={`min-h-[40px] flex items-center justify-center gap-1.5 text-xs font-medium transition-colors ${
                  activeTab === 'phone'
                    ? 'bg-[#FCFBF8] text-[#1C211D] border border-[#D7CEC0]'
                    : 'text-[#6A635C] hover:text-[#1C211D]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5 stroke-[1.6]" />
                <span>پیامک (کد تایید)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('google');
                  setAuthError('');
                }}
                className={`min-h-[40px] flex items-center justify-center gap-1.5 text-xs font-medium transition-colors ${
                  activeTab === 'google'
                    ? 'bg-[#FCFBF8] text-[#1C211D] border border-[#D7CEC0]'
                    : 'text-[#6A635C] hover:text-[#1C211D]'
                }`}
              >
                <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
                  />
                </svg>
                <span>حساب گوگل</span>
              </button>
            </div>

            {inApp && activeTab === 'google' && (
              <div className="mb-4 bg-[#F6F3ED] border border-[#D7CEC0] p-3.5 text-xs text-[#4E5249] leading-6">
                اگر این صفحه را از داخل اینستاگرام یا تلگرام باز کرده‌اید، برای ورود پایدارتر با گوگل می‌توانید از روش <strong>پیامک</strong> استفاده کنید یا صفحه را در <strong>Safari / Chrome</strong> باز کنید.
              </div>
            )}

            {authError && (
              <div className="mb-4 bg-[#FFF9F8] border border-[#E8CBC6] p-3 text-xs text-[#7F2D28] leading-6">
                {authError}
              </div>
            )}

            {/* PHONE OTP TAB */}
            {activeTab === 'phone' && phoneStep === 'enter_phone' && (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="auth-phone-input" className="text-xs font-medium text-[#1C211D]">
                    شماره موبایل
                  </label>
                  <input
                    id="auth-phone-input"
                    type="tel"
                    dir="ltr"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phoneInput}
                    onChange={(e) => {
                      const val = toEnglishDigits(e.target.value).replace(/[^\d+\s-]/g, '');
                      setPhoneInput(val);
                      if (authError) setAuthError('');
                    }}
                    placeholder="09123456789"
                    maxLength={15}
                    className="w-full h-12 px-4 border border-[#C5B9A7] text-sm text-center tabular-nums tracking-wider bg-[#FCFBF8] focus:outline-none focus:border-[#1C211D]"
                  />
                  <p className="text-[11px] text-[#69675E]">
                    یک کد تایید ۶ رقمی به این شماره پیامک می‌شود.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[48px] bg-[#1C211D] text-white py-3.5 px-6 text-sm font-medium hover:bg-[#2D4739] transition-colors disabled:opacity-60"
                >
                  {loading ? 'در حال ارسال کد تایید...' : 'ارسال کد ورود'}
                </button>
              </form>
            )}

            {activeTab === 'phone' && phoneStep === 'enter_code' && (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="bg-[#F6F3ED] border border-[#D7CEC0] px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-[#4E5249]">
                    کد به <strong dir="ltr" className="text-[#1C211D] tabular-nums">{sentPhoneDisplay}</strong> ارسال شد
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPhoneStep('enter_phone');
                      setOtpCode('');
                      setAuthError('');
                    }}
                    className="inline-flex items-center gap-1 text-[#765836] hover:text-[#1C211D] font-medium"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>تغییر شماره</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="auth-otp-input" className="text-xs font-medium text-[#1C211D]">
                    کد تایید ۶ رقمی
                  </label>
                  <input
                    ref={otpInputRef}
                    id="auth-otp-input"
                    type="text"
                    dir="ltr"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => {
                      const digits = toEnglishDigits(e.target.value).replace(/\D/g, '').slice(0, 6);
                      setOtpCode(digits);
                      if (authError) setAuthError('');
                    }}
                    placeholder="••••••"
                    className="w-full h-12 px-4 border border-[#C5B9A7] text-lg text-center tabular-nums tracking-[0.5em] bg-[#FCFBF8] focus:outline-none focus:border-[#1C211D]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="w-full min-h-[48px] bg-[#1C211D] text-white py-3.5 px-6 text-sm font-medium hover:bg-[#2D4739] transition-colors disabled:opacity-60"
                >
                  {loading ? 'در حال بررسی کد...' : 'تایید و ورود'}
                </button>

                <div className="text-center text-xs text-[#69675E] pt-1">
                  {resendSeconds > 0 ? (
                    <span className="tabular-nums">
                      ارسال مجدد کد تا {resendSeconds.toLocaleString('fa-IR')} ثانیه دیگر
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void handleSendOtp()}
                      className="text-[#1C211D] underline underline-offset-4 hover:opacity-75 disabled:opacity-50"
                    >
                      ارسال مجدد کد تایید
                    </button>
                  )}
                </div>
              </form>
            )}

            {/* GOOGLE TAB */}
            {activeTab === 'google' && (
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleLogin}
                className="w-full min-h-[48px] flex items-center justify-center gap-3 bg-[#1C211D] text-white py-3.5 px-6 text-sm font-medium hover:bg-[#2D4739] transition-colors disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
                  />
                </svg>
                <span>{loading ? 'در حال اتصال...' : 'ورود سریع با حساب گوگل'}</span>
              </button>
            )}

            {/* Invisible reCAPTCHA mount container */}
            <div ref={recaptchaContainerRef} className="sr-only" aria-hidden="true" />

            <div className="mt-6 pt-5 border-t border-[#E3DBCC] flex items-center justify-center gap-2 text-xs text-[#69675E]">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>احراز هویت امن و ذخیره اطلاعات سفارش در حساب اختصاصی شما</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
