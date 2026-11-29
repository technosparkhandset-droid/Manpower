import React from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  ExternalLink,
  Trash2,
  Edit3,
  FileText,
  Printer,
  Eye,
  CheckCircle2,
  Clock,
  Tag,
} from 'lucide-react';
import { DIVISIONS_LIST } from '../../data/bangladeshData';
import {
  calculateProfileCompletenessPct,
  downloadSingleProfileText,
  openSingleProfilePdfBioData,
} from '../../utils/adminExports';
import { CmsCategoryItem } from '../../types';

interface AdminMemberManagerProps {
  isBN: boolean;
  adminSubTab: string;
  adminProfiles: any[];
  filteredAdminProfiles: any[];
  pendingProfilesCount: number;
  adminLoading: boolean;
  adminProfileFilter: 'all' | 'pending' | 'approved';
  setAdminProfileFilter: (val: 'all' | 'pending' | 'approved') => void;
  adminSearchQuery: string;
  setAdminSearchQuery: (val: string) => void;
  adminDivisionFilter: string;
  setAdminDivisionFilter: (val: string) => void;
  adminRoleFilter: string;
  setAdminRoleFilter: (val: string) => void;
  adminCategoryFilter: string;
  setAdminCategoryFilter: (val: string) => void;
  dynamicCategories: CmsCategoryItem[];
  t: (section: string, key: string) => string;
  onViewDetail: (profile: any) => void;
  onEdit: (profile: any) => void;
  onToggleApproval: (profile: any) => void;
  onDelete: (id: string) => void;
  setSuccess: (msg: string) => void;
}

