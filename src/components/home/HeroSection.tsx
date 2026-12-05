import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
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
  LocateFixed,
  Calculator,
  Star,
  Home,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import SearchBarWithHistory from '../common/SearchBarWithHistory';
import { detectNearestDistrict } from '../../utils/geoDistrict';
import { getServiceEstimate } from '../../data/serviceEstimates';
import { Profile } from '../../types';

interface HeroSectionProps {
  onOpenPostJob: (opts?: { title?: string; category?: string; budget?: string; urgent?: boolean }) => void;
}

const FALLBACK_AVATARS = [
  '/src/assets/images/ac_repair_work_1795734826167.jpg',
  '/src/assets/images/electrical_work_1795734827248.jpg',
];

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

const QUICK_AREAS = [
  { bn: 'কুষ্টিয়া সদর', en: 'Kushtia Sadar', query: 'district=Kushtia&search=কুষ্টিয়া' },
  { bn: 'ঢাকা', en: 'Dhaka', query: 'district=Dhaka' },
  { bn: 'খুলনা', en: 'Khulna', query: 'district=Khulna' },
];

const QUICK_RATE_PREVIEWS = [
  {
    key: 'ac_technician',
    labelBN: 'এসি সার্ভিস',
    labelEN: 'AC Servicing',
    priceShortBN: '~৳৬০০',
    priceShortEN: '~৳600',
  },
  {
    key: 'electrician',
    labelBN: 'ইলেকট্রিক',
    labelEN: 'Electrical',
    priceShortBN: '~৳৪০০',
    priceShortEN: '~৳400',
  },
  {
    key: 'plumber',
    labelBN: 'প্লাম্বিং',
    labelEN: 'Plumbing',
    priceShortBN: '~৳৪০০',
    priceShortEN: '~৳400',
  },
  {
    key: 'cleaner',
    labelBN: 'বাসা ক্লিনিং',
    labelEN: 'Home Cleaning',
    priceShortBN: '~৳৫০০',
    priceShortEN: '~৳500',
  },
];

const toBengaliDigits = (val: string | number): string =>
  String(val).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);

