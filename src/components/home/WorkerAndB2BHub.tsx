import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ArrowRight,
  MessageSquare,
  MapPin,
  Building2,
  Store,
  Users,
  Briefcase,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { Job } from '../../types';

const WorkerAndB2BHub: React.FC = () => {
  const { isBN, t } = useLanguage();
  const { settings } = useSiteSettings();
  const [activeTab, setActiveTab] = useState<'worker' | 'b2b'>('worker');
  const [liveJobs, setLiveJobs] = useState<Job[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);

  useEffect(() => {
    fetch('/api/jobs?status=open&limit=2')
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.data)) {
          setLiveJobs(data.data.slice(0, 2));
        }
      })
      .catch(() => {})
      .finally(() => setLoadingJobs(false));
  }, []);

  const handleJumpToB2BInquiry = () => {
    window.dispatchEvent(
      new CustomEvent('mh-select-b2b-category', { detail: { category: 'contractor' } })
    );
    const target = document.getElementById('contact-business-section');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const workerBenefits = [
    {
      bn: 'সম্পূর্ণ বিনা খরচে যাচাইকৃত কর্মী প্রোফাইল ও ডিজিটাল বিজনেস কার্ড খুলুন',
      en: 'Open your verified worker profile and digital business card completely free',
    },
    {
      bn: 'কুষ্টিয়াসহ নিকটবর্তী এলাকার সাধারণ মানুষ ও কোম্পানি আপনার দক্ষতা দেখে সরাসরি যোগাযোগ করবেন',
      en: 'Local citizens and companies in Kushtia and nearby districts discover your skills directly',
    },
    {
      bn: 'ঠিকাদারি নেটওয়ার্কে বাল্ক কর্মী টিমে যুক্ত হয়ে নিয়মিত বড় প্রজেক্টে কাজ করার সুযোগ',
      en: 'Join our B2B contractor teams for steady bulk project work',
    },
  ];

  const businessCards = [
    {
      key: 'contractors',
      icon: Building2,
      gradient: 'from-teal-700 to-emerald-800',
      actionType: 'scroll_b2b' as const,
      to: '#contact-business-section',
      titleBN: 'ঠিকাদারি প্রতিষ্ঠান ও বাল্ক কর্মী টিম',
      titleEN: 'Contracting Firms & Bulk Manpower Supply',
      descBN: 'কারখানা, নির্মাণ প্রজেক্ট বা কোম্পানির প্রয়োজন অনুযায়ী নির্দিষ্ট দক্ষতার বাল্ক কর্মী সাপ্লাই ও কমিশন-ভিত্তিক সাব-কন্ট্রাক্ট।',
      descEN: 'Supply custom bulk trade-certified workers for factories & construction or join commission contracting.',
      ctaBN: 'বাল্ক কর্মী অর্ডার করুন',
      ctaEN: 'Request Bulk Manpower',
    },
    {
      key: 'merchants',
      icon: Store,
      gradient: 'from-slate-800 to-slate-900',
      actionType: 'link' as const,
      to: '/register',
      titleBN: 'ব্যবসায়িক পার্টনারশিপ ও মার্চেন্ট অ্যাকাউন্ট',
      titleEN: 'Business Partnership & Merchant Hub',
      descBN: 'হার্ডওয়্যার, ইলেকট্রিক দোকান, সার্ভিস সেন্টার বা ফার্মেসি — ডিজিটাল প্রোফাইল, QR কার্ড ও ভেরিফাইড লিড পান।',
      descEN: 'Hardware, electrical shops, or service centers — get digital cards, QR profile, and verified local leads.',
      ctaBN: 'মার্চেন্ট হিসেবে যুক্ত হোন',
      ctaEN: 'Join as Merchant Partner',
    },
    {
      key: 'local_shops',
      icon: Users,
      gradient: 'from-blue-700 to-indigo-800',
      actionType: 'link' as const,
      to: '/workers?category=grocery_retail',
      titleBN: 'দোকান, ডেলিভারি ও কর্পোরেট সাপোর্ট',
      titleEN: 'Retail, Delivery & Corporate Support',
      descBN: 'কুষ্টিয়া, খুলনা ও ঢাকাসহ ক্রমবর্ধমান নেটওয়ার্কের গ্রোসারি, ফার্মেসি, জমি জরিপ ও অফিস সাপোর্ট ডিরেক্টরি।',
      descEN: 'Browse local merchants, pharmacies, land surveyors, and corporate support teams in growing hubs.',
      ctaBN: 'সব মার্চেন্ট দেখুন',
      ctaEN: 'Browse Directory',
    },
  ];

  const primaryLiveJob = liveJobs[0];

  return (
    <section
      className="py-10 sm:py-12 bg-slate-50 dark:bg-gray-950 border-b border-slate-200/80 dark:border-slate-800"
      id="worker-b2b-hub"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Unified Section Header + 2-Tab Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold text-teal-800 dark:text-teal-400 font-bangla mb-1">
              {isBN ? 'কর্মী, মার্চেন্ট ও কর্পোরেট নেটওয়ার্ক' : 'Worker, Merchant & Corporate Network'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white font-bangla tracking-tight">
              {activeTab === 'worker'
                ? isBN
                  ? 'দক্ষ কর্মী হিসেবে কাজ নিন বা প্রোফাইল খুলুন'
                  : 'Join as a Verified Skilled Worker'
                : isBN
                ? settings.b2bTitleBN
                : settings.b2bTitleEN}
            </h2>
          </div>

          <div
            className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-xs self-start md:self-auto"
            role="tablist"
            aria-label={isBN ? 'কর্মী বা ঠিকাদারি নির্বাচন' : 'Switch worker or B2B tab'}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'worker'}
              onClick={() => setActiveTab('worker')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla ${
                activeTab === 'worker'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>{isBN ? 'কর্মী নিবন্ধন' : 'For Workers'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'b2b'}
              onClick={() => setActiveTab('b2b')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla ${
                activeTab === 'b2b'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>{isBN ? 'ঠিকাদারি ও মার্চেন্ট' : 'B2B & Merchants'}</span>
            </button>
          </div>
        </div>

        {activeTab === 'worker' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-sm sm:text-base text-slate-800 dark:text-slate-200 font-bangla">
                {isBN
                  ? 'কয়েক মিনিটে প্রোফাইল খুলুন — সাধারণ নাগরিকের কাজের পাশাপাশি বাল্ক জনবল সরবরাহকারী ঠিকাদারি প্রজেক্টে সরাসরি যুক্ত হোন।'
                  : 'Open your verified profile in minutes so citizens and B2B contractors can hire you directly.'}
              </p>

              <ul className="space-y-2.5">
                {workerBenefits.map((b, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-slate-800 dark:text-slate-200 font-bangla"
                  >
                    <span className="w-5 h-5 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span>{isBN ? b.bn : b.en}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/auth?mode=register"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors font-bangla"
                >
                  <span>{isBN ? 'বিনা খরচে কর্মী অ্যাকাউন্ট খুলুন' : 'Create Free Worker Profile'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTab('b2b')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 hover:border-teal-600 text-slate-900 dark:text-slate-200 text-sm font-semibold transition-colors font-bangla cursor-pointer"
                >
                  <span>{isBN ? 'বাল্ক ঠিকাদারি ও মার্চেন্ট দেখুন' : 'Explore B2B & Merchants'}</span>
                </button>
              </div>
            </div>

            {/* Live Open Job Board Card */}
            <div className="lg:col-span-5">
              <div className="p-6 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-950 dark:text-white font-bangla">
                    <MessageSquare className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    <span>{isBN ? 'জব বোর্ডে চলমান কাজ' : 'Live Open Job Request'}</span>
                  </div>
                  <span className="text-xs font-bold text-teal-800 dark:text-teal-400 font-bangla">
                    {primaryLiveJob ? (isBN ? 'সক্রিয়' : 'Open') : (isBN ? 'লাইভ বোর্ড' : 'Live Board')}
                  </span>
                </div>

                {loadingJobs ? (
                  <div className="space-y-2.5 animate-pulse">
                    <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded w-3/4" />
                    <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/2" />
                    <div className="h-10 bg-slate-100 dark:bg-slate-800 rounded w-full" />
                  </div>
                ) : primaryLiveJob ? (
                  <div className="space-y-2">
                    <h3 className="text-base font-bold text-slate-950 dark:text-white font-bangla line-clamp-2">
                      {primaryLiveJob.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300 font-bangla">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-teal-700 dark:text-teal-400" />
                      <span>
                        {[primaryLiveJob.serviceArea, primaryLiveJob.district].filter(Boolean).join(', ') || (isBN ? 'বাংলাদেশ' : 'BD')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-teal-800 dark:text-teal-400 font-bold">
                        {primaryLiveJob.budget || (isBN ? 'আলোচনা সাপেক্ষে' : 'Negotiable')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{t('jobCategories', primaryLiveJob.category)}</span>
                    </div>
                    <p className="text-xs text-slate-800 dark:text-slate-200 font-bangla leading-relaxed line-clamp-2">
                      {primaryLiveJob.description}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <h3 className="text-base font-bold text-slate-950 dark:text-white font-bangla">
                      {isBN
                        ? 'নতুন কাজের অনুরোধ সরাসরি জব বোর্ডে যুক্ত হয়'
                        : 'New Local Jobs Publish Directly Here'}
                    </h3>
                    <p className="text-xs text-slate-800 dark:text-slate-200 font-bangla leading-relaxed">
                      {isBN
                        ? 'গ্রাহকরা কাজের চাহিদা দিলে যাচাইকৃত কর্মীরা সরাসরি ইন-অ্যাপ চ্যাটে কথা বলে কাজের প্রস্তাব দিতে পারেন।'
                        : 'When customers post requests, verified workers can discuss scope and send quotes via in-app chat.'}
                    </p>
                  </div>
                )}

                <div className="pt-2">
                  <Link
                    to="/jobs"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold transition-colors font-bangla"
                  >
                    <span>
                      {primaryLiveJob
                        ? isBN
                          ? 'প্রস্তাব দিন ও বিস্তারিত দেখুন'
                          : 'View Job & Send Quote'
                        : isBN
                        ? 'জব বোর্ডে সব কাজ দেখুন'
                        : 'Browse All Open Jobs'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-semibold leading-relaxed font-bangla max-w-2xl">
                {isBN ? settings.b2bDescBN : settings.b2bDescEN}
              </p>
              <button
                type="button"
                onClick={handleJumpToB2BInquiry}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla self-start"
              >
                <span>{isBN ? 'সরাসরি বাল্ক কর্মী অর্ডার ফর্মে যান →' : 'Jump to Bulk Order Form →'}</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {businessCards.slice(1).map((b) => {
                const Icon = b.icon;
                const cardInner = (
                  <>
                    <div
                      className={`absolute inset-0 bg-gradient-to-br ${b.gradient} opacity-90 group-hover:opacity-100 transition-opacity duration-300`}
                    />

                    <div className="relative text-left">
                      <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center mb-3 border border-white/20">
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <h3 className="text-base font-black tracking-tight mb-1.5 font-bangla text-white">
                        {isBN ? b.titleBN : b.titleEN}
                      </h3>
                      <p className="text-xs text-white/85 font-medium leading-relaxed font-bangla">
                        {isBN ? b.descBN : b.descEN}
                      </p>
                    </div>

                    <div className="relative flex items-center justify-between text-white text-xs font-black pt-3.5 border-t border-white/15 mt-3.5 font-bangla">
                      <span>{isBN ? b.ctaBN : b.ctaEN}</span>
                      <ArrowRight className="w-4 h-4 translate-x-0 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </>
                );

                return (
                  <Link
                    key={b.key}
                    to={b.to}
                    className="group relative overflow-hidden rounded-2xl p-5 bg-slate-900 border border-slate-800 text-white shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between bento-card-glow"
                  >
                    {cardInner}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default WorkerAndB2BHub;
