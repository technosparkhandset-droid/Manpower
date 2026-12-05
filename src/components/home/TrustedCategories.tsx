import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HardHat,
  Zap,
  Droplets,
  Flame,
  Laptop,
  Wrench,
  Home,
  Car,
  Paintbrush,
  ShieldCheck,
  Sprout,
  Truck,
  Briefcase,
  HeartPulse,
  GraduationCap,
  Building2,
  Hammer,
  Stethoscope,
  Smile,
  Ruler,
  Store,
  ShoppingBag,
  Pill,
  Handshake,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { groupCategories } from '../../data/categoryCatalog';

const ICON_MAP: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string }> = {
  mason: { icon: HardHat, color: 'bg-orange-500' },
  construction: { icon: HardHat, color: 'bg-orange-500' },
  electrician: { icon: Zap, color: 'bg-amber-500' },
  plumber: { icon: Droplets, color: 'bg-blue-500' },
  welder: { icon: Flame, color: 'bg-rose-500' },
  painter: { icon: Paintbrush, color: 'bg-orange-600' },
  carpenter: { icon: Hammer, color: 'bg-amber-700' },
  technical_repair: { icon: Wrench, color: 'bg-cyan-600' },
  digital_service: { icon: Laptop, color: 'bg-slate-700' },
  cleaner: { icon: Home, color: 'bg-emerald-500' },
  driver: { icon: Car, color: 'bg-indigo-600' },
  delivery: { icon: Truck, color: 'bg-emerald-600' },
  security_guard: { icon: ShieldCheck, color: 'bg-rose-600' },
  gardener: { icon: Sprout, color: 'bg-green-600' },
  office_support: { icon: Briefcase, color: 'bg-indigo-500' },
  general_physician: { icon: Stethoscope, color: 'bg-red-500' },
  dentist_specialist: { icon: Smile, color: 'bg-sky-600' },
  civil_engineer: { icon: Ruler, color: 'bg-amber-600' },
  emergency_services: { icon: HeartPulse, color: 'bg-red-600' },
  training_development: { icon: GraduationCap, color: 'bg-teal-600' },
  contractor: { icon: Building2, color: 'bg-emerald-700' },
  hardware_service_center: { icon: Store, color: 'bg-slate-800' },
  grocery_retail: { icon: ShoppingBag, color: 'bg-teal-700' },
  pharmacy_medicine: { icon: Pill, color: 'bg-rose-700' },
  business_partnership: { icon: Handshake, color: 'bg-indigo-700' },
};

const TrustedCategories: React.FC = () => {
  const { t, isBN } = useLanguage();
  const { settings } = useSiteSettings();
  const grouped = groupCategories(settings.dynamicCategories);
  const [activeGroupKey, setActiveGroupKey] = useState<string>(grouped[0]?.group.key || 'trades');

  const activeGroup =
    grouped.find((g) => g.group.key === activeGroupKey) || grouped[0];

  return (
    <section
      className="py-12 bg-white dark:bg-gray-905 transition-colors duration-300 border-b border-gray-100 dark:border-gray-800"
      id="trusted-categories"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="text-center">
          <p className="text-xs font-bold tracking-wide text-teal-800 dark:text-teal-400 mb-1.5 font-bangla">
            {isBN ? 'ধরণ অনুযায়ী সকল দক্ষতা, বিশেষজ্ঞ ও সেবা' : 'Categorized Trades, Specialists & Services'}
          </p>
          <h2 className="text-2xl font-black text-gray-950 dark:text-white font-bangla mb-1.5 md:text-3xl">
            {t('categories.sectionTitle')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-semibold max-w-2xl mx-auto font-bangla">
            {isBN
              ? 'সাধারণ গৃহস্থালি ও টেকনিক্যাল কাজ থেকে শুরু করে চিকিৎসক, ইঞ্জিনিয়ার, মার্চেন্ট ও বাল্ক কর্মী ঠিকাদারি — ট্যাব থেকে বিভাগ বেছে নিন।'
              : 'Pick a tab below — from daily trades and support staff to engineers, doctors, merchants, and bulk contracting.'}
          </p>
        </div>

        {/* Interactive Compact Group Tabs (prevents long homepage stacking) */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {grouped.map(({ group, items }) => {
            const active = activeGroup?.group.key === group.key;
            return (
              <button
                key={group.key}
                type="button"
                onClick={() => setActiveGroupKey(group.key)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold font-bangla transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-teal-700 text-white border-teal-700 shadow-xs'
                    : 'bg-slate-50 dark:bg-gray-850 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-600'
                }`}
              >
                {isBN ? group.titleBN : group.titleEN}{' '}
                <span className="opacity-80 tabular-nums">
                  ({isBN ? items.length.toLocaleString('bn-BD') : items.length})
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Tab Categories Grid */}
        {activeGroup && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {activeGroup.items.map((cat) => {
              const meta = ICON_MAP[cat.key] || { icon: Briefcase, color: 'bg-teal-600' };
              const Icon = meta.icon;
              const subs = isBN ? cat.subCategoriesBN : cat.subCategoriesEN;
              return (
                <Link
                  key={cat.key}
                  to={`/workers?category=${encodeURIComponent(cat.key)}`}
                  className="flex flex-col justify-between p-4 bg-gray-50 dark:bg-gray-850 rounded-2xl border border-gray-200/80 dark:border-gray-800 hover:border-teal-600 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md bento-card-glow group"
                >
                  <div>
                    <div
                      className={`w-10 h-10 rounded-xl ${meta.color} text-white flex items-center justify-center mb-3 shadow-sm transition-transform group-hover:scale-105`}
                    >
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <h4 className="text-sm font-black text-gray-950 dark:text-white leading-snug font-bangla mb-1">
                      {isBN ? cat.labelBN : cat.labelEN}
                    </h4>
                    {subs && subs.length > 0 && (
                      <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla leading-relaxed">
                        {subs.join(' · ')}
                      </p>
                    )}
                  </div>
                  <span className="mt-3 text-xs font-bold text-teal-800 dark:text-teal-400 font-bangla inline-flex items-center gap-1">
                    {isBN ? 'কর্মী দেখুন →' : 'Browse workers →'}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default TrustedCategories;