const HeroSection: React.FC<HeroSectionProps> = ({ onOpenPostJob }) => {
  const { t, isBN } = useLanguage();
  const { settings, categoryCounts } = useSiteSettings();
  const navigate = useNavigate();

  const [roleTab, setRoleTab] = useState<'seeker' | 'worker'>('seeker');
  const [query, setQuery] = useState('');
  const [showAllCats, setShowAllCats] = useState(false);
  const [selectedPreviewTrade, setSelectedPreviewTrade] = useState<string>('ac_technician');
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [locError, setLocError] = useState('');
  const [previewWorkers, setPreviewWorkers] = useState<Profile[]>([]);

  useEffect(() => {
    fetch('/api/profiles?limit=25')
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.data)) {
          const all: Profile[] = data.data.filter(
            (p: Profile) => p.id !== 'prof_admin' && p.slug !== 'system-admin'
          );
          const featuredTop3 = new Set((settings.featuredProfileSlugs || []).slice(0, 3));
          // Exclude FeaturedArtisans' top 3 cards so Hero never duplicates cards right below it
          const heroPool = all.filter((p) => !featuredTop3.has(p.slug));
          const source = heroPool.length >= 2 ? heroPool : all;

          const sorted = [...source].sort((a, b) => {
            const revA = Array.isArray(a.reviews) ? a.reviews.length : 0;
            const revB = Array.isArray(b.reviews) ? b.reviews.length : 0;
            if (revA !== revB) return revB - revA;
            return (b.rating || 0) - (a.rating || 0);
          });

          // Pick 2 workers from different trade categories when available
          const picked: Profile[] = [];
          const usedCats = new Set<string>();
          for (const w of sorted) {
            const cat = w.primaryCategory || 'other';
            if (!usedCats.has(cat)) {
              picked.push(w);
              usedCats.add(cat);
              if (picked.length === 2) break;
            }
          }
          for (const w of sorted) {
            if (picked.length >= 2) break;
            if (!picked.some((p) => p.id === w.id)) {
              picked.push(w);
            }
          }
          setPreviewWorkers(picked);
        }
      })
      .catch(() => {});
  }, [settings.featuredProfileSlugs]);

  const handleRunSearch = (searchText: string) => {
    const trimmed = searchText.trim();
    if (trimmed) {
      navigate(`/workers?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/workers');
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
  // Show 3 live/top categories + 1 "All Trades" expander = 1 clean compact row (2x2 on mobile)
  const sortedForHero = [...allDynamicCategories].sort((a, b) => {
    const ca = typeof categoryCounts[a.key] === 'number' ? categoryCounts[a.key] : 0;
    const cb = typeof categoryCounts[b.key] === 'number' ? categoryCounts[b.key] : 0;
    if ((ca > 0) !== (cb > 0)) return cb > 0 ? 1 : -1;
    return Number(b.featuredOnHero !== false) - Number(a.featuredOnHero !== false);
  });
  const primaryCats = sortedForHero.slice(0, 3);
  const extraCats = allDynamicCategories.filter((c) => !primaryCats.some((p) => p.key === c.key));
  const visibleCategories = showAllCats ? allDynamicCategories : primaryCats;

  const activeRatePreview = getServiceEstimate(selectedPreviewTrade);
  const activePreviewMeta =
    QUICK_RATE_PREVIEWS.find((q) => q.key === selectedPreviewTrade) || QUICK_RATE_PREVIEWS[0];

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

          <div className="hidden sm:flex items-center gap-4 text-xs font-bold font-bangla text-slate-700 dark:text-slate-300">
            <Link
              to="/workers?role=worker"
              className="inline-flex items-center gap-1.5 hover:text-teal-700 dark:hover:text-teal-400 transition-colors"
            >
              <Home className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>{isBN ? 'বাসাবাড়ির মেরামত (১-২ জন)' : 'Home Repairs (1-2 Pros)'}</span>
            </Link>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>
            <Link
              to="/register?mode=b2b"
              className="inline-flex items-center gap-1.5 hover:text-amber-700 dark:hover:text-amber-400 transition-colors"
            >
              <Building2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>{isBN ? 'কারখানা ও প্রজেক্ট ঠিকাদারি (বাল্ক টিম)' : 'Corporate & Bulk Contracting'}</span>
            </Link>
          </div>
        </div>

        {/* Main Hero Block: 2-Column Proof-First Split for Seeker */}
        {roleTab === 'seeker' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch mb-5">
            {/* Left Column: Value Prop + Search + Location + Quick Rate */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-bold text-teal-800 dark:text-teal-400 font-bangla mb-1.5 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{isBN ? 'গৃহস্থালী সেবা ও কর্পোরেট ঠিকাদারি · ৬৪ জেলা' : 'Home Services & B2B Contracting · 64 Districts'}</span>
              </p>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-950 dark:text-white tracking-tight leading-snug font-bangla mb-2">
                {isBN ? settings.heroTitleBN : settings.heroTitleEN}
              </h1>

              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-bangla mb-3.5 leading-relaxed">
                {isBN ? settings.heroSubDescBN : settings.heroSubDescEN}
              </p>

              {/* Primary Search Bar */}
              <SearchBarWithHistory
                variant="hero"
                value={query}
                onChange={setQuery}
                onSearch={handleRunSearch}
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

              {/* Streamlined Location & Urgent Row (Focused, Minimal Decision Fatigue) */}
              <div className="flex flex-wrap items-center gap-1.5 mb-3.5">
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
                      ? 'কাছাকাছি এলাকা'
                      : 'Near Me'}
                  </span>
                </button>

                {QUICK_AREAS.map((area) => (
                  <button
                    key={area.en}
                    type="button"
                    onClick={() => navigate(`/workers?${area.query}`)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-700 hover:border-teal-600 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer font-bangla whitespace-nowrap"
                  >
                    <MapPin className="w-3 h-3 text-teal-700 dark:text-teal-400" />
                    <span>{isBN ? area.bn : area.en}</span>
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => navigate('/workers?availableToday=true&urgent=1')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors cursor-pointer font-bangla shadow-xs whitespace-nowrap"
                >
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  <span>{isBN ? 'আজই জরুরি কর্মী' : 'Available Today'}</span>
                </button>
              </div>

              {locError && (
                <p className="text-xs font-semibold text-rose-700 dark:text-rose-400 font-bangla mb-2.5">
                  {locError}
                </p>
              )}

              {/* Compact Quick Rate Preview Strip (Desktop + Expandable on Mobile) */}
              <div className="p-3 rounded-xl bg-white dark:bg-gray-850 border border-slate-200/90 dark:border-slate-800 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white font-bangla">
                    <Calculator className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    {isBN ? 'ভিজিট ও আনুমানিক রেট:' : 'Quick Rate Guide:'}
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {QUICK_RATE_PREVIEWS.map((item) => {
                      const active = selectedPreviewTrade === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setSelectedPreviewTrade(item.key)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-bold font-bangla cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-teal-700 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-teal-950/40'
                          }`}
                        >
                          {isBN ? `${item.labelBN} (${item.priceShortBN})` : `${item.labelEN} (${item.priceShortEN})`}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bangla">
                  <span className="text-slate-800 dark:text-slate-200 font-semibold tabular-nums">
                    {isBN
                      ? `ভিজিট: ${activeRatePreview.visitFeeBN} · কাজ অনুযায়ী: ${activeRatePreview.typicalRangeBN}`
                      : `Visit: ${activeRatePreview.visitFeeEN} · Typical: ${activeRatePreview.typicalRangeEN}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/workers?category=${encodeURIComponent(selectedPreviewTrade)}`)}
                    className="font-bold text-teal-800 dark:text-teal-400 hover:underline cursor-pointer whitespace-nowrap self-start sm:self-auto"
                  >
                    {isBN ? `${activePreviewMeta.labelBN} কর্মী বাছুন →` : `Pick ${activePreviewMeta.labelEN} →`}
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Live Verified Human Proof Cards + Single Amber Post CTA */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-3">
              <div className="bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-2.5 flex-1 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white font-bangla">
                    {isBN ? 'এই মুহূর্তে সক্রিয় যাচাইকৃত কর্মী' : 'Verified Workers Active Now'}
                  </span>
                  <Link
                    to="/workers"
                    className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline font-bangla whitespace-nowrap"
                  >
                    {isBN ? 'সবাই দেখুন →' : 'View All →'}
                  </Link>
                </div>

                <div className="space-y-2 flex-1">
                  {previewWorkers.length === 0 ? (
                    [0, 1].map((idx) => (
                      <div
                        key={idx}
                        className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800"
                      />
                    ))
                  ) : (
                    previewWorkers.map((w, idx) => {
                      const tradeLabel = t('jobCategories', w.primaryCategory || 'electrician');
                      const reviewCount = Array.isArray(w.reviews) ? w.reviews.length : 0;
                      const latestComment = reviewCount > 0 ? w.reviews?.[0]?.comment : '';
                      const area = [w.serviceArea, w.district].filter(Boolean).join(', ') || (isBN ? 'বাংলাদেশ' : 'BD');

                      return (
                        <Link
                          key={w.id}
                          to={`/workers/${w.slug}`}
                          className="block p-3 rounded-xl bg-slate-50/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:border-teal-600 transition-colors group"
                        >
                          <div className="flex items-start gap-3">
                            <img
                              src={w.profilePhoto || FALLBACK_AVATARS[idx % FALLBACK_AVATARS.length]}
                              alt={w.fullName}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src =
                                  FALLBACK_AVATARS[idx % FALLBACK_AVATARS.length];
                              }}
                              className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-bold text-slate-950 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-400 font-bangla truncate">
                                  {w.fullName}
                                </span>
                                <span className="text-xs font-extrabold text-teal-800 dark:text-teal-400 tabular-nums whitespace-nowrap font-bangla">
                                  {w.startingPrice
                                    ? isBN
                                      ? `৳${toBengaliDigits(w.startingPrice)} থেকে`
                                      : `৳${w.startingPrice}+`
                                    : isBN
                                    ? 'ন্যায্য রেট'
                                    : 'Fair Rate'}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 font-bangla tabular-nums">
                                <span className="text-teal-800 dark:text-teal-400">{tradeLabel}</span>
                                <span aria-hidden="true">·</span>
                                {reviewCount > 0 ? (
                                  <span className="inline-flex items-center gap-0.5 text-amber-700 dark:text-amber-400 font-bold">
                                    <Star className="w-3 h-3 fill-current" />
                                    {isBN ? toBengaliDigits((w.rating || 5).toFixed(1)) : (w.rating || 5).toFixed(1)}
                                  </span>
                                ) : (
                                  <span className="text-emerald-800 dark:text-emerald-400 font-bold">
                                    {isBN ? 'NID যাচাইকৃত' : 'NID Verified'}
                                  </span>
                                )}
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{area}</span>
                              </div>

                              <p className="text-[11px] text-slate-700 dark:text-slate-300 font-bangla truncate">
                                {latestComment
                                  ? `“${latestComment}”`
                                  : isBN
                                  ? `${toBengaliDigits(w.experienceYears || 1)} বছরের অভিজ্ঞতা · দ্রুত সাড়া`
                                  : `${w.experienceYears || 1} yrs exp · Quick reply`}
                              </p>
                            </div>
                          </div>
                        </Link>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Single Crisp Amber Free Job Post CTA (Distinct Lead-Gen Color) */}
              <div className="bg-amber-50/90 dark:bg-amber-950/25 rounded-2xl border border-amber-200 dark:border-amber-800/70 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-950 dark:text-white font-bangla truncate">
                    {isBN ? 'নিজে খুঁজতে সময় নেই? কাজ লিখে দিন' : 'Need a quick quote? Post your job free'}
                  </p>
                  <p className="text-[11px] text-slate-700 dark:text-slate-300 font-bangla truncate">
                    {isBN ? '০% গ্রাহক ফি · এলাকার কর্মীরাই চ্যাটে জানাবেন' : '0% customer fee · Local workers reply'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPostJob()}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla shadow-xs"
                >
                  <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{isBN ? 'ফ্রি কাজ পোস্ট' : 'Post Free Job'}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto text-center bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 mb-5 shadow-xs">
            <h1 className="text-2xl sm:text-4xl font-bold text-slate-950 dark:text-white tracking-tight font-bangla text-balance mb-3">
              {isBN
                ? 'দক্ষ কর্মী বা ঠিকাদারি টিম? কোনো মধ্যস্থতা ফি ছাড়াই কাজ পান'
                : 'Skilled Worker or Contracting Team? Get Direct Jobs With Zero Fee'}
            </h1>
            <p className="text-sm text-slate-800 dark:text-slate-200 font-bangla mb-5">
              {isBN
                ? 'বিনা খরচে প্রোফাইল তৈরি করুন, NID যাচাই ব্যাজ নিন এবং সরাসরি গ্রাহক ও কর্পোরেট ঠিকাদারি টিমের কাজের প্রস্তাব পান।'
                : 'Create your free profile, earn an NID verification badge, and receive direct citizen jobs and corporate contracting offers.'}
            </p>
            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/auth?mode=register')}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla shadow-sm"
              >
                <span>{isBN ? 'বিনা খরচে কর্মী প্রোফাইল খুলুন' : 'Create Free Worker Profile'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-bold text-slate-700 dark:text-slate-300 font-bangla">
                <button
                  type="button"
                  onClick={() => navigate('/jobs')}
                  className="text-teal-800 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  {isBN ? 'চলমান কাজ দেখুন →' : 'Browse Open Jobs →'}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => navigate('/register?mode=b2b')}
                  className="text-slate-800 dark:text-slate-200 hover:underline cursor-pointer"
                >
                  {isBN ? 'ঠিকাদারি ও মার্চেন্ট পার্টনার →' : 'B2B Contractor / Merchant →'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Compact Top Service Categories Strip (1 clean row of 4) */}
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
                  <span className="block text-[11px] text-teal-800 dark:text-teal-400 font-bold tabular-nums font-bangla">
                    {displayCount > 0
                      ? isBN
                        ? `${displayCount.toLocaleString('bn-BD')} জন`
                        : `${displayCount} pros`
                      : isBN
                      ? 'উপলব্ধ'
                      : 'Available'}
                  </span>
                </div>
              </button>
            );
          })}

          {extraCats.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAllCats((prev) => !prev)}
              className="flex items-center gap-3 p-2.5 sm:p-3 rounded-xl bg-slate-100/80 dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-600 text-slate-800 dark:text-slate-200 transition-colors text-left cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                {showAllCats ? (
                  <ChevronUp className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                )}
              </div>
              <div className="min-w-0">
                <span className="block text-xs sm:text-sm font-bold font-bangla truncate">
                  {showAllCats
                    ? isBN
                      ? 'কম দেখুন'
                      : 'Show Less'
                    : isBN
                    ? `আরও ${extraCats.length.toLocaleString('bn-BD')}টি`
                    : `${extraCats.length} More`}
                </span>
                <span className="block text-[11px] text-slate-700 dark:text-slate-300 font-bangla truncate">
                  {isBN ? 'সকল পেশা ও সেবা' : 'All trades'}
                </span>
              </div>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
