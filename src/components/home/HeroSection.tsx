import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Zap,
  Snowflake,
  Wind,
  Droplets,
  Laptop,
  Paintbrush,
  Hammer,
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
  LocateFixed,
  Home,
  Wrench,
  TrendingUp,
  Mic,
  Camera,
  Users,
  Store,
  Calendar,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import SearchBarWithHistory from '../common/SearchBarWithHistory';
import { detectNearestDistrict } from '../../utils/geoDistrict';
import { getServiceEstimate } from '../../data/serviceEstimates';
import { Job } from '../../types';
import EmergencyCallbackCard from './EmergencyCallbackCard';

interface HeroSectionProps {
  onOpenPostJob: (opts?: { title?: string; category?: string; budget?: string; urgent?: boolean }) => void;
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
  event_catering: { icon: Calendar, accent: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40' },
  shop_office_support: { icon: Store, accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40' },
  personal_care_help: { icon: Users, accent: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40' },
  education_tutoring: { icon: GraduationCap, accent: 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/40' },
  apprentice_helper: { icon: Wrench, accent: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40' },
  digital_micro_work: { icon: Laptop, accent: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40' },
};

const HERO_DISTRICT_OPTIONS = [
  { value: '', bn: 'সব এলাকা', en: 'All Areas' },
  { value: 'Kushtia', bn: 'কুষ্টিয়া', en: 'Kushtia' },
  { value: 'Dhaka', bn: 'ঢাকা', en: 'Dhaka' },
  { value: 'Khulna', bn: 'খুলনা', en: 'Khulna' },
  { value: 'Chattogram', bn: 'চট্টগ্রাম', en: 'Chattogram' },
  { value: 'Rajshahi', bn: 'রাজশাহী', en: 'Rajshahi' },
  { value: 'Sylhet', bn: 'সিলেট', en: 'Sylhet' },
  { value: 'Barishal', bn: 'বরিশাল', en: 'Barishal' },
  { value: 'Rangpur', bn: 'রংপুর', en: 'Rangpur' },
];

const PROBLEM_QUICK_CHIPS = [
  {
    key: 'ac_cooling',
    category: 'ac_technician',
    bn: 'এসি ঠান্ডা হচ্ছে না',
    en: 'AC Not Cooling',
  },
  {
    key: 'pipe_leak',
    category: 'plumber',
    bn: 'কলের লাইন লিক',
    en: 'Pipe / Tap Leak',
  },
  {
    key: 'short_circuit',
    category: 'electrician',
    bn: 'শর্ট সার্কিট/সুইচ',
    en: 'Short Circuit / Switch',
  },
  {
    key: 'fan_motor',
    category: 'technical_repair',
    bn: 'ফ্যান/মোটর সমস্যা',
    en: 'Fan / Motor Repair',
  },
];

const HeroSection: React.FC<HeroSectionProps> = ({ onOpenPostJob }) => {
  const { t, isBN } = useLanguage();
  const { settings, categoryCounts } = useSiteSettings();
  const navigate = useNavigate();

  const [roleTab, setRoleTab] = useState<'seeker' | 'worker'>('seeker');
  const [query, setQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [locError, setLocError] = useState('');
  const [heroLiveJobs, setHeroLiveJobs] = useState<Job[]>([]);
  const [callbackHighlighted, setCallbackHighlighted] = useState(false);

  const desktopCallbackPhoneRef = useRef<HTMLInputElement | null>(null);
  const mobileCallbackPhoneRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetch('/api/jobs?status=open&limit=2')
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.data)) {
          setHeroLiveJobs(data.data.slice(0, 2));
        }
      })
      .catch(() => {});
  }, []);

  const handleRunSearch = (searchText: string) => {
    const trimmed = searchText.trim();
    const params = new URLSearchParams();
    if (selectedDistrict) params.set('district', selectedDistrict);
    if (trimmed) params.set('search', trimmed);
    const qs = params.toString();
    navigate(qs ? `/workers?${qs}` : '/workers');
  };

  const handleFocusEmergencyCallback = () => {
    setCallbackHighlighted(true);
    window.setTimeout(() => setCallbackHighlighted(false), 2400);
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
    const targetInput = isDesktop ? desktopCallbackPhoneRef.current : mobileCallbackPhoneRef.current;
    if (targetInput) {
      targetInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => targetInput.focus(), 250);
    } else {
      onOpenPostJob({
        urgent: true,
        title: isBN ? 'আজই জরুরি কর্মী প্রয়োজন' : 'Urgent Worker Needed Today',
      });
    }
  };

