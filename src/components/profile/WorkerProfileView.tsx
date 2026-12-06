import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Star,
  MapPin,
  Clock,
  ChevronRight,
  Share2,
  Flag,
  Printer,
  MessageSquare,
  Send,
  PhoneCall,
  Award,
  CreditCard,
  AlertTriangle,
  X,
  ArrowRight,
  Eye,
  Compass,
  ExternalLink,
  ChevronLeft,
  BadgeCheck,
  Crown,
  Wrench,
  Shield,
  Users,
  Check,
  ZoomIn,
  Bookmark,
  QrCode,
  Copy,
  PackageCheck,
  Mic,
  Volume2,
  Square,
  GraduationCap,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { LOCATIONS_BN, LOCATIONS_EN } from '../../data/translations';
import {
  WORK_SHIFT_OPTIONS,
  OWN_ASSET_OPTIONS,
  EMPLOYMENT_STATUS_OPTIONS,
  PREFERRED_WORK_TYPE_OPTIONS,
  resolveOptionLabel,
} from '../../data/youthCatalog';
import { Profile } from '../../types';
import { useSavedWorkers } from '../../utils/savedWorkers';
import { normalizeAreaText, normalizeWorkerName, toBengaliDigits } from '../../utils/bnNormalize';
import ShareButtons from './ShareButtons';
import ProfileReviewsSection, { StarRatingDisplay } from './ProfileReviewsSection';
import BeforeAfterSlider from './BeforeAfterSlider';
import QuickJobModal from '../home/QuickJobModal';
import DirectChatModal from '../chat/DirectChatModal';
import BookingPaymentModal from '../orders/BookingPaymentModal';

interface WorkerProfileViewProps {
  profile: Profile;
  onProfileUpdated?: (updated: Profile) => void;
  onClose?: () => void;
  isModal?: boolean;
}

const formatCurrency = (amount: number, isBN: boolean): string => {
  const formatted = amount.toLocaleString('en-IN');
  return isBN ? `৳${toBengaliDigits(formatted)}` : `৳${formatted}`;
};

const formatBnDate = (iso?: string, isBN = true): string => {
  if (!iso) return isBN ? 'সম্প্রতি' : 'Recently';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return isBN ? 'সম্প্রতি' : 'Recently';
    return d.toLocaleDateString(isBN ? 'bn-BD' : 'en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return isBN ? 'সম্প্রতি' : 'Recently';
  }
};

const getCompletenessDetails = (p: Profile, isBN: boolean) => {
  const checks = [
    { ok: Boolean(p.fullName?.trim()), label: isBN ? 'পূর্ণ নাম' : 'Full Name' },
    { ok: Boolean(p.phone?.trim()), label: isBN ? 'মোবাইল নম্বর' : 'Phone' },
    { ok: Boolean(p.bio && p.bio.trim().length > 10), label: isBN ? 'বিস্তারিত পরিচিতি' : 'Detailed Bio' },
    {
      ok: Boolean(
        p.profilePhoto?.trim() &&
          !p.profilePhoto.includes('photo-1535713875002') &&
          !p.profilePhoto.includes('photo-1515713875002')
      ),
      label: isBN ? 'নিজস্ব প্রোফাইল ছবি' : 'Profile Photo',
    },
    { ok: Boolean(p.age), label: isBN ? 'বয়স' : 'Age' },
    { ok: Boolean(p.gender), label: isBN ? 'লিঙ্গ' : 'Gender' },
    { ok: Boolean(p.serviceArea?.trim()), label: isBN ? 'মূল কাজের এলাকা' : 'Service Area' },
    { ok: Boolean(p.nidNumber?.trim() || p.verification?.nidVerified), label: isBN ? 'NID তথ্য/যাচাই' : 'NID Verification' },
    { ok: Boolean(p.primaryCategory?.trim()), label: isBN ? 'মূল কাজের ক্যাটাগরি' : 'Primary Category' },
    { ok: Boolean(p.experienceYears && Number(p.experienceYears) > 0), label: isBN ? 'অভিজ্ঞতার বছর' : 'Experience Years' },
  ];
  const filled = checks.filter((c) => c.ok).length;
  const pct = Math.min(Math.floor((filled / checks.length) * 100), 100);
  const missing = checks.filter((c) => !c.ok).map((c) => c.label);
  return { pct, missing };
};

const FALLBACK_WORK_IMAGES = [
  '/src/assets/images/ac_repair_work_1795734826167.jpg',
  '/src/assets/images/electrical_work_1795734827248.jpg',
  '/src/assets/images/plumbing_work_1795734826827.jpg',
  '/src/assets/images/carpentry_glass_work_1795734827580.jpg',
];

