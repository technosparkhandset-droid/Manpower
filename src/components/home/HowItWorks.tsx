import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import PWAInstallButton from '../common/PWAInstallButton';

const HowItWorks: React.FC = () => {
  const { isBN } = useLanguage();
  const [audience, setAudience] = useState<'customer' | 'artisan'>('customer');

  const customerSteps = [
    {
      num: '১',
      numEN: '1',
      emoji: '🔍',
      titleBN: 'খুঁজুন',
      titleEN: 'Search',
      subtitleBN: 'কাজের ধরন ও এলাকা বেছে যাচাইকৃত কর্মী দেখুন।',
      subtitleEN: 'Pick your service category and local area.',
    },
    {
      num: '২',
      numEN: '2',
      emoji: '💬',
      titleBN: 'নিরাপদ চ্যাট ও কল',
      titleEN: 'Safe Chat & Call',
      subtitleBN: 'ইন-অ্যাপ চ্যাটে কথা বলুন, প্রয়োজনে কল রিকোয়েস্ট পাঠান।',
      subtitleEN: 'Chat inside the app and send verified call requests.',
    },
    {
      num: '৩',
      numEN: '3',
      emoji: '🛠️',
      titleBN: 'কাজ সম্পন্ন',
      titleEN: 'Get It Done',
      subtitleBN: 'বাসায়, সাইটে বা কর্মীর ওয়ার্কশপে কাজ করান।',
      subtitleEN: 'Complete the work at home, site, or workshop.',
    },
    {
      num: '৪',
      numEN: '4',
      emoji: '⭐',
      titleBN: 'রিভিউ দিন',
      titleEN: 'Leave a Review',
      subtitleBN: 'কাজের মান জানিয়ে রেটিং দিন, অন্যদের সাহায্য করুন।',
      subtitleEN: 'Rate the completed job to help future clients.',
    },
  ];

  const artisanSteps = [
    {
      num: '১',
      numEN: '1',
      emoji: '📝',
      titleBN: 'কর্মী নিবন্ধন',
      titleEN: 'Worker Sign Up',
      subtitleBN: 'বিনা খরচে দ্রুত প্রোফাইল ও দক্ষতা যুক্ত করুন।',
      subtitleEN: 'Create your free profile and trade skills.',
    },
    {
      num: '২',
      numEN: '2',
      emoji: '🛡️',
      titleBN: 'পরিচয় যাচাই',
      titleEN: 'Verification',
      subtitleBN: 'NID যাচাই সম্পন্ন করে আস্থার ব্যাজ অর্জন করুন।',
      subtitleEN: 'Complete NID verification to earn trust badges.',
    },
    {
      num: '৩',
      numEN: '3',
      emoji: '📋',
      titleBN: 'কাজ খুঁজুন',
      titleEN: 'Browse Jobs',
      subtitleBN: 'আপনার এলাকার লাইভ জব বোর্ড থেকে কাজ দেখুন।',
      subtitleEN: 'Discover live local requests on the Job Board.',
    },
    {
      num: '৪',
      numEN: '4',
      emoji: '💬',
      titleBN: 'সরাসরি যোগাযোগ',
      titleEN: 'Direct Inbox',
      subtitleBN: 'নিরাপদ ইন-অ্যাপ চ্যাটে কাজের শর্ত ও মজুরি ঠিক করুন।',
      subtitleEN: 'Negotiate scope and wages via protected chat.',
    },
    {
      num: '৫',
      numEN: '5',
      emoji: '🤝',
      titleBN: 'বাল্ক ঠিকাদারি টিম',
      titleEN: 'Bulk Contracting',
      subtitleBN: 'রিভিউ বাড়িয়ে বড় প্রজেক্ট ও বাল্ক কর্মী টিমে যুক্ত হোন।',
      subtitleEN: 'Grow ratings and join B2B bulk contracting teams.',
    },
  ];

  const activeSteps = audience === 'customer' ? customerSteps : artisanSteps;

  return (
    <section
      className="py-10 sm:py-12 bg-white dark:bg-gray-905 transition-colors duration-300 border-b border-slate-200/80 dark:border-slate-800"
      id="how-it-works-section"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Compact Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div className="space-y-1 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white font-bangla tracking-tight">
              {isBN ? 'কীভাবে কাজ করে?' : 'How It Works?'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-bangla">
              {isBN
                ? 'গ্রাহক, কর্মী বা ঠিকাদারি প্রতিষ্ঠান — সহজ কয়েকটি ধাপে নিরাপদ সংযোগ।'
                : 'Simple, verified steps for citizens, workers, and contractors.'}
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setAudience('customer')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla ${
                audience === 'customer'
                  ? 'bg-white dark:bg-gray-850 text-slate-950 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {isBN ? 'কর্মী খুঁজছেন?' : 'For Customers'}
            </button>
            <button
              type="button"
              onClick={() => setAudience('artisan')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla ${
                audience === 'artisan'
                  ? 'bg-white dark:bg-gray-850 text-slate-950 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {isBN ? 'কর্মী হিসেবে' : 'For Workers'}
            </button>
          </div>
        </div>

        {/* Compact Animated Emoji Steps Grid */}
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            audience === 'customer' ? 'lg:grid-cols-4' : 'lg:grid-cols-5'
          } gap-3.5 sm:gap-4 mb-6`}
        >
          {activeSteps.map((st, idx) => (
            <div
              key={idx}
              className="group p-4 bg-slate-50/80 dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-teal-600 dark:hover:border-teal-500 transition-all duration-300 flex flex-col justify-between gap-3 bento-card-glow"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-sm font-extrabold text-teal-700 dark:text-teal-400 font-bangla tabular-nums">
                  {isBN ? st.num : st.numEN}
                </span>
                <span
                  aria-hidden="true"
                  className="text-2xl leading-none select-none inline-block transition-transform duration-300 group-hover:scale-125 group-hover:-translate-y-1 animate-pulse"
                >
                  {st.emoji}
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white font-bangla">
                  {isBN ? st.titleBN : st.titleEN}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-bangla leading-relaxed">
                  {isBN ? st.subtitleBN : st.subtitleEN}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Actions: Find Workers + 1-Click Offline PWA Install */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Link
            to="/workers"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold transition-colors font-bangla"
          >
            <span>{isBN ? 'কর্মী খুঁজুন' : 'Find Workers'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <PWAInstallButton />
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
