import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShieldCheck, X } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase.ts';
import { useStore } from '../store/useStore.ts';

function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Instagram|FBAN|FBAV|Telegram|WhatsApp|Line\/|TikTok|WebView|wv\)/i.test(ua);
}

export function AuthModal() {
  const isOpen = useStore((s) => s.isAuthModalOpen);
  const setOpen = useStore((s) => s.setAuthModalOpen);
  const showToast = useStore((s) => s.showToast);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const inApp = isInAppBrowser();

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
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        msg = 'مرورگر فعلی اجازه باز کردن پنجره ورود را نداد. لطفاً لینک را در Safari یا Chrome باز کنید.';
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
            onClick={() => setOpen(false)}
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
            className="relative w-full max-w-md bg-white border border-[#E4DFD7] p-6 sm:p-8 z-10"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="بستن"
              className="absolute top-3 left-3 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#5A5550] hover:text-[#1A1A1A] transition-colors"
            >
              <X className="w-5 h-5 stroke-[1.5]" />
            </button>

            <div className="text-center space-y-3 mb-7">
              <div className="font-display text-2xl tracking-[0.2em] text-[#1A1A1A]">SAND</div>
              <h2 id="auth-modal-title" className="text-lg font-semibold text-[#1A1A1A]">
                ورود یا عضویت در سند مینیمالز
              </h2>
              <p className="text-sm text-[#5A5550] leading-6">
                برای ثبت سفارش، مدیریت آدرس‌ها، پیگیری ارسال و درخواست تعویض سایز با حساب کاربری خود وارد شوید.
              </p>
            </div>

            {inApp && (
              <div className="mb-4 bg-[#FAF8F5] border border-[#E4DFD7] p-3.5 text-xs text-[#5A5550] leading-6">
                اگر این صفحه را از داخل اینستاگرام یا تلگرام باز کرده‌اید، برای ورود پایدارتر به حساب کاربری پیشنهاد می‌کنیم از منوی بالا گزینه <strong>باز کردن در مرورگر (Safari / Chrome)</strong> را انتخاب کنید.
              </div>
            )}

            {authError && (
              <div className="mb-4 bg-[#FFF9F8] border border-[#E8CBC6] p-3 text-xs text-[#7A2F26] leading-6">
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="w-full min-h-[48px] flex items-center justify-center gap-3 bg-[#1A1A1A] text-white py-3.5 px-6 text-sm font-medium hover:bg-[#333333] transition-colors disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
                />
              </svg>
              <span>{loading ? 'در حال اتصال...' : 'ورود سریع با حساب گوگل'}</span>
            </button>

            <div className="mt-6 pt-5 border-t border-[#EFECE6] flex items-center justify-center gap-2 text-xs text-[#78716A]">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>احراز هویت امن و ذخیره اطلاعات سفارش در حساب اختصاصی شما</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
