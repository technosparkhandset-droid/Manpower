import React, { useState } from 'react';
import {
  Globe,
  RotateCcw,
  Save,
  Loader2,
  Plus,
  Trash2,
  ShieldAlert,
  AlertCircle,
} from 'lucide-react';
import { SiteSettings } from '../../types';

interface AdminCmsManagerProps {
  isBN: boolean;
  cmsForm: SiteSettings;
  setCmsForm: React.Dispatch<React.SetStateAction<SiteSettings>>;
  cmsSaving: boolean;
  isDirty: boolean;
  adminProfiles: any[];
  onSaveCms: (e: React.FormEvent) => void;
  onRequestResetCmsDefaults: () => void;
  onRequestDatabaseReset: () => void;
  dbResetting: boolean;
  onSwitchAdminTab: (tab: string) => void;
}

type CmsSubSection = 'branding' | 'featured' | 'contact' | 'reset';

const AdminCmsManager: React.FC<AdminCmsManagerProps> = ({
  isBN,
  cmsForm,
  setCmsForm,
  cmsSaving,
  isDirty,
  adminProfiles,
  onSaveCms,
  onRequestResetCmsDefaults,
  onRequestDatabaseReset,
  dbResetting,
  onSwitchAdminTab,
}) => {
  const [cmsSection, setCmsSection] = useState<CmsSubSection>('branding');

  return (
    <form onSubmit={onSaveCms} className="space-y-5 animate-fade-in" id="admin-cms-panel">
      {/* Top Action Bar */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white rounded-2xl border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm sm:text-base font-black text-white font-bangla flex items-center gap-2">
              <Globe className="w-5 h-5 text-teal-400 shrink-0" />
              <span>
                {isBN
                  ? 'ওয়েবসাইট CMS ও কন্টেন্ট কন্ট্রোল'
                  : 'Website CMS & Content Control'}
              </span>
            </h2>
            {isDirty && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold font-bangla">
                <AlertCircle className="w-3 h-3" />
                <span>{isBN ? 'অসংরক্ষিত পরিবর্তন রয়েছে' : 'Unsaved Changes'}</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-300 font-bangla mt-0.5">
            {isBN
              ? 'ব্র্যান্ড, ফিচার্ড কর্মী, যোগাযোগ বা ডেটাবেস রিসেট অংশ আলাদাভাবে সম্পাদনা ও সেভ করুন।'
              : 'Edit branding, featured workers, contact settings, or reset utilities.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRequestResetCmsDefaults}
            disabled={cmsSaving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-100 cursor-pointer font-bangla"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isBN ? 'ডিফল্ট রিসেট' : 'Reset Defaults'}</span>
          </button>
          <button
            type="submit"
            disabled={cmsSaving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60 font-bangla"
          >
            {cmsSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{isBN ? 'সব পরিবর্তন লাইভ সেভ করুন' : 'Save & Publish Live'}</span>
          </button>
        </div>
      </div>

      {/* 4 Clean Sub-Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {([
          ['branding', isBN ? '১. ব্র্যান্ড ও মিশন' : '1. Branding & Mission'],
          ['featured', isBN ? '২. ফিচার্ড ও রিভিউ' : '2. Featured & Reviews'],
          ['contact', isBN ? '৩. যোগাযোগ ও মেনু' : '3. Contact & Menu'],
          ['reset', isBN ? '৪. ডেটাবেস রিসেট' : '4. Database Reset'],
        ] as [CmsSubSection, string][]).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setCmsSection(key)}
            className={`shrink-0 whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer border transition-colors font-bangla ${
              cmsSection === key
                ? key === 'reset'
                  ? 'bg-rose-600 border-rose-600 text-white'
                  : 'bg-teal-700 border-teal-700 text-white'
                : 'bg-white dark:bg-gray-850 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-teal-500/40'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Sub-Tab 1: Branding & Mission */}
      {cmsSection === 'branding' && (
        <div className="space-y-5">
          <div className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 border-b border-gray-100 dark:border-gray-800 pb-2.5 font-bangla">
              ১. প্ল্যাটফর্ম ব্র্যান্ড, ব্যাজ ও হিরো সেকশন
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  ব্র্যান্ড নাম (বাংলা)
                </label>
                <input
                  type="text"
                  value={cmsForm.brandNameBN}
                  onChange={(e) => setCmsForm((prev) => ({ ...prev, brandNameBN: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Brand Name (English)
                </label>
                <input
                  type="text"
                  value={cmsForm.brandNameEN}
                  onChange={(e) => setCmsForm((prev) => ({ ...prev, brandNameEN: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  প্ল্যাটফর্ম ব্যাজ (বাংলা)
                </label>
                <input
                  type="text"
                  value={cmsForm.platformBadgeBN}
                  onChange={(e) => setCmsForm((prev) => ({ ...prev, platformBadgeBN: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Platform Badge (English)
                </label>
                <input
                  type="text"
                  value={cmsForm.platformBadgeEN}
                  onChange={(e) => setCmsForm((prev) => ({ ...prev, platformBadgeEN: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  হিরো প্রধান শিরোনাম (বাংলা)
                </label>
                <input
                  type="text"
                  value={cmsForm.heroTitleBN}
                  onChange={(e) => setCmsForm((prev) => ({ ...prev, heroTitleBN: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Hero Title (English)
                </label>
                <input
                  type="text"
                  value={cmsForm.heroTitleEN}
                  onChange={(e) => setCmsForm((prev) => ({ ...prev, heroTitleEN: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  হিরো সাব-টাইটেল (বাংলা)
                </label>
                <textarea
                  rows={2}
                  value={cmsForm.heroSubtitleBN}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, heroSubtitleBN: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Hero Subtitle (English)
                </label>
                <textarea
                  rows={2}
                  value={cmsForm.heroSubtitleEN}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, heroSubtitleEN: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  হিরো নিচের বর্ণনা (বাংলা)
                </label>
                <input
                  type="text"
                  value={cmsForm.heroSubDescBN}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, heroSubDescBN: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Hero Sub-Description (English)
                </label>
                <input
                  type="text"
                  value={cmsForm.heroSubDescEN}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, heroSubDescEN: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 border-b border-gray-100 dark:border-gray-800 pb-2.5 font-bangla">
              ২. আমাদের লক্ষ্য (Mission Section)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  সেকশন লেবেল (বাংলা)
                </label>
                <input
                  type="text"
                  value={cmsForm.missionKickerBN}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, missionKickerBN: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Section Kicker (English)
                </label>
                <input
                  type="text"
                  value={cmsForm.missionKickerEN}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, missionKickerEN: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  লক্ষ্য শিরোনাম (বাংলা)
                </label>
                <input
                  type="text"
                  value={cmsForm.missionTitleBN}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, missionTitleBN: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Mission Title (English)
                </label>
                <input
                  type="text"
                  value={cmsForm.missionTitleEN}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, missionTitleEN: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  লক্ষ্যের বিস্তারিত বিবরণ (বাংলা)
                </label>
                <textarea
                  rows={3}
                  value={cmsForm.missionBodyBN}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, missionBodyBN: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Mission Body (English)
                </label>
                <textarea
                  rows={3}
                  value={cmsForm.missionBodyEN}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, missionBodyEN: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 font-bangla">
              {isBN
                ? 'প্রাইসিং, সেকশন Show/Hide, ক্যাটাগরি ও এলাকা নিয়ন্ত্রণের জন্য পাশের ট্যাবগুলো ব্যবহার করুন:'
                : 'Manage section visibility, pricing flags, categories, and areas in dedicated tabs:'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onSwitchAdminTab('plugins')}
                className="px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-xs font-bold hover:bg-teal-100 cursor-pointer font-bangla"
              >
                ফিচার ও প্লাগইন →
              </button>
              <button
                type="button"
                onClick={() => onSwitchAdminTab('categories')}
                className="px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-100 cursor-pointer font-bangla"
              >
                ক্যাটাগরি ও এলাকা →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 2: Featured Workers & Testimonials */}
      {cmsSection === 'featured' && (
        <div className="space-y-5">
          <div className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 border-b border-gray-100 dark:border-gray-800 pb-2.5 font-bangla">
              ফিচার্ড কর্মী সেকশন ও প্রোফাইল নির্বাচন
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  ফিচার্ড শিরোনাম (বাংলা)
                </label>
                <input
                  type="text"
                  value={cmsForm.featuredTitleBN}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, featuredTitleBN: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Featured Title (English)
                </label>
                <input
                  type="text"
                  value={cmsForm.featuredTitleEN}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, featuredTitleEN: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  ফিচার্ড সাব-টাইটেল (বাংলা)
                </label>
                <input
                  type="text"
                  value={cmsForm.featuredSubtitleBN}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, featuredSubtitleBN: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Featured Subtitle (English)
                </label>
                <input
                  type="text"
                  value={cmsForm.featuredSubtitleEN}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, featuredSubtitleEN: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-2 font-bangla">
                হোমপেজে কোন কর্মীরা সবার আগে দেখাবে তা সিলেক্ট করুন:
              </label>
              <div className="flex flex-wrap gap-2 max-h-44 overflow-y-auto p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700">
                {adminProfiles
                  .filter((p) => p.role !== 'admin' && p.isPublic && p.verification?.approved !== false)
                  .map((p) => {
                    const selected = (cmsForm.featuredProfileSlugs || []).includes(p.slug);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setCmsForm((prev) => {
                            const curr = prev.featuredProfileSlugs || [];
                            const next = curr.includes(p.slug)
                              ? curr.filter((s) => s !== p.slug)
                              : [...curr, p.slug];
                            return { ...prev, featuredProfileSlugs: next };
                          });
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer font-bangla ${
                          selected
                            ? 'bg-teal-700 text-white'
                            : 'bg-white dark:bg-gray-800 text-slate-700 dark:text-slate-300 border border-gray-200 dark:border-gray-700'
                        }`}
                      >
                        {selected ? '✓ ' : '+ '}
                        {p.fullName}
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>

          <div className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-2.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 font-bangla">
                গ্রাহকদের রিভিউ ও টেস্টিমোনিয়াল ({(cmsForm.testimonials || []).length}টি)
              </h3>
              <button
                type="button"
                onClick={() =>
                  setCmsForm((prev) => ({
                    ...prev,
                    testimonials: [
                      ...(prev.testimonials || []),
                      {
                        id: `t_${Date.now()}`,
                        quote: '“চমৎকার ও সময়মতো কাজ পেয়েছি।”',
                        customer: 'নতুন গ্রাহক',
                        category: 'ইলেকট্রিক',
                        artisan: 'যাচাইকৃত কর্মী',
                        query: 'category=electrician',
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-bold cursor-pointer font-bangla"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>নতুন রিভিউ</span>
              </button>
            </div>

            <div className="space-y-3">
              {(cmsForm.testimonials || []).map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                >
                  <input
                    type="text"
                    value={item.quote}
                    onChange={(e) =>
                      setCmsForm((prev) => {
                        const next = [...(prev.testimonials || [])];
                        next[idx] = { ...next[idx], quote: e.target.value };
                        return { ...prev, testimonials: next };
                      })
                    }
                    placeholder="গ্রাহকের মন্তব্য"
                    className="sm:col-span-5 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                  />
                  <input
                    type="text"
                    value={item.customer}
                    onChange={(e) =>
                      setCmsForm((prev) => {
                        const next = [...(prev.testimonials || [])];
                        next[idx] = { ...next[idx], customer: e.target.value };
                        return { ...prev, testimonials: next };
                      })
                    }
                    placeholder="গ্রাহকের নাম"
                    className="sm:col-span-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                  />
                  <input
                    type="text"
                    value={item.category}
                    onChange={(e) =>
                      setCmsForm((prev) => {
                        const next = [...(prev.testimonials || [])];
                        next[idx] = { ...next[idx], category: e.target.value };
                        return { ...prev, testimonials: next };
                      })
                    }
                    placeholder="সেবা"
                    className="sm:col-span-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                  />
                  <input
                    type="text"
                    value={item.artisan}
                    onChange={(e) =>
                      setCmsForm((prev) => {
                        const next = [...(prev.testimonials || [])];
                        next[idx] = { ...next[idx], artisan: e.target.value };
                        return { ...prev, testimonials: next };
                      })
                    }
                    placeholder="কর্মীর নাম"
                    className="sm:col-span-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setCmsForm((prev) => ({
                        ...prev,
                        testimonials: (prev.testimonials || []).filter((_, i) => i !== idx),
                      }))
                    }
                    className="sm:col-span-1 p-2 rounded-lg bg-rose-100 text-rose-600 hover:bg-rose-200 flex items-center justify-center cursor-pointer"
                    title="মুছুন"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 3: Contact, Footer & Navigation Menu */}
      {cmsSection === 'contact' && (
        <div className="space-y-5">
          <div className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 border-b border-gray-100 dark:border-gray-800 pb-2.5 font-bangla">
              হটলাইন, হোয়াটসঅ্যাপ ও ফুটার তথ্য
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  সরাসরি কল নম্বর
                </label>
                <input
                  type="text"
                  value={cmsForm.contactPhone}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, contactPhone: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  হোয়াটসঅ্যাপ নম্বর (880...)
                </label>
                <input
                  type="text"
                  value={cmsForm.whatsappNumber}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, whatsappNumber: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  সাপোর্ট ইমেইল
                </label>
                <input
                  type="email"
                  value={cmsForm.supportEmail}
                  onChange={(e) =>
                    setCmsForm((prev) => ({ ...prev, supportEmail: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    কার্যালয়ের ঠিকানা (বাংলা)
                  </label>
                  <input
                    type="text"
                    value={cmsForm.hqAddressBN}
                    onChange={(e) =>
                      setCmsForm((prev) => ({ ...prev, hqAddressBN: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    HQ Address (English)
                  </label>
                  <input
                    type="text"
                    value={cmsForm.hqAddressEN}
                    onChange={(e) =>
                      setCmsForm((prev) => ({ ...prev, hqAddressEN: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    ফুটার বিবরণ (বাংলা)
                  </label>
                  <textarea
                    rows={2}
                    value={cmsForm.footerTaglineBN}
                    onChange={(e) =>
                      setCmsForm((prev) => ({ ...prev, footerTaglineBN: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    ফুটার সতর্কবার্তা (বাংলা)
                  </label>
                  <textarea
                    rows={2}
                    value={cmsForm.footerDisclaimerBN}
                    onChange={(e) =>
                      setCmsForm((prev) => ({ ...prev, footerDisclaimerBN: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-2.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 font-bangla">
                নেভিগেশন মেনু লিংক কন্ট্রোল ({(cmsForm.navLinks || []).length}টি)
              </h3>
              <button
                type="button"
                onClick={() =>
                  setCmsForm((prev) => ({
                    ...prev,
                    navLinks: [
                      ...(prev.navLinks || []),
                      {
                        id: `nav_${Date.now()}`,
                        to: '/workers',
                        labelBN: 'নতুন মেনু',
                        labelEN: 'New Link',
                        visible: true,
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-bold cursor-pointer font-bangla"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>নতুন মেনু</span>
              </button>
            </div>
            <div className="space-y-2.5">
              {(cmsForm.navLinks || []).map((nav, idx) => (
                <div
                  key={nav.id || idx}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                >
                  <input
                    type="text"
                    value={nav.labelBN}
                    onChange={(e) =>
                      setCmsForm((prev) => {
                        const next = [...(prev.navLinks || [])];
                        next[idx] = { ...next[idx], labelBN: e.target.value };
                        return { ...prev, navLinks: next };
                      })
                    }
                    placeholder="বাংলা লেবেল"
                    className="sm:col-span-3 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                  />
                  <input
                    type="text"
                    value={nav.labelEN}
                    onChange={(e) =>
                      setCmsForm((prev) => {
                        const next = [...(prev.navLinks || [])];
                        next[idx] = { ...next[idx], labelEN: e.target.value };
                        return { ...prev, navLinks: next };
                      })
                    }
                    placeholder="English Label"
                    className="sm:col-span-3 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                  />
                  <input
                    type="text"
                    value={nav.to}
                    onChange={(e) =>
                      setCmsForm((prev) => {
                        const next = [...(prev.navLinks || [])];
                        next[idx] = { ...next[idx], to: e.target.value };
                        return { ...prev, navLinks: next };
                      })
                    }
                    placeholder="/workers"
                    className="sm:col-span-3 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs font-mono"
                  />
                  <label className="sm:col-span-2 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={nav.visible !== false}
                      onChange={(e) =>
                        setCmsForm((prev) => {
                          const next = [...(prev.navLinks || [])];
                          next[idx] = { ...next[idx], visible: e.target.checked };
                          return { ...prev, navLinks: next };
                        })
                      }
                      className="w-4 h-4 accent-teal-600"
                    />
                    <span>দেখান</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setCmsForm((prev) => ({
                        ...prev,
                        navLinks: (prev.navLinks || []).filter((_, i) => i !== idx),
                      }))
                    }
                    className="sm:col-span-1 p-1.5 rounded-lg bg-rose-100 text-rose-600 hover:bg-rose-200 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 4: Database Reset Danger Zone */}
      {cmsSection === 'reset' && (
        <div className="p-6 bg-rose-50/40 dark:bg-rose-950/10 rounded-2xl border border-rose-200 dark:border-rose-900/50 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <h3 className="text-sm font-black text-rose-700 dark:text-rose-400 font-bangla flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" />
                <span>
                  {isBN
                    ? 'সিস্টেম ডেটাবেস ও CMS রিসেট কন্ট্রোল'
                    : 'System Database & CMS Reset Controls'}
                </span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-bangla leading-relaxed">
                {isBN
                  ? 'জরুরি পরীক্ষা বা ক্লিন স্টার্টের প্রয়োজনে সম্পূর্ণ ডেটাবেস প্রাথমিক অবস্থায় ফিরিয়ে আনতে পারেন। এটি করার আগে নিরাপদ JSON ব্যাকআপ ডাউনলোড করে নেওয়া উত্তম।'
                  : 'Reset the platform database back to clean seed defaults. Download a JSON backup first before proceeding.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={dbResetting}
                onClick={onRequestDatabaseReset}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer disabled:opacity-60 font-bangla"
              >
                {dbResetting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RotateCcw className="w-4 h-4" />
                )}
                <span>{isBN ? 'ডেটাবেস রিসেট করুন' : 'Reset Database'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
};

export default AdminCmsManager;