const AdminMemberManager: React.FC<AdminMemberManagerProps> = ({
  isBN,
  adminSubTab,
  adminProfiles,
  filteredAdminProfiles,
  pendingProfilesCount,
  adminLoading,
  adminProfileFilter,
  setAdminProfileFilter,
  adminSearchQuery,
  setAdminSearchQuery,
  adminDivisionFilter,
  setAdminDivisionFilter,
  adminRoleFilter,
  setAdminRoleFilter,
  adminCategoryFilter,
  setAdminCategoryFilter,
  dynamicCategories,
  t,
  onViewDetail,
  onEdit,
  onToggleApproval,
  onDelete,
  setSuccess,
}) => {
  // Compute real active categories from loaded profiles
  const activeCategoryMap: Record<string, number> = {};
  for (const p of adminProfiles) {
    const key = String(p?.primaryCategory || 'worker');
    activeCategoryMap[key] = (activeCategoryMap[key] || 0) + 1;
  }

  const activeCategoryEntries: Array<[string, number]> = Object.entries(activeCategoryMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);

  const resolveCategoryName = (key: string) => {
    const found = (dynamicCategories || []).find((c) => c.key === key);
    if (found) return isBN ? found.labelBN : found.labelEN;
    const translated = t('jobCategories', key);
    return translated || key;
  };

  const resetAllFilters = () => {
    setAdminSearchQuery('');
    setAdminDivisionFilter('all');
    setAdminRoleFilter('all');
    setAdminCategoryFilter('all');
    setAdminProfileFilter('all');
  };

  const hasActiveFilters =
    Boolean(adminSearchQuery) ||
    adminDivisionFilter !== 'all' ||
    adminRoleFilter !== 'all' ||
    adminCategoryFilter !== 'all' ||
    adminProfileFilter === 'pending';

  return (
    <div className="bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden animate-fade-in">
      {/* Sleek Dark Gradient Section Header */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-black text-white font-bangla">
            {adminSubTab === 'pending'
              ? isBN
                ? `ইউজার অনুমোদন ও দ্রুত যাচাইকরণ (${pendingProfilesCount} পেন্ডিং)`
                : `User Approval Queue (${pendingProfilesCount} Pending)`
              : isBN
              ? `সকল নিবন্ধিত মেম্বার ও প্রোফাইল (${filteredAdminProfiles.length} জন)`
              : `All Members Directory (${filteredAdminProfiles.length})`}
          </h2>
          <p className="text-xs text-slate-300 font-bangla mt-0.5">
            {isBN
              ? 'ক্যাটাগরি, বিভাগ, রোল বা নাম দিয়ে খুঁজুন এবং এক ক্লিকে অনুমোদন, PDF বা লাইভ প্রোফাইল দেখুন।'
              : 'Filter by category, division, role or keyword and manage approvals with one tap.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900/80 border border-slate-700/80 rounded-xl self-start lg:self-auto">
          {([
            ['all', isBN ? `সব (${adminProfiles.length})` : `All (${adminProfiles.length})`],
            ['pending', isBN ? `পেন্ডিং (${pendingProfilesCount})` : `Pending (${pendingProfilesCount})`],
            [
              'approved',
              isBN
                ? `অনুমোদিত (${adminProfiles.length - pendingProfilesCount})`
                : `Approved (${adminProfiles.length - pendingProfilesCount})`,
            ],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setAdminProfileFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-bangla cursor-pointer transition-colors tabular-nums ${
                adminProfileFilter === key
                  ? key === 'pending'
                    ? 'bg-amber-600 text-white'
                    : key === 'approved'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-teal-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Search & Multi-Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          <div className="sm:col-span-2 lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={adminSearchQuery}
              onChange={(e) => setAdminSearchQuery(e.target.value)}
              placeholder={
                isBN
                  ? 'নাম, ফোন, জেলা বা পেশা খুঁজুন...'
                  : 'Search name, phone, district, category...'
              }
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bangla focus:outline-none focus:border-teal-500"
            />
          </div>

          <select
            value={adminCategoryFilter}
            onChange={(e) => setAdminCategoryFilter(e.target.value)}
            className="lg:col-span-3 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold font-bangla"
          >
            <option value="all">{isBN ? 'সকল ক্যাটাগরি (All Trades)' : 'All Categories'}</option>
            {activeCategoryEntries.map(([key, count]) => (
              <option key={key} value={key}>
                {resolveCategoryName(key)} ({count})
              </option>
            ))}
          </select>

          <select
            value={adminDivisionFilter}
            onChange={(e) => setAdminDivisionFilter(e.target.value)}
            className="lg:col-span-3 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold font-bangla"
          >
            <option value="all">{isBN ? 'সকল বিভাগ (All Divisions)' : 'All Divisions'}</option>
            {DIVISIONS_LIST.map((div) => (
              <option key={div.key} value={div.en}>
                {div.bn} / {div.en}
              </option>
            ))}
          </select>

          <select
            value={adminRoleFilter}
            onChange={(e) => setAdminRoleFilter(e.target.value)}
            className="lg:col-span-2 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold font-bangla"
          >
            <option value="all">{isBN ? 'সকল রোল' : 'All Roles'}</option>
            <option value="worker">কর্মী (Worker)</option>
            <option value="contractor">ঠিকাদার (Contractor)</option>
            <option value="business">ব্যবসায়ী (Business)</option>
            <option value="doctor">চিকিৎসক (Doctor)</option>
            <option value="customer">গ্রাহক (Customer)</option>
          </select>
        </div>

        {/* Active Category Systemic Quick-Filter Rail */}
        {activeCategoryEntries.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setAdminCategoryFilter('all')}
              className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors font-bangla ${
                adminCategoryFilter === 'all'
                  ? 'bg-slate-900 dark:bg-teal-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Tag className="w-3 h-3" />
              <span>{isBN ? 'সব ক্যাটাগরি' : 'All'}</span>
            </button>
            {activeCategoryEntries.map(([key, count]) => (
              <button
                key={key}
                type="button"
                onClick={() => setAdminCategoryFilter(adminCategoryFilter === key ? 'all' : key)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors font-bangla ${
                  adminCategoryFilter === key
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950/40'
                }`}
              >
                <span>{resolveCategoryName(key)}</span>
                <span
                  className={`px-1 rounded text-[10px] font-mono tabular-nums ${
                    adminCategoryFilter === key
                      ? 'bg-white/20 text-white'
                      : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            ))}
          </div>
        )}

        {adminLoading ? (
          <div className="p-10 text-center text-xs font-bold text-slate-500 font-bangla">
            {isBN ? 'তালিকা লোড হচ্ছে...' : 'Loading directory...'}
          </div>
        ) : filteredAdminProfiles.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-xs font-bold text-slate-500 font-bangla">
              {adminProfileFilter === 'pending'
                ? isBN
                  ? 'এই মুহূর্তে কোনো পেন্ডিং অনুমোদন নেই।'
                  : 'No pending approvals right now.'
                : isBN
                ? 'ফিল্টার অনুযায়ী কোনো মেম্বার পাওয়া যায়নি।'
                : 'No members match your filters.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-teal-700 dark:text-teal-400 cursor-pointer font-bangla"
              >
                {isBN ? 'সকল ফিল্টার রিসেট করুন' : 'Reset Filters'}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile-Friendly Card View (< md) */}
            <div className="space-y-3 md:hidden" id="admin-crud-mobile-cards">
              {filteredAdminProfiles.map((p) => {
                const isApproved = p.verification?.approved !== false;
                const pct = calculateProfileCompletenessPct(p);
                const catKey = p.primaryCategory || 'worker';
                return (
                  <div
                    key={p.id}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={p.profilePhoto}
                          alt=""
                          className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onViewDetail(p)}
                            className="font-black text-sm text-slate-900 dark:text-white font-bangla hover:text-teal-700 text-left truncate block max-w-[190px] cursor-pointer"
                          >
                            {p.fullName}
                          </button>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <Link
                              to={`/workers?category=${encodeURIComponent(catKey)}`}
                              className="text-[11px] font-bold text-teal-700 dark:text-teal-400 hover:underline font-bangla"
                            >
                              {resolveCategoryName(catKey)}
                            </Link>
                            <span className="text-[10px] text-slate-700 dark:text-slate-300">· {p.role}</span>
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase shrink-0 ${
                          isApproved
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                        }`}
                      >
                        {isApproved ? 'Approved' : 'Pending'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-slate-200/70 dark:border-slate-800">
                      <div>
                        <span className="text-slate-700 dark:text-slate-300 block text-[10px]">ফোন</span>
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          {p.phone || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-700 dark:text-slate-300 block text-[10px]">এলাকা</span>
                        <span className="font-bangla font-bold text-slate-800 dark:text-slate-200">
                          {p.district}, {p.division}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-300 font-medium">
                      <span className="font-bold text-amber-600 tabular-nums">★ {p.rating || 5.0}</span>
                      <span className="font-mono tabular-nums">{pct}% সম্পূর্ণ</span>
                      <Link
                        to={`/workers/${p.slug}`}
                        className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 font-bold hover:underline"
                      >
                        <span>লাইভ কার্ড</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleQuickActionClick(() => onToggleApproval(p))}
                        className={`col-span-2 min-h-10 px-3 py-2 rounded-xl text-xs font-black cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                          isApproved
                            ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                            : 'bg-amber-600 text-white'
                        }`}
                      >
                        {isApproved ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                        <span>{isApproved ? (isBN ? 'অনুমোদিত' : 'Approved') : isBN ? 'অনুমোদন দিন' : 'Approve'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(p)}
                        className="min-h-10 px-3 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onViewDetail(p)}
                        className="min-h-10 px-2 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer inline-flex items-center justify-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openSingleProfilePdfBioData(p, setSuccess)}
                        className="min-h-10 px-2 py-2 rounded-xl bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 text-[11px] font-bold cursor-pointer inline-flex items-center justify-center gap-1"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => downloadSingleProfileText(p, setSuccess)}
                          className="flex-1 min-h-10 px-2 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300 text-[11px] font-bold cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>TXT</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(p.id)}
                          className="min-h-10 px-2.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 cursor-pointer inline-flex items-center justify-center"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View (md+) */}
            <div className="hidden md:block overflow-x-auto" id="admin-crud-table-board">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                    <th className="py-3 px-3">মেম্বার / পেশা</th>
                    <th className="py-3 px-3">যোগাযোগ</th>
                    <th className="py-3 px-3">বিভাগ / জেলা</th>
                    <th className="py-3 px-3">অবস্থা ও প্রোফাইল</th>
                    <th className="py-3 px-3 text-right">পদক্ষেপসমূহ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredAdminProfiles.map((p) => {
                    const isApproved = p.verification?.approved !== false;
                    const pct = calculateProfileCompletenessPct(p);
                    const catKey = p.primaryCategory || 'worker';
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors">
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.profilePhoto}
                              alt=""
                              className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => onViewDetail(p)}
                                className="font-black text-slate-900 dark:text-white font-bangla hover:text-teal-700 hover:underline text-left block truncate max-w-[190px] cursor-pointer"
                              >
                                {p.fullName}
                              </button>
                              <div className="flex items-center gap-1.5 text-[11px] font-semibold font-bangla">
                                <Link
                                  to={`/workers?category=${encodeURIComponent(catKey)}`}
                                  className="text-teal-700 dark:text-teal-400 hover:underline"
                                >
                                  {resolveCategoryName(catKey)}
                                </Link>
                                <span className="text-slate-700 dark:text-slate-300">· {p.role}</span>
                              </div>
                              <Link
                                to={`/workers/${p.slug}`}
                                className="text-[10px] text-slate-700 dark:text-slate-300 hover:text-teal-600 font-mono truncate max-w-[180px] block"
                              >
                                /{p.slug}
                              </Link>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 font-mono">
                          <div className="font-bold text-slate-800 dark:text-slate-200">{p.phone || 'N/A'}</div>
                          <div className="text-[10px] text-slate-700 dark:text-slate-300 truncate max-w-[160px]">{p.email || 'N/A'}</div>
                        </td>
                        <td className="py-3.5 px-3 font-bangla">
                          <button
                            type="button"
                            onClick={() => setAdminDivisionFilter(p.division || 'all')}
                            className="font-bold text-slate-800 dark:text-slate-200 hover:text-teal-700 text-left cursor-pointer"
                          >
                            {p.district}, {p.division}
                          </button>
                          <div className="text-[11px] text-slate-700 dark:text-slate-300 truncate max-w-[150px]">
                            {p.serviceArea || 'Local'}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                                isApproved
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                              }`}
                            >
                              {isApproved ? 'Approved' : 'Pending'}
                            </span>
                            <span className="text-[10px] font-bold text-amber-600 tabular-nums">
                              ★ {p.rating || 5.0}
                            </span>
                            <span className="text-[10px] font-mono text-slate-700 dark:text-slate-300 tabular-nums">{pct}%</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewDetail(p)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
                            >
                              Details
                            </button>
                            <button
                              type="button"
                              onClick={() => openSingleProfilePdfBioData(p, setSuccess)}
                              className="px-2.5 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/30 hover:bg-purple-100 text-purple-700 dark:text-purple-300 text-[11px] font-bold cursor-pointer"
                            >
                              PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadSingleProfileText(p, setSuccess)}
                              className="px-2.5 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/30 hover:bg-sky-100 text-sky-700 dark:text-sky-300 text-[11px] font-bold cursor-pointer"
                            >
                              TEXT
                            </button>
                            <button
                              type="button"
                              onClick={() => onEdit(p)}
                              className="px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/30 hover:bg-blue-100 text-blue-700 dark:text-blue-300 text-[11px] font-bold cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleApproval(p)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black cursor-pointer ${
                                isApproved
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  : 'bg-amber-600 text-white hover:bg-amber-700'
                              }`}
                            >
                              {isApproved ? 'Approved' : 'Approve'}
                            </button>
                            <Link
                              to={`/workers/${p.slug}`}
                              className="p-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-400 hover:bg-teal-100"
                              title="Live Profile"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => onDelete(p.id)}
                              className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 text-rose-600 hover:bg-rose-100 cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

function handleQuickActionClick(fn: () => void) {
  fn();
}

export default AdminMemberManager;
