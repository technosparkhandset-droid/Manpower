import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Store, Users, ArrowRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';

const MerchantHub: React.FC = () => {
  const { isBN } = useLanguage();
  const { settings } = useSiteSettings();

  const businessCards = [
    {
      key: 'contractors',
      icon: Building2,
      gradient: 'from-teal-700 to-emerald-800',
      to: '/register?mode=b2b',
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
      to: '/workers?category=grocery_retail',
      titleBN: 'দোকান, ডেলিভারি ও কর্পোরেট সাপোর্ট',
      titleEN: 'Retail, Delivery & Corporate Support',
      descBN: 'কুষ্টিয়াসহ ৬৪ জেলার গ্রোসারি, ফার্মেসি, জমি জরিপ ও অফিস সাপোর্ট সেবাদানকারীদের ডিরেক্টরি।',
      descEN: 'Browse local merchants, pharmacies, land surveyors, and corporate support teams across 64 districts.',
      ctaBN: 'সব মার্চেন্ট দেখুন',
      ctaEN: 'Browse Directory',
    },
  ];

  return (
    <section
      className="py-12 bg-white dark:bg-gray-905 transition-colors duration-300 border-b border-gray-100 dark:border-gray-800"
      id="merchant-hub-section"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8 max-w-3xl mx-auto">
          <span className="inline-block px-2.5 py-1 text-[10px] font-black tracking-widest text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/30 rounded-lg mb-2 uppercase border border-teal-100/50 dark:border-teal-800/35 font-bangla">
            {isBN ? 'মার্চেন্ট ও ভবিষ্যৎ ঠিকাদারি রোডম্যাপ' : 'Merchant & B2B Contracting Hub'}
          </span>
          <h2 className="text-2xl font-black text-gray-900 dark:text-white font-bangla mb-2 md:text-3xl">
            {isBN ? settings.b2bTitleBN : settings.b2bTitleEN}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-semibold leading-relaxed font-bangla">
            {isBN ? settings.b2bDescBN : settings.b2bDescEN}
          </p>
        </div>

        {/* Business Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {businessCards.map((b) => {
            const Icon = b.icon;
            return (
              <Link
                key={b.key}
                to={b.to}
                className="group relative overflow-hidden rounded-2xl p-6 bg-slate-900 border border-slate-800 text-white shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 min-h-[195px] flex flex-col justify-between bento-card-glow"
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${b.gradient} opacity-90 group-hover:opacity-100 transition-opacity duration-300`}
                />

                <div className="relative">
                  <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center mb-3.5 border border-white/20">
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-base font-black tracking-tight mb-1.5 font-bangla text-white">
                    {isBN ? b.titleBN : b.titleEN}
                  </h3>
                  <p className="text-xs text-white/85 font-medium leading-relaxed font-bangla">
                    {isBN ? b.descBN : b.descEN}
                  </p>
                </div>

                <div className="relative flex items-center justify-between text-white text-xs font-black pt-4 border-t border-white/15 mt-4 font-bangla">
                  <span>{isBN ? b.ctaBN : b.ctaEN}</span>
                  <ArrowRight className="w-4 h-4 translate-x-0 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default MerchantHub;
