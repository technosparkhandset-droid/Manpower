import React, { useState } from 'react';
import { Download, CheckCircle2, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useLanguage } from '../../context/LanguageContext';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  className = '',
}) => {
  const { isBN } = useLanguage();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300 font-bangla ${className}`}
      >
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>{isBN ? 'অফলাইন অ্যাপ ইনস্টলড' : 'Offline App Installed'}</span>
      </span>
    );
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        setShowGuideModal(true);
      }
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold transition-all cursor-pointer shadow-sm border border-slate-700/60 font-bangla ${className}`}
      >
        <Download className="w-4 h-4 text-emerald-400 shrink-0" />
        <span className="text-left leading-tight">
          {!compact && (
            <span className="block text-[10px] text-emerald-300 font-semibold">
              {isBN ? '১ ক্লিকে অফলাইনে ইনস্টল' : '1-Click Offline Install'}
            </span>
          )}
          <span className="font-bold">
            {isBN ? 'PWA অ্যাপ ডাউনলোড করুন' : 'Install Offline PWA App'}
          </span>
        </span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white font-bangla">
                  {isIOS
                    ? isBN
                      ? 'iPhone / iPad-এ ইনস্টল করুন'
                      : 'Install on iPhone / iPad'
                    : isBN
                    ? 'অফলাইন PWA অ্যাপ ইনস্টল গাইড'
                    : 'Install Offline PWA App'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 space-y-2 font-bangla list-decimal pl-4">
                <li>
                  {isBN
                    ? 'Safari ব্রাউজারের নিচে Share আইকনে ট্যাপ করুন।'
                    : 'Tap the Share button in Safari.'}
                </li>
                <li>
                  {isBN
                    ? 'নিচে স্ক্রল করে "Add to Home Screen" বাটনে ট্যাপ করুন।'
                    : 'Scroll down and tap "Add to Home Screen".'}
                </li>
              </ol>
            ) : (
              <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 space-y-2 font-bangla">
                <p>
                  {isBN
                    ? 'ব্রাউজারের উপরের অ্যাড্রেস বারের ডানদিকে থাকা "Install App" আইকন অথবা মেনু (⋮) থেকে "Add to Home screen / Install ManpowerHub" সিলেক্ট করলেই ১ ক্লিকে অফলাইনে অ্যাপ ইনস্টল হবে।'
                    : 'Click the Install icon in your browser address bar or open browser menu (⋮) → "Install ManpowerHub" / "Add to Home Screen".'}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer font-bangla"
            >
              {isBN ? 'ঠিক আছে' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default PWAInstallButton;
