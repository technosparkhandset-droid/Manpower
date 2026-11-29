import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteSettings } from '../context/SiteSettingsContext';
import {
  Search,
  MapPin,
  Briefcase,
  Calendar,
  DollarSign,
  PlusCircle,
  MessageSquare,
  PhoneCall,
  Lock,
} from 'lucide-react';
import { BANGLADESH_LOCATIONS, DIVISIONS_LIST } from '../data/bangladeshData';
import { groupCategories, normalizeCategoriesList } from '../data/categoryCatalog';
import { JobCardSkeleton } from '../components/common/Skeleton';
import QuickJobModal from '../components/home/QuickJobModal';
import DirectChatModal from '../components/chat/DirectChatModal';

interface Job {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: string;
  division: string;
  district: string;
  thana?: string;
  union?: string;
  serviceArea?: string;
  budget: string | number;
  contactPhone: string;
  contactEmail?: string;
  postedByName: string;
  createdAt: string;
  status: 'open' | 'closed';
}

const KUSHTIA_AREAS = [
  { bn: 'কুষ্টিয়া সদর', en: 'Kushtia Sadar', query: 'কুষ্টিয়া' },
  { bn: 'ভেড়ামারা', en: 'Bheramara', query: 'ভেড়ামারা' },
  { bn: 'কুমারখালী', en: 'Kumarkhali', query: 'কুমারখালী' },
  { bn: 'খোকসা', en: 'Khoksa', query: 'খোকসা' },
  { bn: 'মিরপুর', en: 'Mirpur', query: 'মিরপুর' },
  { bn: 'দৌলতপুর', en: 'Daulatpur', query: 'দৌলতপুর' },
];

