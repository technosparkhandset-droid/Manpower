import React, { useEffect, useState } from 'react';
import { ShieldCheck, Clock, MapPin, TrendingUp, Activity, Users, Map } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useRealtime } from '../../context/RealtimeContext';
import DistrictMapModal from './DistrictMapModal';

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
  const [mapOpen, setMapOpen] = useState(false);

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
  const showActivityFeed = activities.length >= 3;

  const formatNum = (n: number) =>
    isBN ? toBengaliDigits(n.toLocaleString('en-IN')) : n.toLocaleString('en-US');

  return (
    <section
      className="py-7 sm:py-8 bg-gray-50 dark:bg-gray-905 transition-colors duration-300 border-b border-gray-200 dark:border-gray-800"
      id="platform-realtime-stats"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-5">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-950 dark:text-white font-bangla tracking-tight">
            {isBN ? 'প্ল্যাটফর্মের নির্ভরযোগ্যতা ও সেবার মান' : 'Platform Reliability & Coverage'}
          </h2>
          <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla mt-0.5">
            {isBN
              ? 'সারা বাংলাদেশে NID যাচাইকৃত কর্মী নেটওয়ার্ক, দ্রুত রেসপন্স ও কাজ শেষে নিরাপদ পেমেন্টের নিশ্চয়তা।'
              : 'Nationwide NID-verified worker network, rapid response, and safe payment after completion.'}
          </p>
        </div>

        {/* 4 Authoritative Trust & Coverage Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-5">
          <div className="bg-white dark:bg-gray-850 p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-gray-800 shadow-xs flex flex-col items-center justify-center text-center">
            <div className="w-9 h-9 rounded-full bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 flex items-center justify-center mb-2 border border-amber-200/70 dark:border-amber-900/30">
              <MapPin className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla mb-0.5">
              {isBN ? 'জেলা কাভারেজ' : 'District Coverage'}
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white font-mono tabular-nums font-bangla">
              {isBN ? '৬৪ জেলা' : '64 Districts'}
            </span>
          </div>

          <div className="bg-white dark:bg-gray-850 p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-gray-800 shadow-xs flex flex-col items-center justify-center text-center">
            <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 flex items-center justify-center mb-2 border border-blue-200/70 dark:border-blue-900/30">
              <Clock className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla mb-0.5">
              {isBN ? 'গড় রেসপন্স সময়' : 'Avg Response Time'}
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white font-mono tabular-nums font-bangla">
              {isBN ? '৩০ মি.' : '30 Min'}
            </span>
          </div>

          <div className="bg-white dark:bg-gray-850 p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-gray-800 shadow-xs flex flex-col items-center justify-center text-center">
            <div className="w-9 h-9 rounded-full bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-400 flex items-center justify-center mb-2 border border-teal-200/70 dark:border-teal-900/30">
              <TrendingUp className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla mb-0.5">
              {isBN ? 'গ্রাহক ফি' : 'Customer Fee'}
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white font-mono tabular-nums">
              {isBN ? '০%' : '0%'}
            </span>
          </div>

          <div className="bg-white dark:bg-gray-850 p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-gray-800 shadow-xs flex flex-col items-center justify-center text-center">
            <div className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-2 border border-emerald-200/70 dark:border-emerald-900/30">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla mb-0.5">
              {isBN ? 'NID যাচাইকৃত কর্মী' : 'NID Verified Workers'}
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white font-mono tabular-nums">
              {isBN ? '১০০%' : '100%'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
          {/* Column A: Service Assurance & Payment Protection */}
          <div className={`${showActivityFeed ? 'md:col-span-4' : 'md:col-span-6'} bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-gray-800 p-4 sm:p-5 flex flex-col justify-between shadow-xs`}>
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-teal-800 dark:text-teal-400 font-bangla mb-2">
                <Users className="w-4 h-4 shrink-0" />
                <span>
                  {currentLive >= 5
                    ? isBN
                      ? 'এখন অনলাইনে আছেন'
                      : 'Currently Online'
                    : isBN
                    ? 'সার্ভিস রেডিনেস ও নিশ্চয়তা'
                    : 'Service Readiness & Guarantee'}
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
                    ? 'সকাল-সন্ধ্যা জরুরি সার্ভিস, NID যাচাইকৃত কর্মী ও ইন-অ্যাপ চ্যাট সাপোর্ট সচল। নিজে খুঁজতে না চাইলে ১ ক্লিকেই আমরাই সেরা কর্মী মিলিয়ে দিই।'
                    : 'Round-the-clock urgent dispatch, verified workers, and in-app chat support. Want us to pick for you? We match a pro in 1 click.'}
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

          {/* Column B: Either Recent Platform Activity (only when >= 3 events) OR Interactive Coverage Map Block */}
          {showActivityFeed ? (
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
              </div>
            </div>
          ) : (
            <div className="md:col-span-6 bg-slate-900 dark:bg-[#090d16] rounded-2xl border border-slate-800 text-white p-6 shadow-md flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-teal-300 font-bangla">
                  <Map className="w-4 h-4 shrink-0" />
                  <span>{isBN ? 'জেলাভিত্তিক সার্ভিস ও কাভারেজ' : 'District Service Coverage'}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-white font-bangla">
                  {isBN
                    ? 'আপনার জেলার বা থানার কর্মী ম্যাপ থেকে খুঁজুন'
                    : 'Browse Workers By Division & District Map'}
                </h3>
                <p className="text-xs text-slate-300 font-bangla leading-relaxed">
                  {isBN
                    ? 'কুষ্টিয়া, খুলনা, ঢাকা, রাজশাহী ও চট্টগ্রামসহ ৬৪ জেলার যেকোনো এলাকা বেছে কর্মী দেখুন — কোনো এলাকায় সরাসরি প্রোফাইল না থাকলে ১ ক্লিকে আমাদের কলব্যাক টিম ব্যবস্থা করে দেয়।'
                    : 'Pick any division or district from the 64-district map — if a trade is not yet listed locally, our dispatch team arranges one in 1 click.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setMapOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer font-bangla whitespace-nowrap"
                >
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span>{isBN ? '৬৪ জেলা ম্যাপ খুলুন' : 'Open 64-District Map'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <DistrictMapModal isOpen={mapOpen} onClose={() => setMapOpen(false)} />
    </section>
  );
};

export default PlatformActivityStats;
