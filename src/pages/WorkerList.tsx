import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { LOCATIONS_BN, LOCATIONS_EN } from '../data/translations';
import { BANGLADESH_LOCATIONS, DIVISIONS_LIST } from '../data/bangladeshData';
import { groupCategories, normalizeCategoriesList } from '../data/categoryCatalog';
import {
  WORK_SHIFT_OPTIONS,
  OWN_ASSET_OPTIONS,
  EMPLOYMENT_STATUS_OPTIONS,
  resolveOptionLabel,
} from '../data/youthCatalog';
import {
  MapPin,
  Award,
  ShieldCheck,
  Clock,
  MessageSquare,
  Bookmark,
  SlidersHorizontal,
  X,
  Trash2,
  GitCompareArrows,
  Zap,
  Calculator,
  PlusCircle,
  LocateFixed,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Send,
  Share2,
  GraduationCap,
} from 'lucide-react';
import { Profile } from '../types';
import WorkerProfileView from '../components/profile/WorkerProfileView';
import { StarRatingDisplay } from '../components/profile/ProfileReviewsSection';
import SearchBarWithHistory from '../components/common/SearchBarWithHistory';
import { saveSearchQuery } from '../utils/searchHistory';
import { useSavedWorkers } from '../utils/savedWorkers';
import { getServiceEstimate } from '../data/serviceEstimates';
import { detectNearestDistrict } from '../utils/geoDistrict';
import { getActorHeaders, setStoredGuestName } from '../context/RealtimeContext';
import { normalizeAreaText, normalizeWorkerName, toBengaliDigits } from '../utils/bnNormalize';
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

const findDivisionByDistrict = (districtParam: string): string => {
  const cleaned = districtParam.trim();
  const lower = cleaned.toLowerCase();
  if (!lower) return '';
  for (const div of Object.values(BANGLADESH_LOCATIONS)) {
    if (div.districts.some((d) => d.en.toLowerCase() === lower || d.bn === cleaned)) {
      return div.en;
    }
  }
  return '';
};

