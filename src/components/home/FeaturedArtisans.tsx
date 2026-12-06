import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  MapPin,
  MessageSquare,
  Wallet,
  BadgeCheck,
  ArrowRight,
  Bookmark,
  Share2,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { Profile } from '../../types';
import DirectChatModal from '../chat/DirectChatModal';
import { StarRatingDisplay } from '../profile/ProfileReviewsSection';
import { useSavedWorkers } from '../../utils/savedWorkers';
import { normalizeAreaText, normalizeWorkerName, toBengaliDigits } from '../../utils/bnNormalize';

const WORK_AVATAR_FALLBACK = [
  '/src/assets/images/ac_repair_work_1795734826167.jpg',
  '/src/assets/images/electrical_work_1795734827248.jpg',
  '/src/assets/images/plumbing_work_1795734826827.jpg',
  '/src/assets/images/carpentry_glass_work_1795734827580.jpg',
];

type FilterTabKey = 'all' | 'urgent' | 'ac_elec' | 'construction';

const AC_ELEC_CATEGORIES = new Set([
  'ac_technician',
  'electrician',
  'technical_repair',
  'fridge_repair',
  'washing_machine',
]);

const CONSTRUCTION_CATEGORIES = new Set([
  'mason',
  'construction',
  'carpenter',
  'painter',
  'welder',
  'civil_engineer',
  'contractor',
]);

interface ArtisanCardData {
  id: string;
  userId: string;
  slug: string;
  name: string;
  phone?: string;
  rating: string;
  numericRating: number;
  reviewCount: number;
  reviewCountText: string;
  experience: string;
  location: string;
  district?: string;
  responseTime?: string;
  startingPrice?: number;
  skills: string[];
  primaryCategory: string;
  workImages: string[];
  extraCount: number;
  verified: boolean;
  availableToday: boolean;
  experienceYears: number;
  jobsCompleted: number;
  profilePhoto?: string;
  latestReview?: string;
  latestReviewer?: string;
  warrantyText?: string;
}

const WorkThumbnail: React.FC<{ src: string; alt: string; badgeText?: string }> = ({
  src,
  alt,
  badgeText,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) return null;

  return (
    <div className="relative aspect-4/3 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
        loading="lazy"
      />
      {badgeText && (
        <div className="absolute inset-0 bg-slate-950/55 flex items-center justify-center text-white text-xs font-bold tabular-nums">
          {badgeText}
        </div>
      )}
    </div>
  );
};

interface FeaturedArtisansProps {
  onOpenPostJob?: (opts?: { title?: string; category?: string; budget?: string }) => void;
}

