import React, { useState, useEffect } from 'react';
import {
  X,
  Search,
  CheckCircle2,
  Clock,
  Briefcase,
  PackageCheck,
  MapPin,
  Zap,
  AlertCircle,
  ArrowRight,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';

interface TrackedJob {
  id: string;
  title: string;
  category: string;
  district: string;
  serviceArea?: string;
  budget: string;
  status: 'open' | 'closed';
  isUrgent?: boolean;
  proposalsCount: number;
  acceptedWorkerName?: string | null;
  maskedPhone: string;
  createdAt: string;
}

interface TrackedOrder {
  id: string;
  serviceTitle: string;
  artisanName: string;
  artisanSlug: string;
  district: string;
  amount: number;
  paymentMethod: string;
  status: string;
  escrowStatus: string;
  maskedPhone: string;
  createdAt: string;
}

interface GuestTrackerModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
}

const toBengaliDigits = (val: string | number): string =>
  String(val).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);

const STORAGE_KEY = 'mh_last_track_query';

const GuestTrackerModal: React.FC<GuestTrackerModalProps> = ({
  isOpen,
  onClose,
  initialQuery = '',
}) => {
  const { isBN, t } = useLanguage();
  const navigate = useNavigate();

  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const [jobs, setJobs] = useState<TrackedJob[]>([]);
  const [orders, setOrders] = useState<TrackedOrder[]>([]);

  const runLookup = async (rawInput: string) => {
    const clean = rawInput.trim();
    if (!clean) {
      setError(
        isBN
          ? 'মোবাইল নম্বর (যেমন: 017XXXXXXXX) অথবা জব/অর্ডার কোড লিখুন।'
          : 'Enter your mobile number or job/order tracking code.'
      );
      return;
    }

    setLoading(true);
    setError('');
    setSearched(false);
    try {
      const res = await fetch(`/api/public/track?q=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Lookup failed');
      }
      setJobs(Array.isArray(data.data?.jobs) ? data.data.jobs : []);
      setOrders(Array.isArray(data.data?.orders) ? data.data.orders : []);
      setSearched(true);
      try {
        localStorage.setItem(STORAGE_KEY, clean);
      } catch {
        // ignore storage quota errors
      }
    } catch (err: any) {
      setError(
        err?.message ||
          (isBN ? 'তথ্য খুঁজে পেতে সমস্যা হয়েছে।' : 'Failed to look up tracking details.')
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    const stored = (() => {
      try {
        return localStorage.getItem(STORAGE_KEY) || '';
      } catch {
        return '';
      }
    })();
    const startQuery = initialQuery || stored;
    if (startQuery) {
      setQuery(startQuery);
      runLookup(startQuery);
    } else {
      setJobs([]);
      setOrders([]);
      setSearched(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialQuery]);

  if (!isOpen) return null;

  const formatOrderStatus = (st: string) => {
    const map: Record<string, { bn: string; en: string; cls: string }> = {
      pending: { bn: 'অপেক্ষমাণ', en: 'Pending', cls: 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40' },
      ongoing: { bn: 'চলমান', en: 'In Progress', cls: 'text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40' },
      completed: { bn: 'সম্পন্ন', en: 'Completed', cls: 'text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40' },
      cancelled: { bn: 'বাতিল', en: 'Cancelled', cls: 'text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40' },
    };
    const m = map[st] || map.pending;
    return { label: isBN ? m.bn : m.en, cls: m.cls };
  };

  const totalMatches = jobs.length + orders.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-tracker-title"
    >
      <div className="w-full max-w-lg bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-fade-in my-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2
              id="guest-tracker-title"
              className="text-base sm:text-lg font-bold text-slate-950 dark:text-white font-bangla"
            >
              {isBN ? 'জব ও বুকিং স্ট্যাটাস ট্র্যাক করুন' : 'Track Your Job or Booking'}
            </h2>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla mt-0.5">
              {isBN
                ? 'লগইন ছাড়াই আপনার মোবাইল নম্বর অথবা ট্র্যাকিং কোড দিয়ে সর্বশেষ আপডেট দেখুন'
                : 'Check live updates using your mobile number or job/order code — no login required'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={isBN ? 'বন্ধ করুন' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runLookup(query);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isBN ? 'মোবাইল নম্বর (017...) বা কোড (job_...)' : 'Phone (017...) or tracking code'}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60 font-bangla whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4" />
              <span>{loading ? (isBN ? 'খুঁজছি...' : 'Checking...') : isBN ? 'ট্র্যাক করুন' : 'Track'}</span>
            </button>
          </form>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-300 font-bangla">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {searched && totalMatches === 0 && !loading && (
            <div className="text-center py-8 px-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
              <Clock className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-sm font-bold text-slate-900 dark:text-white font-bangla">
                {isBN ? 'এই নম্বরে বা কোডে কোনো জব বা বুকিং পাওয়া যায়নি' : 'No matching jobs or bookings found'}
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla">
                {isBN
                  ? 'মোবাইল নম্বরের সব ১১টি সংখ্যা সঠিকভাবে দিয়ে আবার চেষ্টা করুন অথবা নতুন কাজ পোস্ট করুন।'
                  : 'Double-check your 11-digit mobile number or tracking code.'}
              </p>
            </div>
          )}

          {totalMatches > 0 && (
            <div className="space-y-3 max-h-[52vh] overflow-y-auto pr-1">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold font-bangla mb-1">
                        <span className="inline-flex items-center gap-1 text-teal-800 dark:text-teal-400">
                          <Briefcase className="w-3.5 h-3.5" />
                          {t('jobCategories', job.category)}
                        </span>
                        {job.isUrgent && (
                          <span className="inline-flex items-center gap-0.5 text-amber-800 dark:text-amber-300">
                            <Zap className="w-3.5 h-3.5 fill-current" />
                            {isBN ? 'জরুরি' : 'Urgent'}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-slate-950 dark:text-white font-bangla">
                        {job.title}
                      </h3>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 font-bangla ${
                        job.status === 'open'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {job.status === 'open'
                        ? isBN
                          ? 'চলমান'
                          : 'Open'
                        : isBN
                        ? 'সম্পন্ন/বন্ধ'
                        : 'Closed'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700 dark:text-slate-300 font-bangla">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {job.serviceArea ? `${job.serviceArea}, ${job.district}` : job.district}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-bold text-teal-800 dark:text-teal-400">
                      <Users className="w-3.5 h-3.5" />
                      {isBN
                        ? `${toBengaliDigits(job.proposalsCount)}টি কর্মীর প্রস্তাব`
                        : `${job.proposalsCount} worker quotes`}
                    </span>
                  </div>

                  {job.acceptedWorkerName && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 font-bangla">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        {isBN
                          ? `নির্বাচিত কর্মী: ${job.acceptedWorkerName}`
                          : `Selected worker: ${job.acceptedWorkerName}`}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs font-bangla">
                    <span className="text-slate-600 dark:text-slate-400 font-mono">
                      {isBN ? `কোড: ${job.id}` : `ID: ${job.id}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate('/jobs');
                      }}
                      className="inline-flex items-center gap-1 font-bold text-teal-800 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      <span>{isBN ? 'প্রস্তাব ও জব বোর্ড দেখুন' : 'View on Job Board'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {orders.map((ord) => {
                const st = formatOrderStatus(ord.status);
                return (
                  <div
                    key={ord.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-800 dark:text-blue-400 font-bangla mb-1">
                          <PackageCheck className="w-3.5 h-3.5" />
                          {isBN ? 'সার্ভিস বুকিং' : 'Service Booking'}
                        </span>
                        <h3 className="text-sm font-bold text-slate-950 dark:text-white font-bangla">
                          {ord.serviceTitle}
                        </h3>
                        <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla">
                          {isBN ? `কর্মী: ${ord.artisanName}` : `Worker: ${ord.artisanName}`} ·{' '}
                          {isBN ? `৳${toBengaliDigits(ord.amount)}` : `৳${ord.amount}`}
                        </p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 font-bangla ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs font-bangla">
                      <span className="font-mono text-slate-600 dark:text-slate-400">{ord.id}</span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate(`/workers/${ord.artisanSlug}#reviews-section`);
                          }}
                          className="font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                        >
                          {isBN ? 'রিভিউ দিন ★' : 'Leave Review ★'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate(`/workers/${ord.artisanSlug}`);
                          }}
                          className="font-bold text-teal-800 dark:text-teal-400 hover:underline cursor-pointer"
                        >
                          {isBN ? 'প্রোফাইল →' : 'Profile →'}
                        </button>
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
  );
};

export default GuestTrackerModal;
