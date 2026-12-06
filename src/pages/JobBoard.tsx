import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSiteSettings } from '../context/SiteSettingsContext';
import {
  MapPin,
  Briefcase,
  Calendar,
  DollarSign,
  PlusCircle,
  MessageSquare,
  PhoneCall,
  Lock,
  Send,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  X,
  FileText,
  Zap,
  PackageSearch,
  Volume2,
  Clock,
  Users,
  GraduationCap,
} from 'lucide-react';
import { BANGLADESH_LOCATIONS, DIVISIONS_LIST } from '../data/bangladeshData';
import { groupCategories, normalizeCategoriesList } from '../data/categoryCatalog';
import { WORK_SHIFT_OPTIONS, resolveOptionLabel } from '../data/youthCatalog';
import { JobCardSkeleton } from '../components/common/Skeleton';
import SearchBarWithHistory from '../components/common/SearchBarWithHistory';
import GuestTrackerModal from '../components/common/GuestTrackerModal';
import QuickJobModal from '../components/home/QuickJobModal';
import DirectChatModal from '../components/chat/DirectChatModal';
import { ensureGuestIdentity, getActorHeaders } from '../context/RealtimeContext';
import { Job, JobProposal } from '../types';

const KUSHTIA_AREAS = [
  { bn: 'কুষ্টিয়া সদর', en: 'Kushtia Sadar', query: 'কুষ্টিয়া' },
  { bn: 'ভেড়ামারা', en: 'Bheramara', query: 'ভেড়ামারা' },
  { bn: 'কুমারখালী', en: 'Kumarkhali', query: 'কুমারখালী' },
  { bn: 'খোকসা', en: 'Khoksa', query: 'খোকসা' },
  { bn: 'মিরপুর', en: 'Mirpur', query: 'মিরপুর' },
  { bn: 'দৌলতপুর', en: 'Daulatpur', query: 'দৌলতপুর' },
];

const toBengaliDigits = (val: string | number): string =>
  String(val).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);