  const handleAutoLocate = async () => {
    setLocError('');
    setDetectingLoc(true);
    try {
      const geo = await detectNearestDistrict(isBN);
      try {
        localStorage.setItem('mh_preferred_district', JSON.stringify({ division: geo.division, district: geo.district }));
      } catch {
        // ignore storage error
      }
      navigate(
        `/workers?division=${encodeURIComponent(geo.division)}&district=${encodeURIComponent(
          geo.district
        )}`
      );
    } catch (err: any) {
      setLocError(
        err?.message ||
          (isBN ? 'লোকেশন শনাক্ত করা যায়নি।' : 'Unable to detect location.')
      );
    } finally {
      setDetectingLoc(false);
    }
  };

  const allDynamicCategories = settings.dynamicCategories || [];
  const sortedForHero = [...allDynamicCategories].sort((a, b) => {
    const ca = typeof categoryCounts[a.key] === 'number' ? categoryCounts[a.key] : 0;
    const cb = typeof categoryCounts[b.key] === 'number' ? categoryCounts[b.key] : 0;
    if ((ca > 0) !== (cb > 0)) return cb > 0 ? 1 : -1;
    return Number(b.featuredOnHero !== false) - Number(a.featuredOnHero !== false);
  });
  const primaryCats = sortedForHero.slice(0, 3);
  const extraCount = Math.max(0, allDynamicCategories.length - primaryCats.length);
  const visibleCategories = primaryCats;

