import { AnimatePresence, motion } from 'framer-motion';
import { Check, Info, X, AlertCircle } from 'lucide-react';
import { useStore } from '../store/useStore.ts';

export function ToastContainer() {
  const toasts = useStore((s) => s.toasts);
  const removeToast = useStore((s) => s.removeToast);

  return (
    <div
      className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] left-[calc(1rem+env(safe-area-inset-left))] sm:left-5 z-[100] flex flex-col gap-2.5 max-w-[calc(100vw-2rem)] sm:max-w-sm no-print"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`flex items-center gap-3 px-4 py-3 text-sm border shadow-sm ${
              toast.type === 'error'
                ? 'bg-[#FFF9F8] border-[#E8CBC6] text-[#7F2D28]'
                : toast.type === 'success'
                  ? 'bg-[#1C211D] border-[#1C211D] text-white'
                  : 'bg-[#ECE6DB] border-[#D7CEC0] text-[#1C211D]'
            }`}
          >
            {toast.type === 'success' && <Check className="w-4 h-4 shrink-0" />}
            {toast.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0" />}
            {toast.type === 'info' && <Info className="w-4 h-4 shrink-0" />}
            <span className="flex-1 leading-relaxed">{toast.message}</span>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="بستن پیام"
              className="opacity-70 hover:opacity-100 transition-opacity p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