const FeaturedArtisans: React.FC<FeaturedArtisansProps> = () => {
  const { t, isBN } = useLanguage();
  const { settings } = useSiteSettings();
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [activeTab, setActiveTab] = useState<FilterTabKey>('all');
  const [loading, setLoading] = useState(true);
  const [chatArtisan, setChatArtisan] = useState<ArtisanCardData | null>(null);
  const { isSaved, toggle: toggleSaved } = useSavedWorkers();

  const handleWhatsAppShare = (artisan: ArtisanCardData) => {
    const profileUrl = `${window.location.origin}/workers/${artisan.slug}`;
    const text = isBN
      ? `${artisan.name} (${artisan.location}) — যাচাইকৃত কর্মী প্রোফাইল দেখুন: ${profileUrl}`
      : `${artisan.name} (${artisan.location}) — Verified Worker Profile: ${profileUrl}`;
    fetch(`/api/profiles/${artisan.slug}/share`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ platform: 'whatsapp' }),
    }).catch(() => {});
    const link = document.createElement('a');
    link.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  useEffect(() => {
    fetch('/api/profiles?limit=40')
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.data)) {
          const filtered = (data.data as Profile[]).filter(
            (p) => p.id !== 'prof_admin' && p.slug !== 'system-admin'
          );
          setAllProfiles(filtered);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const artisans = useMemo(() => {
    const preferredOrder =
      settings.featuredProfileSlugs && settings.featuredProfileSlugs.length > 0
        ? settings.featuredProfileSlugs
        : ['ac-fridge-servicing-center', 'rahim-electrician-khulna', 'amit-civil-engineer'];

    let pool = [...allProfiles];
    if (activeTab === 'urgent') {
      const avail = pool.filter((p) => Boolean(p.availableToday));
      if (avail.length > 0) pool = avail;
    } else if (activeTab === 'ac_elec') {
      const matched = pool.filter(
        (p) =>
          AC_ELEC_CATEGORIES.has(p.primaryCategory || '') ||
          (p.specialties || []).some((s) => AC_ELEC_CATEGORIES.has(s))
      );
      if (matched.length > 0) pool = matched;
    } else if (activeTab === 'construction') {
      const matched = pool.filter(
        (p) =>
          CONSTRUCTION_CATEGORIES.has(p.primaryCategory || '') ||
          (p.specialties || []).some((s) => CONSTRUCTION_CATEGORIES.has(s))
      );
      if (matched.length > 0) pool = matched;
    }

    const sorted = [...pool].sort((a, b) => {
      if (activeTab === 'all') {
        const idxA = preferredOrder.indexOf(a.slug);
        const idxB = preferredOrder.indexOf(b.slug);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
      }
      if (Boolean(a.availableToday) !== Boolean(b.availableToday)) {
        return a.availableToday ? -1 : 1;
      }
      return (b.rating || 0) - (a.rating || 0);
    });

    return sorted.slice(0, 3).map((p): ArtisanCardData => {
      const realWorkPhotos = Array.isArray(p.workPhotos)
        ? p.workPhotos.filter((src) => typeof src === 'string' && src.trim().length > 0)
        : [];
      const extraCount = realWorkPhotos.length > 3 ? realWorkPhotos.length - 3 : 0;
      const reviewLen = p.reviews?.length || 0;
      const skillList = [p.primaryCategory, ...(p.specialties || [])]
        .filter(Boolean)
        .slice(0, 3)
        .map((cat) => t('jobCategories', cat as string));

      const latestRev = reviewLen > 0 ? p.reviews?.[0] : undefined;
      const rawLocation =
        p.serviceArea || p.thana || p.district || (isBN ? 'বাংলাদেশ' : 'Bangladesh');

      return {
        id: p.id,
        userId: p.user,
        slug: p.slug,
        name: normalizeWorkerName(p.fullName, isBN),
        phone: p.phone,
        rating:
          reviewLen > 0 && p.rating > 0
            ? isBN
              ? toBengaliDigits(p.rating.toFixed(1))
              : p.rating.toFixed(1)
            : isBN
            ? 'নতুন যুক্ত'
            : 'New',
        numericRating: reviewLen > 0 && p.rating > 0 ? p.rating : 0,
        reviewCount: reviewLen,
        reviewCountText:
          reviewLen > 0
            ? isBN
              ? `(${toBengaliDigits(reviewLen)}টি রিভিউ)`
              : `(${reviewLen} reviews)`
            : (p.jobsCompleted || 0) > 0
            ? isBN
              ? `(${toBengaliDigits(p.jobsCompleted)}টি কাজ সম্পন্ন)`
              : `(${p.jobsCompleted} jobs done)`
            : isBN
            ? 'নতুন যুক্ত · কাজ শেষে পেমেন্ট'
            : 'Newly Joined · Pay After Work',
        experience: isBN
          ? `${toBengaliDigits(p.experienceYears || 0)} বছরের অভিজ্ঞতা`
          : `${p.experienceYears || 0} yrs experience`,
        location: normalizeAreaText(rawLocation, isBN),
        district: p.district,
        responseTime: p.responseTimeText,
        startingPrice: p.startingPrice,
        skills: skillList,
        primaryCategory: p.primaryCategory || 'ac_technician',
        workImages: realWorkPhotos.slice(0, 3),
        extraCount,
        verified: Boolean(p.verification?.nidVerified || p.verification?.approved),
        availableToday: Boolean(p.availableToday),
        experienceYears: Number(p.experienceYears || 0),
        jobsCompleted: Number(p.jobsCompleted || 0),
        profilePhoto: p.profilePhoto,
        latestReview: latestRev?.comment,
        latestReviewer: latestRev?.reviewerName,
        warrantyText: p.warrantyText,
      };
    });
  }, [allProfiles, activeTab, isBN, t, settings.featuredProfileSlugs]);

  const filterTabs: { key: FilterTabKey; labelBN: string; labelEN: string }[] = [
    { key: 'all', labelBN: 'সব কর্মী', labelEN: 'All Workers' },
    { key: 'urgent', labelBN: 'আজই জরুরি', labelEN: 'Urgent Today' },
    { key: 'ac_elec', labelBN: 'এসি ও ইলেকট্রিক', labelEN: 'AC & Electrical' },
    { key: 'construction', labelBN: 'নির্মাণ', labelEN: 'Construction' },
  ];

  const trustPillars = [
    {
      icon: MessageSquare,
      titleBN: 'নিরাপদ চ্যাট ও কল রিকোয়েস্ট',
      titleEN: 'Verified Direct Chat & Call',
      descBN: 'প্রথমে ইন-অ্যাপ চ্যাটে কথা বলুন — সম্মত হলেই কল নম্বর শেয়ার পাবেন (স্প্যাম সুরক্ষার জন্য)',
      descEN: 'Chat inside the app first — unlock phone numbers once mutually agreed (anti-spam protection)',
    },
    {
      icon: Wallet,
      titleBN: '০% প্ল্যাটফর্ম ফি · কাজ শেষে পেমেন্ট',
      titleEN: '0% Platform Fee · Pay After Work',
      descBN: 'সাধারণ গ্রাহকের জন্য জব পোস্ট ও কর্মী খুঁজতে কোনো প্ল্যাটফর্ম চার্জ নেই',
      descEN: '0% platform fee for customers posting jobs or hiring verified local workers',
    },
    {
      icon: BadgeCheck,
      titleBN: 'পরিচয় যাচাই ব্যাজ',
      titleEN: 'Verified Identity Badge',
      descBN: 'NID ও দক্ষতা যাচাই ব্যাজ দেখে বিশ্বস্ত কর্মী বাছুন',
      descEN: 'Choose confidently with verified NID & skill badges',
    },
  ];

  return (
    <section
      className="py-12 sm:py-16 bg-white dark:bg-gray-905 border-b border-slate-200/80 dark:border-slate-800"
      id="featured-artisans"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header + Filter Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white font-bangla tracking-tight">
              {isBN ? settings.featuredTitleBN : settings.featuredTitleEN}
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 font-bangla mt-1 max-w-2xl">
              {isBN ? settings.featuredSubtitleBN : settings.featuredSubtitleEN}
            </p>
          </div>
          <Link
            to="/workers"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0 font-bangla self-start lg:self-auto"
          >
            <span>{isBN ? 'সব কর্মী দেখুন' : 'View All Workers'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Interactive Category/Urgency Filter Tabs */}
        <div
          className="flex flex-wrap items-center gap-2 mb-7 pb-3 border-b border-slate-200/80 dark:border-slate-800"
          role="tablist"
          aria-label={isBN ? 'কর্মী ফিল্টার' : 'Filter featured workers'}
        >
          {filterTabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer font-bangla border ${
                  active
                    ? 'bg-teal-700 text-white border-teal-700 shadow-xs'
                    : 'bg-slate-50 dark:bg-gray-850 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-600'
                }`}
              >
                {isBN ? tab.labelBN : tab.labelEN}
              </button>
            );
          })}
        </div>

        {/* 3 Real Database Artisan Cards */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-80 rounded-2xl bg-slate-100 dark:bg-slate-800/50 animate-pulse border border-slate-200 dark:border-slate-800"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            {artisans.map((artisan, idx) => (
              <div
                key={artisan.id}
                className="flex flex-col justify-between p-5 rounded-2xl bg-slate-50/70 dark:bg-gray-850 border border-slate-200 dark:border-slate-800 bento-card-glow"
              >
                <div>
                  {/* Verification + Live Availability Status + Price + Bookmark */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold font-bangla ${
                          artisan.availableToday
                            ? 'text-emerald-800 dark:text-emerald-400'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            artisan.availableToday ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                          }`}
                        />
                        <span>
                          {artisan.availableToday
                            ? isBN
                              ? 'এখন ফ্রি'
                              : 'Available Now'
                            : isBN
                            ? 'সিডিউল / ব্যস্ত'
                            : 'Scheduled'}
                        </span>
                      </span>
                      {artisan.verified && (
                        <>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-800 dark:text-teal-400 font-bangla">
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                            <span>{isBN ? 'NID যাচাইকৃত' : 'Verified'}</span>
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {settings.showCardPricing !== false && (
                        <span className="text-xs font-bold text-slate-900 dark:text-white tabular-nums font-bangla mr-0.5">
                          {artisan.startingPrice
                            ? isBN
                              ? `৳${toBengaliDigits(artisan.startingPrice)}+`
                              : `From ৳${artisan.startingPrice}`
                            : isBN
                            ? '৳২০০+'
                            : '৳200+'}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleWhatsAppShare(artisan)}
                        aria-label={isBN ? 'WhatsApp-এ শেয়ার করুন' : 'Share on WhatsApp'}
                        title={isBN ? 'WhatsApp-এ শেয়ার করুন' : 'Share on WhatsApp'}
                        className="p-1.5 rounded-lg border bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 border-slate-200 dark:border-slate-700 hover:border-emerald-600 transition-colors cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          toggleSaved({
                            id: artisan.id,
                            slug: artisan.slug,
                            userId: artisan.userId,
                            name: artisan.name,
                            primaryCategory: artisan.primaryCategory,
                            district: artisan.district,
                            serviceArea: artisan.location,
                            startingPrice: artisan.startingPrice,
                            numericRating: artisan.numericRating,
                            experienceYears: artisan.experienceYears,
                            jobsCompleted: artisan.jobsCompleted,
                            verified: artisan.verified,
                            profilePhoto: artisan.profilePhoto,
                            phone: artisan.phone,
                          })
                        }
                        aria-label={
                          isSaved(artisan.id)
                            ? isBN
                              ? 'সংরক্ষণ সরান'
                              : 'Remove bookmark'
                            : isBN
                            ? 'সংরক্ষণ করুন'
                            : 'Save worker'
                        }
                        title={
                          isSaved(artisan.id)
                            ? isBN
                              ? 'সংরক্ষিত'
                              : 'Saved'
                            : isBN
                            ? 'সংরক্ষণ করুন'
                            : 'Save worker'
                        }
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                          isSaved(artisan.id)
                            ? 'bg-teal-700 text-white border-teal-700'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-600'
                        }`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${isSaved(artisan.id) ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Clickable Avatar + Name (opens Full Profile) */}
                  <div className="flex items-center gap-3 mb-2.5">
                    <Link
                      to={`/workers/${artisan.slug}`}
                      className="w-12 h-12 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-800 shrink-0 hover:ring-2 hover:ring-teal-600 transition-all"
                    >
                      <img
                        src={
                          artisan.profilePhoto ||
                          artisan.workImages[0] ||
                          WORK_AVATAR_FALLBACK[idx % WORK_AVATAR_FALLBACK.length]
                        }
                        alt={artisan.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src =
                            WORK_AVATAR_FALLBACK[idx % WORK_AVATAR_FALLBACK.length];
                        }}
                        className="w-full h-full object-cover"
                      />
                    </Link>
                    <div className="min-w-0">
                      <Link
                        to={`/workers/${artisan.slug}`}
                        className="block text-base sm:text-lg font-bold text-slate-950 dark:text-white hover:text-teal-700 dark:hover:text-teal-400 hover:underline font-bangla leading-snug truncate"
                      >
                        {artisan.name}
                      </Link>
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-300 font-bangla truncate">
                        {artisan.skills.join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-800 dark:text-slate-200 font-bangla mb-2.5 tabular-nums">
                    {artisan.reviewCount > 0 ? (
                      <>
                        <StarRatingDisplay rating={artisan.numericRating} size="xs" showNumeric isBN={isBN} />
                        <span className="text-slate-700 dark:text-slate-300">
                          {artisan.reviewCountText}
                        </span>
                      </>
                    ) : (
                      <span className="font-bold text-teal-800 dark:text-teal-400">
                        {artisan.reviewCountText}
                      </span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{artisan.experience}</span>
                  </div>

                  {/* Location */}
                  <div className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 font-bangla mb-3">
                    <MapPin className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300 shrink-0" />
                    <span className="truncate">{artisan.location}</span>
                  </div>

                  {/* 1-Line Real Customer Quote Snippet */}
                  {artisan.latestReview && (
                    <p className="text-xs text-slate-800 dark:text-slate-200 font-bangla italic bg-white dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 rounded-lg px-2.5 py-1.5 mb-3 line-clamp-2">
                      “{artisan.latestReview}”
                      {artisan.latestReviewer ? ` — ${artisan.latestReviewer}` : ''}
                    </p>
                  )}

                  {/* Real Uploaded Work Photos ONLY (no fake alt-text placeholder boxes) */}
                  {artisan.workImages.length > 0 ? (
                    <Link to={`/workers/${artisan.slug}`} className="grid grid-cols-3 gap-2 mb-4">
                      {artisan.workImages.map((imgSrc, i) => (
                        <WorkThumbnail
                          key={i}
                          src={imgSrc}
                          alt={`${artisan.name} ${i + 1}`}
                          badgeText={
                            i === 2 && artisan.extraCount > 0
                              ? `+${isBN ? toBengaliDigits(artisan.extraCount) : artisan.extraCount}`
                              : undefined
                          }
                        />
                      ))}
                    </Link>
                  ) : (
                    <Link
                      to={`/workers/${artisan.slug}`}
                      className="block mb-4 p-3 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 hover:border-teal-600 transition-colors"
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-white font-bangla mb-1">
                        {isBN ? 'দক্ষতা ও সার্ভিস তথ্য' : 'Skills & Service Highlights'}
                      </p>
                      <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300 font-bangla">
                        {artisan.skills.join(' · ')}
                        {artisan.warrantyText ? ` · ${isBN ? `ওয়ারেন্টি ${artisan.warrantyText}` : `${artisan.warrantyText} Warranty`}` : ''}
                      </p>
                    </Link>
                  )}
                </div>

                {/* Single Clear Primary CTA */}
                <button
                  type="button"
                  onClick={() => setChatArtisan(artisan)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer font-bangla shadow-xs"
                >
                  <MessageSquare className="w-4 h-4 shrink-0" />
                  <span>{isBN ? 'চ্যাট ও দর জানুন' : 'Chat & Quote'}</span>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* 3 Value Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-8 border-t border-slate-200/80 dark:border-slate-800">
          {trustPillars.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <div
                key={idx}
                className="flex items-start gap-3.5 p-4 rounded-xl bg-slate-50 dark:bg-gray-850 border border-slate-200/70 dark:border-slate-800"
              >
                <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white font-bangla">
                    {isBN ? pillar.titleBN : pillar.titleEN}
                  </h3>
                  <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla mt-0.5">
                    {isBN ? pillar.descBN : pillar.descEN}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {chatArtisan && (
        <DirectChatModal
          isOpen={true}
          onClose={() => setChatArtisan(null)}
          targetProfileId={chatArtisan.id}
          targetUserId={chatArtisan.userId}
          targetName={chatArtisan.name}
          targetSlug={chatArtisan.slug}
          targetPhone={chatArtisan.phone}
        />
      )}
    </section>
  );
};

export default FeaturedArtisans;