const WorkerProfileView: React.FC<WorkerProfileViewProps> = ({
  profile: initialProfile,
  onProfileUpdated,
  onClose,
  isModal = false,
}) => {
  const { t, isBN } = useLanguage();
  const { settings } = useSiteSettings();

  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string>('');

  // Nearby workers
  const [nearbyProfiles, setNearbyProfiles] = useState<Profile[]>([]);

  // Modals
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [jobModalDefaults, setJobModalDefaults] = useState<{
    title?: string;
    category?: string;
    district?: string;
  }>({});
  const [messageModalOpen, setMessageModalOpen] = useState(false);
  const [focusCallRequest, setFocusCallRequest] = useState(false);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingDefaults, setBookingDefaults] = useState<{ title?: string; amount?: number }>({});
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [showShareDrawer, setShowShareDrawer] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrCopied, setQrCopied] = useState(false);
  const { isSaved, toggle: toggleSaved } = useSavedWorkers();

  // Report state
  const [reportReason, setReportReason] = useState('ভুল তথ্য বা প্রতারণার সন্দেহ');
  const [reportDetails, setReportDetails] = useState('');
  const [reportContact, setReportContact] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportFeedback, setReportFeedback] = useState('');

  // Active expanded service detail
  const [expandedServiceIdx, setExpandedServiceIdx] = useState<number | null>(0);
  const [ttsSpeaking, setTtsSpeaking] = useState(false);

  useEffect(() => {
    setProfile(initialProfile);
  }, [initialProfile]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setIsAdmin(payload.role === 'admin');
        setCurrentUserId(String(payload.id || ''));
      } catch {
        setIsAdmin(false);
        setCurrentUserId('');
      }
    } else {
      setIsAdmin(false);
      setCurrentUserId('');
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set('exclude', profile.slug || profile.id);
    params.set('limit', '6');
    if (profile.primaryCategory) {
      params.set('category', profile.primaryCategory);
    }
    fetch(`/api/profiles?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.data) && data.data.length > 0) {
          setNearbyProfiles(data.data.slice(0, 3));
        } else {
          fetch(`/api/profiles?exclude=${encodeURIComponent(profile.slug || profile.id)}&limit=3`)
            .then((r2) => r2.json())
            .then((d2) => {
              if (d2?.success && Array.isArray(d2.data)) {
                setNearbyProfiles(d2.data.slice(0, 3));
              }
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, [profile.slug, profile.id, profile.primaryCategory]);

  const isOwner = Boolean(currentUserId && profile.user && currentUserId === profile.user);

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportSubmitting(true);
    setReportFeedback('');
    try {
      const res = await fetch(`/api/profiles/${profile.id}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: reportReason,
          details: reportDetails,
          reporterContact: reportContact,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setReportFeedback(
          isBN
            ? 'ধন্যবাদ! আপনার রিপোর্ট অ্যাডমিন টিমের কাছে পাঠানো হয়েছে।'
            : 'Thank you. Your report has been sent to our admin team.'
        );
        setReportDetails('');
        setReportContact('');
        setTimeout(() => {
          setReportModalOpen(false);
          setReportFeedback('');
        }, 2000);
      } else {
        setReportFeedback(data.message || (isBN ? 'ব্যর্থ হয়েছে।' : 'Failed.'));
      }
    } catch {
      setReportFeedback(isBN ? 'সংযোগ ত্রুটি।' : 'Connection error.');
    } finally {
      setReportSubmitting(false);
    }
  };

  const handleToggleTts = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (ttsSpeaking) {
      window.speechSynthesis.cancel();
      setTtsSpeaking(false);
      return;
    }
    const textToSpeak =
      profile.voiceIntroNote?.trim() ||
      profile.bio?.trim() ||
      (isBN
        ? `আমি ${profile.fullName}, ${areaLabel} এলাকায় ${primaryCategoryLabel} হিসেবে কাজ করছি।`
        : `Hi, I am ${profile.fullName}, a verified ${primaryCategoryLabel} serving ${areaLabel}.`);
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(textToSpeak);
    utter.lang = isBN ? 'bn-BD' : 'en-US';
    utter.rate = 0.96;
    utter.onend = () => setTtsSpeaking(false);
    utter.onerror = () => setTtsSpeaking(false);
    setTtsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const resolveCategoryLabel = (key?: string) => {
    const catKey = key || 'electrician';
    const found = (settings.dynamicCategories || []).find((c) => c.key === catKey);
    if (found) return isBN ? found.labelBN : found.labelEN;
    return t('jobCategories', catKey);
  };

  const primaryCategoryLabel = resolveCategoryLabel(profile.primaryCategory);
  const roleDisplayLabel =
    profile.role === 'admin'
      ? isBN
        ? 'অ্যাডমিন ও যাচাইকারী'
        : 'Platform Admin'
      : profile.role === 'contractor'
      ? isBN
        ? 'ঠিকাদার ও ম্যানপাওয়ার সাপ্লায়ার'
        : 'Contractor & Manpower Supplier'
      : profile.role === 'business'
      ? isBN
        ? 'মার্চেন্ট ও সার্ভিস সেন্টার'
        : 'Merchant / Service Center'
      : profile.role === 'doctor' || profile.role === 'dentist'
      ? isBN
        ? 'বিশেষজ্ঞ চিকিৎসক'
        : 'Medical Specialist'
      : isBN
      ? 'দক্ষ কর্মী / টেকনিশিয়ান'
      : 'Skilled Worker / Technician';

  const rawAreaLabel = profile.serviceArea || profile.thana || profile.district || (isBN ? 'বাংলাদেশ' : 'Bangladesh');
  const areaLabel = normalizeAreaText(rawAreaLabel, isBN);
  const locationDisplay = (() => {
    const parts: string[] = [];
    if (profile.serviceArea && profile.serviceArea !== profile.district) {
      parts.push(profile.serviceArea);
    } else if (profile.thana) {
      parts.push(profile.thana);
    }
    if (profile.district) parts.push(profile.district);
    if (parts.length > 0) return normalizeAreaText(parts.join(', '), isBN);
    if (profile.locationIndex !== null && profile.locationIndex !== undefined) {
      return isBN ? LOCATIONS_BN[profile.locationIndex] : LOCATIONS_EN[profile.locationIndex];
    }
    return isBN ? 'বাংলাদেশ' : 'Bangladesh';
  })();

  const workModeText =
    profile.workMode === 'home'
      ? isBN
        ? 'শুধু বাসায় গিয়ে কাজ করেন'
        : 'Home service only'
      : profile.workMode === 'shop'
      ? isBN
        ? 'দোকান বা ওয়ার্কশপে কাজ করেন'
        : 'Shop / workshop service'
      : isBN
      ? 'বাসায় গিয়ে ও দোকান/ওয়ার্কশপ—উভয় জায়গায় কাজ করেন'
      : 'Home visits & workshop service';

  const whereWorkText =
    profile.workMode === 'home'
      ? isBN
        ? 'শুধু বাসায় গিয়ে'
        : 'Home visits'
      : profile.workMode === 'shop'
      ? isBN
        ? 'দোকান বা ওয়ার্কশপে'
        : 'Workshop only'
      : isBN
      ? 'বাসায় ও দোকান/ওয়ার্কশপে'
      : 'Home & workshop';

  const workPhotos = (
    profile.workPhotos && profile.workPhotos.length > 0
      ? profile.workPhotos
      : FALLBACK_WORK_IMAGES
  ).slice(0, 5);

  const reviewCount = Array.isArray(profile.reviews) ? profile.reviews.length : 0;

  const hasExplicitPricing = Boolean(
    (profile.priceList && profile.priceList.length > 0) ||
      (profile.startingPrice && profile.startingPrice > 0) ||
      (profile.visitFee && profile.visitFee > 0)
  );

  const priceRows =
    profile.priceList && profile.priceList.length > 0
      ? profile.priceList
      : profile.startingPrice && profile.startingPrice > 0
      ? [
          {
            service: primaryCategoryLabel,
            priceFrom: profile.startingPrice,
          },
        ]
      : [];

  const minStartingPrice =
    profile.startingPrice && profile.startingPrice > 0
      ? profile.startingPrice
      : priceRows.length > 0
      ? Math.min(...priceRows.map((r) => r.priceFrom || 500))
      : undefined;

  const serviceTags = Array.from(
    new Set([
      primaryCategoryLabel,
      ...(profile.subCategories || []),
      ...(profile.specialties || []).map((s) => resolveCategoryLabel(s)),
    ])
  ).filter(Boolean);

  const structuredServices =
    profile.serviceDetails && profile.serviceDetails.length > 0
      ? profile.serviceDetails
      : [
          {
            categoryKey: profile.primaryCategory || 'electrician',
            title: primaryCategoryLabel,
            items: serviceTags,
          },
        ];

  const { pct: completeness, missing: missingCompletenessItems } = getCompletenessDetails(profile, isBN);

  const isIdentityVerified = Boolean(profile.verification?.nidVerified || profile.verification?.approved);
  const isReferenceVerified = Boolean(profile.verification?.referenceVerified);
  const isTrainedBadge = Boolean(profile.verification?.trainedBadge);
  const isSkillVerified = Boolean(profile.verification?.skillVerified);
  const isTrustedWorker = Boolean(profile.verification?.trustedWorker);
  const isPremiumUser = Boolean(profile.verification?.premiumUser || profile.isPremium);
  const responseEstimateText =
    profile.responseTimeText || (isBN ? 'সক্রিয় প্রোফাইল · দ্রুত উত্তর দেন' : 'Active Profile · Replies Promptly');

  const resolvedMapUrl =
    profile.mapLink && profile.mapLink.trim().startsWith('http')
      ? profile.mapLink.trim()
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationDisplay + ', Bangladesh')}`;

  const effectivePaymentMethods =
    profile.paymentMethods && profile.paymentMethods.length > 0
      ? profile.paymentMethods
      : ['বিকাশ', 'নগদ', 'রকেট', 'ক্যাশ'];

  return (
    <div className={isModal ? 'bg-white dark:bg-gray-905' : 'min-h-screen bg-slate-50 dark:bg-gray-905 pb-20'}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-12 space-y-6">
        {/* Top Breadcrumb + Utility Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla"
          >
            {isModal && onClose ? (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1 text-teal-800 dark:text-teal-300 font-bold hover:underline cursor-pointer mr-2"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{isBN ? 'তালিকায় ফিরুন' : 'Back to List'}</span>
              </button>
            ) : (
              <Link to="/" className="hover:text-teal-800 dark:hover:text-teal-300 transition-colors">
                {isBN ? 'হোম' : 'Home'}
              </Link>
            )}
            <ChevronRight className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            <Link
              to="/workers"
              className="hover:text-teal-800 dark:hover:text-teal-300 transition-colors"
            >
              {isBN ? 'কর্মী ও এলাকা' : 'Workers & Areas'}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            <Link
              to={`/workers?search=${encodeURIComponent(areaLabel)}`}
              className="hover:text-teal-800 dark:hover:text-teal-300 transition-colors"
            >
              {areaLabel}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            <span className="text-slate-950 dark:text-white font-extrabold truncate max-w-[200px] sm:max-w-xs">
              {profile.fullName}
            </span>
          </nav>

          <div className="flex flex-wrap items-center gap-1.5 print:hidden">
            <button
              type="button"
              onClick={() => toggleSaved(profile)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer font-bangla ${
                isSaved(profile.id) || isSaved(profile.slug)
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-gray-850 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved(profile.id) || isSaved(profile.slug) ? 'fill-current' : ''}`} />
              <span>
                {isSaved(profile.id) || isSaved(profile.slug)
                  ? isBN
                    ? 'সংরক্ষিত'
                    : 'Saved'
                  : isBN
                  ? 'সংরক্ষণ'
                  : 'Save'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer font-bangla"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>{isBN ? 'QR কার্ড' : 'QR'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowShareDrawer((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isBN ? 'শেয়ার' : 'Share'}</span>
            </button>
            <button
              type="button"
              onClick={() => setReportModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-rose-50 hover:text-rose-800 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
              title={isBN ? 'রিপোর্ট' : 'Report'}
            >
              <Flag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isBN ? 'রিপোর্ট' : 'Report'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title={isBN ? 'প্রিন্ট' : 'Print'}
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isBN ? 'প্রিন্ট' : 'Print'}</span>
            </button>
            {isModal && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Share Drawer if toggled */}
        {showShareDrawer && (
          <div className="p-4 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm">
            <ShareButtons slug={profile.slug} fullName={profile.fullName} />
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════════
            ধাপ ১: হেডার, পরিচয় ও আস্থার ব্যাজ (Trust & Identity)
           ═══════════════════════════════════════════════════════════════════════ */}
        <section className="p-5 sm:p-8 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="flex flex-col sm:flex-row gap-5 items-start min-w-0 flex-1">
              {/* Profile Photo */}
              <div className="relative shrink-0">
                <img
                  src={profile.profilePhoto || FALLBACK_WORK_IMAGES[0]}
                  alt={profile.fullName}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = FALLBACK_WORK_IMAGES[0];
                  }}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
                />
              </div>

              {/* Identity, Role, 5 Verification Badges & Core Stats */}
              <div className="space-y-2.5 min-w-0 flex-1">
                {/* Role & Trade Subtitle */}
                <div className="text-xs sm:text-sm font-extrabold text-teal-900 dark:text-teal-300 font-bangla flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>{primaryCategoryLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-800 dark:text-slate-200">{roleDisplayLabel}</span>
                </div>

                {/* Worker Name + Live Availability */}
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white font-bangla tracking-tight leading-tight">
                    {normalizeWorkerName(profile.fullName, isBN)}
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold font-bangla border ${
                      profile.availableToday
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        profile.availableToday ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                      }`}
                    />
                    <span>
                      {profile.availableToday
                        ? isBN
                          ? 'এখন ফ্রি'
                          : 'Available Now'
                        : isBN
                        ? 'কাজে ব্যস্ত / সিডিউল'
                        : 'Scheduled'}
                    </span>
                  </span>
                </div>

                {/* All Trust & Verification Markers */}
                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs font-bold font-bangla pt-0.5">
                  {isIdentityVerified && (
                    <span className="inline-flex items-center gap-1 text-teal-900 dark:text-teal-300">
                      <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                      <span>
                        {isReferenceVerified
                          ? isBN
                            ? 'পরিচয় ও রেফারেন্স যাচাইকৃত'
                            : 'Identity & Reference Verified'
                          : isBN
                          ? 'পরিচয় যাচাইকৃত'
                          : 'Identity Verified'}
                      </span>
                    </span>
                  )}
                  {isTrainedBadge && (
                    <span className="inline-flex items-center gap-1 text-indigo-800 dark:text-indigo-300">
                      <GraduationCap className="w-4 h-4 text-indigo-700 dark:text-indigo-400 shrink-0" />
                      <span>{isBN ? 'প্রাথমিক প্রশিক্ষণপ্রাপ্ত (Trained)' : 'Trained Certified'}</span>
                    </span>
                  )}
                  {isSkillVerified && (
                    <span className="inline-flex items-center gap-1 text-slate-900 dark:text-slate-100">
                      <BadgeCheck className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                      <span>{isBN ? 'দক্ষতা যাচাইকৃত' : 'Skill Verified'}</span>
                    </span>
                  )}
                  {isTrustedWorker && (
                    <span className="inline-flex items-center gap-1 text-emerald-900 dark:text-emerald-300">
                      <Award className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                      <span>{isBN ? 'ট্রাস্টেড কর্মী' : 'Trusted Worker'}</span>
                    </span>
                  )}
                  {isPremiumUser && (
                    <span className="inline-flex items-center gap-1 text-amber-950 dark:text-amber-300">
                      <Crown className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>{isBN ? 'প্রিমিয়াম ইউজার' : 'Premium User'}</span>
                    </span>
                  )}
                </div>

                {/* Key Metrics Row (Rating, Review Count, Completed Jobs, Experience Years, Response Estimate) */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm font-bold text-slate-900 dark:text-slate-100 font-bangla tabular-nums pt-1">
                  {reviewCount > 0 ? (
                    <StarRatingDisplay
                      rating={profile.rating || 0}
                      size="sm"
                      showNumeric
                      reviewCount={reviewCount}
                      isBN={isBN}
                    />
                  ) : (
                    <a
                      href="#reviews-section"
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById('reviews-section')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="text-xs font-extrabold text-teal-800 dark:text-teal-400 hover:underline"
                    >
                      {isBN ? 'নতুন যুক্ত · প্রথম রিভিউ দিন' : 'Newly Joined · Be first to review'}
                    </a>
                  )}
                  <span aria-hidden="true" className="text-slate-700 dark:text-slate-300">·</span>
                  <span>
                    {isBN
                      ? `${toBengaliDigits(profile.jobsCompleted || 0)}টি কাজ সম্পন্ন`
                      : `${profile.jobsCompleted || 0} jobs completed`}
                  </span>
                  <span aria-hidden="true" className="text-slate-700 dark:text-slate-300">·</span>
                  <span>
                    {isBN
                      ? `${toBengaliDigits(profile.experienceYears || 0)} বছরের অভিজ্ঞতা`
                      : `${profile.experienceYears || 0} yrs experience`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 font-bangla">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span className="text-emerald-900 dark:text-emerald-300 font-bold">{responseEstimateText}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-teal-800 dark:text-teal-400 shrink-0" />
                    <span>{locationDisplay}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{workModeText}</span>
                </div>
              </div>
            </div>

            {/* Right Starting Price + All 4 Required Action Buttons */}
            <div className="flex flex-col lg:items-end gap-3 shrink-0 lg:min-w-[270px] pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-200 dark:border-slate-800">
              {settings.showProfilePricing !== false && (
                <a
                  href="#pricing-section"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById('pricing-section')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="flex lg:flex-col items-baseline lg:items-end justify-between gap-1.5 group"
                >
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                    {minStartingPrice
                      ? isBN
                        ? 'শুরুর দাম (কোনো অগ্রিম ফি নেই)'
                        : 'Starting Price (No Upfront Fee)'
                      : isBN
                      ? 'কাজ দেখে সাশ্রয়ী রেট · কোনো অগ্রিম ফি নেই'
                      : 'Job-Site Rate · No Upfront Fee'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-2xl font-extrabold text-slate-950 dark:text-white tabular-nums group-hover:text-teal-800 dark:group-hover:text-teal-300 transition-colors">
                    {minStartingPrice
                      ? formatCurrency(minStartingPrice, isBN)
                      : isBN
                      ? 'সাশ্রয়ী রেট'
                      : 'Job-Site Rate'}
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </a>
              )}

              {/* Tier 1: Primary Connection & Booking CTAs */}
              <div className="space-y-2.5 w-full">
                <button
                  type="button"
                  onClick={() => {
                    setFocusCallRequest(false);
                    setMessageModalOpen(true);
                  }}
                  className="w-full px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer font-bangla shadow-sm"
                >
                  <MessageSquare className="w-4 h-4 shrink-0" />
                  <span>{isBN ? 'সরাসরি চ্যাট ও দর জানুন' : 'Direct Chat & Quote'}</span>
                </button>
                <p className="text-[11px] font-semibold text-center text-teal-900 dark:text-teal-300 font-bangla">
                  {isBN ? 'লগইন বা কোনো ফি ছাড়াই এখনই মেসেজ করুন' : 'Message free now — no login required'}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setBookingDefaults({
                      title: `${primaryCategoryLabel} — ${profile.fullName}`,
                      amount: minStartingPrice || 500,
                    });
                    setBookingModalOpen(true);
                  }}
                  className="w-full px-5 py-2.5 rounded-xl border-2 border-teal-700 bg-white hover:bg-teal-50 dark:border-teal-500 dark:bg-gray-850 dark:hover:bg-teal-950/40 text-teal-800 dark:text-teal-300 text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer font-bangla"
                >
                  <CreditCard className="w-4 h-4 shrink-0" />
                  <span>{isBN ? 'বুকিং ও নিরাপদ পেমেন্ট' : 'Book Service (Cash / Online)'}</span>
                </button>

                {/* Tier 2: Compact Secondary Actions */}
                <div className="flex items-center justify-between gap-2 pt-1 text-xs font-bold font-bangla">
                  <button
                    type="button"
                    onClick={() => {
                      setFocusCallRequest(true);
                      setMessageModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 text-emerald-800 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                    <span>{isBN ? 'কল রিকোয়েস্ট' : 'Call Request'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setJobModalDefaults({
                        title: `${primaryCategoryLabel} সার্ভিস প্রয়োজন — ${areaLabel}`,
                        category: profile.primaryCategory || 'electrician',
                        district: profile.district || 'Kushtia',
                      });
                      setJobModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5 shrink-0" />
                    <span>{isBN ? 'কাছের সবাইকে জানান' : 'Notify Nearby'}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col lg:items-end gap-1">
                <p className="text-[11px] font-bold text-emerald-900 dark:text-emerald-300 font-bangla lg:text-right">
                  {isBN ? 'কাজ শেষে পেমেন্ট ও সুরক্ষিত ইন-অ্যাপ চ্যাট' : 'Pay after work & protected in-app chat'}
                </p>
                <Link
                  to="/profile?tab=orders"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-800 dark:text-teal-300 hover:underline font-bangla"
                >
                  <PackageCheck className="w-3.5 h-3.5" />
                  <span>{isBN ? 'লাইভ অর্ডার ও বুকিং স্ট্যাটাস ট্র্যাক করুন →' : 'Track Live Booking Status →'}</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════════
            ধাপ ২: কাজের পোর্টফোলিও, মূল্য ও শর্ত (Work Samples, Pricing & Terms)
           ═══════════════════════════════════════════════════════════════════════ */}
        <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-slate-950 dark:text-white font-bangla flex items-center gap-2">
              <span>{isBN ? 'কাজের ছবি ও গ্যালারি' : 'Work Portfolio & Gallery'}</span>
              <span className="text-sm font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                ({isBN ? `${toBengaliDigits(workPhotos.length)}টি ছবি` : `${workPhotos.length} photos`})
              </span>
            </h2>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla inline-flex items-center gap-1">
              <ZoomIn className="w-3.5 h-3.5 text-teal-800 dark:text-teal-400" />
              {isBN ? 'বড় করে দেখতে যেকোনো ছবিতে ক্লিক করুন' : 'Click any photo to zoom'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {workPhotos.map((imgSrc, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="group relative aspect-4/3 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-600 text-left"
              >
                <img
                  src={imgSrc}
                  alt={`${profile.fullName} – ${isBN ? 'কাজের ছবি' : 'Work photo'} ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src =
                      FALLBACK_WORK_IMAGES[idx % FALLBACK_WORK_IMAGES.length];
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-white font-bangla">
                    {isBN ? `কাজের ছবি ${toBengaliDigits(idx + 1)}` : `Photo ${idx + 1}`}
                  </span>
                  <ZoomIn className="w-3 h-3 text-white opacity-90" />
                </div>
              </button>
            ))}
          </div>

          {profile.beforeAfterSamples && profile.beforeAfterSamples.length > 0 && (
            <BeforeAfterSlider samples={profile.beforeAfterSamples} isBN={isBN} />
          )}
        </section>

        {/* TWO-COLUMN CONTENT GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT / MAIN COLUMN (2/3) */}
          <div className="lg:col-span-2 space-y-6">
            {/* PRICING, SERVICES, BRANDS & WARRANTY (STEP 2 CONT.) */}
            {settings.showProfilePricing !== false && (
              <section
                id="pricing-section"
                className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-950 dark:text-white font-bangla">
                      {isBN ? 'কাজের ধরন ও শুরুর দাম' : 'Services & Starting Rates'}
                      <span className="ml-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                        ({isBN ? 'ঐচ্ছিক রেট' : 'Optional Guide'})
                      </span>
                    </h2>
                  </div>
                  {profile.visitFee !== undefined && profile.visitFee > 0 && (
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100 font-bangla tabular-nums">
                      {isBN ? 'ভিজিট ফি: ' : 'Visit Fee: '}
                      <span className="text-teal-900 dark:text-teal-300 font-extrabold">
                        {formatCurrency(profile.visitFee, isBN)}
                      </span>
                    </div>
                  )}
                </div>

                {hasExplicitPricing && priceRows.length > 0 ? (
                  <div className="border border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-900/80 border-b border-slate-300 dark:border-slate-700 flex justify-between text-xs font-extrabold text-slate-900 dark:text-slate-100 font-bangla">
                      <span>{isBN ? 'কাজের ধরন' : 'Service Type'}</span>
                      <span>{isBN ? 'শুরুর দাম' : 'Starting Price'}</span>
                    </div>
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {priceRows.map((row, idx) => (
                        <div
                          key={idx}
                          className="px-4 py-3 flex items-center justify-between gap-4 text-sm font-bangla hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {row.service}
                          </span>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-extrabold text-slate-950 dark:text-white tabular-nums whitespace-nowrap">
                              {formatCurrency(row.priceFrom, isBN)} {isBN ? 'থেকে' : 'onwards'}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setBookingDefaults({ title: row.service, amount: row.priceFrom });
                                setBookingModalOpen(true);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer font-bangla"
                            >
                              {isBN ? 'বুক করুন' : 'Book'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                    {isBN
                      ? 'এই কর্মী নির্ধারিত শুরুর দাম তালিকা যুক্ত করেননি (ঐচ্ছিক)। কাজের বিবরণ চ্যাটে আলোচনা করে ঠিক করুন।'
                      : 'Pricing is optional and agreed directly in chat based on job scope.'}
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-teal-50/80 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-xs font-bold text-slate-900 dark:text-slate-100 font-bangla leading-relaxed">
                  <span className="text-teal-900 dark:text-teal-300 font-extrabold">
                    {isBN ? 'চূড়ান্ত দাম কীভাবে ঠিক হবে: ' : 'How final price is settled: '}
                  </span>
                  <span>
                    {profile.priceNote ||
                      (isBN
                        ? 'এটি কর্মীর দেওয়া আনুমানিক শুরুর রেট। চূড়ান্ত মূল্য কাজ শুরুর আগে ঘটনাস্থল/সমস্যা দেখে ও চ্যাটে উভয়ের সম্মতিতে নির্ধারিত হবে।'
                        : 'Final price depends on inspection, required parts, and mutual agreement in chat before work starts.')}
                  </span>
                </div>
              </section>
            )}

            {/* SERVICE TAGS, KNOWN BRAND EXPERIENCE & WARRANTY TERMS */}
            <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
              <div className="space-y-3">
                <h2 className="text-lg font-extrabold text-slate-950 dark:text-white font-bangla flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-teal-800 dark:text-teal-400" />
                  <span>{isBN ? 'সার্ভিস ট্যাগ, দক্ষতার তালিকা ও ব্র্যান্ড অভিজ্ঞতা' : 'Services, Skills & Brand Experience'}</span>
                </h2>

                {/* Clean Service Tags list */}
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm font-bold text-slate-900 dark:text-slate-100 font-bangla">
                  {serviceTags.map((tag, i) => (
                    <React.Fragment key={tag}>
                      {i > 0 && <span aria-hidden="true" className="text-slate-700 dark:text-slate-300">·</span>}
                      <span className="inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5 text-teal-800 dark:text-teal-400 shrink-0" />
                        <span>{tag}</span>
                      </span>
                    </React.Fragment>
                  ))}
                </div>

                {/* Expandable Structured Services */}
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden">
                  {structuredServices.map((group, idx) => {
                    const isOpen = expandedServiceIdx === idx;
                    return (
                      <div key={idx} className="bg-white dark:bg-gray-850">
                        <button
                          type="button"
                          onClick={() => setExpandedServiceIdx(isOpen ? null : idx)}
                          className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                        >
                          <div>
                            <div className="text-sm font-extrabold text-slate-950 dark:text-white font-bangla">
                              {group.title}
                            </div>
                            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 font-bangla mt-0.5">
                              {group.items.join(' · ')}
                            </div>
                          </div>
                          <ChevronRight
                            className={`w-4 h-4 text-slate-800 dark:text-slate-200 shrink-0 transition-transform ${
                              isOpen ? 'rotate-90 text-teal-800 dark:text-teal-400' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-3.5 pt-2 flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900/40 border-t border-slate-200 dark:border-slate-800">
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                              {group.items.join(' · ')}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setJobModalDefaults({
                                  title: `${group.title} — ${profile.fullName}`,
                                  category: group.categoryKey || profile.primaryCategory || 'electrician',
                                  district: profile.district || 'Kushtia',
                                });
                                setJobModalOpen(true);
                              }}
                              className="text-xs font-extrabold text-teal-900 dark:text-teal-300 hover:underline cursor-pointer whitespace-nowrap font-bangla"
                            >
                              {isBN ? 'এই কাজের অনুরোধ পাঠান →' : 'Request this service →'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Supported Brands */}
              {profile.supportedBrands && profile.supportedBrands.length > 0 && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200 font-bangla">
                    {isBN ? 'পরিচিত ব্র্যান্ডের অভিজ্ঞতা' : 'Brand Experience'}
                  </div>
                  <p className="text-sm font-bold text-slate-950 dark:text-white leading-relaxed">
                    {profile.supportedBrands.join(' · ')}
                  </p>
                </div>
              )}

              {/* Warranty Information & Terms */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="p-4 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 font-bangla inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      {isBN ? 'সার্ভিস ওয়ারেন্টি ও শর্তাবলি' : 'Service Warranty & Terms'}
                    </span>
                    <span className="text-sm font-extrabold text-emerald-950 dark:text-white font-bangla">
                      {profile.warrantyText
                        ? isBN
                          ? `${profile.warrantyText} সার্ভিস ওয়ারেন্টি`
                          : `${profile.warrantyText} Warranty`
                        : isBN
                        ? '৭ দিনের সার্ভিস ওয়ারেন্টি'
                        : '7-Day Service Warranty'}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 font-bangla leading-relaxed">
                    {profile.warrantyTerms ||
                      (isBN
                        ? 'শর্ত: কাজ সম্পন্ন হওয়ার পর নির্ধারিত সময়ের মধ্যে একই সমস্যায় বিনামূল্যে পুনঃসার্ভিস দেওয়া হবে (অতিরিক্ত নতুন যন্ত্রাংশ লাগলে আলাদা খরচ প্রযোজ্য)।'
                        : 'Terms: Free follow-up repair for the same issue within the warranty period (replacement parts billed separately).')}
                  </p>
                </div>
              </div>
            </section>

            {/* ═══════════════════════════════════════════════════════════════════════
                ধাপ ৩: নিয়োগদাতাদের রিভিউ ও স্টার রেটিং (Employer Trust & Feedback)
               ═══════════════════════════════════════════════════════════════════════ */}
            <ProfileReviewsSection
              profile={profile}
              onProfileUpdated={(updated) => {
                setProfile(updated);
                onProfileUpdated?.(updated);
              }}
              isAdmin={isAdmin}
              isOwner={isOwner}
            />

            {/* ═══════════════════════════════════════════════════════════════════════
                ধাপ ৪: পরিচিতি, সিকিউরিটি ও যোগাযোগ (Bio, Security & Contact)
               ═══════════════════════════════════════════════════════════════════════ */}
            <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
              <h2 className="text-lg font-extrabold text-slate-950 dark:text-white font-bangla">
                {isBN ? 'পরিচিতি, সিকিউরিটি ও যোগাযোগ' : 'Bio, Security & Contact'}
              </h2>

              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 font-bangla leading-relaxed whitespace-pre-line">
                {profile.bio ||
                  (isBN ? 'পরিচিতি তথ্য এখনো যুক্ত করা হয়নি।' : 'No biography provided yet.')}
              </p>

              {(profile.apprenticeMode ||
                profile.employmentStatus ||
                (profile.availableShifts && profile.availableShifts.length > 0) ||
                (profile.ownAssets && profile.ownAssets.length > 0) ||
                (profile.preferredWorkTypes && profile.preferredWorkTypes.length > 0) ||
                profile.trainingCenterName) && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-bangla">
                  {profile.employmentStatus && (
                    <div>
                      <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        {isBN ? 'বর্তমান অবস্থা' : 'Current Status'}
                      </span>
                      <span className="font-extrabold text-slate-950 dark:text-white">
                        {resolveOptionLabel(EMPLOYMENT_STATUS_OPTIONS, profile.employmentStatus, isBN)}
                      </span>
                    </div>
                  )}
                  {profile.apprenticeMode && (
                    <div>
                      <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        {isBN ? 'হেল্পার / শিক্ষানবিশ মোড' : 'Apprentice / Helper Availability'}
                      </span>
                      <span className="font-extrabold text-teal-800 dark:text-teal-300">
                        {isBN
                          ? `সক্রিয় · ${profile.apprenticeDailyWage || 'দৈনিক ৳৪০০–৳৬০০'}`
                          : `Active · ${profile.apprenticeDailyWage || '৳400–600/day'}`}
                      </span>
                    </div>
                  )}
                  {profile.availableShifts && profile.availableShifts.length > 0 && (
                    <div>
                      <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        {isBN ? 'কাজের উপযুক্ত শিফট' : 'Available Shifts'}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {profile.availableShifts
                          .map((s) => resolveOptionLabel(WORK_SHIFT_OPTIONS, s, isBN))
                          .join(' · ')}
                      </span>
                    </div>
                  )}
                  {profile.ownAssets && profile.ownAssets.length > 0 && (
                    <div>
                      <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        {isBN ? 'নিজস্ব সুবিধা ও যন্ত্রপাতি' : 'Own Gear / Transport'}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {profile.ownAssets
                          .map((a) => resolveOptionLabel(OWN_ASSET_OPTIONS, a, isBN))
                          .join(' · ')}
                      </span>
                    </div>
                  )}
                  {profile.preferredWorkTypes && profile.preferredWorkTypes.length > 0 && (
                    <div className="sm:col-span-2">
                      <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        {isBN ? 'পছন্দের কাজের ধরণ' : 'Preferred Work Types'}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {profile.preferredWorkTypes
                          .map((w) => resolveOptionLabel(PREFERRED_WORK_TYPE_OPTIONS, w, isBN))
                          .join(' · ')}
                      </span>
                    </div>
                  )}
                  {profile.trainingCenterName && (
                    <div className="sm:col-span-2">
                      <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        {isBN ? 'প্রশিক্ষণ কেন্দ্র / ওস্তাদ' : 'Training Center / Mentor'}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {profile.trainingCenterName}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* 30-Second Worker Voice Intro */}
              <div className="p-4 rounded-xl bg-teal-50/70 dark:bg-teal-950/25 border border-teal-200 dark:border-teal-800/70 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-teal-950 dark:text-teal-200 font-bangla">
                    <Mic className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                    <span>{isBN ? '৩০ সেকেন্ডের ভয়েস পরিচিতি (কাজের ধরন শুনুন)' : '30-Second Voice Introduction'}</span>
                  </div>
                  {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                    <button
                      type="button"
                      onClick={handleToggleTts}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer font-bangla whitespace-nowrap ${
                        ttsSpeaking
                          ? 'bg-rose-600 hover:bg-rose-700 text-white'
                          : 'bg-teal-700 hover:bg-teal-800 text-white'
                      }`}
                    >
                      {ttsSpeaking ? <Square className="w-3 h-3 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
                      <span>
                        {ttsSpeaking
                          ? isBN
                            ? 'থামান'
                            : 'Stop Audio'
                          : isBN
                          ? 'ভয়েস পরিচিতি শুনুন'
                          : 'Listen Voice Summary'}
                      </span>
                    </button>
                  )}
                </div>

                {profile.voiceIntroAudio && (
                  <audio
                    controls
                    preload="metadata"
                    src={profile.voiceIntroAudio}
                    className="w-full h-9 rounded-lg"
                  />
                )}

                {profile.voiceIntroNote && (
                  <p className="text-xs font-medium text-slate-800 dark:text-slate-200 font-bangla italic">
                    “{profile.voiceIntroNote}”
                  </p>
                )}
              </div>

              {/* Meta Information (Join Date, Last Active, Profile Views) */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla tabular-nums">
                <span>
                  {isBN ? 'যোগ দেওয়ার তারিখ: ' : 'Joined: '}
                  {formatBnDate(profile.createdAt, isBN)}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isBN ? 'সর্বশেষ সক্রিয়: ' : 'Last active: '}
                  {formatBnDate(profile.lastActiveAt || profile.createdAt, isBN)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5 text-teal-800 dark:text-teal-400" />
                  {isBN ? toBengaliDigits(profile.profileViews || 0) : profile.profileViews || 0}{' '}
                  {isBN ? 'প্রোফাইল ভিউ' : 'profile views'}
                </span>
              </div>

              {/* Security, NID Status (and Profile Completeness for owner/admin) */}
              <div className="p-4 rounded-xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-300 dark:border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-950 dark:text-white font-bangla flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-teal-800 dark:text-teal-400" />
                    <span>
                      {(isOwner || isAdmin)
                        ? isBN
                          ? 'সিকিউরিটি, NID স্ট্যাটাস ও প্রোফাইল সম্পূর্ণতা'
                          : 'Security, NID Status & Profile Completeness'
                        : isBN
                        ? 'সিকিউরিটি ও NID যাচাই তথ্য'
                        : 'Security & NID Verification Status'}
                    </span>
                  </h3>
                  {(isOwner || isAdmin) && (
                    <span className="text-sm font-extrabold text-teal-900 dark:text-teal-300 tabular-nums">
                      {isBN ? `${toBengaliDigits(completeness)}%` : `${completeness}%`}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-bangla">
                  <div className="p-3 rounded-lg bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-700">
                    <div className="font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                      {isBN ? 'ঠিকানা ও অবস্থান' : 'Address & Location'}
                    </div>
                    <div className="font-extrabold text-slate-950 dark:text-white">
                      {isAdmin
                        ? profile.fullAddress || locationDisplay
                        : `${locationDisplay} (${isBN ? 'পূর্ণ ঠিকানা সুরক্ষিত' : 'Exact address protected'})`}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-700">
                    <div className="font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                      {isBN ? 'NID ভেরিফিকেশন স্ট্যাটাস' : 'NID Verification Status'}
                    </div>
                    <div className="font-extrabold text-emerald-900 dark:text-emerald-300">
                      {profile.verification?.nidVerified
                        ? isBN
                          ? 'NID পরিচয় সম্পূর্ণ যাচাইকৃত'
                          : 'NID Identity Verified'
                        : isBN
                        ? 'অ্যাডমিন যাচাই প্রক্রিয়াধীন'
                        : 'Verification in review'}
                    </div>
                  </div>
                </div>

                {(isOwner || isAdmin) && (
                  <div>
                    <div className="w-full h-2 rounded-full bg-slate-300 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full bg-teal-700 dark:bg-teal-500 rounded-full transition-all"
                        style={{ width: `${completeness}%` }}
                      />
                    </div>
                    {completeness < 100 && missingCompletenessItems.length > 0 && (
                      <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200 font-bangla mt-2">
                        {isBN
                          ? `১০০%-এর কাছাকাছি সম্পূর্ণ করতে বাকি: ${missingCompletenessItems.join(', ')}`
                          : `Remaining for 100%: ${missingCompletenessItems.join(', ')}`}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Platform Protection & Disclaimer */}
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 space-y-1.5">
                <h3 className="text-xs sm:text-sm font-extrabold text-amber-950 dark:text-amber-200 font-bangla flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-800 dark:text-amber-400 shrink-0" />
                  <span>{isBN ? 'প্ল্যাটফর্ম সুরক্ষা ও ডিসক্লেইমার' : 'Platform Safety & Disclaimer'}</span>
                </h3>
                <ul className="text-xs font-bold text-slate-900 dark:text-slate-100 font-bangla space-y-1 list-disc list-inside leading-relaxed">
                  <li>
                    {isBN
                      ? 'কাজ শুরুর আগে অবশ্যই ইন-অ্যাপ চ্যাটে চূড়ান্ত মূল্য ও ওয়ারেন্টির শর্তাবলি নিশ্চিত করুন।'
                      : 'Confirm final price and warranty terms in chat before starting work.'}
                  </li>
                  <li>
                    {isBN
                      ? 'প্রথমে ইন-অ্যাপ চ্যাটে কথা বলুন — সম্মত হলেই কল নম্বর শেয়ার পাবেন (স্প্যাম সুরক্ষার জন্য)। প্রয়োজনে নিরাপদ বুকিং ব্যবহার করুন।'
                      : 'Chat inside the app first — unlock phone numbers once mutually agreed (anti-spam protection), or use protected booking.'}
                  </li>
                </ul>
              </div>
            </section>

            {/* ADMIN SECURITY DESK (ADMIN ONLY) */}
            {isAdmin && (
              <section className="p-5 sm:p-6 rounded-2xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-300 dark:border-rose-900/50 space-y-4">
                <h3 className="text-sm font-extrabold text-rose-950 dark:text-rose-200 font-bangla flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isBN ? 'অ্যাডমিন সিকিউরিটি ও NID ডেস্ক' : 'Admin Security & NID Desk'}</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white dark:bg-gray-850 border border-slate-300 dark:border-slate-700">
                    <div className="font-bold text-slate-700 dark:text-slate-300 mb-0.5">{isBN ? 'ফোন নম্বর' : 'Phone'}</div>
                    <div className="font-extrabold text-slate-950 dark:text-white">{profile.phone}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white dark:bg-gray-850 border border-slate-300 dark:border-slate-700">
                    <div className="font-bold text-slate-700 dark:text-slate-300 mb-0.5">{isBN ? 'সম্পূর্ণ ঠিকানা' : 'Full Address'}</div>
                    <div className="font-extrabold text-slate-950 dark:text-white">{profile.fullAddress || 'N/A'}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white dark:bg-gray-850 border border-slate-300 dark:border-slate-700">
                    <div className="font-bold text-slate-700 dark:text-slate-300 mb-0.5">{isBN ? 'NID নম্বর' : 'NID Number'}</div>
                    <div className="font-extrabold font-mono text-slate-950 dark:text-white">
                      {profile.nidNumber || (isBN ? 'সংযুক্ত নেই' : 'Not uploaded')}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white dark:bg-gray-850 border border-slate-300 dark:border-slate-700">
                    <div className="font-bold text-slate-700 dark:text-slate-300 mb-0.5">{isBN ? 'প্রোফাইল সম্পূর্ণতা' : 'Completeness'}</div>
                    <div className="font-extrabold text-teal-900 dark:text-teal-300 tabular-nums">{completeness}%</div>
                  </div>
                </div>
                {(profile.nidPhotoFront || profile.nidPhotoBack) && (
                  <div className="grid grid-cols-2 gap-3">
                    {profile.nidPhotoFront && (
                      <img
                        src={profile.nidPhotoFront}
                        alt="NID Front"
                        className="w-full h-24 object-cover rounded-xl border border-slate-300"
                      />
                    )}
                    {profile.nidPhotoBack && (
                      <img
                        src={profile.nidPhotoBack}
                        alt="NID Back"
                        className="w-full h-24 object-cover rounded-xl border border-slate-300"
                      />
                    )}
                  </div>
                )}
              </section>
            )}
          </div>

          {/* RIGHT SIDEBAR COLUMN (1/3) — ধাপ ৫: এলাকা, কাজের সময় ও পেমেন্ট মাধ্যম */}
          <div className="space-y-6">
            <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
              <h2 className="text-lg font-extrabold text-slate-950 dark:text-white font-bangla">
                {isBN ? 'এলাকা, কাজের সময় ও পেমেন্ট' : 'Area, Schedule & Payment'}
              </h2>

              <div className="space-y-4 text-sm font-bangla">
                {/* Workspace */}
                <div>
                  <div className="text-xs font-extrabold text-slate-800 dark:text-slate-300 mb-0.5">
                    {isBN ? 'কর্মক্ষেত্র (কোথায় কাজ করেন)' : 'Workspace'}
                  </div>
                  <div className="font-bold text-slate-950 dark:text-white">{whereWorkText}</div>
                </div>

                {/* Multiple Areas & Range */}
                <div>
                  <div className="text-xs font-extrabold text-slate-800 dark:text-slate-300 mb-1">
                    {isBN ? 'যেসব এলাকায় কাজ করেন' : 'Service Areas Covered'}
                  </div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                    {profile.serviceAreasList && profile.serviceAreasList.length > 0
                      ? profile.serviceAreasList.join(' · ')
                      : locationDisplay}
                  </p>
                  <div className="inline-flex items-center gap-1.5 text-xs text-teal-900 dark:text-teal-300 font-extrabold mt-1.5">
                    <Compass className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isBN
                        ? `সার্ভিস রেঞ্জ: প্রায় ${toBengaliDigits(profile.coverageRadiusKm || 10)} কিমি`
                        : `Service range: ~${profile.coverageRadiusKm || 10} km`}
                    </span>
                  </div>
                </div>

                {/* Working Hours */}
                <div>
                  <div className="text-xs font-extrabold text-slate-800 dark:text-slate-300 mb-0.5">
                    {isBN ? 'কাজের সময় ও দিন' : 'Working Days & Hours'}
                  </div>
                  <div className="font-bold text-slate-950 dark:text-white flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-teal-800 dark:text-teal-400 shrink-0" />
                    <span>
                      {profile.workingHours || (isBN ? 'শনি–বৃহস্পতি · সকাল ৯:০০ – রাত ৯:০০' : 'Sat–Thu · 9:00 AM – 9:00 PM')}
                    </span>
                  </div>
                  {profile.availableToday && (
                    <div className="text-xs font-extrabold text-emerald-900 dark:text-emerald-300 mt-1">
                      {isBN ? '✓ আজই কাজ করার জন্য প্রস্তুত' : '✓ Available today'}
                    </div>
                  )}
                </div>

                {/* Payment Methods */}
                <div>
                  <div className="text-xs font-extrabold text-slate-800 dark:text-slate-300 mb-1">
                    {isBN ? 'পেমেন্ট মাধ্যম' : 'Accepted Payment Methods'}
                  </div>
                  <div className="text-slate-950 dark:text-white font-bold flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-teal-800 dark:text-teal-400 shrink-0" />
                    <span>{effectivePaymentMethods.join(' · ')}</span>
                  </div>
                </div>

                {profile.trainingCert && (
                  <div>
                    <div className="text-xs font-extrabold text-slate-800 dark:text-slate-300 mb-0.5">
                      {isBN ? 'প্রশিক্ষণ ও সনদ' : 'Training & Certification'}
                    </div>
                    <div className="font-bold text-slate-950 dark:text-white flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>{profile.trainingCert}</span>
                    </div>
                  </div>
                )}

                {/* Map Buttons */}
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setMapModalOpen(true)}
                    className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900/70 hover:border-teal-700 text-xs font-extrabold text-teal-900 dark:text-teal-300 flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4" />
                      <span>{isBN ? 'ম্যাপ ও এলাকা দেখুন' : 'View Coverage Map'}</span>
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <a
                    href={resolvedMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 px-4 rounded-xl border border-teal-700 dark:border-teal-600 bg-teal-700 hover:bg-teal-800 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>{isBN ? 'Google Maps ম্যাপ লিংক' : 'Open Map Link'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </section>

            {/* SHARE BOX */}
            <section className="rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <ShareButtons slug={profile.slug} fullName={profile.fullName} />
            </section>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════════
            ধাপ ৬: কাছের বিকল্প (Nearby Alternatives)
           ═══════════════════════════════════════════════════════════════════════ */}
        <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-950 dark:text-white font-bangla flex items-center gap-2">
                <Users className="w-4 h-4 text-teal-800 dark:text-teal-400" />
                <span>{isBN ? 'কাছের আরও কর্মী' : 'Nearby Alternatives'}</span>
              </h2>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla mt-0.5">
                {isBN
                  ? 'একই ক্যাটাগরি বা কাছাকাছি এলাকার অন্য যাচাইকৃত কর্মীদের প্রোফাইল'
                  : 'Other verified workers in the same category or nearby locations'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setJobModalDefaults({
                  title: `${primaryCategoryLabel} সার্ভিস প্রয়োজন — ${areaLabel}`,
                  category: profile.primaryCategory || 'electrician',
                  district: profile.district || 'Kushtia',
                });
                setJobModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition-colors cursor-pointer font-bangla whitespace-nowrap"
            >
              <span>
                {isBN
                  ? `কাছের সব ${primaryCategoryLabel} কর্মীকে একসাথে জানান`
                  : `Notify all nearby ${primaryCategoryLabel} workers`}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {nearbyProfiles.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-900/40 text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla text-center">
              {isBN ? 'এই এলাকায় কাছাকাছি কর্মী খোঁজা হচ্ছে...' : 'Finding nearby workers...'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {nearbyProfiles.map((np) => (
                <Link
                  key={np.id}
                  to={`/workers/${np.slug}`}
                  onClick={() => onClose?.()}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-700 hover:border-teal-700 transition-colors flex flex-col justify-between gap-3 group"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-teal-900 dark:text-teal-300 font-bangla truncate">
                        {np.serviceArea || np.thana || np.district}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-950 dark:text-white tabular-nums shrink-0">
                        <Star className="w-3.5 h-3.5 text-amber-600 fill-current" />
                        {isBN ? toBengaliDigits((np.rating || 5.0).toFixed(1)) : (np.rating || 5.0).toFixed(1)}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <img
                        src={np.profilePhoto || FALLBACK_WORK_IMAGES[0]}
                        alt={np.fullName}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = FALLBACK_WORK_IMAGES[0];
                        }}
                        className="w-11 h-11 rounded-xl object-cover border border-slate-300 dark:border-slate-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-slate-950 dark:text-white font-bangla group-hover:text-teal-800 dark:group-hover:text-teal-300 transition-colors truncate">
                          {np.fullName}
                        </h3>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla truncate">
                          {resolveCategoryLabel(np.primaryCategory)}
                        </p>
                      </div>
                    </div>

                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla tabular-nums">
                      {isBN
                        ? `${toBengaliDigits(np.experienceYears || 3)} বছরের অভিজ্ঞতা`
                        : `${np.experienceYears || 3} yrs experience`}
                      {' · '}
                      {isBN
                        ? `${toBengaliDigits(np.reviews?.length || 0)}টি রিভিউ`
                        : `${np.reviews?.length || 0} reviews`}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-200 dark:border-slate-800 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    <span className="tabular-nums">
                      {np.startingPrice
                        ? `${isBN ? 'শুরু' : 'From'} ${formatCurrency(np.startingPrice, isBN)}`
                        : isBN
                        ? 'কাজ দেখে সাশ্রয়ী রেট'
                        : 'Job-Site Rate'}
                    </span>
                    <span className="text-teal-900 dark:text-teal-300 inline-flex items-center gap-1">
                      {isBN ? 'প্রোফাইল দেখুন' : 'View Profile'}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* LIGHTBOX MODAL FOR WORK PHOTOS */}
      {lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-slate-900 rounded-2xl overflow-hidden border border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-slate-950/90 text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={workPhotos[lightboxIdx]}
              alt={`${profile.fullName} work ${lightboxIdx + 1}`}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-4 flex items-center justify-between text-xs font-bold text-slate-100 font-bangla">
              <span>
                {profile.fullName} ·{' '}
                {isBN
                  ? `কাজের ছবি ${toBengaliDigits(lightboxIdx + 1)} / ${toBengaliDigits(workPhotos.length)}`
                  : `Photo ${lightboxIdx + 1} of ${workPhotos.length}`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((lightboxIdx - 1 + workPhotos.length) % workPhotos.length)
                  }
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                >
                  {isBN ? 'আগের ছবি' : 'Prev'}
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % workPhotos.length)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                >
                  {isBN ? 'পরের ছবি' : 'Next'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TWO-WAY IN-APP DIRECT CHAT MODAL */}
      <DirectChatModal
        isOpen={messageModalOpen}
        onClose={() => {
          setMessageModalOpen(false);
          setFocusCallRequest(false);
        }}
        targetProfileId={profile.id}
        targetUserId={profile.user}
        targetName={profile.fullName}
        targetSlug={profile.slug}
        targetPhone={isAdmin ? profile.phone : undefined}
        focusCallRequest={focusCallRequest}
      />

      {/* ONLINE PAYMENT & ESCROW BOOKING MODAL */}
      <BookingPaymentModal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        profile={profile}
        defaultServiceTitle={bookingDefaults.title}
        defaultAmount={bookingDefaults.amount}
      />

      {/* REPORT PROFILE MODAL */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReport}
            className="w-full max-w-md bg-white dark:bg-gray-850 rounded-2xl border border-slate-300 dark:border-slate-700 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-950 dark:text-white font-bangla">
                {isBN ? 'প্রোফাইল রিপোর্ট করুন' : 'Report Profile'}
              </h3>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="p-1 text-slate-800 dark:text-slate-200 hover:text-slate-950 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-900 dark:text-slate-200 mb-1 font-bangla">
                {isBN ? 'রিপোর্টের কারণ' : 'Reason'}
              </label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-950 dark:text-white"
              >
                <option value="ভুল তথ্য বা প্রতারণার সন্দেহ">ভুল তথ্য বা প্রতারণার সন্দেহ</option>
                <option value="অতিরিক্ত দাম দাবি">অতিরিক্ত দাম দাবি</option>
                <option value="খারাপ ব্যবহার">খারাপ ব্যবহার</option>
                <option value="নকল প্রোফাইল">নকল প্রোফাইল</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-900 dark:text-slate-200 mb-1 font-bangla">
                {isBN ? 'বিস্তারিত বিবরণ' : 'Details'}
              </label>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder={isBN ? 'কী ঘটেছে সংক্ষেপে লিখুন...' : 'Briefly describe the issue...'}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-950 dark:text-white placeholder:text-slate-700 dark:placeholder:text-slate-400"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-900 dark:text-slate-200 mb-1 font-bangla">
                {isBN ? 'আপনার মোবাইল নম্বর (ঐচ্ছিক)' : 'Your contact (optional)'}
              </label>
              <input
                type="text"
                value={reportContact}
                onChange={(e) => setReportContact(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-950 dark:text-white placeholder:text-slate-700 dark:placeholder:text-slate-400"
              />
            </div>
            {reportFeedback && (
              <p className="text-xs font-bold text-teal-900 dark:text-teal-300 font-bangla">
                {reportFeedback}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                {isBN ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={reportSubmitting}
                className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer"
              >
                {reportSubmitting ? (isBN ? 'পাঠানো হচ্ছে...' : 'Sending...') : isBN ? 'রিপোর্ট পাঠান' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* LOCATION MAP MODAL */}
      {mapModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-gray-850 rounded-2xl border border-slate-300 dark:border-slate-700 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-950 dark:text-white font-bangla flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-800 dark:text-teal-400" />
                <span>{isBN ? 'কাজের এলাকা ও কভারেজ' : 'Service Coverage Area'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setMapModalOpen(false)}
                className="p-1 text-slate-800 dark:text-slate-200 hover:text-slate-950 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs font-bangla">
              <div className="font-extrabold text-slate-950 dark:text-white text-sm">{locationDisplay}</div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                {profile.serviceAreasList && profile.serviceAreasList.length > 0
                  ? profile.serviceAreasList.join(' · ')
                  : locationDisplay}
              </p>
              <div className="text-teal-900 dark:text-teal-300 font-extrabold">
                {isBN
                  ? `প্রায় ${toBengaliDigits(profile.coverageRadiusKm || 10)} কিমি পরিধির মধ্যে সেবা প্রদান করা হয়।`
                  : `Service radius: ~${profile.coverageRadiusKm || 10} km`}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <a
                href={resolvedMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold font-bangla"
              >
                <span>{isBN ? 'Google Maps-এ খুলুন' : 'Open in Google Maps'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* DIGITAL VISITING CARD & QR MODAL */}
      {qrModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setQrModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-gray-850 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 print:hidden">
              <h3 className="text-base font-extrabold text-slate-950 dark:text-white font-bangla flex items-center gap-2">
                <QrCode className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                <span>{isBN ? 'কর্মী ডিজিটাল ভিজিটিং কার্ড' : 'Digital Worker Card & QR'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                aria-label="Close QR Card"
                className="p-1.5 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const profilePublicUrl =
                typeof window !== 'undefined'
                  ? `${window.location.origin}/workers/${profile.slug}`
                  : `/workers/${profile.slug}`;
              return (
                <>
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-850 to-teal-950 text-white space-y-4 border border-slate-700">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs font-bold text-teal-300 font-bangla">
                          {primaryCategoryLabel}
                        </p>
                        <h4 className="text-lg font-black text-white font-bangla leading-snug">
                          {profile.fullName}
                        </h4>
                        <p className="text-xs text-slate-200 font-bangla">
                          {locationDisplay}
                        </p>
                        <div className="pt-1 flex flex-wrap items-center gap-x-2 text-xs text-emerald-300 font-bold font-bangla">
                          {isIdentityVerified && (
                            <span>✓ {isBN ? 'পরিচয় যাচাইকৃত' : 'ID Verified'}</span>
                          )}
                          <span>·</span>
                          <span>
                            ★ {isBN ? toBengaliDigits((profile.rating || 5).toFixed(1)) : (profile.rating || 5).toFixed(1)}
                          </span>
                        </div>
                      </div>

                      <div className="p-2.5 bg-white rounded-xl shrink-0">
                        <QRCodeSVG value={profilePublicUrl} size={110} />
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/15 flex items-center justify-between text-xs text-slate-300 font-bangla">
                      <span>{isBN ? 'ক্লায়েন্ট স্ক্যান করে প্রোফাইল দেখুন' : 'Scan QR to view full profile'}</span>
                      <span className="font-mono text-teal-300">/workers/{profile.slug}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 print:hidden">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(profilePublicUrl).then(() => {
                          setQrCopied(true);
                          window.setTimeout(() => setQrCopied(false), 2000);
                        });
                      }}
                      className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer font-bangla"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>
                        {qrCopied
                          ? isBN
                            ? 'লিংক কপি হয়েছে!'
                            : 'Copied!'
                          : isBN
                          ? 'প্রোফাইল লিংক কপি'
                          : 'Copy Profile Link'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer font-bangla"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{isBN ? 'কার্ড প্রিন্ট / PDF' : 'Print / Save PDF'}</span>
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* QUICK JOB REQUEST MODAL */}
      <QuickJobModal
        isOpen={jobModalOpen}
        onClose={() => setJobModalOpen(false)}
        defaultTitle={jobModalDefaults.title}
        defaultCategory={jobModalDefaults.category}
        defaultDistrict={jobModalDefaults.district}
      />
    </div>
  );
};

export default WorkerProfileView;
