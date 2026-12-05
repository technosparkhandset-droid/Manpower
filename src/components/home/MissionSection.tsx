import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Handshake, Building2, ArrowRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';

const hasBengali = (str?: string) => Boolean(str && /[\u0980-\u09FF]/.test(str));

const MissionSection: React.FC = () => {
  const { isBN } = useLanguage();
  const { settings } = useSiteSettings();

  const kicker = isBN
    ? hasBengali(settings.missionKickerBN)
      ? settings.missionKickerBN
      : 'আমাদের লক্ষ্য ও ঠিকাদারি সেবা'
    : settings.missionKickerEN || 'Our Mission & Contracting Service';

  const title = isBN
    ? hasBengali(settings.missionTitleBN)
      ? settings.missionTitleBN
      : 'মানুষের সেবায় দক্ষ কর্মী এবং কর্পোরেট ঠিকাদারি নেটওয়ার্কের সেতুবন্ধন।'
    : settings.missionTitleEN || 'Empowering Community Workers & B2B Manpower Contracting.';

  const body = isBN
    ? hasBengali(settings.missionBodyBN)
      ? settings.missionBodyBN
      : 'ম্যানপাওয়ার হাব মানুষের উপকারে সম্পূর্ণ অলাভজনক ডিজিটাল প্ল্যাটফর্ম হিসেবে কুষ্টিয়া ও সারা দেশের যাচাইকৃত কর্মী এবং গ্রাহকদের সরাসরি যুক্ত করছে। একইসাথে আমাদের যাচাইকৃত জনশক্তি নেটওয়ার্কের মাধ্যমে বড় ও মাঝারি ঠিকাদারি প্রতিষ্ঠান ও কোম্পানিকে কমিশন-ভিত্তিক নির্দিষ্ট দক্ষতার বাল্ক ম্যানপাওয়ার সরবরাহ করা হচ্ছে।'
    : settings.missionBodyEN ||
      'Manpower Hub connects everyday citizens with verified local workers on a non-profit basis while also delivering commission-based bulk skilled manpower to contractors and enterprises nationwide.';

  const pillars = [
    {
      icon: ShieldCheck,
      titleBN: 'অলাভজনক জনসেবা ও যাচাইকৃত পরিচয়',
      titleEN: 'Non-Profit Service & Verified Identity',
      descBN: 'NID ও দক্ষতা যাচাইয়ের মাধ্যমে সাধারণ মানুষের জন্য নিরাপদ ও বিনামূল্যের কর্মী নেটওয়ার্ক।',
      descEN: 'Operating as a non-profit platform connecting everyday citizens with NID-verified skilled workers.',
    },
    {
      icon: Handshake,
      titleBN: 'সুরক্ষিত টু-ওয়ে চ্যাট ও কল নিয়ন্ত্রণ',
      titleEN: 'Protected Chat & Admin-Gated Calling',
      descBN: 'চ্যাটে নম্বর আদান-প্রদান সুরক্ষিত রেখে অ্যাডমিনের অনুমতিক্রমে নিরাপদ ও নির্ভরযোগ্য যোগাযোগ ব্যবস্থা।',
      descEN: 'Phone numbers stay protected in chat until admin approval ensures safe, verified connections.',
    },
    {
      icon: Building2,
      titleBN: 'কর্পোরেট ঠিকাদারি ও বাল্ক ম্যানপাওয়ার',
      titleEN: 'B2B Contracting & Bulk Supply',
      descBN: 'কমিশন-ভিত্তিক ছোট ও বড় ঠিকাদারি প্রতিষ্ঠান এবং কোম্পানিকে চাহিদা অনুযায়ী নির্দিষ্ট দক্ষতার বাল্ক কর্মী সরবরাহ ব্যবস্থা।',
      descEN: 'Commission-based B2B contracting supplying custom bulk specialized workers to companies & contractors.',
    },
  ];

  return (
    <section
      id="our-mission-section"
      className="py-14 md:py-16 bg-slate-50 dark:bg-gray-900 border-y border-gray-200 dark:border-gray-800 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Mission Statement */}
          <div className="lg:col-span-7">
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-3 font-bangla">
              {kicker}
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight leading-snug mb-4 font-bangla">
              {title}
            </h2>
            <p className="text-sm sm:text-base text-slate-800 dark:text-slate-200 leading-relaxed mb-6 font-bangla">
              {body}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/register?mode=b2b"
                className="inline-flex items-center gap-2 px-5 py-3 bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold rounded-xl shadow-sm transition-colors font-bangla"
              >
                <span>{isBN ? 'বাল্ক কর্মী ও ঠিকাদারি টিম অনুরোধ' : 'Request B2B Contracting Team'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/workers"
                className="inline-flex items-center gap-2 px-5 py-3 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 text-sm font-bold rounded-xl transition-colors font-bangla"
              >
                <span>{isBN ? 'ডিরেক্টরি ব্রাউজ করুন' : 'Browse Directory'}</span>
              </Link>
            </div>
          </div>

          {/* 3 Verification & B2B Vision Pillars */}
          <div className="lg:col-span-5 grid grid-cols-1 gap-3.5">
            {pillars.map((item, idx) => {
              const IconComp = item.icon;
              return (
                <div
                  key={idx}
                  className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 flex items-start gap-3.5 shadow-xs"
                >
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center shrink-0">
                    <IconComp className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-950 dark:text-white mb-0.5 font-bangla">
                      {isBN ? item.titleBN : item.titleEN}
                    </h3>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-bangla">
                      {isBN ? item.descBN : item.descEN}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default MissionSection;
