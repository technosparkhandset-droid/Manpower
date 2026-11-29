import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { LOCATIONS_BN, LOCATIONS_EN } from '../data/translations';
import { BANGLADESH_LOCATIONS, DIVISIONS_LIST } from '../data/bangladeshData';
import { groupCategories, normalizeCategoriesList } from '../data/categoryCatalog';
import {
  Star,
  MapPin,
  Award,
  ShieldCheck,
  Clock,
  ArrowRight,
  MessageSquare,
} from 'lucide-react';
import { Profile } from '../types';
import WorkerProfileView from '../components/profile/WorkerProfileView';
import QuickJobModal from '../components/home/QuickJobModal';
import DirectChatModal from '../components/chat/DirectChatModal';
import Spinner from '../components/common/Spinner';
import { WorkerCardSkeleton } from '../components/common/Skeleton';

const FALLBACK_IMAGES = [
  '/src/assets/images/ac_repair_work_1795734826167.jpg',
  '/src/assets/images/electrical_work_1795734827248.jpg',
  '/src/assets/images/plumbing_work_1795734826827.jpg',
  '/src/assets/images/carpentry_glass_work_1795734827580.jpg',
];

const KUSHTIA_QUICK_AREAS = [
  { bn: 'কুষ্টিয়া সদর', en: 'Kushtia Sadar', query: 'কুষ্টিয়া' },
  { bn: 'ভেড়ামারা', en: 'Bheramara', query: 'ভেড়ামারা' },
  { bn: 'কুমারখালী', en: 'Kumarkhali', query: 'কুমারখালী' },
  { bn: 'খোকসা', en: 'Khoksa', query: 'খোকসা' },
  { bn: 'মিরপুর', en: 'Mirpur', query: 'মিরপুর' },
  { bn: 'দৌলতপুর', en: 'Daulatpur', query: 'দৌলতপুর' },
];

const toBengaliDigits = (val: string | number): string =>
  String(val).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);

const calculateCompletenessForProfile = (p: Profile) => {
  const totalFields = 10;
  let filledFields = 0;

  if (p.fullName && p.fullName.trim().length > 0) filledFields++;
  if (p.phone && p.phone.trim().length > 0) filledFields++;
  if (p.bio && p.bio.trim().length > 10) filledFields++;
  if (
    p.profilePhoto &&
    p.profilePhoto.trim().length > 0 &&
    !p.profilePhoto.includes('photo-1515713875002') &&
    !p.profilePhoto.includes('photo-1535713875002')
  ) {
    filledFields++;
  }
  if (p.age && String(p.age).trim().length > 0) filledFields++;
  if (p.gender && p.gender.trim().length > 0) filledFields++;
  if (p.serviceArea && p.serviceArea.trim().length > 0) filledFields++;
  if (p.nidNumber && p.nidNumber.trim().length > 0) filledFields++;
  if (p.primaryCategory && p.primaryCategory.trim().length > 0) filledFields++;
  if (p.experienceYears && Number(p.experienceYears) > 0) filledFields++;

  return Math.min(Math.floor((filledFields / totalFields) * 100), 100);
};