  const renderQuoteBanner = () => (
    <div className="bg-amber-50/95 dark:bg-amber-950/30 rounded-2xl border border-amber-200 dark:border-amber-800/70 p-3.5 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-extrabold text-slate-950 dark:text-white font-bangla flex items-center gap-1.5 truncate">
          <Camera className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
          <Mic className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
          <span className="truncate">
            {isBN
              ? 'সমস্যার ছবি বা ৩০ সেকেন্ডের ভয়েস পাঠান'
              : 'Send Issue Photo or 30s Voice Note'}
          </span>
        </p>
        <p className="text-[11px] text-slate-700 dark:text-slate-300 font-bangla truncate mt-0.5">
          {isBN
            ? '০% গ্রাহক ফি · এলাকার যাচাইকৃত কর্মীরা দর জানাবেন'
            : '0% customer fee · Local verified pros send quotes'}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onOpenPostJob()}
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla shadow-xs"
      >
        <PlusCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{isBN ? 'বিনা খরচে দর জানুন' : 'Snap & Ask'}</span>
      </button>
    </div>
  );

  const areaDropdownPrefix = (
    <div className="relative flex items-center w-full sm:w-auto">
      <MapPin className="w-4 h-4 text-teal-700 dark:text-teal-400 absolute left-2.5 pointer-events-none" />
      <select
        aria-label={isBN ? 'এলাকা বেছে নিন' : 'Select area'}
        value={selectedDistrict}
        onChange={(e) => setSelectedDistrict(e.target.value)}
        className="w-full sm:w-36 pl-8 pr-6 py-2.5 sm:py-3 bg-slate-50 sm:bg-transparent dark:bg-slate-900 sm:dark:bg-transparent rounded-xl sm:rounded-none text-xs sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer font-bangla"
      >
        {HERO_DISTRICT_OPTIONS.map((opt) => (
          <option key={opt.value || 'all'} value={opt.value} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            {isBN ? opt.bn : opt.en}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <section
      className="relative bg-slate-50 dark:bg-gray-950 border-b border-slate-200/80 dark:border-slate-800 pt-4 pb-6 sm:pt-6 sm:pb-8"
      id="hero-section"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Row: Compact Role Switcher + Home vs B2B Clarity */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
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
              className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla ${
                roleTab === 'seeker'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {isBN ? 'কর্মী খুঁজছি' : 'Looking for Workers'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'worker'}
              onClick={() => setRoleTab('worker')}
              className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla ${
                roleTab === 'worker'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {isBN ? 'আমি কর্মী / ঠিকাদার' : 'I am a Worker / Contractor'}
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-3 text-xs font-bold font-bangla text-slate-700 dark:text-slate-300">
            <Link
              to="/workers?role=worker"
              className="inline-flex items-center gap-1.5 hover:text-teal-700 dark:hover:text-teal-400 transition-colors"
            >
              <Home className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>{isBN ? 'বাসাবাড়ির মেরামত' : 'Home Repairs'}</span>
            </Link>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>
            <Link
              to="/workers?entryLevel=true"
              className="inline-flex items-center gap-1.5 hover:text-teal-700 dark:hover:text-teal-400 transition-colors"
            >
              <GraduationCap className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>{isBN ? 'পার্ট-টাইম ও শিক্ষার্থী' : 'Part-Time & Youth'}</span>
            </Link>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>
            <Link
              to="/jobs?jobType=daily_gig"
              className="inline-flex items-center gap-1.5 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
            >
              <Zap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{isBN ? 'দৈনিক কুইক গিগ' : 'Daily Gigs'}</span>
            </Link>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>
            <Link
              to="/register?mode=b2b"
              className="inline-flex items-center gap-1.5 hover:text-amber-700 dark:hover:text-amber-400 transition-colors"
            >
              <Building2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>{isBN ? 'কারখানা ও ঠিকাদারি' : 'B2B Contracting'}</span>
            </Link>
          </div>
        </div>

        {/* Main Hero Block: Search + 30-Sec Emergency Callback Split */}
        {roleTab === 'seeker' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch mb-5">
            {/* Left Column: Value Prop + Integrated Area+Trade Search + Problem Chips + Quick Controls */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-bold text-teal-800 dark:text-teal-400 font-bangla mb-1.5 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  {isBN
                    ? 'গৃহস্থালী সেবা ও কর্পোরেট ঠিকাদারি · কুষ্টিয়া, খুলনা ও ঢাকাসহ সারা দেশে'
                    : 'Home Services & B2B Contracting · Growing Across Kushtia, Khulna & Dhaka'}
                </span>
              </p>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-950 dark:text-white tracking-tight leading-snug font-bangla mb-2">
                {isBN ? settings.heroTitleBN : settings.heroTitleEN}
              </h1>

              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-bangla mb-3.5 leading-relaxed">
                {isBN ? settings.heroSubDescBN : settings.heroSubDescEN}
              </p>

              {/* Primary Search Bar with Integrated Area Selector */}
              <SearchBarWithHistory
                variant="hero"
                value={query}
                onChange={setQuery}
                onSearch={handleRunSearch}
                prefixControl={areaDropdownPrefix}
                placeholder={t('hero.searchPlaceholder')}
                ariaLabel={isBN ? 'কর্মী বা সেবা অনুসন্ধান করুন' : 'Search workers or services'}
                className="mb-2.5"
                submitLabel={
                  <>
                    <span>{t('hero.searchBtn')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                }
              />

              {/* Problem-Based Quick Chips ("আমার সমস্যা কী?") */}
              <div className="flex flex-wrap items-center gap-1.5 mb-3" id="hero-problem-chips">
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-800 dark:text-slate-200 font-bangla mr-0.5 whitespace-nowrap">
                  <Wrench className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                  <span>{isBN ? 'আমার সমস্যা কী?' : 'Quick Issue:'}</span>
                </span>
                {PROBLEM_QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => navigate(`/workers?category=${encodeURIComponent(chip.category)}`)}
                    className="px-2.5 py-1 rounded-lg bg-teal-50/90 dark:bg-teal-950/40 border border-teal-200/80 dark:border-teal-800 hover:border-teal-600 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-xs font-semibold text-teal-900 dark:text-teal-200 transition-colors cursor-pointer font-bangla whitespace-nowrap"
                  >
                    {isBN ? chip.bn : chip.en}
                  </button>
                ))}
              </div>

              {/* Streamlined Near-Me & 1-Tap Urgent Callback Row */}
              <div className="flex flex-wrap items-center gap-2 mb-3.5 lg:mb-0">
                <button
                  type="button"
                  onClick={handleAutoLocate}
                  disabled={detectingLoc}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition-colors cursor-pointer font-bangla disabled:opacity-60 whitespace-nowrap"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  <span>
                    {detectingLoc
                      ? isBN
                        ? 'শনাক্ত হচ্ছে...'
                        : 'Locating...'
                      : isBN
                      ? 'কাছাকাছি এলাকা (Auto)'
                      : 'Near Me (Auto)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleFocusEmergencyCallback}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-400 dark:bg-rose-950/40 dark:hover:bg-rose-950/60 dark:text-rose-300 dark:border-rose-700 text-xs font-extrabold transition-colors cursor-pointer font-bangla whitespace-nowrap"
                >
                  <Zap className="w-3.5 h-3.5 fill-current text-rose-600 dark:text-rose-400" />
                  <span>{isBN ? 'জরুরি (আজই ৩০ সেকেন্ডে কলব্যাক)' : 'Urgent (30s Callback)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenPostJob()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800 text-xs font-bold transition-colors cursor-pointer font-bangla whitespace-nowrap lg:hidden"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{isBN ? 'ছবি/ভয়েসে দর জানুন' : 'Photo/Voice Quote'}</span>
                </button>
              </div>

              {locError && (
                <p className="text-xs font-semibold text-rose-700 dark:text-rose-400 font-bangla mt-2">
                  {locError}
                </p>
              )}

              {/* Mobile Above-the-Fold 30-Second Callback Card */}
              <div className="lg:hidden space-y-2.5 mt-3">
                <EmergencyCallbackCard
                  highlighted={callbackHighlighted}
                  phoneInputRef={mobileCallbackPhoneRef}
                />
                {renderQuoteBanner()}
              </div>
            </div>

            {/* Desktop Right Column: 30-Sec Emergency Callback + Snap & Ask Banner (Zero Duplicate Worker Grids!) */}
            <div className="hidden lg:flex lg:col-span-5 flex-col justify-between gap-3">
              <EmergencyCallbackCard
                highlighted={callbackHighlighted}
                phoneInputRef={desktopCallbackPhoneRef}
              />
              {renderQuoteBanner()}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch mb-5">
            <div className="lg:col-span-7 bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-7 shadow-xs flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300 text-xs font-extrabold font-bangla mb-3">
                  <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isBN
                      ? 'উদাহরণ: সপ্তাহে ৫টি এসি বা ইলেকট্রিক কাজে গড় আয় ৳৬,০০০+'
                      : 'Example: Earn ৳6,000+/week completing 5 local AC or electrical jobs'}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white tracking-tight font-bangla text-balance mb-2.5">
                  {isBN
                    ? 'দক্ষ কর্মী বা ঠিকাদারি টিম? কোনো মধ্যস্থতা ফি ছাড়াই কাজ পান'
                    : 'Skilled Worker or Contracting Team? Get Direct Jobs With Zero Fee'}
                </h1>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-bangla mb-5 leading-relaxed">
                  {isBN
                    ? 'বিনা খরচে প্রোফাইল তৈরি করুন, NID যাচাই ব্যাজ নিন এবং সরাসরি গ্রাহক ও কর্পোরেট ঠিকাদারি টিমের কাজের প্রস্তাব পান।'
                    : 'Create your free profile, earn an NID verification badge, and receive direct citizen jobs and corporate contracting offers.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/auth?mode=register')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla shadow-sm"
                >
                  <span>{isBN ? 'বিনা খরচে কর্মী প্রোফাইল খুলুন' : 'Create Free Worker Profile'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/jobs?jobType=daily_gig')}
                  className="px-4 py-3 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs sm:text-sm font-bold text-emerald-900 dark:text-emerald-300 hover:border-emerald-600 cursor-pointer font-bangla whitespace-nowrap"
                >
                  {isBN ? 'দৈনিক গিগ ও হেল্পার কাজ →' : 'Daily Gigs & Helper Work →'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/register?mode=b2b')}
                  className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 hover:border-teal-600 cursor-pointer font-bangla whitespace-nowrap"
                >
                  {isBN ? 'ঠিকাদারি ও মার্চেন্ট পার্টনার →' : 'B2B Contractor / Merchant →'}
                </button>
              </div>
            </div>

            {/* 2 Live Open Jobs Preview for Workers */}
            <div className="lg:col-span-5 bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white font-bangla">
                  {isBN ? 'এই মুহূর্তের ২টি চলমান কাজ (প্রস্তাব দিন)' : '2 Live Open Jobs Right Now'}
                </span>
                <Link
                  to="/jobs"
                  className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline font-bangla whitespace-nowrap"
                >
                  {isBN ? 'সব কাজ →' : 'All Jobs →'}
                </Link>
              </div>

              <div className="space-y-2.5 flex-1">
                {heroLiveJobs.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 font-bangla">
                    {isBN
                      ? 'জব বোর্ডে নতুন কাজের অনুরোধ আসছে — সরাসরি প্রস্তাব দিতে জব বোর্ড দেখুন।'
                      : 'Fresh customer jobs arrive here — open the Job Board to submit quotes.'}
                  </div>
                ) : (
                  heroLiveJobs.map((job) => (
                    <Link
                      key={job.id}
                      to="/jobs"
                      className="block p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:border-teal-600 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white font-bangla line-clamp-1">
                          {job.title}
                        </span>
                        {job.isUrgent && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold shrink-0 font-bangla">
                            {isBN ? 'জরুরি' : 'Urgent'}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 font-bangla tabular-nums">
                        <span className="text-teal-800 dark:text-teal-400 font-bold">{job.budget}</span>
                        <span aria-hidden="true">·</span>
                        <span>{[job.serviceArea, job.district].filter(Boolean).join(', ')}</span>
                        <span aria-hidden="true">·</span>
                        <span>{t('jobCategories', job.category)}</span>
                      </div>
                    </Link>
                  ))
                )}
              </div>

              <Link
                to="/jobs"
                className="w-full py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 font-bangla"
              >
                <span>{isBN ? 'জব বোর্ডে কাজের প্রস্তাব পাঠান →' : 'Send Quotes on Job Board →'}</span>
              </Link>
            </div>
          </div>
        )}

        {/* Compact Top Service Categories Strip with Integrated Visit Rates */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {visibleCategories.map((cat) => {
            const iconMeta = CATEGORY_ICON_MAP[cat.key] || {
              icon: Briefcase,
              accent: 'text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/40',
            };
            const Icon = iconMeta.icon;
            const displayCount =
              typeof categoryCounts[cat.key] === 'number'
                ? categoryCounts[cat.key]
                : cat.badgeCount || 0;
            const estimate = getServiceEstimate(cat.key);
            const subs = isBN ? cat.subCategoriesBN : cat.subCategoriesEN;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => navigate(`/workers?category=${encodeURIComponent(cat.key)}`)}
                title={subs?.join(' · ')}
                className="group flex items-center gap-3 p-2.5 sm:p-3 rounded-xl bg-white dark:bg-gray-850 border border-slate-200/80 dark:border-slate-800 hover:border-teal-600 dark:hover:border-teal-500 transition-all text-left cursor-pointer bento-card-glow"
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${iconMeta.accent}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs sm:text-sm font-bold text-slate-950 dark:text-white font-bangla leading-snug truncate">
                    {isBN ? cat.labelBN : cat.labelEN}
                  </span>
                  <span className="block text-[11px] text-teal-800 dark:text-teal-400 font-bold tabular-nums font-bangla truncate">
                    {displayCount > 0
                      ? isBN
                        ? `${displayCount.toLocaleString('bn-BD')} জন · ভিজিট ${estimate.visitFeeBN}`
                        : `${displayCount} pros · Visit ${estimate.visitFeeEN}`
                      : isBN
                      ? `ভিজিট ${estimate.visitFeeBN}`
                      : `Visit ${estimate.visitFeeEN}`}
                  </span>
                </div>
              </button>
            );
          })}

          <Link
            to="/workers"
            className="group flex items-center gap-3 p-2.5 sm:p-3 rounded-xl bg-teal-50/80 dark:bg-teal-950/30 border border-dashed border-teal-400/80 dark:border-teal-700 hover:border-teal-600 text-teal-900 dark:text-teal-200 transition-colors text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-teal-200 dark:border-teal-800 flex items-center justify-center shrink-0">
              <ArrowRight className="w-4 h-4 text-teal-700 dark:text-teal-400 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="min-w-0">
              <span className="block text-xs sm:text-sm font-bold font-bangla truncate">
                {isBN ? 'সব ক্যাটাগরি দেখুন →' : 'All Categories →'}
              </span>
              <span className="block text-[11px] text-teal-800 dark:text-teal-300 font-bangla truncate">
                {extraCount > 0
                  ? isBN
                    ? `আরও ${extraCount.toLocaleString('bn-BD')}টি পেশা ও রেট`
                    : `${extraCount} more trades & rates`
                  : isBN
                  ? 'সকল পেশা ও রেট'
                  : 'All trades & rates'}
              </span>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
