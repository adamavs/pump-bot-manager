import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ResetConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmReset: () => void;
}

export function ResetConfirmModal({
  isOpen,
  onClose,
  onConfirmReset,
}: ResetConfirmModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#3B2026] bg-[#13161D] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EF4444]/15 text-[#F87171]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 id="reset-modal-title" className="text-base font-bold text-[#F4F6F9]">
              تأكيد تصفير جميع البيانات
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق رسالة التأكيد"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-[#1F2430] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#D1D5DB]">
          هل أنت متأكد من رغبتك في تصفير الحساب بالكامل؟ سيتم حذف جميع الصفقات المسجلة وإعدادات رأس المال من هذا الجهاز ولا يمكن التراجع عن هذا الإجراء.
        </p>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              onConfirmReset();
              onClose();
            }}
            className="min-h-[44px] flex-1 cursor-pointer rounded-lg bg-[#EF4444] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#DC2626]"
          >
            نعم، تصفير البيانات
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] cursor-pointer rounded-lg border border-[#2A3040] bg-[#1A1E28] px-4 py-2.5 text-sm font-semibold text-[#D1D5DB] transition-colors hover:text-white"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}