const JobBoard: React.FC = () => {
  const { t, isBN } = useLanguage();
  const { settings } = useSiteSettings();
  const [searchParams, setSearchParams] = useSearchParams();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [chatTarget, setChatTarget] = useState<{
    userId: string;
    name: string;
    phone?: string;
    jobId: string;
    title: string;
  } | null>(null);

  // Proposal / Quote submission modal
  const [quoteTargetJob, setQuoteTargetJob] = useState<Job | null>(null);
  const [quoteWorkerName, setQuoteWorkerName] = useState('');
  const [quoteBudget, setQuoteBudget] = useState('');
  const [quoteTimeline, setQuoteTimeline] = useState('');
  const [quoteMessage, setQuoteMessage] = useState('');
  const [quotePhone, setQuotePhone] = useState('');
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);
  const [quoteFeedback, setQuoteFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [expandedProposals, setExpandedProposals] = useState<Record<string, boolean>>({});
  const [currentUser, setCurrentUser] = useState<{ id: string; role?: string; name?: string } | null>(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [jobTypeFilter, setJobTypeFilter] = useState<'' | 'daily_gig' | 'apprentice_pair'>(() => {
    const raw = searchParams.get('jobType');
    return raw === 'daily_gig' || raw === 'apprentice_pair' ? raw : '';
  });
  const [shiftSlotFilter, setShiftSlotFilter] = useState(() => searchParams.get('shiftSlot') || '');
  const [selectedDivision, setSelectedDivision] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [urgentOnly, setUrgentOnly] = useState(() => searchParams.get('urgent') === '1');
  const [quickApplyBusyId, setQuickApplyBusyId] = useState('');
  const [quickApplyNotice, setQuickApplyNotice] = useState<Record<string, string>>({});

  const normalizedCats = normalizeCategoriesList(settings.dynamicCategories);
  const groupedCats = groupCategories(normalizedCats);
  const categoryKeys = normalizedCats.map((c) => ({ key: c.key, bn: c.labelBN, en: c.labelEN }));

  // Check ?post=1, ?urgent=1, ?jobType=..., ?shiftSlot=... in URL
  useEffect(() => {
    if (searchParams.get('post') === '1') {
      setPostModalOpen(true);
    }
    if (searchParams.get('urgent') === '1') {
      setUrgentOnly(true);
    }
    const urlJobType = searchParams.get('jobType');
    if (urlJobType === 'daily_gig' || urlJobType === 'apprentice_pair') {
      setJobTypeFilter(urlJobType);
    }
    const urlShift = searchParams.get('shiftSlot');
    if (urlShift) {
      setShiftSlotFilter(urlShift);
    }
  }, [searchParams]);

  // Load current logged-in user (optional, for prefilling name & showing owner proposal actions)
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) return;
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && res.data) {
          setCurrentUser({ id: res.data.id, role: res.data.role, name: res.data.name });
          if (res.data.name) setQuoteWorkerName(res.data.name);
        }
      })
      .catch(() => {});
  }, []);

  const fetchJobs = async (customSearchOverride?: string) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (category) params.set('category', category);
      if (jobTypeFilter) params.set('jobType', jobTypeFilter);
      if (shiftSlotFilter) params.set('shiftSlot', shiftSlotFilter);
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
        setError(isBN ? 'ডাটাবেজ থেকে জব লোড করতে ব্যর্থ হয়েছে।' : 'Failed to load job listings.');
      }
    } catch {
      setError(isBN ? 'সার্ভার যোগাযোগে ত্রুটি ঘটেছে।' : 'Server communication error.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
    fetch('/api/analytics/ping', { method: 'POST' }).catch(() => {});
  }, [category, selectedDivision, selectedDistrict, jobTypeFilter, shiftSlotFilter]);

  const handleJobSearch = (query: string) => {
    setSearch(query);
    fetchJobs(query);
  };

  const handleResetFilters = () => {
    setSearch('');
    setCategory('');
    setJobTypeFilter('');
    setShiftSlotFilter('');
    setSelectedDivision('');
    setSelectedDistrict('');
    setUrgentOnly(false);
    const next = new URLSearchParams(searchParams);
    next.delete('jobType');
    next.delete('shiftSlot');
    next.delete('urgent');
    setSearchParams(next, { replace: true });
    fetchJobs('');
  };

  const handleClosePostModal = () => {
    setPostModalOpen(false);
    if (searchParams.get('post') === '1') {
      const next = new URLSearchParams(searchParams);
      next.delete('post');
      setSearchParams(next, { replace: true });
    }
  };

  const openQuoteModal = (job: Job) => {
    setQuoteTargetJob(job);
    setQuoteBudget(job.jobType && job.jobType !== 'standard' ? job.budget || '' : '');
    setQuoteTimeline(job.durationText || (isBN ? 'আজই / কাজ দেখে সময় ঠিক' : 'Today / Flexible'));
    setQuoteMessage(
      job.jobType && job.jobType !== 'standard'
        ? isBN
          ? 'আগ্রহী — নির্ধারিত শিফট ও রেটে কাজ করতে প্রস্তুত।'
          : 'Interested — ready to work at the listed shift and rate.'
        : ''
    );
    setQuoteFeedback(null);
  };

  const handleQuickOneClickApply = async (job: Job) => {
    const savedName = currentUser?.name || localStorage.getItem('guestName') || '';
    if (!savedName.trim()) {
      openQuoteModal(job);
      return;
    }

    setQuickApplyBusyId(job.id);
    try {
      const res = await fetch(`/api/jobs/${job.id}/proposals`, {
        method: 'POST',
        headers: getActorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          workerName: savedName.trim(),
          proposedBudget: job.budget || (isBN ? 'নির্ধারিত রেট' : 'Listed rate'),
          estimatedTime:
            job.durationText ||
            resolveOptionLabel(WORK_SHIFT_OPTIONS, job.shiftSlot, isBN) ||
            (isBN ? 'নির্ধারিত শিফট' : 'Listed shift'),
          message: isBN
            ? 'আগ্রহী — নির্ধারিত শিফট ও রেটে কাজ করতে প্রস্তুত।'
            : 'Interested — ready to work at the listed shift and rate.',
        }),
      });
      const data = await res.json();
      if (data?.success && data.data) {
        setJobs((prev) => prev.map((j) => (j.id === job.id ? data.data : j)));
        setExpandedProposals((prev) => ({ ...prev, [job.id]: true }));
        setQuickApplyNotice((prev) => ({
          ...prev,
          [job.id]: isBN ? '১ ক্লিকে আবেদন জমা হয়েছে!' : '1-click application sent!',
        }));
      } else {
        openQuoteModal(job);
      }
    } catch {
      openQuoteModal(job);
    } finally {
      setQuickApplyBusyId('');
    }
  };

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteTargetJob) return;
    if (!quoteBudget.trim() || !quoteMessage.trim()) {
      setQuoteFeedback({
        type: 'err',
        text: isBN ? 'দয়া করে প্রস্তাবিত দর ও কাজের বিবরণ লিখুন।' : 'Please enter proposed budget and message.',
      });
      return;
    }

    setQuoteSubmitting(true);
    setQuoteFeedback(null);
    try {
      const token = localStorage.getItem('authToken');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`/api/jobs/${quoteTargetJob.id}/proposals`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          workerName: quoteWorkerName.trim() || (isBN ? 'দক্ষ কর্মী' : 'Skilled Worker'),
          proposedBudget: quoteBudget.trim(),
          estimatedTime: quoteTimeline.trim() || (isBN ? 'কাজের ধরন অনুযায়ী' : 'Flexible'),
          message: quoteMessage.trim(),
          workerPhone: quotePhone.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data?.success && data.data) {
        setJobs((prev) => prev.map((j) => (j.id === quoteTargetJob.id ? data.data : j)));
        setExpandedProposals((prev) => ({ ...prev, [quoteTargetJob.id]: true }));
        setQuoteFeedback({
          type: 'ok',
          text: isBN ? 'আপনার প্রস্তাবটি সফলভাবে পাঠানো হয়েছে!' : 'Your proposal was submitted!',
        });
        window.setTimeout(() => {
          setQuoteTargetJob(null);
          setQuoteFeedback(null);
        }, 900);
      } else {
        setQuoteFeedback({
          type: 'err',
          text: data?.message || (isBN ? 'প্রস্তাব পাঠানো যায়নি।' : 'Failed to submit proposal.'),
        });
      }
    } catch {
      setQuoteFeedback({
        type: 'err',
        text: isBN ? 'সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।' : 'Server connection error.',
      });
    } finally {
      setQuoteSubmitting(false);
    }
  };

  const handleUpdateProposalStatus = async (
    jobId: string,
    proposalId: string,
    status: JobProposal['status']
  ) => {
    try {
      const ownerPhone = localStorage.getItem('mh_last_track_query') || '';
      const res = await fetch(`/api/jobs/${jobId}/proposals/${proposalId}`, {
        method: 'PATCH',
        headers: getActorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ status, ownerPhone }),
      });
      const data = await res.json();
      if (data?.success && data.data) {
        setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, proposals: data.data.proposals } : j)));
      }
    } catch {
      // Ignore error
    }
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
            <p className="text-xs font-bold uppercase tracking-widest text-teal-100 mb-2 font-bangla">
              {isBN ? 'কাজের নোটিশ বোর্ড' : 'Citizen Job Board'}
            </p>
            <h1 className="text-2xl sm:text-4xl font-black mb-2 leading-tight font-bangla">
              {isBN ? 'কাজের চাহিদা ও ঠিকাদারি বোর্ড' : 'Live Job Listings & Needs'}
            </h1>
            <p className="text-xs sm:text-sm text-teal-50 font-medium font-bangla">
              {isBN
                ? 'কুষ্টিয়া, খুলনা ও ঢাকাসহ সারা দেশে ক্রমবর্ধমান নেটওয়ার্কে সরাসরি পোস্ট করা কাজের বিবরণ দেখুন। লগইন ছাড়াই কাজ পোস্ট করুন এবং সরাসরি দর জানুন।'
                : 'Browse direct local job requirements across Kushtia, Khulna, Dhaka & our growing nationwide network. Post jobs without login and receive quotes directly.'}
            </p>
          </div>
          <div className="mt-4 md:mt-0 relative z-10 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setPostModalOpen(true)}
              className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center gap-2 cursor-pointer font-bangla"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{isBN ? 'ফ্রি কাজ পোস্ট (লগইন ছাড়াই)' : 'Post Free Job (No Login)'}</span>
            </button>
            <button
              type="button"
              onClick={() => setTrackerOpen(true)}
              className="px-4 py-2.5 bg-teal-900/50 hover:bg-teal-900/70 text-white border border-white/25 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer font-bangla"
            >
              <PackageSearch className="w-4 h-4" />
              <span>{isBN ? 'আমার জব ট্র্যাক' : 'Track My Job'}</span>
            </button>
          </div>
        </div>

        {/* Board Mode Switcher: Standard vs Daily Gigs vs Apprentice Pairing */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {[
            { id: '' as const, bn: 'সকল কাজ', en: 'All Jobs' },
            { id: 'daily_gig' as const, bn: '⚡ দৈনিক ও কুইক গিগ', en: '⚡ Daily & Quick Gigs' },
            { id: 'apprentice_pair' as const, bn: '🛠️ হেল্পার / শিক্ষানবিশ পেয়ারিং', en: '🛠️ Helper / Apprentice Pairing' },
          ].map((tab) => {
            const active = jobTypeFilter === tab.id;
            return (
              <button
                key={tab.id || 'all'}
                type="button"
                onClick={() => setJobTypeFilter(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer font-bangla ${
                  active
                    ? 'bg-teal-700 text-white border-teal-700 shadow-xs'
                    : 'bg-white dark:bg-gray-850 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-teal-600'
                }`}
              >
                {isBN ? tab.bn : tab.en}
              </button>
            );
          })}
        </div>

        {/* Kushtia Flagship Area Quick Chips */}
        <div className="mb-6 bg-white dark:bg-gray-850 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-teal-800 dark:text-teal-400 font-bangla mr-1 flex items-center gap-1">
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
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-teal-950/40'
                }`}
              >
                {isBN ? area.bn : area.en}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setUrgentOnly((v) => !v)}
            className={`ml-auto px-3 py-1.5 rounded-xl text-xs font-bold font-bangla transition-colors cursor-pointer border inline-flex items-center gap-1.5 ${
              urgentOnly
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-800 hover:bg-amber-100'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{isBN ? 'জরুরি কাজ (২ ঘণ্টায়)' : 'Urgent Jobs (2h)'}</span>
          </button>
        </div>

        {/* Bento Board Layout / Filters Row */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Left Filters */}
          <div className="lg:col-span-1 p-5 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-gray-800 shadow-sm space-y-5">
            <div className="pb-3 border-b border-slate-200 dark:border-gray-800 flex justify-between items-center">
              <span className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-gray-100 font-bangla">
                {isBN ? 'ফিল্টার সমূহ' : 'Filter Options'}
              </span>
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-bold text-teal-800 dark:text-teal-400 hover:underline cursor-pointer font-bangla"
              >
                {isBN ? 'সব মুছুন' : 'Clear All'}
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                {isBN ? 'এলাকা বা কাজের নাম লিখুন' : 'Area or Keyword'}
              </label>
              <SearchBarWithHistory
                variant="compact"
                showSubmitButton
                storageKey="mph_job_search_history_v1"
                value={search}
                onChange={setSearch}
                onSearch={handleJobSearch}
                onClear={() => fetchJobs('')}
                placeholder={isBN ? 'কুষ্টিয়া, ভেড়ামারা, ওয়েল্ডিং...' : 'e.g. Kushtia, Wiring...'}
                ariaLabel={isBN ? 'কাজের তালিকা অনুসন্ধান' : 'Search jobs'}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                {isBN ? 'বিভাগ (Division)' : 'Select Division'}
              </label>
              <select
                value={selectedDivision}
                onChange={(e) => {
                  setSelectedDivision(e.target.value);
                  setSelectedDistrict('');
                }}
                className="w-full px-2.5 py-2 bg-gray-50 dark:bg-slate-900 text-xs font-semibold rounded-xl border border-gray-200 dark:border-gray-700 text-slate-900 dark:text-gray-100 focus:outline-none"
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
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                {isBN ? 'জেলা (District)' : 'Select District'}
              </label>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                disabled={!selectedDivision}
                className="w-full px-2.5 py-2 bg-gray-50 dark:bg-slate-900 text-xs font-semibold rounded-xl border border-gray-200 dark:border-gray-700 text-slate-900 dark:text-gray-100 focus:outline-none disabled:opacity-50"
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
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                {isBN ? 'কাজের ক্যাটাগরি' : 'Select Category'}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-2.5 py-2 bg-gray-50 dark:bg-slate-900 text-xs font-semibold rounded-xl border border-gray-200 dark:border-gray-700 text-slate-900 dark:text-gray-100 focus:outline-none font-bangla"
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

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                {isBN ? 'শিফট / কাজের সময়' : 'Shift / Time Slot'}
              </label>
              <select
                value={shiftSlotFilter}
                onChange={(e) => setShiftSlotFilter(e.target.value)}
                className="w-full px-2.5 py-2 bg-gray-50 dark:bg-slate-900 text-xs font-semibold rounded-xl border border-gray-200 dark:border-gray-700 text-slate-900 dark:text-gray-100 focus:outline-none font-bangla"
              >
                <option value="">{isBN ? 'যেকোনো শিফট' : 'All Shifts'}</option>
                {WORK_SHIFT_OPTIONS.map((shift) => (
                  <option key={shift.key} value={shift.key}>
                    {isBN ? shift.bn : shift.en}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => fetchJobs()}
              className="w-full py-2.5 bg-teal-700 hover:bg-teal-800 active:scale-95 transition-all text-white font-bold text-xs rounded-xl cursor-pointer font-bangla"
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
              <div className="p-8 text-center bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 rounded-2xl border border-red-200 dark:border-red-900/30">
                <span className="text-xs font-bold font-bangla">{error}</span>
              </div>
            ) : (urgentOnly ? jobs.filter((j) => j.isUrgent) : jobs).length === 0 ? (
              <div className="p-10 sm:p-14 text-center bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-gray-800 space-y-4">
                <Briefcase className="w-11 h-11 text-teal-700 dark:text-teal-400 mx-auto" />
                <div className="space-y-1.5">
                  <h3 className="text-base sm:text-lg font-black text-slate-950 dark:text-white font-bangla">
                    {isBN ? 'এই এলাকায় এখন কোনো খোলা কাজ নেই' : 'No Open Jobs in This Area Right Now'}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-semibold max-w-md mx-auto font-bangla leading-relaxed">
                    {isBN
                      ? 'নিচে ক্লিক করে ১ মিনিটে কাজ পোস্ট করলে এলাকার যাচাইকৃত কর্মীরা সরাসরি আপনাকে দর জানাবেন (০% ফি)।'
                      : 'Post your requirement in 1 minute below — verified local pros will send quotes directly at 0% fee.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setPostModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold cursor-pointer font-bangla shadow-xs"
                  >
                    <PlusCircle className="w-4 h-4 shrink-0" />
                    <span>{isBN ? 'ফ্রি দর জানুন (১ মিনিটে)' : 'Get Free Quotes (1 Min)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-4 py-2.5 bg-slate-100 dark:bg-gray-800 text-slate-800 dark:text-gray-200 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors cursor-pointer font-bangla"
                  >
                    {isBN ? 'সকল ফিল্টার রিসেট' : 'Reset All Filters'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex justify-between items-center px-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                    {isBN
                      ? `${toBengaliDigits((urgentOnly ? jobs.filter((j) => j.isUrgent) : jobs).length)}টি সচল কাজ পাওয়া গেছে`
                      : `${(urgentOnly ? jobs.filter((j) => j.isUrgent) : jobs).length} Active Jobs Available`}
                  </span>
                </div>

                {(urgentOnly ? jobs.filter((j) => j.isUrgent) : jobs).map((job) => {
                  const isPhoneRedacted =
                    !job.contactPhone || job.contactPhone.includes('সুরক্ষিত');
                  const catDisplay =
                    categoryKeys.find((c) => c.key === job.category)?.[isBN ? 'bn' : 'en'] ||
                    t('jobCategories', job.category);
                  const proposals = job.proposals || [];
                  const isExpanded = Boolean(expandedProposals[job.id]);
                  const activeGuestId = ensureGuestIdentity().guestId;
                  const savedGuestId = localStorage.getItem('guestId') || activeGuestId;
                  const trackedPhoneDigits = (localStorage.getItem('mh_last_track_query') || '').replace(/\D/g, '');
                  const canManageProposals = Boolean(
                    (currentUser && (currentUser.role === 'admin' || currentUser.id === job.userId)) ||
                      (savedGuestId && savedGuestId === job.userId) ||
                      (trackedPhoneDigits.length >= 6 && `guest_${trackedPhoneDigits}` === job.userId)
                  );

                  return (
                    <div
                      key={job.id}
                      className={`p-6 bg-white dark:bg-gray-850 rounded-2xl border shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between ${
                        job.isUrgent
                          ? 'border-amber-400 dark:border-amber-700'
                          : 'border-slate-200 dark:border-gray-800'
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold font-bangla">
                            {job.isUrgent && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-600 text-white text-[11px] font-extrabold">
                                <Zap className="w-3 h-3" />
                                <span>{isBN ? 'জরুরি (২ ঘণ্টায়)' : 'Urgent (2h)'}</span>
                              </span>
                            )}
                            <span className="text-emerald-800 dark:text-emerald-400">
                              {catDisplay}
                            </span>
                            <span aria-hidden="true" className="text-slate-400">·</span>
                            <span className="text-slate-800 dark:text-slate-200 inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                              <span>
                                {[job.union, job.thana, job.serviceArea, job.district]
                                  .filter(Boolean)
                                  .join(', ') || `${job.district}, ${job.division}`}
                              </span>
                            </span>
                          </div>
                          <span className="text-xs text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{new Date(job.createdAt).toLocaleDateString(isBN ? 'bn-BD' : 'en-US')}</span>
                          </span>
                        </div>

                        <h2 className="text-base sm:text-lg font-black text-slate-950 dark:text-white mb-2 tracking-tight leading-snug font-bangla">
                          {job.title}
                        </h2>
                        {(job.jobType === 'daily_gig' || job.jobType === 'apprentice_pair' || job.shiftSlot || job.workersNeeded || job.durationText) && (
                          <div className="mb-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-bold font-bangla text-teal-800 dark:text-teal-300">
                            {job.jobType === 'daily_gig' && (
                              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                                <Zap className="w-3.5 h-3.5 shrink-0" />
                                <span>{isBN ? 'দৈনিক / কুইক গিগ' : 'Daily / Quick Gig'}</span>
                              </span>
                            )}
                            {job.jobType === 'apprentice_pair' && (
                              <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400">
                                <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                                <span>{isBN ? 'হেল্পার / শিক্ষানবিশ পেয়ারিং' : 'Helper / Apprentice Pairing'}</span>
                              </span>
                            )}
                            {job.workersNeeded && (
                              <>
                                <span aria-hidden="true" className="text-slate-400">·</span>
                                <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 tabular-nums">
                                  <Users className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    {isBN
                                      ? `${toBengaliDigits(job.workersNeeded)} জন প্রয়োজন`
                                      : `${job.workersNeeded} needed`}
                                  </span>
                                </span>
                              </>
                            )}
                            {job.shiftSlot && (
                              <>
                                <span aria-hidden="true" className="text-slate-400">·</span>
                                <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300">
                                  <Clock className="w-3.5 h-3.5 shrink-0" />
                                  <span>{resolveOptionLabel(WORK_SHIFT_OPTIONS, job.shiftSlot, isBN)}</span>
                                </span>
                              </>
                            )}
                            {job.durationText && (
                              <>
                                <span aria-hidden="true" className="text-slate-400">·</span>
                                <span className="text-slate-700 dark:text-slate-300">{job.durationText}</span>
                              </>
                            )}
                          </div>
                        )}
                        <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-medium mb-4 leading-relaxed font-bangla whitespace-pre-line">
                          {job.description}
                        </p>
                        {job.issuePhoto && (
                          <div className="mb-4">
                            <button
                              type="button"
                              onClick={() => setPreviewPhoto(job.issuePhoto || null)}
                              className="group relative inline-flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-teal-600 transition-colors cursor-pointer text-left"
                            >
                              <img
                                src={job.issuePhoto}
                                alt={isBN ? 'সমস্যার ছবি' : 'Issue photo'}
                                className="w-16 h-16 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                              />
                              <div className="pr-2">
                                <span className="block text-xs font-bold text-slate-900 dark:text-white font-bangla">
                                  {isBN ? 'গ্রাহকের যুক্ত করা সমস্যার ছবি' : 'Customer Issue Photo'}
                                </span>
                                <span className="block text-[11px] font-semibold text-teal-700 dark:text-teal-400 font-bangla group-hover:underline">
                                  {isBN ? 'বড় করে দেখুন →' : 'Click to enlarge →'}
                                </span>
                              </div>
                            </button>
                          </div>
                        )}
                        {job.audioNote && (
                          <div className="mb-4 p-3 rounded-xl border border-teal-200 dark:border-teal-800/60 bg-teal-50/50 dark:bg-teal-950/20 space-y-1.5">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-teal-800 dark:text-teal-300 font-bangla">
                              <Volume2 className="w-4 h-4 shrink-0" />
                              <span>{isBN ? 'গ্রাহকের ভয়েস বার্তা (সমস্যার বিবরণ)' : 'Customer Voice Note'}</span>
                            </div>
                            <audio controls src={job.audioNote} className="w-full h-9 rounded-lg" />
                          </div>
                        )}
                      </div>

                      <div className="pt-4 border-t border-slate-100 dark:border-gray-800 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                        <div className="flex flex-col">
                          <span className="text-xs text-slate-700 dark:text-slate-300 font-bold font-bangla">
                            {isBN ? 'প্রস্তাবিত বাজেট / বেতন' : 'Offered Budget'}
                          </span>
                          <span className="text-sm font-black text-emerald-700 dark:text-emerald-400 flex items-center gap-0.5 tabular-nums">
                            <DollarSign className="w-3.5 h-3.5 shrink-0" />
                            <span>{job.budget}</span>
                          </span>
                        </div>

                        <div className="w-full sm:w-auto flex flex-wrap items-center gap-2">
                          <div className="text-left sm:text-right text-xs text-slate-700 dark:text-slate-300 font-bold mr-2">
                            <span className="block font-black text-slate-900 dark:text-slate-100 text-xs font-bangla">
                              {job.postedByName}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-bangla">
                              {isPhoneRedacted && <Lock className="w-3 h-3 text-amber-600" />}
                              <span>{job.contactPhone}</span>
                            </span>
                          </div>

                          {job.status === 'open' && (job.jobType === 'daily_gig' || job.jobType === 'apprentice_pair') && (
                            <button
                              type="button"
                              disabled={quickApplyBusyId === job.id}
                              onClick={() => handleQuickOneClickApply(job)}
                              className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-extrabold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-pointer font-bangla transition-colors"
                            >
                              <Zap className="w-3.5 h-3.5" />
                              <span>
                                {quickApplyBusyId === job.id
                                  ? isBN
                                    ? 'আবেদন হচ্ছে...'
                                    : 'Applying...'
                                  : isBN
                                  ? '১ ক্লিকে আবেদন'
                                  : '1-Click Apply'}
                              </span>
                            </button>
                          )}

                          {job.status === 'open' && (
                            <button
                              type="button"
                              onClick={() => openQuoteModal(job)}
                              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-pointer font-bangla transition-colors"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{isBN ? 'কাজের প্রস্তাব পাঠান' : 'Submit Quote'}</span>
                            </button>
                          )}

                          {quickApplyNotice[job.id] && (
                            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 font-bangla">
                              {quickApplyNotice[job.id]}
                            </span>
                          )}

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
                            className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs rounded-xl text-center active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer font-bangla"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>
                              {isBN ? 'ইন-অ্যাপ চ্যাট' : 'In-App Chat'}
                            </span>
                          </button>

                          {!isPhoneRedacted && (
                            <a
                              href={`tel:${job.contactPhone}`}
                              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl text-center active:scale-95 transition-all inline-flex items-center gap-1 font-bangla"
                            >
                              <PhoneCall className="w-3.5 h-3.5" />
                              <span>{isBN ? 'কল করুন' : 'Call'}</span>
                            </a>
                          )}
                        </div>
                      </div>

                      {/* Submitted Worker Proposals Bar */}
                      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedProposals((prev) => ({ ...prev, [job.id]: !prev[job.id] }))
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 dark:text-teal-400 hover:underline cursor-pointer font-bangla"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>
                            {isBN
                              ? `জমা পড়া কাজের প্রস্তাব (${toBengaliDigits(proposals.length)}টি)`
                              : `Submitted Proposals (${proposals.length})`}
                          </span>
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>

                        {isExpanded && (
                          <div className="mt-3 space-y-2.5">
                            {proposals.length === 0 ? (
                              <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla">
                                {isBN
                                  ? 'এখনও কোনো কর্মী প্রস্তাব পাঠাননি। প্রথম হিসেবে নিজের দর ও সময় উল্লেখ করে প্রস্তাব দিন।'
                                  : 'No proposals yet. Submit the first quote with your rate and timeline.'}
                              </p>
                            ) : (
                              proposals.map((prop) => (
                                <div
                                  key={prop.id}
                                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bangla">
                                      {prop.workerSlug ? (
                                        <Link
                                          to={`/workers/${prop.workerSlug}`}
                                          className="font-bold text-teal-800 dark:text-teal-400 hover:underline"
                                        >
                                          {prop.workerName}
                                        </Link>
                                      ) : (
                                        <span className="font-bold text-slate-950 dark:text-white">
                                          {prop.workerName}
                                        </span>
                                      )}
                                      <span aria-hidden="true" className="text-slate-400">·</span>
                                      <span className="font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                                        {prop.proposedBudget}
                                      </span>
                                      <span aria-hidden="true" className="text-slate-400">·</span>
                                      <span className="text-slate-700 dark:text-slate-300">
                                        {prop.estimatedTime}
                                      </span>
                                      {prop.status !== 'pending' && (
                                        <>
                                          <span aria-hidden="true" className="text-slate-400">·</span>
                                          <span className="font-bold text-teal-800 dark:text-teal-300 inline-flex items-center gap-1">
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                            {prop.status === 'accepted'
                                              ? isBN
                                                ? 'নির্বাচিত'
                                                : 'Accepted'
                                              : isBN
                                              ? 'শর্টলিস্টেড'
                                              : 'Shortlisted'}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-800 dark:text-slate-200 font-bangla">
                                      {prop.message}
                                    </p>
                                  </div>

                                  {canManageProposals && (
                                    <div className="flex items-center gap-2 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateProposalStatus(job.id, prop.id, 'shortlisted')}
                                        className="px-2.5 py-1 rounded-lg border border-teal-600 text-teal-800 dark:text-teal-300 text-xs font-bold hover:bg-teal-50 dark:hover:bg-teal-950/30 cursor-pointer font-bangla"
                                      >
                                        {isBN ? 'শর্টলিস্ট' : 'Shortlist'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateProposalStatus(job.id, prop.id, 'accepted')}
                                        className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer font-bangla"
                                      >
                                        {isBN ? 'নির্বাচন' : 'Accept'}
                                      </button>
                                    </div>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Submit Quote / Proposal Modal */}
      {quoteTargetJob && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-slate-950 dark:text-white font-bangla">
                  {isBN ? 'কাজের প্রস্তাব পাঠান' : 'Submit Work Proposal'}
                </h3>
                <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla mt-0.5 line-clamp-1">
                  {quoteTargetJob.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuoteTargetJob(null)}
                aria-label="Close quote modal"
                className="p-1.5 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {quoteFeedback && (
              <div
                className={`p-3 rounded-xl text-xs font-bold font-bangla ${
                  quoteFeedback.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'bg-rose-50 text-rose-900 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300'
                }`}
              >
                {quoteFeedback.text}
              </div>
            )}

            <form onSubmit={handleSubmitQuote} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1 font-bangla">
                  {isBN ? 'আপনার নাম / প্রতিষ্ঠানের নাম' : 'Your Name / Trade Name'}
                </label>
                <input
                  type="text"
                  value={quoteWorkerName}
                  onChange={(e) => setQuoteWorkerName(e.target.value)}
                  placeholder={isBN ? 'যেমন: মো. করিম ইলেকট্রিশিয়ান' : 'e.g. Karim Electrical'}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1 font-bangla">
                    {isBN ? 'প্রস্তাবিত দর *' : 'Proposed Rate *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={quoteBudget}
                    onChange={(e) => setQuoteBudget(e.target.value)}
                    placeholder={isBN ? 'যেমন: ১,২০০ টাকা' : 'e.g. 1,200 BDT'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1 font-bangla">
                    {isBN ? 'সম্ভাব্য সময়' : 'Estimated Time'}
                  </label>
                  <input
                    type="text"
                    value={quoteTimeline}
                    onChange={(e) => setQuoteTimeline(e.target.value)}
                    placeholder={isBN ? 'যেমন: আজ বিকেল / ১ দিন' : 'e.g. Today / 1 day'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1 font-bangla">
                  {isBN ? 'অভিজ্ঞতা ও কাজের সংক্ষিপ্ত বিবরণ *' : 'Experience & Work Note *'}
                </label>
                <textarea
                  required
                  rows={3}
                  value={quoteMessage}
                  onChange={(e) => setQuoteMessage(e.target.value)}
                  placeholder={
                    isBN
                      ? 'এই কাজটিতে আপনার অভিজ্ঞতা এবং কীভাবে কাজটি করবেন সংক্ষেপে লিখুন...'
                      : 'Briefly explain your experience and approach for this job...'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1 font-bangla">
                  {isBN ? 'ফোন নম্বর (শুধু জবদাতা ও অ্যাডমিন দেখবেন)' : 'Phone (Visible only to job owner & admin)'}
                </label>
                <input
                  type="tel"
                  value={quotePhone}
                  onChange={(e) => setQuotePhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuoteTargetJob(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer font-bangla"
                >
                  {isBN ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={quoteSubmitting}
                  className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer font-bangla"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {quoteSubmitting
                      ? isBN
                        ? 'পাঠানো হচ্ছে...'
                        : 'Sending...'
                      : isBN
                      ? 'প্রস্তাব পাঠান'
                      : 'Send Proposal'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <QuickJobModal
        isOpen={postModalOpen}
        onClose={handleClosePostModal}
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
      <GuestTrackerModal
        isOpen={trackerOpen}
        onClose={() => setTrackerOpen(false)}
      />

      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-700 p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-900 dark:text-white font-bangla">
                {isBN ? 'গ্রাহকের আপলোড করা সমস্যার ছবি' : 'Customer Issue Photo'}
              </span>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label={isBN ? 'বন্ধ করুন' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewPhoto}
              alt={isBN ? 'সমস্যার ছবি' : 'Issue photo'}
              className="w-full max-h-[75vh] object-contain rounded-xl bg-slate-100 dark:bg-slate-900"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default JobBoard;
