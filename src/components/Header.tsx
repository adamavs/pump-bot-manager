import { Download, FileSpreadsheet, Loader2 } from 'lucide-react';

interface HeaderProps {
  onExportExcel: () => void;
  isExporting: boolean;
  showInstallButton: boolean;
  onInstallClick: () => void;
}

export function Header({
  onExportExcel,
  isExporting,
  showInstallButton,
  onInstallClick,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-[#222733] bg-[#0B0D11]/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-2.5 px-3 sm:px-6 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#dashboard"
          className="flex shrink-0 items-center gap-2 whitespace-nowrap text-[#F4F6F9] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f97316]"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f97316] text-[#0B0D11]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 17l5-5 4 4 7-9" />
              <path d="M15 7h5v5" />
            </svg>
          </span>
          <span className="text-base font-extrabold tracking-tight sm:text-lg">PUMP BOT</span>
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden items-center gap-6 text-sm font-medium text-[#9CA3AF] lg:flex"
        >
          <a
            href="#dashboard"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#F4F6F9]"
          >
            الإحصائيات
          </a>
          <a
            href="#trade-form"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#F4F6F9]"
          >
            تسجيل صفقة
          </a>
          <a
            href="#performance"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#F4F6F9]"
          >
            الأداء
          </a>
          <a
            href="#trade-log"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#F4F6F9]"
          >
            سجل الصفقات
          </a>
        </nav>

        {/* Zone 3: Prominent Orange Install App Button + Excel Export */}
        <div className="flex shrink-0 items-center gap-2">
          {showInstallButton && (
            <button
              type="button"
              data-testid="pwa-install-btn"
              onClick={onInstallClick}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#f97316] px-3 py-2 text-xs font-bold text-white shadow-sm shadow-[#f97316]/25 transition-all hover:bg-[#ea580c] active:scale-[0.98] sm:px-4 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f97316]"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>تثبيت التطبيق</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExportExcel}
            disabled={isExporting}
            className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2A3040] bg-[#1A1E28] px-2.5 py-2 text-xs font-bold text-[#F4F6F9] transition-colors hover:border-[#f97316]/60 hover:bg-[#222733] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:px-3.5 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f97316]"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#f97316]" aria-hidden="true" />
            ) : (
              <FileSpreadsheet className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">تصدير Excel (.xlsx)</span>
            <span className="sm:hidden">Excel</span>
          </button>
        </div>
      </div>
    </header>
  );
}