const JobBoard: React.FC = () => {
  const { t, isBN } = useLanguage();
  const { settings } = useSiteSettings();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [chatTarget, setChatTarget] = useState<{
    userId: string;
    name: string;
    phone?: string;
    jobId: string;
    title: string;
  } | null>(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [selectedDivision, setSelectedDivision] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');

  const normalizedCats = normalizeCategoriesList(settings.dynamicCategories);
  const groupedCats = groupCategories(normalizedCats);
  const categoryKeys = normalizedCats.map((c) => ({ key: c.key, bn: c.labelBN, en: c.labelEN }));

  const fetchJobs = async (customSearchOverride?: string) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (category) params.set('category', category);
      if (selectedDivision) params.set('division', selectedDivision);
      if (selectedDistrict) params.set('district', selectedDistrict);
      const effectiveSearch = customSearchOverride !== undefined ? customSearchOverride : search;
      if (effectiveSearch) params.set('search', effectiveSearch);

      const token = localStorage.getItem('authToken');
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`/api/jobs?${params.toString()}`, { headers });
      const output = await res.json();
      if (output.success) {
        setJobs(output.data);
        setError('');
      } else {
        setError('ডাটাবেজ থেকে জব লোড করতে ব্যর্থ হয়েছে।');
      }
    } catch {
      setError('সার্ভার যোগাযোগে ত্রুটি ঘটেছে।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
    fetch('/api/analytics/ping', { method: 'POST' }).catch(() => {});
  }, [category, selectedDivision, selectedDistrict]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchJobs();
  };

  const handleResetFilters = () => {
    setSearch('');
    setCategory('');
    setSelectedDivision('');
    setSelectedDistrict('');
    fetchJobs('');
  };

  const districtsAvailable = selectedDivision
    ? BANGLADESH_LOCATIONS[selectedDivision.toLowerCase()]?.districts || []
    : [];

  return (
    <div className="py-8 min-h-screen bg-slate-50 dark:bg-gray-905 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Banner Section */}
        <div className="mb-8 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-teal-700 to-emerald-600 text-white shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center relative overflow-hidden">
          <div className="relative z-10 max-w-2xl">
            <span className="inline-block px-3 py-1 bg-white/20 text-[10px] font-black uppercase tracking-widest rounded-lg mb-3 font-bangla">
              {isBN ? 'লাইভ কাজের নোটিশ বোর্ড' : 'Live Job Board'}
            </span>
            <h1 className="text-2xl sm:text-4xl font-black mb-2 leading-tight font-bangla">
              {isBN ? 'লাইভ কাজের চাহিদা ও ঠিকাদারি বোর্ড' : 'Live Job Listings & Needs'}
            </h1>
            <p className="text-xs sm:text-sm text-teal-50 font-medium font-bangla">
              {isBN
                ? 'কুষ্টিয়া সহ সারাদেশের ৬৪ জেলা থেকে সরাসরি পোস্ট করা কাজের বিবরণ দেখুন। লগইন ছাড়াই কাজ পোস্ট করুন এবং নিরাপদ ইন-অ্যাপ চ্যাটে যোগাযোগ করুন।'
                : 'Browse direct local job requirements across Kushtia and 64 districts. Post jobs without login and connect via safe in-app chat.'}
            </p>
          </div>
          <div className="mt-4 md:mt-0 relative z-10 flex gap-3">
            <button
              type="button"
              onClick={() => setPostModalOpen(true)}
              className="px-5 py-2.5 bg-white text-teal-800 hover:bg-teal-50 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center gap-2 cursor-pointer font-bangla"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{isBN ? 'কাজ পোস্ট করুন (লগইন ছাড়াই)' : 'Post Job (No Login Needed)'}</span>
            </button>
          </div>
        </div>

        {/* Kushtia Flagship Area Quick Chips */}
        <div className="mb-6 bg-white dark:bg-gray-850 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-teal-700 dark:text-teal-400 font-bangla mr-1 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" />
            {isBN ? 'কুষ্টিয়া দ্রুত ফিল্টার:' : 'Kushtia Quick Filter:'}
          </span>
          {KUSHTIA_AREAS.map((area) => {
            const active = search.toLowerCase() === area.query.toLowerCase();
            return (
              <button
                key={area.en}
                type="button"
                onClick={() => {
                  const next = active ? '' : area.query;
                  setSearch(next);
                  fetchJobs(next);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold font-bangla transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950/40'
                }`}
              >
                {isBN ? area.bn : area.en}
              </button>
            );
          })}
        </div>

        {/* Bento Board Layout / Filters Row */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Left Filters */}
          <div className="lg:col-span-1 p-5 rounded-2xl bg-white dark:bg-gray-850 border border-gray-100 dark:border-gray-800 shadow-sm space-y-5">
            <div className="pb-3 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center">
              <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-gray-200 font-bangla">
                {isBN ? 'ফিল্টার সমূহ' : 'Filter Options'}
              </span>
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-[10px] font-bold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
              >
                {isBN ? 'সব মুছুন' : 'Clear All'}
              </button>
            </div>

            <form onSubmit={handleSearchSubmit} className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 font-bangla">
                {isBN ? 'এলাকা বা কাজের নাম লিখুন' : 'Area or Keyword'}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isBN ? 'কুষ্টিয়া, ভেড়ামারা, ওয়েল্ডিং...' : 'e.g. Kushtia, Wiring...'}
                  className="w-full pl-3 pr-8 py-2 border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-slate-900 text-xs font-semibold rounded-xl text-slate-900 dark:text-gray-100 focus:outline-none focus:border-emerald-500"
                />
                <button type="submit" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-300 hover:text-emerald-600 cursor-pointer">
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </form>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 font-bangla">
                {isBN ? 'বিভাগ (Division)' : 'Select Division'}
              </label>
              <select
                value={selectedDivision}
                onChange={(e) => {
                  setSelectedDivision(e.target.value);
                  setSelectedDistrict('');
                }}
                className="w-full px-2 py-2 bg-gray-50 dark:bg-slate-900 text-xs font-semibold rounded-xl border border-gray-200 dark:border-gray-700 text-slate-900 dark:text-gray-100 focus:outline-none"
              >
                <option value="">{isBN ? 'সকল বিভাগ (৬৪ জেলা)' : 'All Divisions'}</option>
                {DIVISIONS_LIST.map((div) => (
                  <option key={div.key} value={div.en}>
                    {isBN ? div.bn : div.en}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 font-bangla">
                {isBN ? 'জেলা (District)' : 'Select District'}
              </label>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                disabled={!selectedDivision}
                className="w-full px-2 py-2 bg-gray-50 dark:bg-slate-900 text-xs font-semibold rounded-xl border border-gray-200 dark:border-gray-700 text-slate-900 dark:text-gray-100 focus:outline-none disabled:opacity-50"
              >
                <option value="">{isBN ? 'সকল জেলা' : 'All Districts'}</option>
                {districtsAvailable.map((dist, idx) => (
                  <option key={idx} value={dist.en}>
                    {isBN ? dist.bn : dist.en}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 font-bangla">
                {isBN ? 'কাজের ক্যাটাগরি' : 'Select Category'}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-2 py-2 bg-gray-50 dark:bg-slate-900 text-xs font-semibold rounded-xl border border-gray-200 dark:border-gray-700 text-slate-900 dark:text-gray-100 focus:outline-none font-bangla"
              >
                <option value="">{isBN ? 'সকল কাজের ধরণ' : 'All Trade Categories'}</option>
                {groupedCats.map(({ group, items }) => (
                  <optgroup key={group.key} label={isBN ? group.titleBN : group.titleEN}>
                    {items.map((cat) => (
                      <option key={cat.key} value={cat.key}>
                        {isBN ? cat.labelBN : cat.labelEN}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => fetchJobs()}
              className="w-full py-2.5 bg-teal-700 hover:bg-teal-800 active:scale-95 transition-all text-white font-black uppercase tracking-widest text-[10px] rounded-xl cursor-pointer font-bangla"
            >
              {isBN ? 'সার্চ এপ্লাই করুন' : 'Apply Search'}
            </button>
          </div>

          {/* Right Core JobList Area */}
          <div className="lg:col-span-3 space-y-4">
            {loading ? (
              <div className="space-y-4" id="jobs-skeleton-list">
                <JobCardSkeleton />
                <JobCardSkeleton />
                <JobCardSkeleton />
              </div>
            ) : error ? (
              <div className="p-8 text-center bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-2xl border border-red-100 dark:border-red-900/30">
                <span className="text-xs font-bold">{error}</span>
              </div>
            ) : jobs.length === 0 ? (
              <div className="p-16 text-center bg-white dark:bg-gray-850 rounded-2xl border border-gray-100 dark:border-gray-800">
                <Briefcase className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <h3 className="text-base font-black text-gray-900 dark:text-white mb-1 font-bangla">
                  {isBN ? 'কোন কাজের চাহিদা খুঁজে পাওয়া যায়নি' : 'No Active Job Postings'}
                </h3>
                <p className="text-xs text-gray-400 dark:text-gray-500 font-semibold max-w-sm mx-auto mb-4 font-bangla">
                  {isBN
                    ? 'আপনার নির্বাচিত এলাকায় এই মুহূর্তে কোনো পোস্ট করা কাজ নেই। নতুন কাজ পোস্ট করতে পারেন।'
                    : 'Currently there are no dynamic jobs in this specific division or trade field.'}
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-bold hover:bg-gray-200 transition-colors cursor-pointer"
                >
                  {isBN ? 'সকল ফিল্টার রিসেট' : 'Reset All Filters'}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex justify-between items-center px-2">
                  <span className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest font-bangla">
                    {isBN ? `${jobs.length}টি লাইভ সচল কাজ পাওয়া গেছে` : `${jobs.length} Active Jobs Streaming`}
                  </span>
                </div>

                {jobs.map((job) => {
                  const isPhoneRedacted =
                    !job.contactPhone || job.contactPhone.includes('সুরক্ষিত');
                  const catDisplay =
                    categoryKeys.find((c) => c.key === job.category)?.[isBN ? 'bn' : 'en'] ||
                    t('jobCategories', job.category);

                  return (
                    <div
                      key={job.id}
                      className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30 text-[10px] font-black rounded-lg font-bangla">
                              {catDisplay}
                            </span>
                            <span className="px-2.5 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-100/35 dark:border-blue-900/20 text-[10px] font-black rounded-lg flex items-center gap-1 font-bangla">
                              <MapPin className="w-3 h-3" />
                              <span>
                                {[job.union, job.thana, job.serviceArea, job.district]
                                  .filter(Boolean)
                                  .join(', ') || `${job.district}, ${job.division}`}
                              </span>
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            <span>{new Date(job.createdAt).toLocaleDateString(isBN ? 'bn-BD' : 'en-US')}</span>
                          </span>
                        </div>

                        <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mb-2 tracking-tight leading-snug font-bangla">
                          {job.title}
                        </h2>
                        <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold mb-4 leading-relaxed font-bangla whitespace-pre-line">
                          {job.description}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                        <div className="flex flex-col">
                          <span className="text-[10px] text-slate-700 dark:text-slate-300 font-extrabold uppercase tracking-widest font-bangla">
                            {isBN ? 'প্রস্তাবিত বাজেট / বেতন' : 'Offered Budget'}
                          </span>
                          <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                            <DollarSign className="w-3.5 h-3.5 shrink-0" />
                            <span>{job.budget}</span>
                          </span>
                        </div>

                        <div className="w-full sm:w-auto flex flex-wrap items-center gap-2">
                          <div className="text-left sm:text-right text-[10px] text-slate-700 dark:text-slate-300 font-bold mr-2">
                            <span className="block font-black text-slate-700 dark:text-slate-300 text-xs font-bangla">
                              {job.postedByName}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[10px] font-bangla">
                              {isPhoneRedacted && <Lock className="w-2.5 h-2.5 text-amber-500" />}
                              <span>{job.contactPhone}</span>
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setChatTarget({
                                userId: job.userId,
                                name: job.postedByName,
                                phone: isPhoneRedacted ? undefined : job.contactPhone,
                                jobId: job.id,
                                title: job.title,
                              })
                            }
                            className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-black text-xs rounded-xl text-center active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer font-bangla"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>
                              {isBN ? 'ইন-অ্যাপ চ্যাট ও কল রিকোয়েস্ট' : 'In-App Chat & Call Request'}
                            </span>
                          </button>

                          {!isPhoneRedacted && (
                            <a
                              href={`tel:${job.contactPhone}`}
                              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl text-center active:scale-95 transition-all inline-flex items-center gap-1 font-bangla"
                            >
                              <PhoneCall className="w-3.5 h-3.5" />
                              <span>{isBN ? 'কল করুন' : 'Call'}</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <QuickJobModal
        isOpen={postModalOpen}
        onClose={() => setPostModalOpen(false)}
        onJobCreated={() => fetchJobs()}
      />

      {chatTarget && (
        <DirectChatModal
          isOpen={true}
          onClose={() => setChatTarget(null)}
          targetUserId={chatTarget.userId}
          targetName={chatTarget.name}
          targetPhone={chatTarget.phone}
          jobId={chatTarget.jobId}
          initialMessage={
            isBN
              ? `আসসালামু আলাইকুম, "${chatTarget.title}" কাজটির বিষয়ে কথা বলতে চাই।`
              : `Hello, I would like to discuss "${chatTarget.title}".`
          }
        />
      )}
    </div>
  );
};

export default JobBoard;
