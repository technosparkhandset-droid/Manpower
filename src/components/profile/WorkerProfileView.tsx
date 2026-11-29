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
  CheckCircle2,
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
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { LOCATIONS_BN, LOCATIONS_EN } from '../../data/translations';
import { Profile, Review } from '../../types';
import ShareButtons from './ShareButtons';
import QuickJobModal from '../home/QuickJobModal';
import DirectChatModal from '../chat/DirectChatModal';
import BookingPaymentModal from '../orders/BookingPaymentModal';

interface WorkerProfileViewProps {
  profile: Profile;
  onProfileUpdated?: (updated: Profile) => void;
  onClose?: () => void;
  isModal?: boolean;
}

const toBengaliDigits = (val: string | number): string => {
  const str = String(val);
  return str.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
};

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

const getInitials = (name: string): string => {
  const parts = (name || 'U').trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || 'U').toUpperCase();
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

  // Report state
  const [reportReason, setReportReason] = useState('ভুল তথ্য বা প্রতারণার সন্দেহ');
  const [reportDetails, setReportDetails] = useState('');
  const [reportContact, setReportContact] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportFeedback, setReportFeedback] = useState('');

  // Review state
  const [visitorRating, setVisitorRating] = useState<number>(5);
  const [subRatings, setSubRatings] = useState({
    quality: 5,
    pricing: 5,
    punctuality: 5,
    behavior: 5,
  });
  const [jobTag, setJobTag] = useState('');
  const [reviewerName, setReviewerName] = useState('');
  const [reviewerPhone, setReviewerPhone] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [reviewError, setReviewError] = useState('');

  // Active expanded service detail
  const [expandedServiceIdx, setExpandedServiceIdx] = useState<number | null>(0);

  useEffect(() => {
    setProfile(initialProfile);
  }, [initialProfile]);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setIsAdmin(payload.role === 'admin');
      } catch {
        setIsAdmin(false);
      }
    } else {
      setIsAdmin(false);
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

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      setReviewError(
        isBN
          ? 'অনুগ্রহ করে আপনার মূল্যবান মতামত বা মন্তব্য লিখুন।'
          : 'Please write your review comment.'
      );
      return;
    }
    setSubmittingReview(true);
    setReviewError('');
    setReviewSuccess('');
    try {
      const res = await fetch(`/api/profiles/${profile.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewerName,
          reviewerPhone,
          rating: visitorRating,
          comment: reviewComment,
          jobTag: jobTag || t('jobCategories', profile.primaryCategory || 'electrician'),
          subRatings,
        }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setProfile(data.data);
        onProfileUpdated?.(data.data);
        setReviewComment('');
        setReviewerName('');
        setReviewerPhone('');
        setJobTag('');
        setReviewSuccess(
          isBN
            ? 'আপনার রিভিউ ও রেটিং সফলভাবে যুক্ত হয়েছে!'
            : 'Review and rating submitted successfully!'
        );
        setTimeout(() => setReviewSuccess(''), 4000);
      } else {
        setReviewError(data.message || (isBN ? 'রিভিউ জমা ব্যর্থ হয়েছে।' : 'Failed to submit review.'));
      }
    } catch {
      setReviewError(isBN ? 'সংযোগ ত্রুটি হয়েছে।' : 'Connection error.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    const token = localStorage.getItem('authToken');
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/profiles/${profile.id}/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success && data.data) {
        setProfile(data.data);
        onProfileUpdated?.(data.data);
      }
    } catch {
      // silent
    }
  };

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

  const areaLabel = profile.serviceArea || profile.thana || profile.district || (isBN ? 'বাংলাদেশ' : 'Bangladesh');
  const locationDisplay = (() => {
    const parts: string[] = [];
    if (profile.serviceArea && profile.serviceArea !== profile.district) {
      parts.push(profile.serviceArea);
    } else if (profile.thana) {
      parts.push(profile.thana);
    }
    if (profile.district) parts.push(profile.district);
    if (parts.length > 0) return parts.join(', ');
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

  const reviewsList: Review[] = Array.isArray(profile.reviews) ? profile.reviews : [];
  const reviewCount = reviewsList.length;

  const avgSub = (() => {
    if (reviewsList.length === 0) {
      const base = profile.rating || 5.0;
      return { quality: base, pricing: base, punctuality: base, behavior: base };
    }
    const sums = { quality: 0, pricing: 0, punctuality: 0, behavior: 0 };
    reviewsList.forEach((r) => {
      const s = r.subRatings;
      sums.quality += s?.quality ?? r.rating;
      sums.pricing += s?.pricing ?? r.rating;
      sums.punctuality += s?.punctuality ?? r.rating;
      sums.behavior += s?.behavior ?? r.rating;
    });
    const n = reviewsList.length;
    return {
      quality: Number((sums.quality / n).toFixed(1)),
      pricing: Number((sums.pricing / n).toFixed(1)),
      punctuality: Number((sums.punctuality / n).toFixed(1)),
      behavior: Number((sums.behavior / n).toFixed(1)),
    };
  })();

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
  const isSkillVerified = Boolean(profile.verification?.skillVerified);
  const isTrustedWorker = Boolean(profile.verification?.trustedWorker);
  const isPremiumUser = Boolean(profile.verification?.premiumUser || profile.isPremium);
  const responseEstimateText =
    profile.responseTimeText || (isBN ? 'আনুমানিক ~৫ মি. মধ্যে উত্তর দেন' : 'Replies in ~5 mins');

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

          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => setShowShareDrawer((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-bold text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isBN ? 'শেয়ার' : 'Share'}</span>
            </button>
            <button
              type="button"
              onClick={() => setReportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-bold text-slate-900 dark:text-slate-100 hover:bg-rose-50 hover:text-rose-800 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>{isBN ? 'রিপোর্ট' : 'Report'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-bold text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isBN ? 'প্রিন্ট' : 'Print'}</span>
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
                {profile.availableToday && (
                  <div className="mt-2 inline-flex items-center gap-1 text-xs font-extrabold text-emerald-900 dark:text-emerald-300 font-bangla">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>{isBN ? 'আজই কাজ করেন' : 'Available Today'}</span>
                  </div>
                )}
              </div>

              {/* Identity, Role, 5 Verification Badges & Core Stats */}
              <div className="space-y-2.5 min-w-0 flex-1">
                {/* Role & Trade Subtitle */}
                <div className="text-xs sm:text-sm font-extrabold text-teal-900 dark:text-teal-300 font-bangla flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>{primaryCategoryLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-800 dark:text-slate-200">{roleDisplayLabel}</span>
                </div>

                {/* Worker Name */}
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white font-bangla tracking-tight leading-tight">
                  {profile.fullName}
                </h1>

                {/* All 5 Trust & Verification Markers */}
                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs font-bold font-bangla pt-0.5">
                  {isIdentityVerified && (
                    <span className="inline-flex items-center gap-1 text-teal-900 dark:text-teal-300">
                      <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                      <span>{isBN ? 'পরিচয় যাচাইকৃত' : 'Identity Verified'}</span>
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
                  {profile.availableToday && (
                    <span className="inline-flex items-center gap-1 text-emerald-900 dark:text-emerald-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                      <span>{isBN ? 'আজই কাজ করেন' : 'Available Today'}</span>
                    </span>
                  )}
                </div>

                {/* Key Metrics Row (Rating, Review Count, Completed Jobs, Experience Years, Response Estimate) */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm font-bold text-slate-900 dark:text-slate-100 font-bangla tabular-nums pt-1">
                  <span className="inline-flex items-center gap-1 text-slate-950 dark:text-white font-extrabold">
                    <Star className="w-4 h-4 text-amber-600 fill-current" />
                    {isBN ? toBengaliDigits((profile.rating || 5.0).toFixed(1)) : (profile.rating || 5.0).toFixed(1)}
                  </span>
                  <span className="text-slate-800 dark:text-slate-200">
                    ({isBN ? `${toBengaliDigits(reviewCount)}টি রিভিউ` : `${reviewCount} reviews`})
                  </span>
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
                        ? 'শুরুর দাম (ঐচ্ছিক রেট)'
                        : 'Starting Price'
                      : isBN
                      ? 'দাম (আলোচনা সাপেক্ষ)'
                      : 'Pricing (Negotiable)'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-2xl font-extrabold text-slate-950 dark:text-white tabular-nums group-hover:text-teal-800 dark:group-hover:text-teal-300 transition-colors">
                    {minStartingPrice
                      ? formatCurrency(minStartingPrice, isBN)
                      : isBN
                      ? 'আলোচনা সাপেক্ষ'
                      : 'Negotiable'}
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </a>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 w-full">
                {/* 1. Book & Pay */}
                <button
                  type="button"
                  onClick={() => {
                    setBookingDefaults({
                      title: `${primaryCategoryLabel} — ${profile.fullName}`,
                      amount: minStartingPrice || 500,
                    });
                    setBookingModalOpen(true);
                  }}
                  className="w-full px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer font-bangla shadow-sm"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>{isBN ? 'বুক ও পেমেন্ট করুন' : 'Book & Pay Now'}</span>
                </button>

                {/* 2. Direct Chat + 3. Call Request */}
                <div className="grid grid-cols-2 gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setFocusCallRequest(false);
                      setMessageModalOpen(true);
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs sm:text-sm font-bold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer font-bangla"
                  >
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    <span>{isBN ? 'সরাসরি চ্যাট' : 'Direct Chat'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFocusCallRequest(true);
                      setMessageModalOpen(true);
                    }}
                    className="px-3.5 py-2.5 rounded-xl border border-emerald-700 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-950 dark:text-emerald-200 text-xs sm:text-sm font-bold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer font-bangla"
                  >
                    <PhoneCall className="w-4 h-4 shrink-0" />
                    <span>{isBN ? 'কল রিকোয়েস্ট' : 'Call Request'}</span>
                  </button>
                </div>

                {/* 4. Notify All Nearby */}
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
                  className="sm:col-span-2 lg:col-span-1 w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-950 dark:text-slate-100 text-xs sm:text-sm font-bold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer font-bangla"
                >
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  <span>{isBN ? 'কাছের সবাইকে জানান' : 'Notify All Nearby'}</span>
                </button>
              </div>

              <p className="text-[11px] font-bold text-emerald-900 dark:text-emerald-300 font-bangla lg:text-right">
                {isBN ? 'অ্যাডমিন এসক্রো সুরক্ষিত বুকিং ও নিরাপদ ইন-অ্যাপ চ্যাট' : 'Escrow-protected booking & direct in-app chat'}
              </p>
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
                ধাপ ৩: রিভিউ ও রেটিং ব্রেকডাউন (Reviews & Feedback)
               ═══════════════════════════════════════════════════════════════════════ */}
            <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-950 dark:text-white font-bangla">
                    {isBN ? 'রিভিউ ও রেটিং ব্রেকডাউন' : 'Reviews & Rating Breakdown'}
                  </h2>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100 font-bangla tabular-nums mt-0.5">
                    <span className="text-xl font-extrabold text-slate-950 dark:text-white">
                      {isBN ? toBengaliDigits((profile.rating || 5.0).toFixed(1)) : (profile.rating || 5.0).toFixed(1)}
                    </span>{' '}
                    / {isBN ? '৫' : '5'} ·{' '}
                    {isBN ? `${toBengaliDigits(reviewCount)}টি রিভিউ` : `${reviewCount} reviews`}
                  </p>
                </div>
              </div>

              {/* 4 Sub-rating Breakdown Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: isBN ? 'কাজের মান' : 'Work Quality', score: avgSub.quality },
                  { label: isBN ? 'দাম ও স্বচ্ছতা' : 'Pricing & Clarity', score: avgSub.pricing },
                  { label: isBN ? 'সময়ানুবর্তিতা' : 'Punctuality', score: avgSub.punctuality },
                  { label: isBN ? 'ব্যবহার ও আচরণ' : 'Behavior', score: avgSub.behavior },
                ].map((metric, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800"
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 font-bangla">
                      {metric.label}
                    </div>
                    <div className="text-base font-extrabold text-slate-950 dark:text-white tabular-nums mt-0.5">
                      {isBN ? toBengaliDigits(metric.score.toFixed(1)) : metric.score.toFixed(1)} / {isBN ? '৫' : '5'}
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mt-1.5 overflow-hidden">
                      <div
                        className="h-full bg-teal-700 dark:bg-teal-500 rounded-full"
                        style={{ width: `${Math.min(100, (metric.score / 5) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Existing Reviews List */}
              {reviewsList.length === 0 ? (
                <div className="p-6 text-center rounded-xl bg-slate-100/70 dark:bg-slate-900/40 border border-dashed border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                  {isBN
                    ? 'এই প্রোফাইলে এখনো কোনো রিভিউ যোগ করা হয়নি। নিচের ফর্ম থেকে প্রথম রিভিউ দিন।'
                    : 'No reviews yet. Be the first to leave a review below.'}
                </div>
              ) : (
                <div className="space-y-4">
                  {reviewsList.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-teal-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {getInitials(rev.reviewerName || 'U')}
                          </div>
                          <div>
                            <div className="text-sm font-extrabold text-slate-950 dark:text-white font-bangla">
                              {rev.reviewerName}
                            </div>
                            <div className="text-xs font-semibold text-slate-800 dark:text-slate-300 font-bangla">
                              {formatBnDate(rev.createdAt, isBN)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-0.5 text-amber-600 text-xs">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${
                                  i < rev.rating ? 'fill-current text-amber-600' : 'text-slate-400 dark:text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(rev.id)}
                              className="text-[11px] font-bold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
                            >
                              {isBN ? 'মুছুন' : 'Delete'}
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 font-bangla leading-relaxed">
                        {rev.comment}
                      </p>

                      {rev.jobTag && (
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                          {isBN ? `কাজ: ${rev.jobTag}` : `Job: ${rev.jobTag}`}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Visitor Review Submission Form */}
              <form
                onSubmit={handleSubmitReview}
                className="p-4 sm:p-5 rounded-xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-300 dark:border-slate-700 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-950 dark:text-white font-bangla">
                    {isBN ? 'রিভিউ ও মতামত দিন' : 'Write a Review'}
                  </h3>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 mr-1 font-bangla">
                      {isBN ? 'সামগ্রিক রেটিং:' : 'Overall:'}
                    </span>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => {
                          setVisitorRating(star);
                          setSubRatings({ quality: star, pricing: star, punctuality: star, behavior: star });
                        }}
                        aria-label={`Rate ${star} stars`}
                        className="p-1 cursor-pointer hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= visitorRating
                              ? 'text-amber-500 fill-current'
                              : 'text-slate-400 dark:text-slate-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4 Category Star Selectors */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {([
                    { key: 'quality', label: isBN ? 'কাজের মান' : 'Quality' },
                    { key: 'pricing', label: isBN ? 'দাম ও স্বচ্ছতা' : 'Pricing' },
                    { key: 'punctuality', label: isBN ? 'সময়ানুবর্তিতা' : 'Punctuality' },
                    { key: 'behavior', label: isBN ? 'ব্যবহার ও আচরণ' : 'Behavior' },
                  ] as const).map((item) => (
                    <div
                      key={item.key}
                      className="p-2.5 rounded-lg bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-700"
                    >
                      <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 font-bangla mb-1">
                        {item.label}
                      </div>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() =>
                              setSubRatings((prev) => ({ ...prev, [item.key]: s }))
                            }
                            className="p-0.5 cursor-pointer"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                s <= subRatings[item.key]
                                  ? 'text-amber-500 fill-current'
                                  : 'text-slate-400 dark:text-slate-600'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder={isBN ? 'আপনার নাম' : 'Your Name'}
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-semibold text-slate-950 dark:text-white placeholder:text-slate-700 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <input
                    type="tel"
                    value={reviewerPhone}
                    onChange={(e) => setReviewerPhone(e.target.value)}
                    placeholder={isBN ? 'মোবাইল নম্বর (ঐচ্ছিক)' : 'Mobile (optional)'}
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-semibold text-slate-950 dark:text-white placeholder:text-slate-700 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <input
                    type="text"
                    value={jobTag}
                    onChange={(e) => setJobTag(e.target.value)}
                    placeholder={isBN ? `কাজের ধরন (যেমন: ${primaryCategoryLabel})` : 'Job type'}
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-semibold text-slate-950 dark:text-white placeholder:text-slate-700 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={
                    isBN
                      ? 'কাজের মান, দাম ও সময়ানুবর্তিতা সম্পর্কে আপনার অভিজ্ঞতা লিখুন...'
                      : 'Share your experience with quality, pricing, and punctuality...'
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-semibold text-slate-950 dark:text-white placeholder:text-slate-700 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />

                {reviewError && (
                  <p className="text-xs font-bold text-rose-800 dark:text-rose-400 font-bangla">{reviewError}</p>
                )}
                {reviewSuccess && (
                  <p className="text-xs font-bold text-emerald-900 dark:text-emerald-400 font-bangla">
                    {reviewSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-bold cursor-pointer transition-colors font-bangla"
                >
                  {submittingReview
                    ? isBN
                      ? 'জমা হচ্ছে...'
                      : 'Submitting...'
                    : isBN
                    ? 'রিভিউ সাবমিট করুন'
                    : 'Submit Review'}
                </button>
              </form>
            </section>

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

              {/* Security, NID Status & Profile Completeness (%) Card */}
              <div className="p-4 rounded-xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-300 dark:border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-950 dark:text-white font-bangla flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-teal-800 dark:text-teal-400" />
                    <span>{isBN ? 'সিকিউরিটি, NID স্ট্যাটাস ও প্রোফাইল সম্পূর্ণতা' : 'Security, NID Status & Profile Completeness'}</span>
                  </h3>
                  <span className="text-sm font-extrabold text-teal-900 dark:text-teal-300 tabular-nums">
                    {isBN ? `${toBengaliDigits(completeness)}%` : `${completeness}%`}
                  </span>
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

                {/* Progress bar + Next items to reach ~100% */}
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
                      ? 'নিরাপত্তার স্বার্থে চ্যাটে ব্যক্তিগত মোবাইল নম্বর শেয়ার করবেন না—প্রয়োজনে "কল রিকোয়েস্ট" বা "বুক ও পেমেন্ট" ব্যবহার করুন।'
                      : 'Do not share personal mobile numbers inside chat—use "Call Request" or Admin Escrow booking instead.'}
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
                        ? 'আলোচনা সাপেক্ষ'
                        : 'Negotiable'}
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
