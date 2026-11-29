import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useRealtime } from '../../context/RealtimeContext';

const RealTimeVisitorBadge: React.FC = () => {
  const { isBN } = useLanguage();
  const { liveVisitors } = useRealtime();

  return (
    <div
      className="hidden sm:flex fixed bottom-5 left-5 z-40 px-3.5 py-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg items-center gap-2.5"
      id="homepage-live-visitor-badge"
    >
      <span className="relative flex h-2.5 w-2.5 shrink-0">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
      </span>

      <div className="flex items-center gap-1.5 leading-none">
        <span className="text-slate-700 dark:text-slate-200 font-semibold font-bangla text-xs whitespace-nowrap">
          {isBN ? 'এখন লাইভ ভিজিটর:' : 'Live Visitors:'}
        </span>
        <span
          className="text-teal-700 dark:text-teal-400 font-mono text-sm font-bold tabular-nums"
          id="realtime-counter-value"
        >
          {liveVisitors}
        </span>
      </div>
    </div>
  );
};

export default RealTimeVisitorBadge;