const resolveDistrictEnglishName = (districtParam: string): string => {
  const cleaned = districtParam.trim();
  const lower = cleaned.toLowerCase();
  if (!lower) return '';
  for (const div of Object.values(BANGLADESH_LOCATIONS)) {
    const found = div.districts.find((d) => d.en.toLowerCase() === lower || d.bn === cleaned);
    if (found) return found.en;
  }
  return cleaned;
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
  const [fallbackProfiles, setFallbackProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  const [quickJobOpen, setQuickJobOpen] = useState(false);
  const [quickJobDefaults, setQuickJobDefaults] = useState<{
    title?: string;
    category?: string;
    district?: string;
    jobType?: 'standard' | 'daily_gig' | 'apprentice_pair';
  }>({});
  const [chatTarget, setChatTarget] = useState<Profile | null>(null);

  const [roleFilter, setRoleFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [subCategoryFilter, setSubCategoryFilter] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');

  // Quick filters & sorting
  const [entryLevelOnly, setEntryLevelOnly] = useState(false);
  const [apprenticeOnly, setApprenticeOnly] = useState(false);
  const [trainedOnly, setTrainedOnly] = useState(false);
  const [shiftFilter, setShiftFilter] = useState('');
  const [assetFilter, setAssetFilter] = useState('');
  const [availableTodayOnly, setAvailableTodayOnly] = useState(false);
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [minRating, setMinRating] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('default');
  const [savedOnly, setSavedOnly] = useState(false);
  const [showComparePanel, setShowComparePanel] = useState(false);
  const [compareProfiles, setCompareProfiles] = useState<Profile[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [detectedLabel, setDetectedLabel] = useState('');
  const [locError, setLocError] = useState('');
  const [suggestedDistrict, setSuggestedDistrict] = useState<{ division: string; district: string } | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [quickReqName, setQuickReqName] = useState(() => localStorage.getItem('guestName') || '');
  const [quickReqPhone, setQuickReqPhone] = useState('');
  const [quickReqArea, setQuickReqArea] = useState('');
  const [quickReqSubmitting, setQuickReqSubmitting] = useState(false);
  const [quickReqSuccess, setQuickReqSuccess] = useState('');
  const [quickReqError, setQuickReqError] = useState('');

  const { savedWorkers, savedCount, isSaved, toggle: toggleSaved, remove: removeSaved, clear: clearSaved } =
    useSavedWorkers();

  useEffect(() => {
    const urlCategory = searchParams.get('category') || '';
    const urlSubCategory = searchParams.get('subCategory') || '';
    const urlSearch = searchParams.get('search') || '';
    const urlDivision = searchParams.get('division') || '';
    const urlDistrict = searchParams.get('district') || '';
    const urlRole = searchParams.get('role') || '';
    const urlSort = searchParams.get('sort') || '';
    const urlAvailable = searchParams.get('availableToday') === 'true';
    const urlUrgent = searchParams.get('urgent') === '1';
    const urlVerified = searchParams.get('verifiedOnly') === 'true';
    const urlEntryLevel = searchParams.get('entryLevel') === 'true';
    const urlApprentice = searchParams.get('apprenticeOnly') === 'true';
    const urlTrained = searchParams.get('trainedOnly') === 'true';
    const urlShift = searchParams.get('shift') || '';
    const urlAsset = searchParams.get('asset') || '';
    const urlMinRating = searchParams.get('minRating') || '';
    const urlSaved = searchParams.get('saved') === 'true';

    if (urlCategory) setCategoryFilter(urlCategory);
    if (urlSubCategory) setSubCategoryFilter(urlSubCategory);
    if (urlSearch) setSearchKeyword(urlSearch);
    if (urlRole) setRoleFilter(urlRole);
    if (urlSort) setSortBy(urlSort);
    if (urlUrgent) {
      setUrgentOnly(true);
      setAvailableTodayOnly(true);
    } else if (urlAvailable) {
      setAvailableTodayOnly(true);
    }
    if (urlVerified) setVerifiedOnly(true);
    if (urlEntryLevel) setEntryLevelOnly(true);
    if (urlApprentice) setApprenticeOnly(true);
    if (urlTrained) setTrainedOnly(true);
    if (urlShift) setShiftFilter(urlShift);
    if (urlAsset) setAssetFilter(urlAsset);
    if (urlMinRating) setMinRating(urlMinRating);
    if (urlSaved) setSavedOnly(true);

    if (urlDistrict) {
      const normalizedDist = resolveDistrictEnglishName(urlDistrict);
      setDistrictFilter(normalizedDist);
      setSuggestedDistrict(null);
      const resolvedDivision = urlDivision || findDivisionByDistrict(normalizedDist);
      if (resolvedDivision) {
        setDivisionFilter(resolvedDivision);
      }
    } else if (urlDivision) {
      setDivisionFilter(urlDivision);
    } else if (searchParams.toString() === '') {
      // Suggest previously saved district via an explicit dismissible bar instead of silently trapping all directory results
      try {
        const rawPref = localStorage.getItem('mh_preferred_district');
        if (rawPref) {
          const parsed = JSON.parse(rawPref);
          if (parsed?.district) {
            setSuggestedDistrict({
              division: parsed.division || findDivisionByDistrict(parsed.district),
              district: parsed.district,
            });
          }
        }
      } catch {
        // ignore storage error
      }
    }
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
      if (subCategoryFilter) q.set('subCategory', subCategoryFilter);
      if (divisionFilter) q.set('division', divisionFilter);
      if (districtFilter) q.set('district', districtFilter);
      if (searchKeyword) q.set('search', searchKeyword);
      if (entryLevelOnly) q.set('entryLevel', 'true');
      if (apprenticeOnly) q.set('apprenticeOnly', 'true');
      if (trainedOnly) q.set('trainedOnly', 'true');
      if (shiftFilter) q.set('shift', shiftFilter);
      if (assetFilter) q.set('asset', assetFilter);
      if (availableTodayOnly) q.set('availableToday', 'true');
      if (verifiedOnly) q.set('verifiedOnly', 'true');
      if (minRating) q.set('minRating', minRating);
      if (sortBy && sortBy !== 'default') q.set('sort', sortBy);
      q.set('limit', '60');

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
  }, [
    activeProfileSlug,
    roleFilter,
    categoryFilter,
    subCategoryFilter,
    divisionFilter,
    districtFilter,
    searchKeyword,
    entryLevelOnly,
    apprenticeOnly,
    trainedOnly,
    shiftFilter,
    assetFilter,
    availableTodayOnly,
    verifiedOnly,
    minRating,
    sortBy,
    isBN,
  ]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  // Save meaningful typed search queries to localStorage after typing pauses
  useEffect(() => {
    const trimmed = searchKeyword.trim();
    if (trimmed.length < 2) return;
    const timer = window.setTimeout(() => {
      saveSearchQuery(trimmed);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [searchKeyword]);

  // Persist explicit district preference in localStorage
  useEffect(() => {
    if (districtFilter) {
      try {
        localStorage.setItem(
          'mh_preferred_district',
          JSON.stringify({
            division: divisionFilter || findDivisionByDistrict(districtFilter),
            district: districtFilter,
          })
        );
      } catch {
        // ignore storage errors
      }
    }
  }, [districtFilter, divisionFilter]);

  // Fetch nearby/available fallback workers whenever filtered query returns 0
  useEffect(() => {
    if (loading || profiles.length > 0 || activeProfileSlug || savedOnly) {
      setFallbackProfiles([]);
      return;
    }
    const q = new URLSearchParams();
    if (categoryFilter) q.set('category', categoryFilter);
    q.set('limit', '6');
    fetch(`/api/profiles?${q.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.success && Array.isArray(d.data) && d.data.length > 0) {
          setFallbackProfiles(d.data.slice(0, 6));
        } else {
          fetch('/api/profiles?limit=6')
            .then((r2) => r2.json())
            .then((d2) => {
              if (d2?.success && Array.isArray(d2.data)) {
                setFallbackProfiles(d2.data.slice(0, 6));
              }
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, [loading, profiles.length, activeProfileSlug, savedOnly, categoryFilter]);

  const resetFilters = () => {
    setRoleFilter('');
    setCategoryFilter('');
    setSubCategoryFilter('');
    setDivisionFilter('');
    setDistrictFilter('');
    setSearchKeyword('');
    setEntryLevelOnly(false);
    setApprenticeOnly(false);
    setTrainedOnly(false);
    setShiftFilter('');
    setAssetFilter('');
    setAvailableTodayOnly(false);
    setUrgentOnly(false);
    setVerifiedOnly(false);
    setMinRating('');
    setSortBy('default');
    setSavedOnly(false);
    setDetectedLabel('');
    setLocError('');
    setSuggestedDistrict(null);
    setQuickReqSuccess('');
    setQuickReqError('');
    try {
      localStorage.removeItem('mh_preferred_district');
    } catch {
      // ignore
    }
    setSearchParams({});
  };

  const handleZeroResultQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickReqError('');
    setQuickReqSuccess('');
    if (!quickReqName.trim() || !quickReqPhone.trim()) {
      setQuickReqError(
        isBN ? 'আপনার নাম এবং মোবাইল নম্বর লিখুন।' : 'Please enter your name and phone number.'
      );
      return;
    }
    const tradeLabel = categoryFilter ? getCatLabel(categoryFilter) : (isBN ? 'দক্ষ কর্মী' : 'Skilled Worker');
    const locLabel = [quickReqArea.trim(), districtFilter || 'Kushtia'].filter(Boolean).join(', ');

    if (!localStorage.getItem('authToken') && quickReqName.trim()) {
      setStoredGuestName(quickReqName.trim());
    }

    setQuickReqSubmitting(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: getActorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          title: isBN ? `${tradeLabel} প্রয়োজন (${locLabel})` : `${tradeLabel} needed in ${locLabel}`,
          description: isBN
            ? `${locLabel} এলাকায় দ্রুত ${tradeLabel} সার্ভিস প্রয়োজন।`
            : `Looking for ${tradeLabel} service in ${locLabel}.`,
          category: categoryFilter || 'electrician',
          division: divisionFilter || 'Khulna',
          district: districtFilter || 'Kushtia',
          serviceArea: quickReqArea.trim(),
          budget: isBN ? 'কাজ দেখে সাশ্রয়ী রেট' : 'Fair rate on site',
          contactPhone: quickReqPhone.trim(),
          postedByName: quickReqName.trim(),
          isUrgent: urgentOnly,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.message || 'Failed to submit request');
      }
      if (data.guestId && !localStorage.getItem('authToken')) {
        localStorage.setItem('guestId', data.guestId);
      }
      try {
        localStorage.setItem('mh_last_track_query', quickReqPhone.trim());
      } catch {
        // ignore
      }
      setQuickReqSuccess(
        isBN
          ? `অনুরোধ গৃহীত হয়েছে! ট্র্যাকিং কোড: ${data.data?.id || ''} — নিকটস্থ কর্মীরা চ্যাটে যোগাযোগ করবেন।`
          : `Request submitted! Tracking ID: ${data.data?.id || ''} — nearby workers will reply in chat.`
      );
    } catch (err: any) {
      setQuickReqError(
        err?.message || (isBN ? 'অনুরোধ পাঠাতে সমস্যা হয়েছে।' : 'Failed to send request.')
      );
    } finally {
      setQuickReqSubmitting(false);
    }
  };

  const handleAutoLocate = async () => {
    setLocError('');
    setDetectingLoc(true);
    try {
      const geo = await detectNearestDistrict(isBN);
      setDivisionFilter(geo.division);
      setDistrictFilter(geo.district);
      setSearchKeyword('');
      try {
        localStorage.setItem(
          'mh_preferred_district',
          JSON.stringify({ division: geo.division, district: geo.district })
        );
      } catch {
        // ignore
      }
      setDetectedLabel(
        isBN
          ? `আপনার নিকটবর্তী জেলা: ${geo.districtBN} (~${toBengaliDigits(geo.distanceKm)} কিমি)`
          : `Detected near ${geo.district} (~${geo.distanceKm} km)`
      );
      const next = new URLSearchParams(searchParams);
      next.set('division', geo.division);
      next.set('district', geo.district);
      next.delete('search');
      setSearchParams(next, { replace: true });
    } catch (err: any) {
      setLocError(err?.message || (isBN ? 'লোকেশন শনাক্ত করা যায়নি।' : 'Location unavailable.'));
    } finally {
      setDetectingLoc(false);
    }
  };

  const normalizedCats = normalizeCategoriesList(settings.dynamicCategories);
  const groupedCats = groupCategories(normalizedCats);
  const getCatLabel = (key?: string) => {
    if (!key) return t('jobCategories', 'electrician');
    const found = normalizedCats.find((c) => c.key === key);
    if (found) return isBN ? found.labelBN : found.labelEN;
    return t('jobCategories', key);
  };

  const displayedProfiles = savedOnly
    ? profiles.filter((p) => isSaved(p.id) || isSaved(p.slug))
    : profiles;

  const activeCategoryEstimate = categoryFilter ? getServiceEstimate(categoryFilter) : null;

  const activeFilterCount = [
    roleFilter,
    categoryFilter,
    subCategoryFilter,
    divisionFilter,
    districtFilter,
    searchKeyword,
    entryLevelOnly,
    apprenticeOnly,
    trainedOnly,
    shiftFilter,
    assetFilter,
    availableTodayOnly,
    urgentOnly,
    verifiedOnly,
    minRating,
    savedOnly,
    sortBy && sortBy !== 'default',
  ].filter(Boolean).length;

  const hasActiveFilter = activeFilterCount > 0;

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
          <Award className="w-12 h-12 text-slate-400 dark:text-slate-500" />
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

        {/* Workforce Mode Quick Tabs (All / Part-Time Youth / Apprentice Helper / Trained) */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
          {[
            {
              key: 'all',
              active: !entryLevelOnly && !apprenticeOnly && !trainedOnly,
              labelBN: 'সব কর্মী',
              labelEN: 'All Workers',
              onClick: () => {
                setEntryLevelOnly(false);
                setApprenticeOnly(false);
                setTrainedOnly(false);
              },
            },
            {
              key: 'entryLevel',
              active: entryLevelOnly,
              labelBN: 'পার্ট-টাইম ও নতুন কর্মী (শিক্ষার্থী)',
              labelEN: 'Part-Time & Youth Workers',
              onClick: () => {
                const next = !entryLevelOnly;
                setEntryLevelOnly(next);
                if (next) {
                  setApprenticeOnly(false);
                  setTrainedOnly(false);
                }
              },
            },
            {
              key: 'apprentice',
              active: apprenticeOnly,
              labelBN: 'হেল্পার / শিক্ষানবিশ (Apprentice)',
              labelEN: 'Apprentice Helpers',
              onClick: () => {
                const next = !apprenticeOnly;
                setApprenticeOnly(next);
                if (next) {
                  setEntryLevelOnly(false);
                  setTrainedOnly(false);
                }
              },
            },
            {
              key: 'trained',
              active: trainedOnly,
              labelBN: 'প্রশিক্ষণপ্রাপ্ত (Trained)',
              labelEN: 'Trained Certified',
              onClick: () => {
                const next = !trainedOnly;
                setTrainedOnly(next);
                if (next) {
                  setEntryLevelOnly(false);
                  setApprenticeOnly(false);
                }
              },
            },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={tab.onClick}
              className={`px-3.5 py-2 rounded-xl border text-xs font-bold font-bangla cursor-pointer transition-colors ${
                tab.active
                  ? 'bg-teal-700 border-teal-700 text-white shadow-xs'
                  : 'bg-white dark:bg-gray-850 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-teal-600'
              }`}
            >
              {isBN ? tab.labelBN : tab.labelEN}
            </button>
          ))}
        </div>

        {/* Mobile Compact Filter & Near-Me Bar (keeps workers visible above the fold on mobile) */}
        <div className="md:hidden flex items-center gap-2 mb-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs font-bold font-bangla flex items-center justify-between gap-2 shadow-xs cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>
                {isBN ? 'ফিল্টার ও এলাকা' : 'Filters & Area'}
                {activeFilterCount > 0
                  ? ` (${isBN ? toBengaliDigits(activeFilterCount) : activeFilterCount})`
                  : ''}
              </span>
            </span>
            {mobileFiltersOpen ? (
              <ChevronUp className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            )}
          </button>
          <button
            type="button"
            onClick={handleAutoLocate}
            disabled={detectingLoc}
            className="px-3.5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold font-bangla inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>{detectingLoc ? (isBN ? 'খুঁজছি...' : '...') : (isBN ? 'কাছাকাছি' : 'Near Me')}</span>
          </button>
        </div>

        {/* Desktop & Expanded Mobile Filters Wrapper */}
        <div className={`${mobileFiltersOpen ? 'block' : 'hidden'} md:block`}>
          {/* Kushtia Quick Area Bar + 1-Click Auto-Location */}
          <div className="bg-white dark:bg-gray-850 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 mb-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAutoLocate}
                disabled={detectingLoc}
                className="px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold font-bangla cursor-pointer transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                <span>
                  {detectingLoc
                    ? isBN
                      ? 'অবস্থান খুঁজছি...'
                      : 'Locating...'
                    : isBN
                    ? 'কাছাকাছি এলাকা (Auto)'
                    : 'Near Me (Auto)'}
                </span>
              </button>
              <span className="text-xs font-bold text-teal-800 dark:text-teal-400 font-bangla flex items-center gap-1 mr-1">
                <MapPin className="w-3.5 h-3.5" />
                {isBN ? 'কুষ্টিয়া ও পার্শ্ববর্তী এলাকা:' : 'Kushtia & Nearby:'}
              </span>
              {KUSHTIA_QUICK_AREAS.map((area) => {
                const active = searchKeyword.toLowerCase() === area.query.toLowerCase();
                return (
                  <button
                    key={area.en}
                    type="button"
                    onClick={() => {
                      const next = active ? '' : area.query;
                      setSearchKeyword(next);
                      if (!active) {
                        setDivisionFilter('Khulna');
                        setDistrictFilter('Kushtia');
                      }
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold font-bangla cursor-pointer transition-colors ${
                      active
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-teal-950/40'
                    }`}
                  >
                    {isBN ? area.bn : area.en}
                  </button>
                );
              })}
            </div>
            {detectedLabel && (
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 font-bangla">
                ✓ {detectedLabel}
              </p>
            )}
            {locError && (
              <p className="text-xs font-semibold text-rose-700 dark:text-rose-400 font-bangla">
                {locError}
              </p>
            )}
          </div>

          {/* Filter & Sorting Controls Card */}
          <div className="bg-white dark:bg-gray-850 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm mb-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs font-bold text-teal-800 dark:text-teal-400 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800 pb-2.5">
              <span className="font-bangla flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {isBN ? 'বিভাগ, জেলা ও কর্মী ফিল্টার' : 'Filter & Sort Workers'}
              </span>
            <div className="flex flex-wrap items-center gap-3">
              {savedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowComparePanel((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 dark:text-teal-400 hover:underline cursor-pointer font-bangla normal-case"
                >
                  <GitCompareArrows className="w-3.5 h-3.5" />
                  <span>
                    {isBN
                      ? `তুলনা করুন (${toBengaliDigits(savedCount)})`
                      : `Compare Shortlist (${savedCount})`}
                  </span>
                </button>
              )}
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs text-rose-700 dark:text-rose-400 hover:underline font-semibold cursor-pointer font-bangla normal-case"
                >
                  {isBN ? 'সব ফিল্টার মুছুন' : 'Clear All Filters'}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <SearchBarWithHistory
              variant="compact"
              showSubmitButton
              value={searchKeyword}
              onChange={setSearchKeyword}
              onSearch={(q) => {
                setSearchKeyword(q);
                const next = new URLSearchParams(searchParams);
                if (q) {
                  next.set('search', q);
                } else {
                  next.delete('search');
                }
                setSearchParams(next, { replace: true });
              }}
              onClear={() => {
                setSearchKeyword('');
                const next = new URLSearchParams(searchParams);
                next.delete('search');
                setSearchParams(next, { replace: true });
              }}
              placeholder={isBN ? 'নাম, নিজস্ব এলাকা, থানা বা কাজ লিখুন...' : 'Type name, custom area, or trade...'}
              ariaLabel={isBN ? 'কর্মী খুঁজুন' : 'Search workers'}
              className="sm:col-span-2 lg:col-span-2"
            />

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="">{t('workerList.allRoles')}</option>
              {['worker', 'business', 'doctor', 'dentist', 'contractor'].map((rl) => (
                <option key={rl} value={rl}>{t('roles', rl)}</option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setSubCategoryFilter('');
              }}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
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
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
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
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-50"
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

          {/* Dynamic Sub-Category Filter Chips when a category is selected */}
          {(() => {
            const activeCatObj = categoryFilter
              ? normalizedCats.find((c) => c.key === categoryFilter)
              : null;
            const subs = activeCatObj
              ? (isBN ? activeCatObj.subCategoriesBN : activeCatObj.subCategoriesEN) || []
              : [];
            if (subs.length === 0) return null;
            return (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 font-bangla mr-1">
                  {isBN ? 'সাব-ক্যাটাগরি:' : 'Sub-category:'}
                </span>
                {subs.map((sub) => {
                  const active = subCategoryFilter === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSubCategoryFilter(active ? '' : sub)}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-bold font-bangla cursor-pointer transition-colors ${
                        active
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-teal-600'
                      }`}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>
            );
          })()}

          {/* Shift, Asset & Quick Filters + Sort Row */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const nextUrgent = !urgentOnly;
                  setUrgentOnly(nextUrgent);
                  if (nextUrgent) setAvailableTodayOnly(true);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold font-bangla cursor-pointer transition-colors border inline-flex items-center gap-1.5 ${
                  urgentOnly
                    ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                    : 'bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-800 hover:bg-amber-100'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{isBN ? 'জরুরি সেবা (অগ্রাধিকার)' : 'Urgent Priority'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !availableTodayOnly;
                  setAvailableTodayOnly(next);
                  if (!next) setUrgentOnly(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold font-bangla cursor-pointer transition-colors border ${
                  availableTodayOnly
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                    : 'bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100'
                }`}
              >
                {isBN ? 'আজই খালি আছেন' : 'Available Today'}
              </button>

              <button
                type="button"
                onClick={() => setVerifiedOnly((v) => !v)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold font-bangla cursor-pointer transition-colors border ${
                  verifiedOnly
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-600'
                }`}
              >
                {isBN ? 'পরিচয় যাচাইকৃত' : 'NID Verified'}
              </button>

              <button
                type="button"
                onClick={() => setMinRating((r) => (r === '4' ? '' : '4'))}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold font-bangla cursor-pointer transition-colors border ${
                  minRating === '4'
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-amber-500'
                }`}
              >
                {isBN ? '৪+ স্টার রেটিং' : '4+ Stars'}
              </button>

              <button
                type="button"
                onClick={() => setSavedOnly((v) => !v)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold font-bangla cursor-pointer transition-colors border inline-flex items-center gap-1.5 ${
                  savedOnly
                    ? 'bg-slate-900 dark:bg-teal-700 text-white border-slate-900 dark:border-teal-700'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-500'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>
                  {isBN
                    ? `সংরক্ষিত (${toBengaliDigits(savedCount)})`
                    : `Saved (${savedCount})`}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <select
                aria-label={isBN ? 'কাজের শিফট' : 'Filter by shift'}
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
              >
                <option value="">{isBN ? 'সব শিফট / সময়' : 'All Shifts'}</option>
                {WORK_SHIFT_OPTIONS.map((s) => (
                  <option key={s.key} value={s.key}>
                    {isBN ? s.bn : s.en}
                  </option>
                ))}
              </select>

              <select
                aria-label={isBN ? 'নিজস্ব সুবিধা' : 'Filter by own asset'}
                value={assetFilter}
                onChange={(e) => setAssetFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
              >
                <option value="">{isBN ? 'যেকোনো সুবিধা (Asset)' : 'Any Asset'}</option>
                {OWN_ASSET_OPTIONS.map((a) => (
                  <option key={a.key} value={a.key}>
                    {isBN ? a.bn : a.en}
                  </option>
                ))}
              </select>

              <label
                htmlFor="worker-sort-select"
                className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla whitespace-nowrap"
              >
                {isBN ? 'সাজান:' : 'Sort by:'}
              </label>
              <select
                id="worker-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
              >
                <option value="default">{isBN ? 'সেরা ম্যাচ (ডিফল্ট)' : 'Best Match (Default)'}</option>
                <option value="rating">{isBN ? 'সর্বোচ্চ রেটিং' : 'Highest Rating'}</option>
                <option value="experience">{isBN ? 'বেশি অভিজ্ঞতা' : 'Most Experienced'}</option>
                <option value="price_low">{isBN ? 'কম রেট থেকে বেশি' : 'Lowest Starting Rate'}</option>
                <option value="jobs">{isBN ? 'বেশি সম্পন্ন কাজ' : 'Most Completed Jobs'}</option>
              </select>
            </div>
          </div>
          </div>
        </div>

        {/* Dismissible Saved District Suggestion Banner (prevents silent empty-district traps) */}
        {suggestedDistrict && !districtFilter && (
          <div className="mb-5 px-4 py-2.5 rounded-xl bg-teal-50/90 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-teal-950 dark:text-teal-200 font-bangla flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>
                {isBN
                  ? `আগের নির্বাচিত জেলা: ${suggestedDistrict.district} — শুধু ওই জেলার কর্মী দেখতে চান?`
                  : `Previously selected district: ${suggestedDistrict.district} — filter by this district?`}
              </span>
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDivisionFilter(suggestedDistrict.division || findDivisionByDistrict(suggestedDistrict.district));
                  setDistrictFilter(suggestedDistrict.district);
                  setSuggestedDistrict(null);
                }}
                className="px-3 py-1 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer font-bangla"
              >
                {isBN ? `${suggestedDistrict.district} দেখুন` : `Show ${suggestedDistrict.district}`}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSuggestedDistrict(null);
                  try {
                    localStorage.removeItem('mh_preferred_district');
                  } catch {
                    // ignore
                  }
                }}
                className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer font-bangla"
              >
                {isBN ? 'সব জেলায় থাকুন' : 'Dismiss'}
              </button>
            </div>
          </div>
        )}

        {/* Shortlist & Side-by-Side Comparison Drawer */}
        {showComparePanel && savedWorkers.length > 0 && (
          <div className="mb-8 bg-white dark:bg-gray-850 rounded-2xl border border-teal-300 dark:border-teal-800 shadow-md p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-950 dark:text-white font-bangla flex items-center gap-2">
                  <GitCompareArrows className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                  <span>
                    {isBN
                      ? `সংরক্ষিত কর্মীদের তুলনা (${toBengaliDigits(savedWorkers.length)} জন)`
                      : `Side-by-Side Worker Comparison (${savedWorkers.length})`}
                  </span>
                </h2>
                <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla mt-0.5">
                  {isBN
                    ? 'রেটিং, অভিজ্ঞতা, এলাকা ও শুরুর মূল্য পাশাপাশি দেখে সেরা কর্মী বেছে নিন।'
                    : 'Compare rating, experience, location, and starting rates side by side.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => clearSaved()}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center gap-1 cursor-pointer font-bangla"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isBN ? 'সব সরান' : 'Clear All'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowComparePanel(false)}
                  aria-label="Close comparison"
                  className="p-1.5 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bangla">
                    <th className="py-2 pr-4 font-bold">{isBN ? 'কর্মী ও ক্যাটাগরি' : 'Worker & Trade'}</th>
                    <th className="py-2 px-3 font-bold">{isBN ? 'রেটিং' : 'Rating'}</th>
                    <th className="py-2 px-3 font-bold">{isBN ? 'অভিজ্ঞতা' : 'Experience'}</th>
                    <th className="py-2 px-3 font-bold">{isBN ? 'সম্পন্ন কাজ' : 'Jobs Done'}</th>
                    <th className="py-2 px-3 font-bold">{isBN ? 'শুরুর দর' : 'Starting Rate'}</th>
                    <th className="py-2 px-3 font-bold">{isBN ? 'এলাকা' : 'Area'}</th>
                    <th className="py-2 pl-3 text-right font-bold">{isBN ? 'পদক্ষেপ' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {savedWorkers.map((w) => (
                    <tr key={w.id} className="text-slate-900 dark:text-slate-100">
                      <td className="py-2.5 pr-4">
                        <Link
                          to={`/workers/${w.slug}`}
                          className="font-bold text-teal-800 dark:text-teal-400 hover:underline font-bangla block"
                        >
                          {w.fullName}
                        </Link>
                        <span className="text-xs text-slate-700 dark:text-slate-300 font-bangla">
                          {getCatLabel(w.primaryCategory)}
                          {w.verified ? (isBN ? ' · যাচাইকৃত' : ' · Verified') : ''}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-bold tabular-nums font-bangla">
                        {(w.rating || 0) > 0
                          ? `★ ${isBN ? toBengaliDigits(w.rating.toFixed(1)) : w.rating.toFixed(1)}`
                          : isBN
                          ? 'নতুন যুক্ত'
                          : 'New'}
                      </td>
                      <td className="py-2.5 px-3 font-bangla tabular-nums">
                        {isBN ? `${toBengaliDigits(w.experienceYears)} বছর` : `${w.experienceYears} yrs`}
                      </td>
                      <td className="py-2.5 px-3 font-bangla tabular-nums">
                        {isBN ? `${toBengaliDigits(w.jobsCompleted)}টি` : w.jobsCompleted}
                      </td>
                      <td className="py-2.5 px-3 font-bold font-bangla tabular-nums">
                        {w.startingPrice
                          ? isBN
                            ? `৳${toBengaliDigits(w.startingPrice)}`
                            : `৳${w.startingPrice}`
                          : isBN
                          ? 'কাজ দেখে সাশ্রয়ী রেট'
                          : 'Job-Site Rate'}
                      </td>
                      <td className="py-2.5 px-3 font-bangla">
                        {[w.serviceArea, w.district].filter(Boolean).join(', ') || (isBN ? 'বাংলাদেশ' : 'BD')}
                      </td>
                      <td className="py-2.5 pl-3 text-right whitespace-nowrap space-x-2">
                        <Link
                          to={`/workers/${w.slug}`}
                          className="inline-block px-2.5 py-1 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold font-bangla"
                        >
                          {isBN ? 'প্রোফাইল' : 'View'}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeSaved(w.id)}
                          className="inline-block px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-rose-700 cursor-pointer font-bangla"
                        >
                          {isBN ? 'বাদ দিন' : 'Remove'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Instant Category Cost & Time Estimate Strip */}
        {activeCategoryEstimate && (
          <div className="mb-5 p-4 rounded-2xl bg-white dark:bg-gray-850 border border-teal-200 dark:border-teal-800/70 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-teal-800 dark:text-teal-300 font-bangla">
                <Calculator className="w-4 h-4 shrink-0" />
                <span>
                  {isBN
                    ? `${getCatLabel(categoryFilter)} — আনুমানিক খরচ ও সময়`
                    : `${getCatLabel(categoryFilter)} — Estimated Cost & Time`}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 font-bangla">
                {isBN
                  ? `সাধারণ ভিজিট: ${activeCategoryEstimate.visitFeeBN} · সার্ভিসিং রেট: ${activeCategoryEstimate.typicalRangeBN} · সম্ভাব্য সময়: ${activeCategoryEstimate.estimatedTimeBN}`
                  : `Visit: ${activeCategoryEstimate.visitFeeEN} · Typical Rate: ${activeCategoryEstimate.typicalRangeEN} · Est. Time: ${activeCategoryEstimate.estimatedTimeEN}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setQuickJobDefaults({
                  title: `${getCatLabel(categoryFilter)} সার্ভিস প্রয়োজন`,
                  category: categoryFilter,
                  district: districtFilter || 'Kushtia',
                });
                setQuickJobOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold whitespace-nowrap cursor-pointer font-bangla shrink-0"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{isBN ? 'এই ক্যাটাগরিতে ফ্রি কাজ পোস্ট' : 'Post Free Job in Trade'}</span>
            </button>
          </div>
        )}

        {/* Result Count Summary */}
        {!loading && !error && (
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 px-1">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
              {isBN
                ? `${toBengaliDigits(displayedProfiles.length)} জন কর্মী পাওয়া গেছে`
                : `${displayedProfiles.length} workers found`}
              {urgentOnly && (
                <span className="ml-2 text-amber-800 dark:text-amber-300">
                  ({isBN ? 'জরুরি ডিসপ্যাচ সক্রিয়' : 'Urgent filter active'})
                </span>
              )}
            </p>
            {savedCount > 0 && !showComparePanel && (
              <button
                type="button"
                onClick={() => setShowComparePanel(true)}
                className="text-xs font-bold text-teal-800 dark:text-teal-400 hover:underline font-bangla inline-flex items-center gap-1 cursor-pointer"
              >
                <GitCompareArrows className="w-3.5 h-3.5" />
                <span>
                  {isBN
                    ? `${toBengaliDigits(savedCount)} জন সংরক্ষিত কর্মী পাশাপাশি তুলনা করুন`
                    : `Compare ${savedCount} saved workers`}
                </span>
              </button>
            )}
          </div>
        )}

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
        ) : displayedProfiles.length === 0 ? (
          <div className="space-y-6">
            <div className="py-8 px-5 sm:px-8 bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-5">
              <div className="text-center space-y-1.5 max-w-xl mx-auto">
                <Award className="w-9 h-9 text-amber-600 mx-auto" />
                <h3 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white font-bangla">
                  {savedOnly
                    ? isBN
                      ? 'সংরক্ষিত তালিকায় এই ফিল্টারে কোনো কর্মী নেই।'
                      : 'No saved workers match the active filters.'
                    : districtFilter
                    ? isBN
                      ? `${districtFilter} জেলায় এই মুহূর্তে সরাসরি তালিকাভুক্ত কর্মী পাওয়া যায়নি`
                      : `No directly listed workers found in ${districtFilter} right now`
                    : t('workerList.noResults')}
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-medium font-bangla">
                  {isBN
                    ? 'চিন্তা নেই! নিচের ২-লাইনের ফর্মে নম্বর দিলে আমাদের নেটওয়ার্ক থেকে দ্রুত আপনার এলাকায় কর্মী পাঠানো হবে।'
                    : 'No problem! Leave your name and phone below so our team dispatches a nearby worker to your area.'}
                </p>
              </div>

              {/* Inline Zero-Result Fast Dispatch Callback Form */}
              {!savedOnly && (
                <form
                  onSubmit={handleZeroResultQuickSubmit}
                  className="max-w-2xl mx-auto p-4 rounded-xl bg-teal-50/70 dark:bg-teal-950/25 border border-teal-200 dark:border-teal-800 space-y-3"
                >
                  {quickReqSuccess ? (
                    <div className="flex items-start gap-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 font-bangla">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                      <span>{quickReqSuccess}</span>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          value={quickReqName}
                          onChange={(e) => setQuickReqName(e.target.value)}
                          placeholder={isBN ? 'আপনার নাম *' : 'Your Name *'}
                          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
                        />
                        <input
                          type="text"
                          value={quickReqArea}
                          onChange={(e) => setQuickReqArea(e.target.value)}
                          placeholder={isBN ? 'এলাকা / থানা (যেমন: ভেড়ামারা)' : 'Area / Thana'}
                          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
                        />
                        <input
                          type="tel"
                          value={quickReqPhone}
                          onChange={(e) => setQuickReqPhone(e.target.value)}
                          placeholder={isBN ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
                          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 tabular-nums"
                        />
                      </div>
                      {quickReqError && (
                        <p className="text-xs font-semibold text-rose-700 dark:text-rose-400 font-bangla">
                          {quickReqError}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-slate-700 dark:text-slate-300 font-bangla">
                          {isBN
                            ? `কাজ: ${categoryFilter ? getCatLabel(categoryFilter) : 'দক্ষ কর্মী'} · জেলা: ${districtFilter || 'Kushtia'}`
                            : `Trade: ${categoryFilter ? getCatLabel(categoryFilter) : 'Skilled Worker'} · District: ${districtFilter || 'Kushtia'}`}
                        </span>
                        <button
                          type="submit"
                          disabled={quickReqSubmitting}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold cursor-pointer font-bangla disabled:opacity-60"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>
                            {quickReqSubmitting
                              ? isBN
                                ? 'পাঠানো হচ্ছে...'
                                : 'Sending...'
                              : isBN
                              ? 'কর্মী কলব্যাক অনুরোধ পাঠান'
                              : 'Request Worker Callback'}
                          </span>
                        </button>
                      </div>
                    </>
                  )}
                </form>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                {!savedOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuickJobDefaults({
                        title: categoryFilter
                          ? `${getCatLabel(categoryFilter)} প্রয়োজন`
                          : districtFilter
                          ? `${districtFilter} এলাকায় কর্মী প্রয়োজন`
                          : 'কাজের অনুরোধ',
                        category: categoryFilter || 'electrician',
                        district: districtFilter || 'Kushtia',
                      });
                      setQuickJobOpen(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-amber-500 text-amber-900 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 text-xs font-bold cursor-pointer font-bangla"
                  >
                    <PlusCircle className="w-4 h-4 shrink-0" />
                    <span>
                      {isBN
                        ? 'বিস্তারিত জব পোস্ট করুন'
                        : 'Open Full Job Form'}
                    </span>
                  </button>
                )}
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer font-bangla"
                  >
                    {isBN ? 'সব জেলার কর্মী দেখুন' : 'View All Active Districts'}
                  </button>
                )}
              </div>
            </div>

            {/* Smart Nearby & Active Fallback Workers so 0-result pages never hit a dead end */}
            {!savedOnly && fallbackProfiles.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white font-bangla">
                    {isBN
                      ? 'নিকটবর্তী ও অন্যান্য জেলার সক্রিয় যাচাইকৃত কর্মী'
                      : 'Active Verified Workers From Nearby Districts'}
                  </h4>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer font-bangla"
                  >
                    {isBN ? 'সব ফিল্টার সরান →' : 'Show Full Directory →'}
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {fallbackProfiles.map((fp, fIdx) => {
                    const fLoc = [fp.serviceArea, fp.district].filter(Boolean).join(', ') || (isBN ? 'বাংলাদেশ' : 'BD');
                    return (
                      <article
                        key={fp.id}
                        className="bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3 shadow-xs"
                      >
                        <div className="flex items-start gap-3">
                          <img
                            src={fp.profilePhoto || FALLBACK_IMAGES[fIdx % FALLBACK_IMAGES.length]}
                            alt={fp.fullName}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGES[fIdx % FALLBACK_IMAGES.length];
                            }}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <Link
                              to={`/workers/${fp.slug}`}
                              className="block text-sm font-bold text-slate-950 dark:text-white hover:text-teal-700 dark:hover:text-teal-400 font-bangla truncate"
                            >
                              {fp.fullName}
                            </Link>
                            <p className="text-xs font-semibold text-teal-800 dark:text-teal-400 font-bangla truncate">
                              {getCatLabel(fp.primaryCategory || 'electrician')}
                            </p>
                            <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla truncate mt-0.5">
                              {fLoc}
                              {(fp.reviews?.length || 0) > 0 && (fp.rating || 0) > 0
                                ? ` · ★ ${isBN ? toBengaliDigits(fp.rating.toFixed(1)) : fp.rating.toFixed(1)}`
                                : ` · ${isBN ? 'NID যাচাইকৃত' : 'Verified'}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => setChatTarget(fp)}
                            className="flex-1 py-2 px-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer font-bangla"
                          >
                            {isBN ? 'ফ্রি মেসেজ' : 'Free Chat'}
                          </button>
                          <Link
                            to={`/workers/${fp.slug}`}
                            className="py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla"
                          >
                            {isBN ? 'প্রোফাইল' : 'Profile'}
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="profiles-grid">
            {displayedProfiles.map((p, idx) => {
              const displayWorkerName = normalizeWorkerName(p.fullName, isBN);
              const rawLoc = (() => {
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
              const locationLabel = normalizeAreaText(rawLoc, isBN);

              const categoryLabel = getCatLabel(p.primaryCategory || 'electrician');
              const reviewCount = p.reviews?.length || 0;
              const realWorkPhotos = Array.isArray(p.workPhotos)
                ? p.workPhotos.filter((src) => typeof src === 'string' && src.trim().length > 0)
                : [];
              const workThumbs = realWorkPhotos.slice(0, 3);
              const extraPhotos = realWorkPhotos.length > 3 ? realWorkPhotos.length - 3 : 0;

              const skillLabels = Array.from(
                new Set([
                  categoryLabel,
                  ...(p.subCategories || []).slice(0, 2),
                  ...(p.specialties || []).slice(0, 2).map((s) => getCatLabel(s)),
                ])
              ).filter(Boolean);

              const shiftText = Array.isArray(p.availableShifts) && p.availableShifts.length > 0
                ? p.availableShifts
                    .slice(0, 2)
                    .map((s) => resolveOptionLabel(WORK_SHIFT_OPTIONS, s, isBN))
                    .join(', ')
                : '';
              const assetText = Array.isArray(p.ownAssets) && p.ownAssets.length > 0
                ? p.ownAssets
                    .slice(0, 2)
                    .map((a) => resolveOptionLabel(OWN_ASSET_OPTIONS, a, isBN))
                    .join(', ')
                : '';
              const statusLabel = p.employmentStatus
                ? resolveOptionLabel(EMPLOYMENT_STATUS_OPTIONS, p.employmentStatus, isBN)
                : '';

              const bookmarked = isSaved(p.id) || isSaved(p.slug);
              const latestComment = reviewCount > 0 ? p.reviews?.[0]?.comment : '';

              return (
                <article
                  key={p.id}
                  className="bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-teal-600/60 transition-all shadow-sm hover:shadow-md flex flex-col justify-between p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-extrabold font-bangla ${
                            p.availableToday
                              ? 'text-emerald-800 dark:text-emerald-400'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              p.availableToday ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          <span>
                            {p.availableToday
                              ? isBN
                                ? 'এখন ফ্রি'
                                : 'Available Now'
                              : isBN
                              ? 'সিডিউল / ব্যস্ত'
                              : 'Scheduled'}
                          </span>
                        </span>
                        {(p.verification?.nidVerified || p.verification?.approved) && (
                          <>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-800 dark:text-teal-400 font-bangla">
                              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {p.verification?.referenceVerified
                                  ? isBN
                                    ? 'পরিচয় ও রেফারেন্স যাচাইকৃত'
                                    : 'ID + Ref Verified'
                                  : isBN
                                  ? 'যাচাইকৃত'
                                  : 'Verified'}
                              </span>
                            </span>
                          </>
                        )}
                        {p.verification?.trainedBadge && (
                          <>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 font-bangla">
                              <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                              <span>{isBN ? 'প্রশিক্ষণপ্রাপ্ত' : 'Trained'}</span>
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {settings.showCardPricing !== false && (
                          <span className="text-xs font-bold text-slate-900 dark:text-white tabular-nums font-bangla">
                            {p.startingPrice
                              ? isBN
                                ? `৳${toBengaliDigits(p.startingPrice)}+`
                                : `From ৳${p.startingPrice}`
                              : isBN
                              ? '৳২০০+'
                              : '৳200+'}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const profileUrl = `${window.location.origin}/workers/${p.slug}`;
                            const msg = isBN
                              ? `${p.fullName} (${locationLabel}) — যাচাইকৃত কর্মী প্রোফাইল দেখুন: ${profileUrl}`
                              : `${p.fullName} (${locationLabel}) — Verified Worker Profile: ${profileUrl}`;
                            fetch(`/api/profiles/${p.slug}/share`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ platform: 'whatsapp' }),
                            }).catch(() => {});
                            const a = document.createElement('a');
                            a.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
                            a.target = '_blank';
                            a.rel = 'noopener noreferrer';
                            a.click();
                          }}
                          aria-label={isBN ? 'WhatsApp-এ শেয়ার করুন' : 'Share on WhatsApp'}
                          title={isBN ? 'WhatsApp-এ শেয়ার করুন' : 'Share on WhatsApp'}
                          className="p-1.5 rounded-lg border bg-slate-50 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 border-slate-200 dark:border-slate-700 hover:border-emerald-600 transition-colors cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCompareProfiles((prev) =>
                              prev.some((item) => item.id === p.id)
                                ? prev.filter((item) => item.id !== p.id)
                                : prev.length >= 3
                                ? [...prev.slice(1), p]
                                : [...prev, p]
                            )
                          }
                          aria-label={isBN ? 'তুলনা তালিকায় যোগ করুন' : 'Compare worker'}
                          title={isBN ? 'পাশাপাশি তুলনা করুন (সর্বোচ্চ ৩ জন)' : 'Compare side-by-side (max 3)'}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold font-bangla transition-colors cursor-pointer ${
                            compareProfiles.some((item) => item.id === p.id)
                              ? 'bg-teal-700 text-white border-teal-700'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-600'
                          }`}
                        >
                          <GitCompareArrows className="w-3 h-3 shrink-0" />
                          <span>
                            {compareProfiles.some((item) => item.id === p.id)
                              ? isBN
                                ? 'যুক্ত'
                                : 'Added'
                              : isBN
                              ? 'তুলনা'
                              : 'Compare'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSaved(p)}
                          aria-label={bookmarked ? (isBN ? 'সংরক্ষণ সরান' : 'Remove bookmark') : (isBN ? 'সংরক্ষণ করুন' : 'Save worker')}
                          title={bookmarked ? (isBN ? 'সংরক্ষিত' : 'Saved') : (isBN ? 'সংরক্ষণ করুন' : 'Save worker')}
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                            bookmarked
                              ? 'bg-teal-700 text-white border-teal-700'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-600'
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5 mb-3">
                      <Link to={`/workers/${p.slug}`} className="shrink-0">
                        <img
                          src={p.profilePhoto || FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length]}
                          alt={displayWorkerName}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src =
                              FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length];
                          }}
                          className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 hover:ring-2 hover:ring-teal-600 transition-all"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/workers/${p.slug}`}
                          className="block text-base sm:text-lg font-bold text-slate-950 dark:text-white hover:text-teal-700 dark:hover:text-teal-400 hover:underline font-bangla leading-snug truncate"
                        >
                          {displayWorkerName}
                        </Link>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-800 dark:text-slate-200 font-bangla mt-1 tabular-nums">
                          {reviewCount > 0 ? (
                            <StarRatingDisplay
                              rating={p.rating || 0}
                              size="xs"
                              showNumeric
                              reviewCount={reviewCount}
                              isBN={isBN}
                            />
                          ) : (
                            <span className="text-teal-800 dark:text-teal-400 font-semibold">
                              {(p.jobsCompleted || 0) > 0
                                ? isBN
                                  ? `${toBengaliDigits(p.jobsCompleted)}টি কাজ সম্পন্ন`
                                  : `${p.jobsCompleted} jobs`
                                : isBN
                                ? 'নতুন যুক্ত · কাজ শেষে পেমেন্ট'
                                : 'Newly Joined · Pay After Work'}
                            </span>
                          )}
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
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-400 font-bangla mb-2">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>{isBN ? toBengaliDigits(p.responseTimeText) : p.responseTimeText}</span>
                      </div>
                    )}

                    <div className="text-xs font-medium text-slate-700 dark:text-slate-300 font-bangla mb-2.5 truncate">
                      {skillLabels.join(' · ')}
                    </div>

                    {(p.apprenticeMode || shiftText || assetText || statusLabel) && (
                      <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 font-bangla mb-3 space-y-0.5">
                        {p.apprenticeMode && (
                          <div className="text-teal-800 dark:text-teal-300 font-bold truncate">
                            {isBN
                              ? `হেল্পার মোড · ${p.apprenticeDailyWage || 'দৈনিক ৳৪০০–৳৬০০'}`
                              : `Helper Mode · ${p.apprenticeDailyWage || '৳400–600/day'}`}
                          </div>
                        )}
                        {(statusLabel || shiftText || assetText) && (
                          <div className="truncate text-slate-600 dark:text-slate-400">
                            {[statusLabel, shiftText, assetText].filter(Boolean).join(' · ')}
                          </div>
                        )}
                      </div>
                    )}

                    {latestComment && (
                      <p className="text-xs text-slate-800 dark:text-slate-200 font-bangla italic bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 rounded-lg px-2.5 py-1.5 mb-3 line-clamp-2">
                        “{latestComment}”
                      </p>
                    )}

                    {workThumbs.length > 0 && (
                      <Link to={`/workers/${p.slug}`} className="grid grid-cols-3 gap-2 mb-4">
                        {workThumbs.map((imgSrc, i) => (
                          <div
                            key={i}
                            className="relative aspect-4/3 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70"
                          >
                            <img
                              src={imgSrc}
                              alt={`${displayWorkerName} ${i + 1}`}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).parentElement!.style.display = 'none';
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
                      </Link>
                    )}
                  </div>

                  <div className={`pt-3 border-t border-slate-100 dark:border-slate-800 ${p.apprenticeMode ? 'grid grid-cols-2 gap-2' : ''}`}>
                    {p.apprenticeMode && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickJobDefaults({
                            title: isBN
                              ? `${p.fullName}-কে সহকারী/হেল্পার হিসেবে প্রয়োজন`
                              : `Hire ${p.fullName} as Apprentice Helper`,
                            category: p.primaryCategory || 'apprentice_helper',
                            district: p.district || 'Kushtia',
                            jobType: 'apprentice_pair',
                          });
                          setQuickJobOpen(true);
                        }}
                        className="py-2.5 px-3 rounded-xl border border-teal-700 text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-xs font-bold inline-flex items-center justify-center whitespace-nowrap cursor-pointer font-bangla transition-colors"
                      >
                        {isBN ? 'সহকারী হিসেবে নিন' : 'Hire as Helper'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setChatTarget(p)}
                      className="w-full py-2.5 px-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer font-bangla transition-colors shadow-xs"
                    >
                      <MessageSquare className="w-4 h-4 shrink-0" />
                      <span>{isBN ? 'চ্যাট ও দর জানুন' : 'Chat & Quote'}</span>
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
        initialJobType={quickJobDefaults.jobType}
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

      {/* Sticky Bottom Compare Bar */}
      {compareProfiles.length > 0 && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-3xl bg-slate-900 dark:bg-slate-800 text-white rounded-2xl border border-slate-700 shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <GitCompareArrows className="w-4 h-4 text-teal-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold font-bangla truncate">
                {isBN
                  ? `তুলনার জন্য ${toBengaliDigits(compareProfiles.length)} জন নির্বাচিত (সর্বোচ্চ ৩ জন)`
                  : `${compareProfiles.length} selected for comparison (max 3)`}
              </p>
              <p className="text-[11px] text-slate-300 font-bangla truncate">
                {compareProfiles.map((cp) => cp.fullName).join(' · ')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCompareModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-extrabold cursor-pointer font-bangla whitespace-nowrap"
            >
              {isBN ? 'পাশাপাশি তুলনা দেখুন' : 'Compare Side-by-Side'}
            </button>
            <button
              type="button"
              onClick={() => {
                setCompareProfiles([]);
                setCompareModalOpen(false);
              }}
              className="px-2.5 py-2 rounded-xl border border-slate-600 hover:border-slate-400 text-slate-200 text-xs font-bold cursor-pointer font-bangla"
            >
              {isBN ? 'মুছুন' : 'Clear'}
            </button>
          </div>
        </div>
      )}

      {/* Side-by-Side Worker Comparison Modal */}
      {compareModalOpen && compareProfiles.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-4xl bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/60">
              <div className="flex items-center gap-2">
                <GitCompareArrows className="w-5 h-5 text-teal-700 dark:text-teal-400" />
                <h3 className="text-base font-extrabold text-slate-950 dark:text-white font-bangla">
                  {isBN ? 'পাশাপাশি কর্মী তুলনা' : 'Side-by-Side Worker Comparison'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-auto p-4 sm:p-6">
              <table className="w-full text-xs text-left border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 pr-3 font-bold text-slate-600 dark:text-slate-400 font-bangla w-32">
                      {isBN ? 'তুলনার বিষয়' : 'Criteria'}
                    </th>
                    {compareProfiles.map((cp, idx) => (
                      <th key={cp.id} className="py-3 px-3 align-top">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={cp.profilePhoto || FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length]}
                              alt={cp.fullName}
                              className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-extrabold text-sm text-slate-950 dark:text-white font-bangla truncate">
                                {cp.fullName}
                              </div>
                              <div className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 font-bangla truncate">
                                {getCatLabel(cp.primaryCategory || 'electrician')}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setCompareProfiles((prev) => prev.filter((item) => item.id !== cp.id))
                            }
                            aria-label="Remove from compare"
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-bangla">
                  <tr>
                    <td className="py-3 pr-3 font-bold text-slate-700 dark:text-slate-300">
                      {isBN ? 'ভিজিট / শুরুর দাম' : 'Rate / Visit'}
                    </td>
                    {compareProfiles.map((cp) => (
                      <td key={cp.id} className="py-3 px-3 font-extrabold text-slate-950 dark:text-white tabular-nums">
                        {cp.startingPrice
                          ? isBN
                            ? `৳${toBengaliDigits(cp.startingPrice)} থেকে`
                            : `From ৳${cp.startingPrice}`
                          : cp.visitFee
                          ? isBN
                            ? `ভিজিট ৳${toBengaliDigits(cp.visitFee)}`
                            : `Visit ৳${cp.visitFee}`
                          : isBN
                          ? 'ভিজিট ৳২০০+'
                          : 'Visit ৳200+'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold text-slate-700 dark:text-slate-300">
                      {isBN ? 'রেটিং ও কাজ' : 'Rating & Jobs'}
                    </td>
                    {compareProfiles.map((cp) => {
                      const rc = cp.reviews?.length || 0;
                      return (
                        <td key={cp.id} className="py-3 px-3 font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                          {rc > 0
                            ? `${isBN ? toBengaliDigits((cp.rating || 5).toFixed(1)) : (cp.rating || 5).toFixed(1)}★ (${isBN ? toBengaliDigits(rc) : rc})`
                            : isBN
                            ? 'নতুন যুক্ত'
                            : 'New'}
                          {' · '}
                          {isBN
                            ? `${toBengaliDigits(cp.jobsCompleted || 0)}টি কাজ`
                            : `${cp.jobsCompleted || 0} jobs`}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold text-slate-700 dark:text-slate-300">
                      {isBN ? 'অভিজ্ঞতা' : 'Experience'}
                    </td>
                    {compareProfiles.map((cp) => (
                      <td key={cp.id} className="py-3 px-3 text-slate-800 dark:text-slate-200 tabular-nums">
                        {isBN
                          ? `${toBengaliDigits(cp.experienceYears || 0)} বছর`
                          : `${cp.experienceYears || 0} yrs`}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold text-slate-700 dark:text-slate-300">
                      {isBN ? 'পরিচয় যাচাই ও প্রাপ্যতা' : 'NID & Today'}
                    </td>
                    {compareProfiles.map((cp) => (
                      <td key={cp.id} className="py-3 px-3 space-y-1">
                        <div className="font-bold text-teal-700 dark:text-teal-400">
                          {cp.verification?.nidVerified || cp.verification?.approved
                            ? isBN
                              ? '✓ NID যাচাইকৃত'
                              : '✓ NID Verified'
                            : isBN
                            ? 'সাধারণ প্রোফাইল'
                            : 'Standard'}
                        </div>
                        <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          {cp.availableToday
                            ? isBN
                              ? '✓ আজই খালি আছেন'
                              : '✓ Available Today'
                            : isBN
                            ? 'পূর্ব-বুকিং'
                            : 'By Schedule'}
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold text-slate-700 dark:text-slate-300">
                      {isBN ? 'এলাকা' : 'Area'}
                    </td>
                    {compareProfiles.map((cp) => (
                      <td key={cp.id} className="py-3 px-3 text-slate-800 dark:text-slate-200">
                        {[cp.serviceArea || cp.thana, cp.district].filter(Boolean).join(', ') || 'Bangladesh'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold text-slate-700 dark:text-slate-300">
                      {isBN ? 'পদক্ষেপ' : 'Action'}
                    </td>
                    {compareProfiles.map((cp) => (
                      <td key={cp.id} className="py-3 px-3 space-y-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCompareModalOpen(false);
                            setChatTarget(cp);
                          }}
                          className="w-full py-2 px-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold cursor-pointer font-bangla text-center"
                        >
                          {isBN ? 'চ্যাট ও দর জানুন' : 'Chat & Quote'}
                        </button>
                        <Link
                          to={`/workers/${cp.slug}`}
                          onClick={() => setCompareModalOpen(false)}
                          className="block w-full py-1.5 px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold text-center hover:border-teal-600"
                        >
                          {isBN ? 'বিস্তারিত দেখুন' : 'View Profile'}
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkerList;
