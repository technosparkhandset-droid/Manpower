import React, { useState } from 'react';
import { Share2, Check, Copy } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface ShareButtonsProps {
  slug: string;
  fullName: string;
}

const ShareButtons: React.FC<ShareButtonsProps> = ({ slug, fullName }) => {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const profileUrl = `${window.location.origin}/#/workers/${slug}`;

  const trackShare = async (platform: string) => {
    try {
      await fetch(`/api/profiles/${slug}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform })
      });
    } catch {
      // silent catch
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(profileUrl).then(() => {
      setCopied(true);
      trackShare('native');
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const shareUrlFacebook = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(profileUrl)}`;
  const shareUrlWhatsApp = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${fullName} এর ডিজিটাল প্রোফাইল কার্ড দেখুন: ${profileUrl}`)}`;

  return (
    <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800" id="share-buttons-control">
      <h3 className="text-xs font-extrabold uppercase text-slate-900 dark:text-slate-100 tracking-wider mb-3 flex items-center gap-1.5 justify-center sm:justify-start">
        <Share2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
        <span>{t('share.label')}</span>
      </h3>
      
      <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
        {/* Copy Link */}
        <button
          type="button"
          onClick={handleCopy}
          className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border
            ${copied 
              ? 'bg-emerald-700 text-white border-emerald-700' 
              : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
            }
          `}
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? t('share.copied') : t('share.copyLink')}</span>
        </button>

        {/* Facebook */}
        <a
          href={shareUrlFacebook}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackShare('facebook')}
          className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 text-blue-900 dark:text-blue-300 transition-colors border border-blue-200 dark:border-blue-800 cursor-pointer"
        >
          <span>Facebook</span>
        </a>

        {/* WhatsApp */}
        <a
          href={shareUrlWhatsApp}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackShare('whatsapp')}
          className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-900 dark:text-emerald-300 transition-colors border border-emerald-200 dark:border-emerald-800 cursor-pointer"
        >
          <span>WhatsApp</span>
        </a>
      </div>
    </div>
  );
};

export default ShareButtons;
