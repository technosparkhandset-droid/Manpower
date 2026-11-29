import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Zap,
  Snowflake,
  Wind,
  Droplets,
  Laptop,
  Paintbrush,
  Hammer,
  ChevronDown,
  ChevronUp,
  PlusCircle,
  ArrowRight,
  HardHat,
  Truck,
  Sparkles,
  Sprout,
  Flame,
  ShieldCheck,
  Car,
  Briefcase,
  HeartPulse,
  GraduationCap,
  Building2,
  MapPin,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';

interface HeroSectionProps {
  onOpenPostJob: (opts?: { title?: string; category?: string; budget?: string }) => void;
}

const CATEGORY_ICON_MAP: Record<string, { icon: React.ComponentType<{ className?: string }>; accent: string }> = {
  mason: { icon: HardHat, accent: 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/40' },
  construction: { icon: HardHat, accent: 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/40' },
  electrician: { icon: Zap, accent: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40' },
  plumber: { icon: Droplets, accent: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40' },
  welder: { icon: Flame, accent: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40' },
  digital_service: { icon: Laptop, accent: 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800' },
  computer: { icon: Laptop, accent: 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800' },
  technical_repair: { icon: Wind, accent: 'text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/40' },
  ac_technician: { icon: Snowflake, accent: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40' },
  cleaner: { icon: Sparkles, accent: 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/40' },
  driver: { icon: Car, accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40' },
  painter: { icon: Paintbrush, accent: 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/40' },
  carpenter: { icon: Hammer, accent: 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40' },
  security_guard: { icon: ShieldCheck, accent: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40' },
  gardener: { icon: Sprout, accent: 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950/40' },
  delivery: { icon: Truck, accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40' },
  office_support: { icon: Briefcase, accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40' },
  emergency_services: { icon: HeartPulse, accent: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40' },
  training_development: { icon: GraduationCap, accent: 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/40' },
  contractor: { icon: Building2, accent: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40' },
};

const KUSHTIA_QUICK_AREAS = [
  { bn: 'কুষ্টিয়া সদর', en: 'Kushtia Sadar', query: 'district=Kushtia&search=কুষ্টিয়া' },
  { bn: 'ভেড়ামারা', en: 'Bheramara', query: 'district=Kushtia&search=ভেড়ামারা' },
  { bn: 'কুমারখালী', en: 'Kumarkhali', query: 'district=Kushtia&search=কুমারখালী' },
  { bn: 'খোকসা', en: 'Khoksa', query: 'district=Kushtia&search=খোকসা' },
  { bn: 'মিরপুর', en: 'Mirpur', query: 'district=Kushtia&search=মিরপুর' },
  { bn: 'দৌলতপুর', en: 'Daulatpur', query: 'district=Kushtia&search=দৌলতপুর' },
];

const HeroSection: React.FC<HeroSectionProps> = ({ onOpenPostJob }) => {
  const { t, isBN } = useLanguage();
  const { settings, categoryCounts } = useSiteSettings();
  const navigate = useNavigate();

  const [roleTab, setRoleTab] = useState<'seeker' | 'worker'>('seeker');
  const [query, setQuery] = useState('');
  const [showAllCats, setShowAllCats] = useState(false);
  const [activeToday, setActiveToday] = useState(0);
  const [activeDistricts, setActiveDistricts] = useState(0);
  const [totalWorkersLabel, setTotalWorkersLabel] = useState(isBN ? '০' : '0');
  const [recentJoinText, setRecentJoinText] = useState(
    isBN ? 'সর্বশেষ নিবন্ধিত কর্মী ও কাজের আপডেট' : 'Latest worker & job activity updates'
  );

  useEffect(() => {
    fetch('/api/public/stats')
      .then((r) => r.json())
      .then((data) => {
        if (data?.success) {
          setActiveToday(Number(data.activeTodayCount ?? 0));
          setActiveDistricts(Number(data.activeAreasCount ?? 0));
          if (data.activities && data.activities.length > 0) {
            const first = data.activities[0];
            if (first?.name) {
              setRecentJoinText(
                `${first.name} ${isBN ? first.actionBn : first.actionEn}`
              );
            }
          }
          const totalNum = Number(data.totalArtisansCount ?? data.verifiedWorkersCount ?? 0);
          setTotalWorkersLabel(
            isBN ? totalNum.toLocaleString('bn-BD') : totalNum.toLocaleString('en-US')
          );
        }
      })
      .catch(() => {});
  }, [isBN]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/workers?search=${encodeURIComponent(query.trim())}`);
    } else {
      navigate('/workers');
    }
  };

  const allDynamicCategories = settings.dynamicCategories || [];
  const primaryCats = allDynamicCategories.filter((c) => c.featuredOnHero !== false).slice(0, 11);
  const extraCats = allDynamicCategories.filter((c) => !primaryCats.some((p) => p.key === c.key));
  const visibleCategories = showAllCats ? allDynamicCategories : primaryCats;

  return (
    <section
      className="relative bg-slate-50 dark:bg-gray-950 border-b border-slate-200/80 dark:border-slate-800 pt-8 pb-12 sm:pt-12 sm:pb-16"
      id="hero-section"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Platform 2026 Identity Line & Role Switcher */}
        <div className="flex flex-col items-center gap-3 mb-6">
          <p className="text-xs sm:text-sm font-extrabold tracking-wide text-teal-800 dark:text-teal-400 font-bangla text-center">
            {isBN ? settings.platformBadgeBN : settings.platformBadgeEN}
          </p>
          <div
            className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-xs"
            role="tablist"
            aria-label={isBN ? 'ভূমিকা নির্বাচন' : 'Select user role'}
          >
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'seeker'}
              onClick={() => setRoleTab('seeker')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla ${
                roleTab === 'seeker'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isBN ? 'কর্মী খুঁজছি' : 'Looking for Workers'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'worker'}
              onClick={() => setRoleTab('worker')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla ${
                roleTab === 'worker'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isBN ? 'আমি কর্মী / ঠিকাদার' : 'I am a Worker / Contractor'}
            </button>
          </div>
        </div>

        {/* Main Hero Block */}
        {roleTab === 'seeker' ? (
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-3xl sm:text-5xl font-bold text-slate-950 dark:text-white tracking-tight leading-tight font-bangla text-balance mb-3">
              {isBN ? settings.heroTitleBN : settings.heroTitleEN}
            </h1>
            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 font-bangla max-w-3xl mx-auto mb-1.5">
              {isBN ? settings.heroSubtitleBN : settings.heroSubtitleEN}
            </p>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-bangla max-w-2xl mx-auto mb-6 font-medium">
              {isBN ? settings.heroSubDescBN : settings.heroSubDescEN}
            </p>

            {/* Primary Search Input */}
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-2xl mx-auto flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm mb-3"
            >
              <div className="flex-1 relative">
                <Search className="w-5 h-5 text-slate-600 dark:text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('hero.searchPlaceholder')}
                  className="w-full pl-11 pr-4 py-3 bg-transparent text-sm sm:text-base text-slate-950 dark:text-white placeholder:text-slate-600 dark:placeholder:text-slate-400 focus:outline-none font-bangla"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-2 font-bangla"
              >
                <span>{t('hero.searchBtn')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Kushtia Quick Area Selector */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 mb-4">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-800 dark:text-teal-400 font-bangla mr-1">
                <MapPin className="w-3.5 h-3.5" />
                {isBN ? 'কুষ্টিয়া ও এলাকা:' : 'Kushtia Quick Areas:'}
              </span>
              {KUSHTIA_QUICK_AREAS.map((area) => (
                <button
                  key={area.en}
                  type="button"
                  onClick={() => navigate(`/workers?${area.query}`)}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-700 hover:border-teal-600 text-[11px] font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer font-bangla"
                >
                  {isBN ? area.bn : area.en}
                </button>
              ))}
              <button
                type="button"
                onClick={() => navigate('/workers')}
                className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-[11px] font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-100 transition-colors cursor-pointer font-bangla"
              >
                {isBN ? 'সারা বাংলাদেশ (৬৪ জেলা)' : 'All 64 Districts'}
              </button>
            </div>

            <p className="text-xs sm:text-sm text-teal-800 dark:text-teal-400 font-semibold font-bangla tabular-nums mb-8">
              {isBN
                ? `আজ সক্রিয় ${activeToday.toLocaleString('bn-BD')} জন কর্মী · সক্রিয় ${activeDistricts.toLocaleString('bn-BD')}টি জেলায়`
                : `${activeToday} workers active today · Across ${activeDistricts} active districts`}
            </p>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto text-center bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 mb-8 shadow-xs">
            <h1 className="text-2xl sm:text-4xl font-bold text-slate-950 dark:text-white tracking-tight font-bangla text-balance mb-3">
              {isBN
                ? 'দক্ষ কর্মী বা ঠিকাদারি টিম? আপনার এলাকার কাজ ও প্রজেক্টে যুক্ত হোন'
                : 'Skilled Worker or Contracting Team? Reach Local & Enterprise Clients'}
            </h1>
            <p className="text-sm text-slate-700 dark:text-slate-300 font-bangla mb-6">
              {isBN
                ? 'বিনা খরচে প্রোফাইল তৈরি করুন, পরিচয় যাচাই ব্যাজ নিন, গ্রাহকের কাজের অনুরোধ গ্রহণ করুন এবং ভবিষ্যতের বাল্ক কর্মী সাপ্লাই ঠিকাদারি নেটওয়ার্কে অংশীদার হোন।'
                : 'Create your free profile, earn a verification badge, receive direct client requests, and join our upcoming bulk manpower contracting network.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/auth?mode=register')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla"
              >
                <span>{isBN ? 'কর্মী হিসেবে যোগ দিন' : 'Join as a Worker'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/jobs')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla"
              >
                <span>{isBN ? 'চলমান কাজ দেখুন' : 'Browse Open Jobs'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/30 hover:bg-teal-100 text-teal-800 dark:text-teal-300 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla"
              >
                <span>{isBN ? 'ঠিকাদারি / মার্চেন্ট পার্টনার' : 'B2B Contractor / Merchant'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Dynamic Service Categories Grid + Sub-categories */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 mb-4">
          {visibleCategories.map((cat) => {
            const iconMeta = CATEGORY_ICON_MAP[cat.key] || {
              icon: Briefcase,
              accent: 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/40',
            };
            const Icon = iconMeta.icon;
            const displayCount =
              typeof categoryCounts[cat.key] === 'number'
                ? categoryCounts[cat.key]
                : cat.badgeCount || 0;
            const subs = isBN ? cat.subCategoriesBN : cat.subCategoriesEN;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => navigate(`/workers?category=${encodeURIComponent(cat.key)}`)}
                title={subs?.join(' · ')}
                className="group flex flex-col items-center justify-center p-3.5 rounded-xl bg-white dark:bg-gray-850 border border-slate-200/80 dark:border-slate-800 hover:border-teal-600 dark:hover:border-teal-500 transition-all text-center cursor-pointer bento-card-glow"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 transition-transform group-hover:scale-105 ${iconMeta.accent}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white font-bangla leading-snug">
                  {isBN ? cat.labelBN : cat.labelEN}
                </span>
                {subs && subs.length > 0 && (
                  <span className="text-[10px] text-slate-700 dark:text-slate-300 font-bangla truncate max-w-full mt-0.5">
                    {subs.slice(0, 2).join(', ')}
                  </span>
                )}
                <span className="text-[11px] text-teal-700 dark:text-teal-400 font-semibold tabular-nums mt-0.5 font-bangla">
                  {isBN ? `${displayCount.toLocaleString('bn-BD')} জন` : `${displayCount} pros`}
                </span>
              </button>
            );
          })}

          {extraCats.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAllCats((prev) => !prev)}
              className="flex flex-col items-center justify-center p-3.5 rounded-xl bg-slate-100/80 dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-600 text-slate-700 dark:text-slate-300 transition-colors text-center cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center mb-2">
                {showAllCats ? (
                  <ChevronUp className="w-5 h-5 text-teal-700 dark:text-teal-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-teal-700 dark:text-teal-400" />
                )}
              </div>
              <span className="text-xs sm:text-sm font-semibold font-bangla">
                {showAllCats
                  ? isBN
                    ? 'কম দেখুন'
                    : 'Show Less'
                  : isBN
                  ? `আরও ${extraCats.length.toLocaleString('bn-BD')}টি`
                  : `${extraCats.length} More`}
              </span>
              <span className="text-[11px] text-slate-700 dark:text-slate-300 font-bangla mt-0.5">
                {isBN ? 'সকল পেশা ও সেবা' : 'All trades'}
              </span>
            </button>
          )}
        </div>

        {/* Quick Post Job Bar */}
        <div className="bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div className="space-y-0.5">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white font-bangla">
              {isBN
                ? 'সমস্যা বা কাজের চাহিদা লিখুন — কর্মীরাই যোগাযোগ করবেন'
                : 'Describe your job — local skilled workers will reach out'}
            </h2>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla">
              {isBN
                ? 'কোনো লগইন ছাড়াই ও বিনা খরচে নির্মাণ, ইলেকট্রিক, প্লাম্বিং, ওয়েল্ডিং বা যেকোনো কাজের পোস্ট করুন।'
                : 'Post any job request without mandatory login at zero platform fee.'}
            </p>
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onOpenPostJob()}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-teal-700 hover:bg-slate-800 dark:hover:bg-teal-600 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{isBN ? 'কাজ পোস্ট করুন' : 'Post a Job'}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/jobs')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla"
            >
              <span>{isBN ? 'লাইভ জব বোর্ড' : 'Job Board'}</span>
            </button>
          </div>
        </div>

        {/* Scale Metrics + Live Recent Join Strip */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 py-4 px-5 rounded-xl bg-white dark:bg-gray-850 border border-slate-200/80 dark:border-slate-800 mb-6">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm font-bangla">
            <div>
              <span className="font-bold text-slate-950 dark:text-white tabular-nums text-base mr-1.5">
                {totalWorkersLabel}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {isBN ? 'দক্ষ কর্মী' : 'Workers'}
              </span>
            </div>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              ·
            </span>
            <div>
              <span className="font-bold text-slate-950 dark:text-white tabular-nums text-base mr-1.5">
                {isBN ? activeDistricts.toLocaleString('bn-BD') : activeDistricts}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {isBN ? 'সক্রিয় জেলা' : 'Active Districts'}
              </span>
            </div>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              ·
            </span>
            <div>
              <span className="font-bold text-slate-950 dark:text-white tabular-nums text-base mr-1.5">
                {isBN
                  ? allDynamicCategories.length.toLocaleString('bn-BD')
                  : allDynamicCategories.length}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {isBN ? 'ধরনের সেবা ও ট্রেড' : 'Service Trades'}
              </span>
            </div>
          </div>

          <div className="text-xs text-slate-600 dark:text-slate-300 font-bangla truncate lg:text-right">
            {recentJoinText}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
