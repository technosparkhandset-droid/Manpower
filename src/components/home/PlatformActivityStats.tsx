import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Clock, MapPin, TrendingUp, Activity, Users } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useRealtime } from '../../context/RealtimeContext';

interface StatsData {
  verifiedWorkersCount: number;
  activeJobsCount: number;
  activeAreasCount: number;
  successRate: string;
  visitorsToday: number;
  visitorsLive: number;
  registrationsToday?: number;
}

const toBengaliDigits = (val: string | number): string =>
  String(val).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);

const PlatformActivityStats: React.FC = () => {
  const { isBN } = useLanguage();
  const { liveVisitors } = useRealtime();
  const [stats, setStats] = useState<StatsData | null>(null);
  const [activities, setActivities] = useState<any[]>([]);

  const fetchStatsAndActivities = () => {
    fetch('/api/public/stats')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setStats(data);
          if (Array.isArray(data.activities)) {
            setActivities(data.activities);
          }
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchStatsAndActivities();
    const interval = setInterval(fetchStatsAndActivities, 15000);
    return () => clearInterval(interval);
  }, []);

  const currentLive = liveVisitors > 0 ? liveVisitors : (stats?.visitorsLive ?? 0);
  const regToday = stats?.registrationsToday ?? 0;
  const verifiedWorkersCount = stats?.verifiedWorkersCount ?? 0;
  const activeJobsCount = stats?.activeJobsCount ?? 0;
  const activeAreasCount = stats?.activeAreasCount ?? 0;

  const formatNum = (n: number) =>
    isBN ? toBengaliDigits(n.toLocaleString('en-IN')) : n.toLocaleString('en-US');

  return (
    <section
      className="py-12 bg-gray-50 dark:bg-gray-905 transition-colors duration-300 border-b border-gray-200 dark:border-gray-800"
      id="platform-realtime-stats"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white font-bangla tracking-tight">
              {isBN ? 'প্ল্যাটফর্মের নির্ভরযোগ্যতা ও কার্যক্রম' : 'Platform Reliability & Activity'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-bangla mt-1">
              {isBN
                ? 'সারা দেশের ৬৪ জেলায় যাচাইকৃত কর্মী নেটওয়ার্ক এবং সাম্প্রতিক কার্যক্রমের সারসংক্ষেপ।'
                : 'Summary of verified worker network coverage across 64 districts and recent activity.'}
            </p>
          </div>
          <Link
            to="/workers"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-teal-700 dark:hover:bg-teal-600 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-colors font-bangla self-start sm:self-auto"
          >
            <span>{isBN ? 'সব কর্মী দেখুন' : 'View All Workers'}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* 4-Stat Grid Area (Cold-Start Safe: avoids showing discouraging 0/1 numbers) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
          <div className="bg-white dark:bg-gray-850 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-gray-800 shadow-xs flex flex-col items-center justify-center text-center">
            <div className="w-11 h-11 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-3 border border-emerald-200/70 dark:border-emerald-900/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 font-bangla mb-1">
              {verifiedWorkersCount >= 5
                ? isBN
                  ? 'যাচাইকৃত কর্মী'
                  : 'Verified Workers'
                : isBN
                ? 'NID ও দক্ষতা যাচাই'
                : 'NID Verification'}
            </span>
            <span className="text-3xl sm:text-4xl font-extrabold text-slate-950 dark:text-white font-mono tabular-nums">
              {verifiedWorkersCount >= 5
                ? formatNum(verifiedWorkersCount)
                : isBN
                ? '১০০%'
                : '100%'}
            </span>
          </div>

          <div className="bg-white dark:bg-gray-850 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-gray-800 shadow-xs flex flex-col items-center justify-center text-center">
            <div className="w-11 h-11 rounded-full bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 flex items-center justify-center mb-3 border border-blue-200/70 dark:border-blue-900/30">
              <Clock className="w-5 h-5" />
            </div>
            <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 font-bangla mb-1">
              {activeJobsCount >= 5
                ? isBN
                  ? 'চলমান কাজ'
                  : 'Active Jobs'
                : isBN
                ? 'গড় রেসপন্স সময়'
                : 'Avg Response'}
            </span>
            <span className="text-3xl sm:text-4xl font-extrabold text-slate-950 dark:text-white font-mono tabular-nums font-bangla">
              {activeJobsCount >= 5
                ? formatNum(activeJobsCount)
                : isBN
                ? '~৫ মি.'
                : '~5 Min'}
            </span>
          </div>

          <div className="bg-white dark:bg-gray-850 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-gray-800 shadow-xs flex flex-col items-center justify-center text-center">
            <div className="w-11 h-11 rounded-full bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 flex items-center justify-center mb-3 border border-amber-200/70 dark:border-amber-900/30">
              <MapPin className="w-5 h-5" />
            </div>
            <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 font-bangla mb-1">
              {isBN ? 'সার্ভিস নেটওয়ার্ক' : 'Service Coverage'}
            </span>
            <span className="text-3xl sm:text-4xl font-extrabold text-slate-950 dark:text-white font-mono tabular-nums font-bangla">
              {activeAreasCount >= 5
                ? formatNum(activeAreasCount)
                : isBN
                ? '৬৪ জেলা'
                : '64 Dist.'}
            </span>
          </div>

          <div className="bg-white dark:bg-gray-850 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-gray-800 shadow-xs flex flex-col items-center justify-center text-center">
            <div className="w-11 h-11 rounded-full bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-400 flex items-center justify-center mb-3 border border-teal-200/70 dark:border-teal-900/30">
              <TrendingUp className="w-5 h-5" />
            </div>
            <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 font-bangla mb-1">
              {isBN ? 'গ্রাহক প্ল্যাটফর্ম ফি' : 'Customer Platform Fee'}
            </span>
            <span className="text-3xl sm:text-4xl font-extrabold text-slate-950 dark:text-white font-mono tabular-nums">
              {isBN ? '০%' : '0%'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
          {/* Column A: Service Assurance / Active Network Summary */}
          <div className="md:col-span-4 bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-gray-800 p-6 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-teal-800 dark:text-teal-400 font-bangla mb-2">
                <Users className="w-4 h-4 shrink-0" />
                <span>
                  {currentLive >= 5
                    ? isBN
                      ? 'এখন অনলাইনে আছেন'
                      : 'Currently Online'
                    : isBN
                    ? 'সার্ভিস রেডিনেস'
                    : 'Service Readiness'}
                </span>
              </div>

              <div className="my-3">
                <span className="text-4xl sm:text-5xl font-black text-slate-950 dark:text-white font-mono tabular-nums font-bangla">
                  {currentLive >= 5 ? formatNum(currentLive) : isBN ? '২৪/৭' : '24/7'}
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla mt-2 leading-relaxed">
                  {currentLive >= 5
                    ? isBN
                      ? 'এই মুহূর্তে গ্রাহক ও কর্মীরা প্ল্যাটফর্মে ব্রাউজ করছেন।'
                      : 'Citizens and workers currently browsing the directory.'
                    : isBN
                    ? 'সকাল-সন্ধ্যা জরুরি সার্ভিস, যাচাইকৃত কর্মী ও ইন-অ্যাপ চ্যাট সাপোর্ট সচল।'
                    : 'Round-the-clock urgent dispatch, verified workers, and in-app chat support.'}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-gray-800 space-y-2">
              <div className="flex justify-between items-center text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                <span>{isBN ? 'কাজ শেষে পেমেন্ট সুরক্ষা:' : 'Safe Payment After Work:'}</span>
                <span className="font-mono text-sm text-emerald-700 dark:text-emerald-400">
                  {isBN ? '১০০% নিরাপদ' : '100% Protected'}
                </span>
              </div>
              {regToday >= 3 ? (
                <div className="flex justify-between items-center text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                  <span>{isBN ? 'আজ নতুন নিবন্ধন:' : 'Joined Today:'}</span>
                  <span className="font-mono text-sm text-teal-800 dark:text-teal-400 tabular-nums">
                    {formatNum(regToday)}
                  </span>
                </div>
              ) : (
                <div className="flex justify-between items-center text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                  <span>{isBN ? 'গ্রাহক সন্তুষ্টির হার:' : 'Satisfaction Rate:'}</span>
                  <span className="font-mono text-sm text-teal-800 dark:text-teal-400 tabular-nums">
                    {isBN ? toBengaliDigits(stats?.successRate ?? '100%') : (stats?.successRate ?? '100%')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Column B: Recent Platform Updates */}
          <div className="md:col-span-8 bg-slate-900 dark:bg-[#090d16] rounded-2xl border border-slate-800 text-white p-6 shadow-md flex flex-col justify-between">
            <div className="flex justify-between items-center pb-3.5 border-b border-white/10 mb-4">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-teal-400 shrink-0" />
                <h3 className="text-sm font-bold text-white font-bangla">
                  {isBN ? 'সাম্প্রতিক কার্যক্রম ও আপডেট' : 'Recent Platform Activity'}
                </h3>
              </div>
              <span className="text-xs font-semibold text-slate-300 font-bangla">
                {isBN ? 'সর্বশেষ আপডেট' : 'Latest Updates'}
              </span>
            </div>

            <div className="space-y-3 max-h-[240px] overflow-y-auto custom-scrollbar pr-1">
              {activities.map((evt, idx) => {
                const displayTime = evt.timestamp
                  ? (() => {
                      const diff = Date.now() - evt.timestamp;
                      if (diff < 60000) return isBN ? 'এইমাত্র' : 'just now';
                      const mins = Math.floor(diff / 60000);
                      if (mins < 60) return isBN ? `${toBengaliDigits(mins)} মিনিট আগে` : `${mins} mins ago`;
                      const hours = Math.floor(mins / 60);
                      if (hours < 24) return isBN ? `${toBengaliDigits(hours)} ঘণ্টা আগে` : `${hours} hours ago`;
                      const days = Math.floor(hours / 24);
                      return isBN ? `${toBengaliDigits(days)} দিন আগে` : `${days} days ago`;
                    })()
                  : evt.time;

                return (
                  <div
                    key={evt.id || idx}
                    className="flex justify-between items-start gap-4 text-xs font-bangla border-b border-white/10 pb-2.5 last:border-0"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-amber-300 mr-1.5">{evt.name}</span>
                      <span className="text-slate-100 font-medium">
                        {isBN ? evt.actionBn : evt.actionEn}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-300 whitespace-nowrap shrink-0 tabular-nums">
                      {displayTime}
                    </span>
                  </div>
                );
              })}
              {activities.length === 0 && (
                <p className="text-xs text-slate-300 text-center py-4 font-bangla">
                  {isBN ? 'কোনো সাম্প্রতিক কার্যক্রম নেই' : 'No recent updates yet'}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PlatformActivityStats;
