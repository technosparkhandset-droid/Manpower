import React from 'react';
import { Link } from 'react-router-dom';
import { Stethoscope, Smile, Ruler, Building2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const SpecialistZone: React.FC = () => {
  const { t, isBN } = useLanguage();

  const specialistsList = [
    {
      key: 'contractor',
      titleBN: 'ঠিকাদার ও বাল্ক কর্মী সাপ্লাই টিম',
      titleEN: 'Contractors & Bulk Worker Teams',
      subBN: 'ফ্যাক্টরি ও কনস্ট্রাকশন প্রজেক্ট সাপ্লাই',
      subEN: 'B2B Project & Factory Supply',
      icon: Building2,
      color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/30',
      tag: 'contractor',
    },
    {
      key: 'civilEngineer',
      titleBN: 'সিভিল ইঞ্জিনিয়ার ও সুপারভাইজার',
      titleEN: 'Civil Engineers & Supervisors',
      subBN: 'ডিজাইন, প্রজেক্ট ম্যানেজমেন্ট',
      subEN: 'Structural & Site Supervision',
      icon: Ruler,
      color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/20 border-amber-100 dark:border-amber-900/30',
      tag: 'civil_engineer',
    },
    {
      key: 'generalPhysician',
      titleBN: 'চিকিৎসক ও স্বাস্থ্যকর্মী',
      titleEN: 'Physicians & Medical Staff',
      subBN: 'স্বাস্থ্য পরামর্শ ও হোম কেয়ার',
      subEN: 'Medical & Home Care',
      icon: Stethoscope,
      color: 'text-red-500 bg-red-50 dark:bg-red-950/20 border-red-100 dark:border-red-900/30',
      tag: 'general_physician',
    },
    {
      key: 'dentist',
      titleBN: 'ডেন্টাল ও জরুরি সেবা বিশেষজ্ঞ',
      titleEN: 'Dental & Emergency Specialists',
      subBN: 'ক্লিনিক ও জরুরি সহায়তা',
      subEN: 'Dental & Urgent Support',
      icon: Smile,
      color: 'text-blue-500 bg-blue-50 dark:bg-blue-950/20 border-blue-100 dark:border-blue-900/30',
      tag: 'dentist_specialist',
    },
  ];

  return (
    <section
      className="py-12 bg-gray-50 dark:bg-gray-905 transition-colors duration-300 border-b border-gray-100 dark:border-gray-800"
      id="specialist-zone"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <span className="inline-block px-2.5 py-1 text-[10px] font-black tracking-widest text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/30 rounded-lg mb-2 uppercase border border-teal-100/50 dark:border-teal-800/35 font-bangla">
            {isBN ? 'বিশেষজ্ঞ ও ঠিকাদারি জোন' : t('specialists.sectionTitle')}
          </span>
          <h2 className="text-2xl font-black text-gray-900 dark:text-white font-bangla mb-1.5 md:text-3xl">
            {t('specialists.sectionTitle')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-semibold max-w-xl mx-auto font-bangla">
            {t('specialists.sectionSub')}
          </p>
        </div>

        {/* Specialists Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {specialistsList.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.key}
                className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col justify-between items-center text-center shadow-sm hover:shadow-lg bento-card-glow transition-all duration-300 min-h-[200px]"
              >
                <div className="flex flex-col items-center">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center border shadow-inner mb-4 ${item.color}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-black text-gray-950 dark:text-white mb-1 font-bangla">
                    {isBN ? item.titleBN : item.titleEN}
                  </h3>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400 font-semibold mb-4 font-bangla">
                    {isBN ? item.subBN : item.subEN}
                  </span>
                </div>

                <Link
                  to={`/workers?category=${item.tag}`}
                  className="w-full text-center py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/20 hover:bg-teal-700 hover:text-white transition-all border border-teal-100 dark:border-teal-900/35 font-bangla"
                >
                  {t('common.viewAll')}
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default SpecialistZone;
