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
        className="relative w-full max-w-md bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#2B352D] p-6 space-y-5 z-10"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                danger ? 'text-[#7F2D28]' : 'text-[#765836]'
              }`}
            />
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-[#1C211D] dark:text-[#ECE6DB]">
                {title}
              </h3>
              <p className="text-xs text-[#4E5249] dark:text-[#9E998E] leading-6">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="بستن"
            className="p-1 text-[#69675E] hover:text-[#1C211D] dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E3DBCC] dark:border-[#222A24]">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 min-h-[40px] border border-[#C5B9A7] dark:border-[#2F3A31] text-xs text-[#454A42] dark:text-[#C5B9A7] hover:border-[#1C211D]"
          >
            انصراف
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-5 py-2 min-h-[40px] text-xs font-medium text-white disabled:opacity-60 ${
              danger ? 'bg-[#7F2D28] hover:bg-[#5E221B]' : 'bg-[#1C211D] hover:bg-[#2D4739]'
            }`}
          >
            {loading ? 'در حال انجام...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
