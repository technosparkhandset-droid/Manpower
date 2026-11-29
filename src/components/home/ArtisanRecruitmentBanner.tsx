import React from 'react';
import { Link } from 'react-router-dom';
import { Check, ArrowRight, MessageSquare, MapPin } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const ArtisanRecruitmentBanner: React.FC = () => {
  const { isBN } = useLanguage();

  const benefits = [
    {
      bn: 'অলাভজনক প্ল্যাটফর্মে সম্পূর্ণ বিনা খরচে যাচাইকৃত কর্মী প্রোফাইল খুলুন',
      en: 'Open your verified worker profile free of charge on our community platform',
    },
    {
      bn: 'কুষ্টিয়াসহ নিকটবর্তী এলাকার সাধারণ মানুষ ও কোম্পানি আপনার দক্ষতা দেখে যোগাযোগ করবেন',
      en: 'Local citizens and companies in Kushtia and nearby districts discover your skills',
    },
    {
      bn: 'ভবিষ্যৎ ঠিকাদারি নেটওয়ার্কে বাল্ক কর্মী টিমে যুক্ত হয়ে নিয়মিত বড় প্রজেক্টে কাজ করার সুযোগ',
      en: 'Join our upcoming B2B contractor teams for steady bulk project work',
    },
  ];

  return (
    <section
      className="py-12 sm:py-16 bg-slate-50 dark:bg-gray-950 border-b border-slate-200/80 dark:border-slate-800"
      id="for-artisans"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-7 space-y-5">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white font-bangla tracking-tight">
              {isBN ? 'দক্ষ কর্মী বা ঠিকাদারি টিম হিসেবে যুক্ত হোন' : 'Do You Work in Skilled Trades or Contracting?'}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 font-bangla">
              {isBN
                ? 'কয়েক মিনিটে প্রোফাইল খুলুন — সাধারণ নাগরিকের কাজের পাশাপাশি ভবিষ্যৎ বাল্ক জনবল সরবরাহকারী ঠিকাদারি প্রজেক্টের জন্য প্রস্তুত থাকুন।'
                : 'Open your verified profile in minutes so citizens and B2B contractors can hire you directly.'}
            </p>

            <ul className="space-y-2.5">
              {benefits.map((b, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300 font-bangla"
                >
                  <span className="w-5 h-5 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0 mt-0.5">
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
                <span>{isBN ? 'কর্মী হিসেবে যোগ দিন' : 'Join as a Worker'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-gray-850 hover:border-teal-600 text-slate-800 dark:text-slate-200 text-sm font-semibold transition-colors font-bangla"
              >
                <span>{isBN ? 'ব্যবসায়িক পার্টনারশিপ ও ঠিকাদারি' : 'Merchant & B2B Contracting'}</span>
              </Link>
            </div>
          </div>

          {/* Right Preview Card: Incoming Job Request */}
          <div className="lg:col-span-5">
            <div className="p-6 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white font-bangla">
                  <MessageSquare className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                  <span>{isBN ? 'লাইভ জব বোর্ডে নতুন কাজ' : 'Live Job Board Request'}</span>
                </div>
                <span className="text-xs font-mono font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                  LIVE
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="text-base font-bold text-slate-950 dark:text-white font-bangla">
                  {isBN
                    ? 'ভবন ওয়্যারিং, এসি ও প্লাম্বিং সার্ভিস'
                    : 'Electrical Wiring, AC & Plumbing Service'}
                </h3>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-bangla">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{isBN ? 'ভেড়ামারা, কুষ্টিয়া · আলোচনা সাপেক্ষ' : 'Bheramara, Kushtia · Negotiable'}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-bangla leading-relaxed">
                  {isBN
                    ? 'ইন-অ্যাপ চ্যাটে সরাসরি কথা বলুন ও কাজের প্রস্তাব দিন। প্রয়োজনে অ্যাডমিনের অনুমোদনে কল নম্বর আনলক হবে।'
                    : 'Chat directly inside the app and submit offers. Phone numbers unlock via admin-approved call requests.'}
                </p>
              </div>

              <div className="pt-2 flex items-center gap-3">
                <Link
                  to="/jobs"
                  className="flex-1 text-center py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold transition-colors font-bangla"
                >
                  {isBN ? 'কাজ ও চ্যাট দেখুন' : 'View Jobs & Chat'}
                </Link>
                <Link
                  to="/register"
                  className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors font-bangla"
                >
                  {isBN ? 'ঠিকাদারি' : 'Contracting'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ArtisanRecruitmentBanner;
