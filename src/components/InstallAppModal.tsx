import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  MoreVertical,
  PlusSquare,
  Share,
  X,
} from 'lucide-react';

interface InstallAppModalProps {
  isOpen: boolean;
  isIOS: boolean;
  onClose: () => void;
}

export function InstallAppModal({ isOpen, isIOS, onClose }: InstallAppModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setCopied(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
      data-testid="install-app-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#2A3040] bg-[#13161D] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f97316]/15 text-[#f97316]">
              <Download className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <h2 id="install-modal-title" className="text-base font-bold text-[#F4F6F9]">
              {isIOS ? 'تثبيت PUMP BOT على الآيفون' : 'تثبيت تطبيق PUMP BOT'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التثبيت"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-[#1F2430] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {isIOS ? (
          <div data-testid="install-guide-ios" className="space-y-3 text-sm text-[#D1D5DB]">
            <p className="text-xs leading-relaxed text-[#9CA3AF]">
              لتثبيت التطبيق على شاشتك الرئيسية في الآيفون، اتبع الخطوتين التاليتين:
            </p>
            <ol className="space-y-2.5">
              <li className="flex items-start gap-3 rounded-xl border border-[#222733] bg-[#0B0D11] p-3.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f97316]/15 text-[#f97316]">
                  <Share className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="pt-0.5 text-sm font-bold leading-snug text-[#F4F6F9]">
                  1. اضغط على زر المشاركة (Share) في أسفل متصفح Safari.
                </p>
              </li>
              <li className="flex items-start gap-3 rounded-xl border border-[#222733] bg-[#0B0D11] p-3.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f97316]/15 text-[#f97316]">
                  <PlusSquare className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="pt-0.5 text-sm font-bold leading-snug text-[#F4F6F9]">
                  2. اختر &quot;إضافة إلى الشاشة الرئيسية&quot; (Add to Home Screen).
                </p>
              </li>
            </ol>
          </div>
        ) : (
          <div data-testid="install-guide-chrome" className="space-y-3 text-sm text-[#D1D5DB]">
            <p className="text-xs leading-relaxed text-[#9CA3AF]">
              إذا كنت تفتح التطبيق من متصفح داخلي (مثل تيليجرام) أو نافذة المعاينة، نفّذ الخطوتين التاليتين لتثبيته كتطبيق على جهازك:
            </p>
            <ol className="space-y-2.5">
              <li className="flex items-start gap-3 rounded-xl border border-[#222733] bg-[#0B0D11] p-3.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f97316]/15 text-[#f97316]">
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="pt-0.5 text-sm font-semibold leading-snug text-[#F4F6F9]">
                  1. افتح الرابط في متصفح <strong className="text-[#f97316]">Chrome</strong>.
                </p>
              </li>
              <li className="flex items-start gap-3 rounded-xl border border-[#222733] bg-[#0B0D11] p-3.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f97316]/15 text-[#f97316]">
                  <MoreVertical className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="pt-0.5 text-sm font-semibold leading-snug text-[#F4F6F9]">
                  2. اضغط على القائمة <strong className="font-mono text-[#f97316]">(⋮)</strong> في الأعلى واختر{' '}
                  <strong className="text-white">&quot;تثبيت التطبيق&quot;</strong> أو{' '}
                  <strong className="text-white">&quot;إضافة إلى الشاشة الرئيسية&quot;</strong>.
                </p>
              </li>
            </ol>

            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#2A3040] bg-[#1A1E28] px-3.5 py-2 text-xs font-semibold text-[#E5E7EB] transition-colors hover:border-[#f97316]/60 hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                  <span className="text-[#34D399]">تم نسخ الرابط — الصقه في Chrome</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
                  <span>نسخ رابط التطبيق لفتحه في Chrome</span>
                </>
              )}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 min-h-[44px] w-full cursor-pointer rounded-lg bg-[#f97316] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#ea580c]"
        >
          حسناً
        </button>
      </div>
    </div>
  );
}
