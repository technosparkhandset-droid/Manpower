import React, { useEffect, useState } from 'react';
import { BellRing, ArrowRight, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import GuestTrackerModal from './GuestTrackerModal';

const GuestProposalNotifier: React.FC = () => {
  const { isBN } = useLanguage();
  const [alertInfo, setAlertInfo] = useState<{
    query: string;
    totalProposals: number;
    jobTitle: string;
  } | null>(null);
  const [dismissedCount, setDismissedCount] = useState<number>(0);
  const [trackerOpen, setTrackerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const checkProposals = async () => {
      let query = '';
      try {
        query = (localStorage.getItem('mh_last_track_query') || '').trim();
      } catch {
        return;
      }
      if (!query || query.length < 4) return;

      try {
        const res = await fetch(`/api/public/track?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        if (!active || !data?.success || !data?.data?.jobs) return;

        const jobs: Array<{ id: string; title: string; proposalsCount?: number; status?: string }> =
          data.data.jobs;
        const openJobs = jobs.filter((j) => j.status === 'open');
        const totalProposals = openJobs.reduce((acc, j) => acc + (j.proposalsCount || 0), 0);
        if (totalProposals <= 0) return;

        const seenKey = `mh_seen_proposals_${query}`;
        const seenCount = Number(localStorage.getItem(seenKey) || '0');
        if (totalProposals > seenCount && totalProposals > dismissedCount) {
          setAlertInfo({
            query,
            totalProposals,
            jobTitle: openJobs[0]?.title || '',
          });
        }
      } catch {
        // ignore silent poll error
      }
    };

    checkProposals();
    const timer = window.setInterval(checkProposals, 30000);
    const onFocus = () => checkProposals();
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [dismissedCount]);

  const markSeen = (count: number, query: string) => {
    try {
      localStorage.setItem(`mh_seen_proposals_${query}`, String(count));
    } catch {
      // ignore storage error
    }
    setDismissedCount(count);
    setAlertInfo(null);
  };

  return (
    <>
      {alertInfo && (
        <div
          className="fixed top-20 right-3 sm:right-5 z-40 max-w-sm bg-slate-900 dark:bg-slate-800 text-white rounded-2xl border border-teal-500/60 shadow-2xl p-3.5 flex items-start gap-3 animate-slide-up"
          role="status"
        >
          <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 mt-0.5">
            <BellRing className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="text-xs font-extrabold font-bangla leading-snug">
              {isBN
                ? 'আপনার কাজের জন্য নতুন দর এসেছে — দেখুন'
                : 'New quote received for your job — check now'}
            </p>
            {alertInfo.jobTitle && (
              <p className="text-[11px] text-slate-300 font-bangla truncate">
                {alertInfo.jobTitle}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                markSeen(alertInfo.totalProposals, alertInfo.query);
                setTrackerOpen(true);
              }}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-300 hover:underline cursor-pointer font-bangla"
            >
              <span>{isBN ? 'দর ও স্ট্যাটাস দেখুন' : 'View Proposals'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => markSeen(alertInfo.totalProposals, alertInfo.query)}
            aria-label="Dismiss notification"
            className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <GuestTrackerModal
        isOpen={trackerOpen}
        onClose={() => setTrackerOpen(false)}
        initialQuery={alertInfo?.query || (typeof localStorage !== 'undefined' ? localStorage.getItem('mh_last_track_query') || '' : '')}
      />
    </>
  );
};

export default GuestProposalNotifier;
