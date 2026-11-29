import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Star,
  MapPin,
  Clock,
  MessageSquare,
  Wallet,
  BadgeCheck,
  ArrowRight,
  Wrench,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { Profile } from '../../types';
import DirectChatModal from '../chat/DirectChatModal';

const WORK_IMAGES = [
  '/src/assets/images/ac_repair_work_1795734826167.jpg',
  '/src/assets/images/electrical_work_1795734827248.jpg',
  '/src/assets/images/plumbing_work_1795734826827.jpg',
  '/src/assets/images/carpentry_glass_work_1795734827580.jpg',
];

const toBengaliDigits = (val: string | number): string =>
  String(val).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);

interface ArtisanCardData {
  id: string;
  userId: string;
  slug: string;
  name: string;
  phone?: string;
  rating: string;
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
}

const WorkThumbnail: React.FC<{ src: string; alt: string; badgeText?: string }> = ({
  src,
  alt,
  badgeText,
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative aspect-4/3 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70">
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-400">
          <Wrench className="w-5 h-5 mb-1" />
          <span className="text-[10px] font-medium px-1 text-center truncate max-w-full">
            {alt}
          </span>
        </div>
      )}
      {badgeText && (
        <div className="absolute inset-0 bg-slate-950/55 flex items-center justify-center text-white text-xs font-bold tabular-nums">
          {badgeText}
        </div>
      )}
    </div>
  );
};

interface FeaturedArtisansProps {
  onOpenPostJob: (opts?: { title?: string; category?: string; budget?: string }) => void;
}

