import React, { useMemo, useState } from 'react';
import {
  Star,
  ThumbsUp,
  BadgeCheck,
  Building2,
  Briefcase,
  MessageSquare,
  Send,
  Trash2,
  CheckCircle2,
  Award,
  Filter,
  ArrowUpDown,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Profile, Review } from '../../types';

const toBengaliDigits = (val: string | number): string => {
  const str = String(val);
  return str.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
};

const formatReviewDate = (iso?: string, isBN = true): string => {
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
  const parts = (name || 'E').trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || 'E').toUpperCase();
};

export interface StarRatingDisplayProps {
  rating: number;
  maxStars?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showNumeric?: boolean;
  reviewCount?: number;
  isBN?: boolean;
  className?: string;
}

export const StarRatingDisplay: React.FC<StarRatingDisplayProps> = ({
  rating,
  maxStars = 5,
  size = 'sm',
  showNumeric = false,
  reviewCount,
  isBN = true,
  className = '',
}) => {
  const safeRating = Math.min(maxStars, Math.max(0, Number(rating) || 0));
  const iconSize =
    size === 'xs'
      ? 'w-3 h-3'
      : size === 'sm'
      ? 'w-3.5 h-3.5'
      : size === 'md'
      ? 'w-4 h-4'
      : 'w-5 h-5';

  return (
    <div
      className={`inline-flex items-center gap-1.5 ${className}`}
      aria-label={`${safeRating.toFixed(1)} out of ${maxStars} stars`}
    >
      <div className="inline-flex items-center gap-0.5" aria-hidden="true">
        {Array.from({ length: maxStars }).map((_, idx) => {
          const fillFraction = Math.min(1, Math.max(0, safeRating - idx));
          return (
            <span key={idx} className={`relative inline-block ${iconSize}`}>
              <Star className={`${iconSize} text-slate-300 dark:text-slate-600`} />
              {fillFraction > 0 && (
                <span
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: `${Math.round(fillFraction * 100)}%` }}
                >
                  <Star className={`${iconSize} text-amber-500 fill-current`} />
                </span>
              )}
            </span>
          );
        })}
      </div>
      {showNumeric && (
        <span className="text-xs font-extrabold text-slate-950 dark:text-white tabular-nums font-bangla">
          {isBN ? toBengaliDigits(safeRating.toFixed(1)) : safeRating.toFixed(1)}
        </span>
      )}
      {typeof reviewCount === 'number' && (
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums font-bangla">
          ({isBN ? `${toBengaliDigits(reviewCount)}টি রিভিউ` : `${reviewCount} reviews`})
        </span>
      )}
    </div>
  );
};

export interface ProfileReviewsSectionProps {
  profile: Profile;
  onProfileUpdated?: (updated: Profile) => void;
  isAdmin?: boolean;
  isOwner?: boolean;
  readOnlyForm?: boolean;
  className?: string;
}

type StarFilter = 'all' | '5' | '4' | '3below' | 'recommended' | 'verified';
type SortOption = 'newest' | 'highest' | 'helpful';

const HIGHLIGHT_TAG_OPTIONS: { key: string; bn: string; en: string }[] = [
  { key: 'সময়মতো কাজ', bn: 'সময়মতো কাজ', en: 'On-time arrival' },
  { key: 'ন্যায্য মূল্য', bn: 'ন্যায্য মূল্য', en: 'Fair pricing' },
  { key: 'দক্ষ আচরণ', bn: 'দক্ষ আচরণ', en: 'Skilled & polite' },
  { key: 'নিখুঁত ফিনিশিং', bn: 'নিখুঁত ফিনিশিং', en: 'Clean finish' },
  { key: 'নিরাপদ ও পরিচ্ছন্ন', bn: 'নিরাপদ ও পরিচ্ছন্ন', en: 'Safe & tidy' },
];

const HELPFUL_STORAGE_KEY = 'mph_helpful_reviews_v1';