const WorkerList: React.FC = () => {
  const { t, isBN } = useLanguage();
  const { settings } = useSiteSettings();
  const { slug: routeSlug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const queryProfileSlug = searchParams.get('profile');
  const activeProfileSlug = routeSlug || queryProfileSlug || '';

  const [singleProfile, setSingleProfile] = useState<Profile | null>(null);
  const [singleLoading, setSingleLoading] = useState<boolean>(false);
  const [singleError, setSingleError] = useState<string>('');

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  const [quickJobOpen, setQuickJobOpen] = useState(false);
  const [quickJobDefaults, setQuickJobDefaults] = useState<{
    title?: string;
    category?: string;
    district?: string;
  }>({});
  const [chatTarget, setChatTarget] = useState<Profile | null>(null);

  const [roleFilter, setRoleFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');

  useEffect(() => {
    const urlCategory = searchParams.get('category') || '';
    const urlSearch = searchParams.get('search') || '';
    const urlDistrict = searchParams.get('district') || '';
    const urlRole = searchParams.get('role') || '';
    if (urlCategory) setCategoryFilter(urlCategory);
    if (urlSearch) setSearchKeyword(urlSearch);
    if (urlDistrict) setDistrictFilter(urlDistrict);
    if (urlRole) setRoleFilter(urlRole);
  }, [searchParams]);

  useEffect(() => {
    if (!activeProfileSlug) {
      setSingleProfile(null);
      setSingleError('');
      return;
    }

    let cancelled = false;
    setSingleLoading(true);
    setSingleError('');

    const token = localStorage.getItem('authToken');
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    fetch(`/api/profiles/${encodeURIComponent(activeProfileSlug)}`, { headers })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (data?.success && data.data) {
          setSingleProfile(data.data);
          setSingleError('');
        } else {
          setSingleProfile(null);
          setSingleError(
            data?.message ||
              (isBN ? 'প্রোফাইলটি খুঁজে পাওয়া যায়নি।' : 'Worker profile not found.')
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSingleError(isBN ? 'প্রোফাইল লোড করতে সমস্যা হয়েছে।' : 'Failed to load profile.');
        }
      })
      .finally(() => {
        if (!cancelled) setSingleLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeProfileSlug, isBN]);

  const loadDirectory = useCallback(async () => {
    if (activeProfileSlug) return;
    setLoading(true);
    setError('');
    try {
      const q = new URLSearchParams();
      if (roleFilter) q.set('role', roleFilter);
      if (categoryFilter) q.set('category', categoryFilter);
      if (divisionFilter) q.set('division', divisionFilter);
      if (districtFilter) q.set('district', districtFilter);
      if (searchKeyword) q.set('search', searchKeyword);
      q.set('limit', '50');

      const token = localStorage.getItem('authToken');
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`/api/profiles?${q.toString()}`, { headers });
      const data = await res.json();
      if (data.success) {
        setProfiles(data.data);
        setError('');
      } else {
        setError(
          data.message ||
            (isBN ? 'সার্ভার থেকে তথ্য পাওয়া যায়নি।' : 'No data received from server.')
        );
      }
    } catch {
      setError(isBN ? 'সার্ভার যোগাযোগে ত্রুটি ঘটেছে।' : 'Server communication error.');
    } finally {
      setLoading(false);
    }
  }, [activeProfileSlug, roleFilter, categoryFilter, divisionFilter, districtFilter, searchKeyword, isBN]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const resetFilters = () => {
    setRoleFilter('');
    setCategoryFilter('');
    setDivisionFilter('');
    setDistrictFilter('');
    setSearchKeyword('');
    setSearchParams({});
  };

  const normalizedCats = normalizeCategoriesList(settings.dynamicCategories);
  const groupedCats = groupCategories(normalizedCats);
  const getCatLabel = (key?: string) => {
    if (!key) return t('jobCategories', 'electrician');
    const found = normalizedCats.find((c) => c.key === key);
    if (found) return isBN ? found.labelBN : found.labelEN;
    return t('jobCategories', key);
  };

  if (activeProfileSlug) {
    if (singleLoading) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center">
          <Spinner />
        </div>
      );
    }
    if (singleError || !singleProfile) {
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center space-y-4">
          <Award className="w-12 h-12 text-slate-300 dark:text-slate-600" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-bangla">
            {singleError || (isBN ? 'প্রোফাইলটি খুঁজে পাওয়া যায়নি' : 'Profile not found')}
          </h2>
          <Link
            to="/workers"
            className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold font-bangla"
          >
            {isBN ? 'সব কর্মী দেখুন' : 'Browse All Workers'}
          </Link>
        </div>
      );
    }

    return (
      <WorkerProfileView
        profile={singleProfile}
        onProfileUpdated={(updated) => {
          setSingleProfile(updated);
          setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-905 transition-colors duration-300 py-10 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header Title */}
        <div className="text-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white font-bangla mb-2 tracking-tight">
            {t('workerList.title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-medium max-w-2xl mx-auto font-bangla">
            {t('workerList.subtitle')}
          </p>
        </div>

        {/* Kushtia Quick Area Bar */}
        <div className="bg-white dark:bg-gray-850 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 mb-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-teal-700 dark:text-teal-400 font-bangla flex items-center gap-1 mr-1">
            <MapPin className="w-3.5 h-3.5" />
            {isBN ? 'কুষ্টিয়া ও পার্শ্ববর্তী এলাকা:' : 'Kushtia & Nearby:'}
          </span>
          {KUSHTIA_QUICK_AREAS.map((area) => {
            const active = searchKeyword.toLowerCase() === area.query.toLowerCase();
            return (
              <button
                key={area.en}
                type="button"
                onClick={() => setSearchKeyword(active ? '' : area.query)}
                className={`px-3 py-1 rounded-xl text-xs font-bold font-bangla cursor-pointer transition-colors ${
                  active
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-teal-50'
                }`}
              >
                {isBN ? area.bn : area.en}
              </button>
            );
          })}
        </div>

        {/* Filter Controls Row */}
        <div className="bg-white dark:bg-gray-850 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm mb-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <span className="font-bangla">{isBN ? 'বিভাগ, জেলা ও কর্মী ফিল্টার' : 'Filter Workers'}</span>
            {(roleFilter || categoryFilter || divisionFilter || districtFilter || searchKeyword) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-rose-600 hover:underline font-semibold cursor-pointer font-bangla"
              >
                {isBN ? 'ফিল্টার মুছুন' : 'Clear Filters'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <input
              type="text"
              placeholder={isBN ? 'নাম, নিজস্ব এলাকা, থানা বা কাজ লিখুন...' : 'Type name, custom area, or trade...'}
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 placeholder:text-slate-600 dark:placeholder:text-slate-400 font-bangla"
            />

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="">{t('workerList.allRoles')}</option>
              {['worker', 'business', 'doctor', 'dentist', 'contractor'].map((rl) => (
                <option key={rl} value={rl}>{t('roles', rl)}</option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
            >
              <option value="">{t('workerList.allCats')}</option>
              {groupedCats.map(({ group, items }) => (
                <optgroup key={group.key} label={isBN ? group.titleBN : group.titleEN}>
                  {items.map((cat) => (
                    <option key={cat.key} value={cat.key}>
                      {isBN ? cat.labelBN : cat.labelEN}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>

            <select
              value={divisionFilter}
              onChange={(e) => {
                setDivisionFilter(e.target.value);
                setDistrictFilter('');
              }}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="">{isBN ? 'সকল বিভাগ (৬৪ জেলা)' : 'All Divisions'}</option>
              {DIVISIONS_LIST.map((div) => (
                <option key={div.key} value={div.en}>{div.bn} / {div.en}</option>
              ))}
            </select>

            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              disabled={!divisionFilter}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-40"
            >
              <option value="">{isBN ? 'সকল জেলা' : 'All Districts'}</option>
              {divisionFilter &&
                (BANGLADESH_LOCATIONS[divisionFilter.toLowerCase()]?.districts || []).map(
                  (dist: any) => (
                    <option key={dist.en} value={dist.en}>
                      {dist.bn} / {dist.en}
                    </option>
                  )
                )}
            </select>
          </div>
        </div>

        {/* Profiles Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="profiles-skeleton-grid">
            <WorkerCardSkeleton />
            <WorkerCardSkeleton />
            <WorkerCardSkeleton />
            <WorkerCardSkeleton />
            <WorkerCardSkeleton />
            <WorkerCardSkeleton />
          </div>
        ) : error ? (
          <div className="text-center py-14 bg-white dark:bg-gray-850 rounded-2xl border border-rose-200 dark:border-rose-900/40 max-w-lg mx-auto p-8 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white font-bangla">
              {isBN ? 'তথ্য লোড করা যাচ্ছে না' : 'Unable to load directory'}
            </h3>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla">{error}</p>
            <button
              type="button"
              onClick={() => loadDirectory()}
              className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold rounded-xl cursor-pointer font-bangla"
            >
              {isBN ? 'পুনরায় চেষ্টা করুন' : 'Try Again'}
            </button>
          </div>
        ) : profiles.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800">
            <Award className="w-10 h-10 text-slate-600 dark:text-slate-400 mx-auto mb-3" />
            <p className="text-slate-800 dark:text-slate-200 font-semibold text-sm max-w-xs mx-auto font-bangla">
              {t('workerList.noResults')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="profiles-grid">
            {profiles.map((p, idx) => {
              const locationLabel = (() => {
                const parts: string[] = [];
                if (p.serviceArea) parts.push(p.serviceArea);
                else if (p.thana) parts.push(p.thana);
                if (p.district && p.district !== p.serviceArea) parts.push(p.district);
                if (parts.length > 0) return parts.join(', ');
                return p.locationIndex !== null && p.locationIndex !== undefined
                  ? isBN
                    ? LOCATIONS_BN[p.locationIndex]
                    : LOCATIONS_EN[p.locationIndex]
                  : isBN
                  ? 'বাংলাদেশ'
                  : 'Bangladesh';
              })();

              const categoryLabel = getCatLabel(p.primaryCategory || 'electrician');
              const reviewCount = p.reviews?.length || 0;
              const workThumbs =
                p.workPhotos && p.workPhotos.length > 0
                  ? p.workPhotos.slice(0, 3)
                  : [
                      FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length],
                      FALLBACK_IMAGES[(idx + 1) % FALLBACK_IMAGES.length],
                      FALLBACK_IMAGES[(idx + 2) % FALLBACK_IMAGES.length],
                    ];
              const extraPhotos =
                p.workPhotos && p.workPhotos.length > 3 ? p.workPhotos.length - 3 : 0;

              const skillLabels = [
                categoryLabel,
                ...(p.specialties || []).slice(0, 2).map((s) => getCatLabel(s)),
              ].filter(Boolean);

              const completeness = calculateCompletenessForProfile(p);

              return (
                <article
                  key={p.id}
                  className="bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-teal-600/60 transition-all shadow-sm hover:shadow-md flex flex-col justify-between p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      {(p.verification?.nidVerified || p.verification?.approved) ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400 font-bangla">
                          <ShieldCheck className="w-4 h-4 shrink-0" />
                          <span>{isBN ? 'পরিচয় যাচাইকৃত' : 'Identity Verified'}</span>
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 font-bangla">
                          {t('roles', p.role)}
                        </span>
                      )}
                      {settings.showCardPricing && p.startingPrice ? (
                        <span className="text-xs font-bold text-slate-900 dark:text-white tabular-nums font-bangla">
                          {isBN ? `শুরু ৳${toBengaliDigits(p.startingPrice)}` : `From ৳${p.startingPrice}`}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-start gap-3.5 mb-3">
                      <img
                        src={p.profilePhoto || FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length]}
                        alt={p.fullName}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src =
                            FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length];
                        }}
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/workers/${p.slug}`}
                          className="block text-base sm:text-lg font-bold text-slate-950 dark:text-white hover:text-teal-700 dark:hover:text-teal-400 font-bangla leading-snug truncate"
                        >
                          {p.fullName}
                        </Link>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-800 dark:text-slate-200 font-bangla mt-1 tabular-nums">
                          <span className="inline-flex items-center gap-1 font-bold text-slate-950 dark:text-white">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
                            {isBN ? toBengaliDigits((p.rating || 5.0).toFixed(1)) : (p.rating || 5.0).toFixed(1)}
                          </span>
                          <span className="text-slate-700 dark:text-slate-300">
                            ({isBN ? `${toBengaliDigits(reviewCount)}টি রিভিউ` : `${reviewCount} reviews`})
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {isBN
                              ? `${toBengaliDigits(p.experienceYears || 0)} বছরের অভিজ্ঞতা`
                              : `${p.experienceYears || 0} yrs`}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-slate-700 dark:text-slate-300 font-bangla mt-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300 shrink-0" />
                          <span className="truncate">{locationLabel}</span>
                        </div>
                      </div>
                    </div>

                    {p.responseTimeText && (
                      <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 font-bangla mb-2">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>{p.responseTimeText}</span>
                      </div>
                    )}

                    <div className="text-xs font-medium text-slate-700 dark:text-slate-300 font-bangla mb-3 truncate">
                      {skillLabels.join(' · ')}
                    </div>

                    <div className="grid grid-cols-3 gap-2 mb-4">
                      {workThumbs.map((imgSrc, i) => (
                        <div
                          key={i}
                          className="relative aspect-4/3 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70"
                        >
                          <img
                            src={imgSrc}
                            alt={`${p.fullName} work ${i + 1}`}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src =
                                FALLBACK_IMAGES[i % FALLBACK_IMAGES.length];
                            }}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                          {i === 2 && extraPhotos > 0 && (
                            <div className="absolute inset-0 bg-slate-950/55 flex items-center justify-center text-white text-xs font-bold tabular-nums">
                              +{isBN ? toBengaliDigits(extraPhotos) : extraPhotos}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="mb-4">
                      <div className="flex justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        <span className="font-bangla">{isBN ? 'প্রোফাইল সম্পূর্ণতা' : 'Profile completeness'}</span>
                        <span className="tabular-nums font-semibold">{completeness}%</span>
                      </div>
                      <div className="w-full h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-teal-600 rounded-full"
                          style={{ width: `${completeness}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <Link
                      to={`/workers/${p.slug}`}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap font-bangla"
                    >
                      <span>{isBN ? 'প্রোফাইল' : 'Profile'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setChatTarget(p)}
                      className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer font-bangla"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{isBN ? 'মেসেজ' : 'Chat'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickJobDefaults({
                          title: `${p.fullName} — ${categoryLabel}`,
                          category: p.primaryCategory || 'ac_technician',
                          district: p.district || 'Kushtia',
                        });
                        setQuickJobOpen(true);
                      }}
                      className="py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer font-bangla"
                    >
                      <span>{isBN ? 'অনুরোধ' : 'Request'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <QuickJobModal
        isOpen={quickJobOpen}
        onClose={() => setQuickJobOpen(false)}
        defaultTitle={quickJobDefaults.title}
        defaultCategory={quickJobDefaults.category}
        defaultDistrict={quickJobDefaults.district}
      />

      {chatTarget && (
        <DirectChatModal
          isOpen={true}
          onClose={() => setChatTarget(null)}
          targetProfileId={chatTarget.id}
          targetUserId={chatTarget.user}
          targetName={chatTarget.fullName}
          targetSlug={chatTarget.slug}
          targetPhone={chatTarget.phone}
        />
      )}
    </div>
  );
};

export default WorkerList;