const FeaturedArtisans: React.FC<FeaturedArtisansProps> = ({ onOpenPostJob }) => {
  const { t, isBN } = useLanguage();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();
  const [artisans, setArtisans] = useState<ArtisanCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [chatArtisan, setChatArtisan] = useState<ArtisanCardData | null>(null);

  useEffect(() => {
    fetch('/api/profiles?limit=25')
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.data)) {
          const allProfiles: Profile[] = data.data;
          // Prioritize featured artisans configured from Admin CMS
          const preferredOrder =
            settings.featuredProfileSlugs && settings.featuredProfileSlugs.length > 0
              ? settings.featuredProfileSlugs
              : ['ac-fridge-servicing-center', 'sahin-ahmed', 'md-tayub-ali'];
          const sorted = [...allProfiles].sort((a, b) => {
            const idxA = preferredOrder.indexOf(a.slug);
            const idxB = preferredOrder.indexOf(b.slug);
            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
            if (idxA !== -1) return -1;
            if (idxB !== -1) return 1;
            return 0;
          });

          const mapped: ArtisanCardData[] = sorted.slice(0, 3).map((p, idx) => {
            const photos =
              p.workPhotos && p.workPhotos.length >= 3
                ? p.workPhotos
                : [
                    WORK_IMAGES[idx % WORK_IMAGES.length],
                    WORK_IMAGES[(idx + 1) % WORK_IMAGES.length],
                    WORK_IMAGES[(idx + 2) % WORK_IMAGES.length],
                  ];
            const extraCount = photos.length > 3 ? photos.length - 3 : 0;
            const reviewLen = p.reviews?.length || 0;
            const skillList = [p.primaryCategory, ...(p.specialties || [])]
              .filter(Boolean)
              .slice(0, 3)
              .map((cat) => t('jobCategories', cat as string));

            return {
              id: p.id,
              userId: p.user,
              slug: p.slug,
              name: p.fullName,
              phone: p.phone,
              rating:
                reviewLen > 0 && p.rating > 0
                  ? isBN
                    ? toBengaliDigits(p.rating.toFixed(1))
                    : p.rating.toFixed(1)
                  : p.rating > 0
                  ? isBN
                    ? toBengaliDigits(p.rating.toFixed(1))
                    : p.rating.toFixed(1)
                  : isBN
                  ? 'নতুন'
                  : 'New',
              reviewCountText:
                reviewLen > 0
                  ? isBN
                    ? `(${toBengaliDigits(reviewLen)}টি রিভিউ)`
                    : `(${reviewLen} reviews)`
                  : isBN
                  ? `(${toBengaliDigits(p.jobsCompleted || 0)}টি কাজ)`
                  : `(${p.jobsCompleted || 0} jobs)`,
              experience: isBN
                ? `${toBengaliDigits(p.experienceYears || 0)} বছরের অভিজ্ঞতা`
                : `${p.experienceYears || 0} yrs experience`,
              location: p.serviceArea || p.thana || p.district || (isBN ? 'বাংলাদেশ' : 'Bangladesh'),
              district: p.district,
              responseTime: p.responseTimeText,
              startingPrice: p.startingPrice,
              skills: skillList,
              primaryCategory: p.primaryCategory || 'ac_technician',
              workImages: photos.slice(0, 3),
              extraCount,
              verified: Boolean(p.verification?.nidVerified || p.verification?.approved),
            };
          });
          setArtisans(mapped);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isBN, t, settings.featuredProfileSlugs]);

  const trustPillars = [
    {
      icon: MessageSquare,
      titleBN: 'নিরাপদ চ্যাট ও কল রিকোয়েস্ট',
      titleEN: 'Verified Direct Chat & Call',
      descBN: 'প্ল্যাটফর্মের ভেতরে নিরাপদ চ্যাট ও কল রিকোয়েস্টের সুবিধা',
      descEN: 'Connect safely via in-app chat and admin-verified call requests',
    },
    {
      icon: Wallet,
      titleBN: 'অলাভজনক ও জিরো প্ল্যাটফর্ম ফি',
      titleEN: 'Non-Profit Citizen Service',
      descBN: 'সাধারণ গ্রাহকের জন্য জব পোস্ট ও সংযোগে কোনো চার্জ নেই',
      descEN: 'Zero fee for citizens posting jobs or connecting with workers',
    },
    {
      icon: BadgeCheck,
      titleBN: 'পরিচয় যাচাই ব্যাজ',
      titleEN: 'Verified Identity Badge',
      descBN: 'ব্যাজ দেখে বিশ্বস্ত কর্মী বাছুন',
      descEN: 'Choose confidently with verified NID badges',
    },
  ];

  return (
    <section
      className="py-12 sm:py-16 bg-white dark:bg-gray-905 border-b border-slate-200/80 dark:border-slate-800"
      id="featured-artisans"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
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
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0 font-bangla"
          >
            <span>{isBN ? 'সব কর্মী দেখুন' : 'View All Workers'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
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
            {artisans.map((artisan) => (
              <div
                key={artisan.id}
                className="flex flex-col justify-between p-5 rounded-2xl bg-slate-50/70 dark:bg-gray-850 border border-slate-200 dark:border-slate-800 bento-card-glow"
              >
                <div>
                  {/* Verification Kicker + Optional Admin-Controlled Starting Price */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    {artisan.verified && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 font-bangla">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        <span>{isBN ? 'পরিচয় যাচাইকৃত' : 'Identity Verified'}</span>
                      </div>
                    )}
                    {settings.showCardPricing && artisan.startingPrice && (
                      <span className="text-xs font-bold text-slate-900 dark:text-white tabular-nums font-bangla">
                        {isBN ? `৳${toBengaliDigits(artisan.startingPrice)} থেকে` : `From ৳${artisan.startingPrice}`}
                      </span>
                    )}
                  </div>

                  {/* Title & Meta */}
                  <Link
                    to={`/workers/${artisan.slug}`}
                    className="block text-base sm:text-lg font-bold text-slate-950 dark:text-white hover:text-teal-700 dark:hover:text-teal-400 font-bangla leading-snug mb-1.5"
                  >
                    {artisan.name}
                  </Link>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-300 font-bangla mb-3 tabular-nums">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-white">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
                      {artisan.rating}
                    </span>
                    {artisan.reviewCountText && (
                      <span className="text-slate-700 dark:text-slate-300">
                        {artisan.reviewCountText}
                      </span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{artisan.experience}</span>
                  </div>

                  {/* Location & Response Time */}
                  <div className="space-y-1 text-xs text-slate-700 dark:text-slate-300 font-bangla mb-3">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300 shrink-0" />
                      <span>{artisan.location}</span>
                    </div>
                    {artisan.responseTime && (
                      <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>{artisan.responseTime}</span>
                      </div>
                    )}
                  </div>

                  {/* Skills Metadata */}
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300 font-bangla mb-4">
                    {artisan.skills.join(' · ')}
                  </div>

                  {/* 3 Work Sample Photos */}
                  <Link to={`/workers/${artisan.slug}`} className="grid grid-cols-3 gap-2 mb-5">
                    {artisan.workImages.map((imgSrc, i) => (
                      <WorkThumbnail
                        key={i}
                        src={imgSrc}
                        alt={`${artisan.name}-এর কাজের ছবি ${i + 1}`}
                        badgeText={i === 2 && artisan.extraCount > 0 ? `+${isBN ? toBengaliDigits(artisan.extraCount) : artisan.extraCount}` : undefined}
                      />
                    ))}
                  </Link>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setChatArtisan(artisan)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>{isBN ? 'মেসেজ করুন' : 'Message'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/workers/${artisan.slug}`)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {isBN ? 'প্রোফাইল' : 'Profile'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bottom Link */}
        <div className="flex justify-center mb-10">
          <Link
            to="/workers"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 hover:border-teal-600 text-sm font-semibold text-slate-900 dark:text-white transition-colors font-bangla"
          >
            <span>{isBN ? 'সব কর্মী দেখুন' : 'Browse All Verified Workers'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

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