const getStoredHelpfulIds = (): Record<string, boolean> => {
  try {
    const raw = localStorage.getItem(HELPFUL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const ProfileReviewsSection: React.FC<ProfileReviewsSectionProps> = ({
  profile,
  onProfileUpdated,
  isAdmin = false,
  isOwner = false,
  readOnlyForm = false,
  className = '',
}) => {
  const { t, isBN } = useLanguage();

  const reviewsList: Review[] = useMemo(
    () => (Array.isArray(profile.reviews) ? profile.reviews : []),
    [profile.reviews]
  );

  // Filter & Sort state
  const [starFilter, setStarFilter] = useState<StarFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  // Helpful votes tracked locally to avoid duplicate clicks
  const [helpfulVotedMap, setHelpfulVotedMap] = useState<Record<string, boolean>>(() =>
    getStoredHelpfulIds()
  );
  const [votingReviewId, setVotingReviewId] = useState<string | null>(null);

  // Owner reply inline state
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);

  // Submission Form state
  const [visitorRating, setVisitorRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [subRatings, setSubRatings] = useState({
    quality: 5,
    pricing: 5,
    punctuality: 5,
    behavior: 5,
  });
  const [wouldRecommend, setWouldRecommend] = useState<boolean>(true);
  const [verifiedHire, setVerifiedHire] = useState<boolean>(true);
  const [reviewerName, setReviewerName] = useState('');
  const [employerCompany, setEmployerCompany] = useState('');
  const [employerRole, setEmployerRole] = useState('');
  const [reviewerPhone, setReviewerPhone] = useState('');
  const [jobTag, setJobTag] = useState('');
  const [selectedHighlights, setSelectedHighlights] = useState<string[]>([]);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [reviewError, setReviewError] = useState('');

  const primaryCategoryLabel = t('jobCategories', profile.primaryCategory || 'electrician');
  const reviewCount = reviewsList.length;

  const overallScore = useMemo(() => {
    if (reviewsList.length > 0) {
      const total = reviewsList.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
      return Number((total / reviewsList.length).toFixed(1));
    }
    return 0;
  }, [reviewsList]);

  const recommendPercentage = useMemo(() => {
    if (reviewsList.length === 0) return 100;
    const recCount = reviewsList.filter((r) =>
      typeof r.wouldRecommend === 'boolean' ? r.wouldRecommend : r.rating >= 4
    ).length;
    return Math.round((recCount / reviewsList.length) * 100);
  }, [reviewsList]);

  const starDistribution = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviewsList.forEach((r) => {
      const rounded = Math.min(5, Math.max(1, Math.round(r.rating || 5)));
      counts[rounded] = (counts[rounded] || 0) + 1;
    });
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star] || 0,
      pct: reviewCount > 0 ? Math.round(((counts[star] || 0) / reviewCount) * 100) : 0,
    }));
  }, [reviewsList, reviewCount]);

  const avgSub = useMemo(() => {
    if (reviewsList.length === 0) {
      return { quality: 0, pricing: 0, punctuality: 0, behavior: 0 };
    }
    const sums = { quality: 0, pricing: 0, punctuality: 0, behavior: 0 };
    reviewsList.forEach((r) => {
      const s = r.subRatings;
      sums.quality += s?.quality ?? r.qualityRating ?? r.rating;
      sums.pricing += s?.pricing ?? r.pricingRating ?? r.rating;
      sums.punctuality += s?.punctuality ?? r.punctualityRating ?? r.rating;
      sums.behavior += s?.behavior ?? r.behaviorRating ?? r.rating;
    });
    const n = reviewsList.length;
    return {
      quality: Number((sums.quality / n).toFixed(1)),
      pricing: Number((sums.pricing / n).toFixed(1)),
      punctuality: Number((sums.punctuality / n).toFixed(1)),
      behavior: Number((sums.behavior / n).toFixed(1)),
    };
  }, [reviewsList, overallScore]);

  const displayedReviews = useMemo(() => {
    let filtered = [...reviewsList];
    if (starFilter === '5') {
      filtered = filtered.filter((r) => Math.round(r.rating) === 5);
    } else if (starFilter === '4') {
      filtered = filtered.filter((r) => Math.round(r.rating) === 4);
    } else if (starFilter === '3below') {
      filtered = filtered.filter((r) => Math.round(r.rating) <= 3);
    } else if (starFilter === 'recommended') {
      filtered = filtered.filter((r) =>
        typeof r.wouldRecommend === 'boolean' ? r.wouldRecommend : r.rating >= 4
      );
    } else if (starFilter === 'verified') {
      filtered = filtered.filter((r) => Boolean(r.verifiedHire));
    }

    filtered.sort((a, b) => {
      if (sortBy === 'highest') {
        if (b.rating !== a.rating) return b.rating - a.rating;
      } else if (sortBy === 'helpful') {
        const hb = Number(b.helpfulCount) || 0;
        const ha = Number(a.helpfulCount) || 0;
        if (hb !== ha) return hb - ha;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return filtered;
  }, [reviewsList, starFilter, sortBy]);

  const activeStarValue = hoverRating || visitorRating;
  const ratingMoodLabel = useMemo(() => {
    const labelsBN: Record<number, string> = {
      5: 'অসাধারণ (৫/৫) — সম্পূর্ণ পেশাদার ও নির্ভরযোগ্য',
      4: 'খুব ভালো (৪/৫) — কাজের মান সন্তোষজনক',
      3: 'সন্তোষজনক (৩/৫) — মোটামুটি ভালো কাজ',
      2: 'মোটামুটি (২/৫) — আরও উন্নতির সুযোগ আছে',
      1: 'উন্নতির প্রয়োজন (১/৫) — প্রত্যাশা অনুযায়ী হয়নি',
    };
    const labelsEN: Record<number, string> = {
      5: 'Excellent (5/5) — Reliable & highly professional',
      4: 'Very Good (4/5) — Solid quality of work',
      3: 'Satisfactory (3/5) — Acceptable overall',
      2: 'Fair (2/5) — Room for improvement',
      1: 'Needs Improvement (1/5) — Below expectations',
    };
    return isBN ? labelsBN[activeStarValue] : labelsEN[activeStarValue];
  }, [activeStarValue, isBN]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      setReviewError(
        isBN
          ? 'অনুগ্রহ করে কাজের অভিজ্ঞতা ও মতামত লিখুন।'
          : 'Please share your feedback about working with this professional.'
      );
      return;
    }

    setSubmittingReview(true);
    setReviewError('');
    setReviewSuccess('');

    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(`/api/profiles/${profile.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          reviewerName,
          reviewerPhone,
          employerCompany,
          employerRole,
          wouldRecommend,
          verifiedHire,
          rating: visitorRating,
          comment: reviewComment,
          jobTag: jobTag || primaryCategoryLabel,
          subRatings,
          highlightTags: selectedHighlights,
        }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        onProfileUpdated?.(data.data);
        setReviewComment('');
        setReviewerName('');
        setEmployerCompany('');
        setEmployerRole('');
        setReviewerPhone('');
        setJobTag('');
        setSelectedHighlights([]);
        setVisitorRating(5);
        setSubRatings({ quality: 5, pricing: 5, punctuality: 5, behavior: 5 });
        setWouldRecommend(true);
        setReviewSuccess(
          isBN
            ? 'আপনার স্টার রেটিং ও নিয়োগদাতার রিভিউ সফলভাবে যুক্ত হয়েছে!'
            : 'Your star rating and employer review have been published!'
        );
        setTimeout(() => setReviewSuccess(''), 4500);
      } else {
        setReviewError(
          data.message || (isBN ? 'রিভিউ জমা দিতে সমস্যা হয়েছে।' : 'Failed to submit review.')
        );
      }
    } catch {
      setReviewError(isBN ? 'সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।' : 'Connection error.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleHelpfulClick = async (reviewId: string) => {
    if (helpfulVotedMap[reviewId] || votingReviewId) return;
    setVotingReviewId(reviewId);
    try {
      const res = await fetch(`/api/profiles/${profile.id}/reviews/${reviewId}/helpful`, {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success && data.data) {
        const nextMap = { ...helpfulVotedMap, [reviewId]: true };
        setHelpfulVotedMap(nextMap);
        try {
          localStorage.setItem(HELPFUL_STORAGE_KEY, JSON.stringify(nextMap));
        } catch {
          // ignore storage quota errors
        }
        onProfileUpdated?.(data.data);
      }
    } catch {
      // silent
    } finally {
      setVotingReviewId(null);
    }
  };

  const handleSubmitReply = async (reviewId: string) => {
    if (!replyDraft.trim()) return;
    const token = localStorage.getItem('authToken');
    if (!token) return;
    setReplySubmitting(true);
    try {
      const res = await fetch(`/api/profiles/${profile.id}/reviews/${reviewId}/reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ replyText: replyDraft.trim() }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        onProfileUpdated?.(data.data);
        setReplyOpenId(null);
        setReplyDraft('');
      }
    } catch {
      // silent
    } finally {
      setReplySubmitting(false);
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
        onProfileUpdated?.(data.data);
      }
    } catch {
      // silent
    }
  };

  return (
    <section
      aria-label={isBN ? 'নিয়োগদাতাদের রেটিং ও রিভিউ' : 'Employer Ratings and Reviews'}
      className={`p-5 sm:p-6 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 ${className}`}
    >
      {/* Header & Employer Trust Summary */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-teal-800 dark:text-teal-400 font-bangla">
            <Award className="w-4 h-4 shrink-0" />
            <span>
              {isBN
                ? 'পূর্ববর্তী নিয়োগদাতাদের আস্থা ও স্টার রেটিং'
                : 'Verified Employer Trust & Star Ratings'}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white font-bangla">
            {isBN
              ? 'নিয়োগদাতাদের রিভিউ ও কাজের মূল্যায়ন'
              : 'Employer Feedback & Rating Breakdown'}
          </h2>
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 font-bangla">
            {isBN
              ? 'আগের নিয়োগদাতা ও প্রতিষ্ঠানের বাস্তব অভিজ্ঞতা দেখে নির্ভরযোগ্য কর্মী নির্বাচন করুন।'
              : 'Real feedback from previous employers and clients showcasing reliability and work quality.'}
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3">
          {reviewCount > 0 ? (
            <>
              <div className="text-center">
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white tabular-nums leading-none">
                  {isBN ? toBengaliDigits(overallScore.toFixed(1)) : overallScore.toFixed(1)}
                </div>
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300 font-bangla mt-1">
                  {isBN ? '৫-এর মধ্যে' : 'out of 5'}
                </div>
              </div>
              <div className="h-10 w-px bg-slate-200 dark:bg-slate-700" />
              <div className="space-y-1">
                <StarRatingDisplay rating={overallScore} size="md" isBN={isBN} />
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums font-bangla">
                  {isBN
                    ? `${toBengaliDigits(reviewCount)} জন নিয়োগদাতার রিভিউ`
                    : `${reviewCount} employer reviews`}
                  {' · '}
                  <span className="text-emerald-800 dark:text-emerald-400">
                    {isBN
                      ? `${toBengaliDigits(recommendPercentage)}% সুপারিশকৃত`
                      : `${recommendPercentage}% recommend`}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-0.5 text-xs font-bangla">
              <div className="font-extrabold text-teal-800 dark:text-teal-400">
                {isBN ? 'নতুন যুক্ত · এখনো কোনো রিভিউ নেই' : 'Newly Joined · No reviews yet'}
              </div>
              <div className="text-slate-700 dark:text-slate-300 font-medium">
                {isBN ? 'কাজ করিয়ে থাকলে নিচে আপনার মতামত দিন' : 'Share the first verified review below'}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Star Distribution Histogram + 4 Sub-Rating Metrics (Shown once >= 1 real review exists) */}
      {reviewCount > 0 && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: 5-Star to 1-Star Distribution Bars */}
        <div className="lg:col-span-5 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-extrabold text-slate-950 dark:text-white font-bangla mb-1">
            <span>{isBN ? 'স্টার রেটিং ডিস্ট্রিবিউশন' : 'Star Distribution'}</span>
            {starFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setStarFilter('all')}
                className="text-[11px] font-bold text-teal-800 dark:text-teal-400 hover:underline cursor-pointer"
              >
                {isBN ? 'সব দেখুন' : 'Reset'}
              </button>
            )}
          </div>
          {starDistribution.map((row) => {
            const isSelected =
              (row.star === 5 && starFilter === '5') ||
              (row.star === 4 && starFilter === '4') ||
              (row.star <= 3 && starFilter === '3below');
            const filterKey: StarFilter =
              row.star === 5 ? '5' : row.star === 4 ? '4' : '3below';

            return (
              <button
                key={row.star}
                type="button"
                onClick={() =>
                  setStarFilter((prev) => (prev === filterKey ? 'all' : filterKey))
                }
                className={`w-full flex items-center gap-2.5 text-left rounded-lg px-2 py-1 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-amber-50 dark:bg-amber-950/30 ring-1 ring-amber-400/60'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="w-10 text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums flex items-center gap-1 font-bangla shrink-0">
                  {isBN ? toBengaliDigits(row.star) : row.star}
                  <Star className="w-3 h-3 text-amber-500 fill-current" />
                </span>
                <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all duration-300"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
                <span className="w-14 text-right text-[11px] font-bold text-slate-800 dark:text-slate-200 tabular-nums font-bangla shrink-0">
                  {isBN ? `${toBengaliDigits(row.count)} (${toBengaliDigits(row.pct)}%)` : `${row.count} (${row.pct}%)`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: 4 Category Sub-Ratings Grid */}
        <div className="lg:col-span-7 grid grid-cols-2 gap-3">
          {[
            {
              label: isBN ? 'কাজের মান' : 'Work Quality',
              desc: isBN ? 'নিখুঁত ও টেকসই কাজ' : 'Precision & finish',
              score: avgSub.quality,
            },
            {
              label: isBN ? 'দাম ও স্বচ্ছতা' : 'Pricing & Clarity',
              desc: isBN ? 'চুক্তি অনুযায়ী ন্যায্য বিল' : 'Transparent billing',
              score: avgSub.pricing,
            },
            {
              label: isBN ? 'সময়ানুবর্তিতা' : 'Punctuality',
              desc: isBN ? 'নির্ধারিত সময়ে উপস্থিতি' : 'On-time arrival',
              score: avgSub.punctuality,
            },
            {
              label: isBN ? 'ব্যবহার ও আচরণ' : 'Behavior & Trust',
              desc: isBN ? 'ভদ্র ও পেশাদার আচরণ' : 'Professional conduct',
              score: avgSub.behavior,
            },
          ].map((metric, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold text-slate-950 dark:text-white font-bangla">
                    {metric.label}
                  </div>
                  <div className="text-[11px] font-medium text-slate-700 dark:text-slate-300 font-bangla">
                    {metric.desc}
                  </div>
                </div>
                <div className="inline-flex items-center gap-1 text-sm font-extrabold text-slate-950 dark:text-white tabular-nums shrink-0 font-bangla">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
                  <span>{isBN ? toBengaliDigits(metric.score.toFixed(1)) : metric.score.toFixed(1)}</span>
                </div>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-teal-700 dark:bg-teal-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, (metric.score / 5) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* Interactive Filter & Sort Controls */}
      {reviewsList.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 dark:text-slate-200 mr-1 font-bangla">
              <Filter className="w-3.5 h-3.5" />
              {isBN ? 'ফিল্টার:' : 'Filter:'}
            </span>
            {([
              { id: 'all', label: isBN ? `সব (${toBengaliDigits(reviewCount)})` : `All (${reviewCount})` },
              { id: 'verified', label: isBN ? 'শুধু যাচাইকৃত নিয়োগ' : 'Verified Hires' },
              { id: '5', label: isBN ? '৫★' : '5★' },
              { id: '4', label: isBN ? '৪★' : '4★' },
              { id: '3below', label: isBN ? '৩★ বা কম' : '≤ 3★' },
              { id: 'recommended', label: isBN ? 'সুপারিশকৃত' : 'Recommended' },
            ] as { id: StarFilter; label: string }[]).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setStarFilter(btn.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer font-bangla tabular-nums ${
                  starFilter === btn.id
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label={isBN ? 'রিভিউ সাজান' : 'Sort reviews'}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla cursor-pointer"
            >
              <option value="newest">{isBN ? 'সর্বশেষ রিভিউ' : 'Newest First'}</option>
              <option value="highest">{isBN ? 'সর্বোচ্চ রেটিং' : 'Highest Rated'}</option>
              <option value="helpful">{isBN ? 'সবচেয়ে সহায়ক' : 'Most Helpful'}</option>
            </select>
          </div>
        </div>
      )}

      {/* Employer Reviews Feed */}
      {reviewsList.length === 0 ? (
        <div className="p-6 text-center rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-dashed border-slate-300 dark:border-slate-700 space-y-1">
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100 font-bangla">
            {isBN
              ? 'এই কর্মীর প্রোফাইলে এখনো কোনো নিয়োগদাতার রিভিউ যোগ হয়নি।'
              : 'No employer reviews have been added to this profile yet.'}
          </p>
          {!readOnlyForm && (
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300 font-bangla">
              {isBN
                ? 'আপনি আগে কাজ করিয়ে থাকলে নিচের ফর্ম থেকে প্রথম স্টার রেটিং ও অভিজ্ঞতা শেয়ার করুন।'
                : 'If you have hired this worker previously, share the first star rating and review below.'}
            </p>
          )}
        </div>
      ) : displayedReviews.length === 0 ? (
        <div className="p-5 text-center rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
          {isBN
            ? 'নির্বাচিত ফিল্টারে কোনো রিভিউ পাওয়া যায়নি।'
            : 'No reviews match the selected filter.'}
        </div>
      ) : (
        <div className="space-y-4">
          {displayedReviews.map((rev) => {
            const reviewerDisplay =
              rev.reviewerName || rev.customerName || (isBN ? 'নিয়োগদাতা' : 'Employer');
            const initials = rev.customerInitials || getInitials(reviewerDisplay);
            const recommended =
              typeof rev.wouldRecommend === 'boolean' ? rev.wouldRecommend : rev.rating >= 4;
            const helpfulCount = Number(rev.helpfulCount) || 0;
            const hasVoted = Boolean(helpfulVotedMap[rev.id]);

            return (
              <article
                key={rev.id}
                className="p-4 sm:p-5 rounded-xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                {/* Card Top Row */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-teal-800 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-extrabold text-slate-950 dark:text-white font-bangla">
                          {reviewerDisplay}
                        </span>
                        {rev.verifiedHire && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-800 dark:text-teal-400 font-bangla">
                            <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {isBN ? 'যাচাইকৃত নিয়োগদাতা' : 'Verified Employer'}
                            </span>
                          </span>
                        )}
                      </div>

                      {(rev.employerCompany || rev.employerRole) && (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-slate-800 dark:text-slate-200 font-bangla mt-0.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300 shrink-0" />
                          <span>
                            {[rev.employerRole, rev.employerCompany].filter(Boolean).join(' · ')}
                          </span>
                        </div>
                      )}

                      <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 font-bangla mt-0.5">
                        {formatReviewDate(rev.createdAt, isBN)}
                      </div>
                    </div>
                  </div>

                  {/* Star Rating & Recommend Status */}
                  <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
                    <StarRatingDisplay
                      rating={rev.rating}
                      size="sm"
                      showNumeric
                      isBN={isBN}
                    />
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold font-bangla ${
                        recommended
                          ? 'text-emerald-800 dark:text-emerald-400'
                          : 'text-amber-800 dark:text-amber-400'
                      }`}
                    >
                      <ThumbsUp className="w-3 h-3 shrink-0" />
                      <span>
                        {recommended
                          ? isBN
                            ? 'কাজের জন্য সুপারিশকৃত'
                            : 'Recommends hiring'
                          : isBN
                          ? 'শর্তসাপেক্ষে সুপারিশ'
                          : 'Mixed feedback'}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Review Text */}
                <p className="text-sm font-medium text-slate-950 dark:text-slate-100 font-bangla leading-relaxed">
                  “{rev.comment}”
                </p>

                {/* Project Context, Quality Highlights & Category Mini Scores */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-800 dark:text-slate-300 font-bangla tabular-nums">
                  {rev.jobTag && (
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                      <Briefcase className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                      <span>
                        {isBN ? `প্রকল্প/কাজ: ${rev.jobTag}` : `Project: ${rev.jobTag}`}
                      </span>
                    </span>
                  )}
                  {Array.isArray(rev.highlightTags) && rev.highlightTags.length > 0 && (
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400">
                      {rev.highlightTags.join(' · ')}
                    </span>
                  )}
                  {rev.subRatings && (
                    <span className="text-xs text-slate-700 dark:text-slate-300">
                      {isBN
                        ? `মান ${toBengaliDigits(rev.subRatings.quality)} · দাম ${toBengaliDigits(
                            rev.subRatings.pricing
                          )} · সময় ${toBengaliDigits(rev.subRatings.punctuality)} · আচরণ ${toBengaliDigits(
                            rev.subRatings.behavior
                          )}`
                        : `Quality ${rev.subRatings.quality} · Pricing ${rev.subRatings.pricing} · Punctuality ${rev.subRatings.punctuality} · Behavior ${rev.subRatings.behavior}`}
                    </span>
                  )}
                </div>

                {/* Worker / Profile Owner Reply */}
                {rev.workerReply && (
                  <div className="p-3 rounded-lg bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-700 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-teal-800 dark:text-teal-400 font-bangla">
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        {isBN
                          ? `${profile.fullName}-এর উত্তর`
                          : `Response from ${profile.fullName}`}
                      </span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {formatReviewDate(rev.workerReply.repliedAt, isBN)}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100 font-bangla leading-relaxed">
                      {rev.workerReply.text}
                    </p>
                  </div>
                )}

                {/* Inline Reply Editor for Profile Owner / Admin */}
                {replyOpenId === rev.id && (isOwner || isAdmin) && (
                  <div className="p-3 rounded-lg bg-white dark:bg-gray-850 border border-teal-500/40 space-y-2">
                    <textarea
                      rows={2}
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      placeholder={
                        isBN
                          ? 'নিয়োগদাতার মতামতের জন্য বিনয়ী উত্তর লিখুন...'
                          : 'Write a professional reply to this employer...'
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setReplyOpenId(null);
                          setReplyDraft('');
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer font-bangla"
                      >
                        {isBN ? 'বাতিল' : 'Cancel'}
                      </button>
                      <button
                        type="button"
                        disabled={replySubmitting || !replyDraft.trim()}
                        onClick={() => handleSubmitReply(rev.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 font-bangla"
                      >
                        <Send className="w-3 h-3" />
                        <span>{isBN ? 'উত্তর প্রকাশ করুন' : 'Post Reply'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Card Actions Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={hasVoted || votingReviewId === rev.id}
                    onClick={() => handleHelpfulClick(rev.id)}
                    className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg transition-colors cursor-pointer font-bangla tabular-nums ${
                      hasVoted
                        ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300'
                        : 'text-slate-800 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>
                      {isBN
                        ? `সহায়ক (${toBengaliDigits(helpfulCount)})`
                        : `Helpful (${helpfulCount})`}
                    </span>
                  </button>

                  <div className="flex items-center gap-3">
                    {(isOwner || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => {
                          setReplyOpenId(replyOpenId === rev.id ? null : rev.id);
                          setReplyDraft(rev.workerReply?.text || '');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-teal-800 dark:text-teal-400 hover:underline cursor-pointer font-bangla"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>
                          {rev.workerReply
                            ? isBN
                              ? 'উত্তর সম্পাদনা'
                              : 'Edit Reply'
                            : isBN
                            ? 'উত্তর দিন'
                            : 'Reply'}
                        </span>
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(rev.id)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer font-bangla"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isBN ? 'মুছুন' : 'Delete'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Interactive Star Rating & Employer Feedback Form */}
      {!readOnlyForm && (
        <form
          onSubmit={handleSubmitReview}
          className="p-4 sm:p-5 rounded-xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-700 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-950 dark:text-white font-bangla">
                {isBN
                  ? 'নিয়োগদাতা হিসেবে স্টার রেটিং ও রিভিউ দিন'
                  : 'Leave an Employer Star Rating & Review'}
              </h3>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 font-bangla mt-0.5">
                {ratingMoodLabel}
              </p>
            </div>

            <div className="flex items-center gap-1 bg-white dark:bg-gray-850 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 mr-1.5 font-bangla">
                {isBN ? 'সামগ্রিক:' : 'Rating:'}
              </span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => {
                    setVisitorRating(star);
                    setSubRatings({
                      quality: star,
                      pricing: star,
                      punctuality: star,
                      behavior: star,
                    });
                    setWouldRecommend(star >= 4);
                  }}
                  aria-label={`Rate ${star} stars`}
                  className="p-0.5 cursor-pointer hover:scale-110 transition-transform"
                >
                  <Star
                    className={`w-6 h-6 ${
                      star <= activeStarValue
                        ? 'text-amber-500 fill-current'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* 4 Category Star Pickers */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {([
              { key: 'quality', label: isBN ? 'কাজের মান' : 'Work Quality' },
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
                      aria-label={`${item.label} ${s} stars`}
                      className="p-0.5 cursor-pointer"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          s <= subRatings[item.key]
                            ? 'text-amber-500 fill-current'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Recommendation & Verified Hire Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 font-bangla">
                {isBN
                  ? 'অন্য নিয়োগদাতাদের কাছে সুপারিশ করবেন?'
                  : 'Would you recommend this worker?'}
              </span>
              <button
                type="button"
                onClick={() => setWouldRecommend(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors font-bangla ${
                  wouldRecommend
                    ? 'bg-emerald-700 text-white'
                    : 'bg-white dark:bg-gray-850 text-slate-900 dark:text-slate-200 border border-slate-300 dark:border-slate-700'
                }`}
              >
                {isBN ? 'হ্যাঁ, অবশ্যই' : 'Yes, recommend'}
              </button>
              <button
                type="button"
                onClick={() => setWouldRecommend(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors font-bangla ${
                  !wouldRecommend
                    ? 'bg-amber-700 text-white'
                    : 'bg-white dark:bg-gray-850 text-slate-900 dark:text-slate-200 border border-slate-300 dark:border-slate-700'
                }`}
              >
                {isBN ? 'না / শর্তসাপেক্ষ' : 'No / Mixed'}
              </button>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100 cursor-pointer font-bangla">
              <input
                type="checkbox"
                checked={verifiedHire}
                onChange={(e) => setVerifiedHire(e.target.checked)}
                className="w-4 h-4 rounded border-slate-400 text-teal-700 focus:ring-teal-600"
              />
              <span>
                {isBN
                  ? 'আমি আগে এই কর্মীর মাধ্যমে কাজ করিয়েছি'
                  : 'I directly hired this worker'}
              </span>
            </label>
          </div>

          {/* Employer Metadata Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder={isBN ? 'আপনার / নিয়োগদাতার নাম' : 'Employer / Your Name'}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-semibold text-slate-950 dark:text-white placeholder:text-slate-700 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
            />
            <input
              type="text"
              value={employerCompany}
              onChange={(e) => setEmployerCompany(e.target.value)}
              placeholder={
                isBN
                  ? 'প্রতিষ্ঠান / বাসা / এলাকা (ঐচ্ছিক)'
                  : 'Company / Organization (optional)'
              }
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-semibold text-slate-950 dark:text-white placeholder:text-slate-700 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
            />
            <input
              type="text"
              value={employerRole}
              onChange={(e) => setEmployerRole(e.target.value)}
              placeholder={
                isBN
                  ? 'পদবি বা পরিচয় (যেমন: ম্যানেজার / মালিক)'
                  : 'Role (e.g. Site Manager / Owner)'
              }
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-semibold text-slate-950 dark:text-white placeholder:text-slate-700 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
            />
            <input
              type="text"
              value={jobTag}
              onChange={(e) => setJobTag(e.target.value)}
              placeholder={
                isBN
                  ? `কাজের ধরন (যেমন: ${primaryCategoryLabel})`
                  : `Project / Work Type (e.g. ${primaryCategoryLabel})`
              }
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-semibold text-slate-950 dark:text-white placeholder:text-slate-700 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla sm:col-span-2 lg:col-span-2"
            />
            <input
              type="tel"
              value={reviewerPhone}
              onChange={(e) => setReviewerPhone(e.target.value)}
              placeholder={
                isBN
                  ? 'মোবাইল নম্বর (ঐচ্ছিক ও গোপন রাখা হয়)'
                  : 'Mobile (optional, kept private)'
              }
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-semibold text-slate-950 dark:text-white placeholder:text-slate-700 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
            />
          </div>

          {/* Work Quality Quick Highlight Options */}
          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-slate-900 dark:text-slate-100 font-bangla">
              {isBN ? 'কাজের বিশেষ গুণাবলি নির্বাচন করুন (ঐচ্ছিক):' : 'Work-Quality Highlights (optional):'}
            </span>
            <div className="flex flex-wrap gap-2">
              {HIGHLIGHT_TAG_OPTIONS.map((tag) => {
                const selected = selectedHighlights.includes(tag.key);
                return (
                  <button
                    key={tag.key}
                    type="button"
                    onClick={() =>
                      setSelectedHighlights((prev) =>
                        selected ? prev.filter((t) => t !== tag.key) : [...prev, tag.key]
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold font-bangla cursor-pointer transition-colors border ${
                      selected
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white dark:bg-gray-850 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-teal-600'
                    }`}
                  >
                    {selected ? '✓ ' : ''}
                    {isBN ? tag.bn : tag.en}
                  </button>
                );
              })}
            </div>
          </div>

          <textarea
            rows={3}
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder={
              isBN
                ? 'কাজের মান, নির্ধারিত সময়ে উপস্থিতি, বিলিং স্বচ্ছতা ও ব্যবহার সম্পর্কে আপনার অভিজ্ঞতা লিখুন...'
                : 'Share details on work quality, timeliness, pricing transparency, and professionalism...'
            }
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 text-xs font-semibold text-slate-950 dark:text-white placeholder:text-slate-700 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
          />

          {reviewError && (
            <p className="text-xs font-bold text-rose-800 dark:text-rose-400 font-bangla">
              {reviewError}
            </p>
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
              ? 'রেটিং ও রিভিউ প্রকাশ করুন'
              : 'Publish Star Rating & Review'}
          </button>
        </form>
      )}
    </section>
  );
};

export default ProfileReviewsSection;
