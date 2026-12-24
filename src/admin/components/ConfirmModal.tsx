import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'تایید عملیات',
  danger = true,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 no-print">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px]" onClick={onCancel} />
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-md bg-white dark:bg-[#1C1B19] border border-[#E4DFD7] dark:border-[#33302B] p-6 space-y-5 z-10"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                danger ? 'text-[#8B3A3A]' : 'text-[#8C7A6B]'
              }`}
            />
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-[#1A1A1A] dark:text-[#F5F3EF]">
                {title}
              </h3>
              <p className="text-xs text-[#5A5550] dark:text-[#B8B0A6] leading-6">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="بستن"
            className="p-1 text-[#78716A] hover:text-[#1A1A1A] dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EFECE6] dark:border-[#2C2925]">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 min-h-[40px] border border-[#DED8CE] dark:border-[#3B3732] text-xs text-[#4A4A4A] dark:text-[#D5CFC6] hover:border-[#1A1A1A]"
          >
            انصراف
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-5 py-2 min-h-[40px] text-xs font-medium text-white disabled:opacity-60 ${
              danger ? 'bg-[#7A2F26] hover:bg-[#5E221B]' : 'bg-[#1A1A1A] hover:bg-[#333333]'
            }`}
          >
            {loading ? 'در حال انجام...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
