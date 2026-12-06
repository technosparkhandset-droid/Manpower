import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  Star,
  CheckCircle2,
  RotateCcw,
  Trash2,
  ExternalLink,
  Megaphone,
  Save,
  Loader2,
  BadgeDollarSign,
  Activity,
  Monitor,
  Smartphone,
  Globe,
  RefreshCw,
  BarChart3,
  Sparkles,
  Users,
  Eye,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { B2BManpowerRequest, ServiceOrder, SiteSettings } from '../../types';
import ConfirmModal from '../common/ConfirmModal';

/* ────────────────────────────────────────────────────────────────────────────
   1. ADMIN REPORTS & REVIEWS MODERATION PANEL
   ──────────────────────────────────────────────────────────────────────────── */
interface AdminReportsReviewsPanelProps {
  profiles: any[];
  isBN: boolean;
  onProfileUpdated: () => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export const AdminReportsReviewsPanel: React.FC<AdminReportsReviewsPanelProps> = ({
  profiles,
  isBN,
  onProfileUpdated,
  onSuccess,
  onError,
}) => {
  const [subMode, setSubMode] = useState<'reports' | 'reviews'>('reports');
  const [reportFilter, setReportFilter] = useState<'all' | 'pending' | 'resolved'>('all');
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string>('');
  const [pendingDelete, setPendingDelete] = useState<{
    type: 'report' | 'review';
    profileId: string;
    itemId: string;
    label: string;
  } | null>(null);

  const allReports = profiles.flatMap((profile) =>
    (Array.isArray(profile.reports) ? profile.reports : []).map((report: any) => ({
      profile,
      report: {
        ...report,
        status: report.status === 'resolved' ? 'resolved' : 'pending',
      },
    }))
  );

  allReports.sort(
    (a, b) => new Date(b.report.createdAt || 0).getTime() - new Date(a.report.createdAt || 0).getTime()
  );

  const pendingReportsCount = allReports.filter((r) => r.report.status !== 'resolved').length;
  const resolvedReportsCount = allReports.filter((r) => r.report.status === 'resolved').length;

  const filteredReports = allReports.filter((item) => {
    if (reportFilter === 'pending') return item.report.status !== 'resolved';
    if (reportFilter === 'resolved') return item.report.status === 'resolved';
    return true;
  });

  const allReviews = profiles.flatMap((profile) =>
    (Array.isArray(profile.reviews) ? profile.reviews : []).map((review: any) => ({
      profile,
      review,
    }))
  );

  allReviews.sort(
    (a, b) => new Date(b.review.createdAt || 0).getTime() - new Date(a.review.createdAt || 0).getTime()
  );

  const handleUpdateReportStatus = async (
    profileId: string,
    reportId: string,
    nextStatus: 'pending' | 'resolved'
  ) => {
    setBusyId(reportId);
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(
        `/api/admin/profiles/${encodeURIComponent(profileId)}/reports/${encodeURIComponent(reportId)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: nextStatus,
            adminNote: noteMap[reportId] ?? undefined,
          }),
        }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Update failed');
      onSuccess(
        nextStatus === 'resolved'
          ? isBN
            ? 'অভিযোগটি সমাধান (Resolved) হিসেবে চিহ্নিত হয়েছে।'
            : 'Complaint marked as resolved.'
          : isBN
          ? 'অভিযোগটি পুনরায় পেন্ডিং অবস্থায় নেওয়া হয়েছে।'
          : 'Complaint reopened as pending.'
      );
      onProfileUpdated();
    } catch (err: any) {
      onError(err.message || (isBN ? 'অভিযোগ আপডেট ব্যর্থ।' : 'Failed to update report.'));
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteReport = async (profileId: string, reportId: string) => {
    setBusyId(reportId);
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(
        `/api/admin/profiles/${encodeURIComponent(profileId)}/reports/${encodeURIComponent(reportId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Delete failed');
      onSuccess(isBN ? 'অভিযোগটি তালিকা থেকে মুছে ফেলা হয়েছে।' : 'Complaint deleted.');
      onProfileUpdated();
    } catch (err: any) {
      onError(err.message || (isBN ? 'অভিযোগ মুছতে ব্যর্থ।' : 'Failed to delete report.'));
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteReview = async (profileId: string, reviewId: string) => {
    setBusyId(reviewId);
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(
        `/api/admin/profiles/${encodeURIComponent(profileId)}/reviews/${encodeURIComponent(reviewId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Delete review failed');
      onSuccess(isBN ? 'রিভিউটি সফলভাবে মুছে ফেলা হয়েছে এবং গড় রেটিং আপডেট হয়েছে।' : 'Review deleted.');
      onProfileUpdated();
    } catch (err: any) {
      onError(err.message || (isBN ? 'রিভিউ মুছতে ব্যর্থ।' : 'Failed to delete review.'));
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden animate-fade-in">
      <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-rose-950/90 text-white border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-black text-white font-bangla flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
            <span>{isBN ? 'অভিযোগ ও রিভিউ মডারেশন সেন্টার' : 'Complaints & Reviews Moderation Center'}</span>
          </h2>
          <p className="text-xs text-slate-300 font-bangla mt-0.5">
            {isBN
              ? 'ব্যবহারকারীদের দাখিল করা অভিযোগ নিষ্পত্তি করুন এবং ভুয়া বা অযাচিত রিভিউ নিয়ন্ত্রণ করুন।'
              : 'Resolve user complaints and moderate customer reviews across worker profiles.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-slate-900/80 border border-slate-700/80 p-0.5 text-xs font-bold font-bangla">
            <button
              type="button"
              onClick={() => setSubMode('reports')}
              className={`px-3.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                subMode === 'reports'
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {isBN ? `অভিযোগ (${allReports.length})` : `Complaints (${allReports.length})`}
            </button>
            <button
              type="button"
              onClick={() => setSubMode('reviews')}
              className={`px-3.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                subMode === 'reviews'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {isBN ? `রিভিউ (${allReviews.length})` : `Reviews (${allReviews.length})`}
            </button>
          </div>
          <button
            type="button"
            onClick={onProfileUpdated}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isBN ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {subMode === 'reports' ? (
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {([
                ['all', isBN ? `সকল (${allReports.length})` : `All (${allReports.length})`],
                ['pending', isBN ? `পেন্ডিং (${pendingReportsCount})` : `Pending (${pendingReportsCount})`],
                ['resolved', isBN ? `সমাধান হয়েছে (${resolvedReportsCount})` : `Resolved (${resolvedReportsCount})`],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setReportFilter(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold font-bangla cursor-pointer ${
                    reportFilter === key
                      ? 'bg-slate-900 text-white dark:bg-teal-700'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 font-bangla">
              ভবিষ্যতে অটো-সাসপেন্ড ও ডিস্পিউট এসকেলের জন্য কাঠামো প্রস্তুত
            </span>
          </div>

          {filteredReports.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-xs font-bold text-slate-500 font-bangla">
                {isBN ? 'এই মুহূর্তে কোনো অমীমাংসিত অভিযোগ নেই।' : 'No complaints found in this view.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReports.map(({ profile, report }) => {
                const isResolved = report.status === 'resolved';
                return (
                  <div
                    key={report.id}
                    className={`p-4 rounded-xl border space-y-3 ${
                      isResolved
                        ? 'bg-slate-50/70 dark:bg-slate-900/40 border-gray-200 dark:border-gray-800'
                        : 'bg-rose-50/40 dark:bg-rose-950/10 border-rose-200 dark:border-rose-900/50'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              isResolved
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                                : 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400'
                            }`}
                          >
                            {isResolved ? (isBN ? 'সমাধান হয়েছে' : 'Resolved') : (isBN ? 'পেন্ডিং অভিযোগ' : 'Pending')}
                          </span>
                          <span className="text-xs font-black text-slate-900 dark:text-white font-bangla">
                            {profile.fullName}
                          </span>
                          <Link
                            to={`/workers/${profile.slug}`}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-teal-400 hover:underline"
                          >
                            <span>/{profile.slug}</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                        <p className="text-xs font-bold text-rose-700 dark:text-rose-300 font-bangla">
                          কারণ: {report.reason}
                        </p>
                        {report.details && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 font-bangla">
                            বিস্তারিত: {report.details}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-700 dark:text-slate-300 font-mono">
                          Reporter: {report.reporterContact || 'Anonymous'} ·{' '}
                          {report.createdAt ? String(report.createdAt).substring(0, 16).replace('T', ' ') : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyId === report.id}
                          onClick={() =>
                            handleUpdateReportStatus(
                              profile.id,
                              report.id,
                              isResolved ? 'pending' : 'resolved'
                            )
                          }
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                            isResolved
                              ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          }`}
                        >
                          {isResolved ? <RotateCcw className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                          <span>{isResolved ? (isBN ? 'পুনরায় খুলুন' : 'Reopen') : (isBN ? 'সমাধান করুন' : 'Resolve')}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === report.id}
                          onClick={() =>
                            setPendingDelete({
                              type: 'report',
                              profileId: profile.id,
                              itemId: report.id,
                              label: profile.fullName || '',
                            })
                          }
                          className="p-2 rounded-lg bg-rose-100 text-rose-600 hover:bg-rose-200 cursor-pointer"
                          title={isBN ? 'মুছে ফেলুন' : 'Delete'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-gray-200/70 dark:border-gray-800">
                      <input
                        type="text"
                        value={noteMap[report.id] ?? report.adminNote ?? ''}
                        onChange={(e) => setNoteMap((prev) => ({ ...prev, [report.id]: e.target.value }))}
                        placeholder={isBN ? 'অ্যাডমিন সমাধান নোট লিখুন (ঐচ্ছিক)...' : 'Add admin resolution note...'}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-slate-900 text-xs font-bangla"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="p-5 space-y-3">
          {allReviews.length === 0 ? (
            <p className="py-10 text-center text-xs font-bold text-slate-500 font-bangla">
              {isBN ? 'কোনো গ্রাহক রিভিউ পাওয়া যায়নি।' : 'No customer reviews found.'}
            </p>
          ) : (
            allReviews.map(({ profile, review }) => (
              <div
                key={review.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 text-[11px] font-black">
                      <Star className="w-3 h-3 fill-current" />
                      {review.rating}
                    </span>
                    <span className="text-xs font-black text-slate-900 dark:text-white font-bangla">
                      {review.reviewerName || review.customerName || 'গ্রাহক'}
                    </span>
                    <span className="text-[11px] text-slate-700 dark:text-slate-300">→</span>
                    <Link
                      to={`/workers/${profile.slug}`}
                      className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline font-bangla"
                    >
                      {profile.fullName}
                    </Link>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla">{review.comment}</p>
                  <p className="text-[10px] text-slate-700 dark:text-slate-300 font-mono">
                    {review.reviewerPhone ? `${review.reviewerPhone} · ` : ''}
                    {review.createdAt ? String(review.createdAt).substring(0, 16).replace('T', ' ') : ''}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busyId === review.id}
                  onClick={() =>
                    setPendingDelete({
                      type: 'review',
                      profileId: profile.id,
                      itemId: review.id,
                      label: profile.fullName || '',
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200 text-xs font-bold shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isBN ? 'রিভিউ মুছুন' : 'Delete Review'}</span>
                </button>
              </div>
            ))
          )}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(pendingDelete)}
        tone="danger"
        busy={Boolean(pendingDelete && busyId === pendingDelete.itemId)}
        title={
          pendingDelete?.type === 'report'
            ? isBN
              ? 'অভিযোগটি মুছে ফেলতে চান?'
              : 'Delete complaint?'
            : isBN
            ? 'গ্রাহকের রিভিউটি মুছে ফেলতে চান?'
            : 'Delete review?'
        }
        message={
          pendingDelete?.type === 'report'
            ? isBN
              ? `${pendingDelete.label} প্রোফাইলের এই অভিযোগ রেকর্ডটি স্থায়ীভাবে মুছে যাবে।`
              : `This complaint record on ${pendingDelete?.label} will be permanently deleted.`
            : isBN
            ? `${pendingDelete?.label} প্রোফাইলের এই রিভিউটি স্থায়ীভাবে মুছে যাবে এবং গড় রেটিং পুনরায় গণনা করা হবে।`
            : `This review on ${pendingDelete?.label} will be deleted and rating recalculated.`
        }
        confirmLabel={isBN ? 'হ্যাঁ, মুছে ফেলুন' : 'Yes, Delete'}
        cancelLabel={isBN ? 'বাতিল করুন' : 'Cancel'}
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          const target = pendingDelete;
          setPendingDelete(null);
          if (target.type === 'report') {
            await handleDeleteReport(target.profileId, target.itemId);
          } else {
            await handleDeleteReview(target.profileId, target.itemId);
          }
        }}
      />
    </div>
  );
};

/* ────────────────────────────────────────────────────────────────────────────
   2. ADMIN BROADCAST BANNER & OUTREACH QUICK CONTROL
   ──────────────────────────────────────────────────────────────────────────── */
interface AdminBroadcastBoxProps {
  cmsForm: SiteSettings;
  setCmsForm: React.Dispatch<React.SetStateAction<SiteSettings>>;
  onSaveCms: () => void;
  cmsSaving: boolean;
  isBN: boolean;
}

export const AdminBroadcastBox: React.FC<AdminBroadcastBoxProps> = ({
  cmsForm,
  setCmsForm,
  onSaveCms,
  cmsSaving,
  isBN,
}) => {
  const banner = cmsForm.broadcastBanner || {
    active: false,
    messageBN: '',
    messageEN: '',
    linkTo: '/register',
  };

  return (
    <div className="bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">
      <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-black text-white font-bangla flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-teal-400 shrink-0" />
            <span>{isBN ? 'পাবলিক ব্রডকাস্ট নোটিশ ও মার্চেন্ট/আউটরিচ লিংক' : 'Public Broadcast Banner & Merchant/Outreach Hub'}</span>
          </h3>
          <p className="text-xs text-slate-300 font-bangla mt-0.5">
            {isBN
              ? 'সক্রিয় করলে পুরো ওয়েবসাইটের হেডারের উপরে জরুরি ঘোষণা বা ঠিকাদারি প্রচারণা ব্যানার দেখাবে।'
              : 'When enabled, displays a site-wide announcement strip above the navigation bar.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/register"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-100 font-bangla"
          >
            <span>{isBN ? 'মার্চেন্ট ও ঠিকাদার পেজ' : 'Merchant Page'}</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
          <Link
            to="/outreach"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-600/20 hover:bg-teal-600/30 border border-teal-500/30 text-xs font-bold text-teal-200 font-bangla"
          >
            <span>{isBN ? 'কর্পোরেট ও আউটরিচ হাব' : 'Outreach Hub'}</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <label className="md:col-span-3 flex items-center justify-between p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 cursor-pointer">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
            {isBN ? 'ব্যানার চালু রাখুন' : 'Banner Active'}
          </span>
          <input
            type="checkbox"
            checked={Boolean(banner.active)}
            onChange={(e) =>
              setCmsForm((prev) => ({
                ...prev,
                broadcastBanner: { ...banner, active: e.target.checked },
              }))
            }
            className="w-4 h-4 accent-teal-600"
          />
        </label>

        <div className="md:col-span-4">
          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
            ঘোষণার বার্তা (বাংলা)
          </label>
          <input
            type="text"
            value={banner.messageBN || ''}
            onChange={(e) =>
              setCmsForm((prev) => ({
                ...prev,
                broadcastBanner: { ...banner, messageBN: e.target.value },
              }))
            }
            placeholder="যেমন: ২০২৬ ঠিকাদারি ও বাল্ক ম্যানপাওয়ার সরবরাহ এখন উন্মুক্ত!"
            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-bangla"
          />
        </div>

        <div className="md:col-span-3">
          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
            Banner Message (English)
          </label>
          <input
            type="text"
            value={banner.messageEN || ''}
            onChange={(e) =>
              setCmsForm((prev) => ({
                ...prev,
                broadcastBanner: { ...banner, messageEN: e.target.value },
              }))
            }
            placeholder="Bulk manpower & contracting partnerships open!"
            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs"
          />
        </div>

        <div className="md:col-span-2">
          <button
            type="button"
            disabled={cmsSaving}
            onClick={onSaveCms}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-black cursor-pointer disabled:opacity-60"
          >
            {cmsSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isBN ? 'সেভ' : 'Save'}</span>
          </button>
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
          ক্লিক লিংক (যেমন: /register বা /jobs)
        </label>
        <input
          type="text"
          value={banner.linkTo || ''}
          onChange={(e) =>
            setCmsForm((prev) => ({
              ...prev,
              broadcastBanner: { ...banner, linkTo: e.target.value },
            }))
          }
          placeholder="/register"
          className="w-full sm:w-72 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
        />
      </div>
      </div>
    </div>
  );
};

/* ────────────────────────────────────────────────────────────────────────────
   3. ADMIN COMMISSION & FUTURE COMMERCIAL STRUCTURE PANEL
   ──────────────────────────────────────────────────────────────────────────── */
interface AdminCommissionPanelProps {
  cmsForm: SiteSettings;
  setCmsForm: React.Dispatch<React.SetStateAction<SiteSettings>>;
  onSaveCms: () => void;
  cmsSaving: boolean;
  orders: ServiceOrder[];
  b2bRequests: B2BManpowerRequest[];
  isBN: boolean;
}

export const AdminCommissionPanel: React.FC<AdminCommissionPanelProps> = ({
  cmsForm,
  setCmsForm,
  onSaveCms,
  cmsSaving,
  orders,
  b2bRequests,
  isBN,
}) => {
  const cfg = cmsForm.commissionConfig || {
    b2bRatePercent: 5,
    escrowRatePercent: 0,
    minContractWorkers: 10,
    contractingNoteBN: '',
    contractingNoteEN: '',
  };

  const totalOrderVolume = orders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
  const completedVolume = orders
    .filter((o) => o.status === 'completed')
    .reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
  const estimatedEscrowCommission = Math.round((completedVolume * (cfg.escrowRatePercent || 0)) / 100);
  const activeContracts = b2bRequests.filter((b) => b.status === 'active_contract').length;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 text-white border border-slate-800">
          <span className="text-[10px] font-bold uppercase text-teal-300 font-bangla block">
            {isBN ? 'মোট অর্ডার ভলিউম' : 'Total Order Volume'}
          </span>
          <span className="text-xl font-black text-white tabular-nums mt-0.5 block">
            ৳{totalOrderVolume.toLocaleString('en-US')}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-gray-850 border border-gray-200 dark:border-gray-800">
          <span className="text-[10px] font-bold uppercase text-slate-700 dark:text-slate-300 font-bangla block">
            {isBN ? `পেমেন্ট সুরক্ষা কমিশন (${cfg.escrowRatePercent}%)` : `Protected Booking Commission (${cfg.escrowRatePercent}%)`}
          </span>
          <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5 block">
            ৳{estimatedEscrowCommission.toLocaleString('en-US')}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-gray-850 border border-gray-200 dark:border-gray-800">
          <span className="text-[10px] font-bold uppercase text-slate-700 dark:text-slate-300 font-bangla block">
            {isBN ? 'B2B ঠিকাদারি চুক্তিহার' : 'B2B Contract Rate'}
          </span>
          <span className="text-xl font-black text-teal-700 dark:text-teal-400 tabular-nums mt-0.5 block">
            {cfg.b2bRatePercent}%
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-gray-850 border border-gray-200 dark:border-gray-800">
          <span className="text-[10px] font-bold uppercase text-slate-700 dark:text-slate-300 font-bangla block">
            {isBN ? 'চলমান B2B চুক্তি / আবেদন' : 'Active Contracts / Requests'}
          </span>
          <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 tabular-nums mt-0.5 block">
            {activeContracts} / {b2bRequests.length}
          </span>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-black text-white font-bangla flex items-center gap-2">
              <BadgeDollarSign className="w-5 h-5 text-teal-400 shrink-0" />
              <span>{isBN ? 'কমিশন ও ভবিষ্যৎ ঠিকাদারি কাঠামো' : 'Commission & Commercial Contracting Config'}</span>
            </h2>
            <p className="text-xs text-slate-300 font-bangla mt-0.5">
              {isBN
                ? 'বর্তমানে প্ল্যাটফর্মটি বিনামূল্যে পরিচালিত হলেও ভবিষ্যতে ঠিকাদারি ও B2B ম্যানপাওয়ার সাপ্লাইয়ের কমিশন রেট এখান থেকে সেট করে রাখতে পারবেন।'
                : 'Configure commission rates and minimum contracting team thresholds for future B2B monetization.'}
            </p>
          </div>
          <button
            type="button"
            disabled={cmsSaving}
            onClick={onSaveCms}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black cursor-pointer disabled:opacity-60"
          >
            {cmsSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{isBN ? 'কমিশন কনফিগ সেভ করুন' : 'Save Commission Rules'}</span>
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5">

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
              B2B ঠিকাদারি কমিশন হার (%)
            </label>
            <input
              type="number"
              min={0}
              max={50}
              step={0.5}
              value={cfg.b2bRatePercent}
              onChange={(e) =>
                setCmsForm((prev) => ({
                  ...prev,
                  commissionConfig: { ...cfg, b2bRatePercent: Number(e.target.value) || 0 },
                }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
              অর্ডার / পেমেন্ট সুরক্ষা ফি (%) — সাধারণ গ্রাহকদের জন্য ০%
            </label>
            <input
              type="number"
              min={0}
              max={30}
              step={0.5}
              value={cfg.escrowRatePercent}
              onChange={(e) =>
                setCmsForm((prev) => ({
                  ...prev,
                  commissionConfig: { ...cfg, escrowRatePercent: Number(e.target.value) || 0 },
                }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
              ঠিকাদারি চুক্তির ন্যূনতম কর্মী সংখ্যা
            </label>
            <input
              type="number"
              min={1}
              max={1000}
              value={cfg.minContractWorkers}
              onChange={(e) =>
                setCmsForm((prev) => ({
                  ...prev,
                  commissionConfig: { ...cfg, minContractWorkers: Number(e.target.value) || 1 },
                }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
              ঠিকাদারি ও কমিশন নীতিমালা নোট (বাংলা)
            </label>
            <textarea
              rows={3}
              value={cfg.contractingNoteBN || ''}
              onChange={(e) =>
                setCmsForm((prev) => ({
                  ...prev,
                  commissionConfig: { ...cfg, contractingNoteBN: e.target.value },
                }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-bangla"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              Contracting & Commission Policy Note (English)
            </label>
            <textarea
              rows={3}
              value={cfg.contractingNoteEN || ''}
              onChange={(e) =>
                setCmsForm((prev) => ({
                  ...prev,
                  commissionConfig: { ...cfg, contractingNoteEN: e.target.value },
                }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs"
            />
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};

/* ────────────────────────────────────────────────────────────────────────────
   4. ADMIN ACTIVITY LOGS & TELEMETRY BREAKDOWN PANEL
   ──────────────────────────────────────────────────────────────────────────── */
interface AdminActivityLogsPanelProps {
  analytics: any;
  isBN: boolean;
  onRefresh: () => void;
}

const renderBreakdownCard = (
  title: string,
  icon: React.ReactNode,
  record: Record<string, number> | undefined
) => {
  const entries = Object.entries(record || {}).sort((a, b) => Number(b[1]) - Number(a[1]));
  const total = entries.reduce((sum, [, v]) => sum + Number(v || 0), 0) || 1;

  return (
    <div className="p-5 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-3">
      <div className="flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-2.5">
        {icon}
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white font-bangla">
          {title}
        </h3>
      </div>
      {entries.length === 0 ? (
        <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla">কোনো ডেটা পাওয়া যায়নি।</p>
      ) : (
        <div className="space-y-2.5">
          {entries.slice(0, 6).map(([label, count]) => {
            const pct = Math.round((Number(count) / total) * 100);
            return (
              <div key={label} className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-700 dark:text-slate-200">{label}</span>
                  <span className="font-mono text-teal-700 dark:text-teal-400">
                    {count} ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-teal-600 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const AdminActivityLogsPanel: React.FC<AdminActivityLogsPanelProps> = ({
  analytics,
  isBN,
  onRefresh,
}) => {
  const logs: any[] = Array.isArray(analytics?.activityLogs) ? analytics.activityLogs : [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {renderBreakdownCard(
          isBN ? 'ডিভাইস বিশ্লেষণ (Device)' : 'Device Breakdown',
          <Smartphone className="w-4 h-4 text-teal-600" />,
          analytics?.deviceBreakdown
        )}
        {renderBreakdownCard(
          isBN ? 'ব্রাউজার তথ্য (Browser)' : 'Browser Breakdown',
          <Monitor className="w-4 h-4 text-indigo-600" />,
          analytics?.browserBreakdown
        )}
        {renderBreakdownCard(
          isBN ? 'দেশ / অঞ্চল (Country)' : 'Country Breakdown',
          <Globe className="w-4 h-4 text-emerald-600" />,
          analytics?.countryBreakdown
        )}
      </div>

      <div className="bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white border-b border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-black text-white font-bangla flex items-center gap-2">
              <Activity className="w-5 h-5 text-teal-400 shrink-0" />
              <span>{isBN ? `সিস্টেম অ্যাক্টিভিটি লগ (${logs.length}টি)` : `System Activity Logs (${logs.length})`}</span>
            </h2>
            <p className="text-xs text-slate-300 font-bangla mt-0.5">
              {isBN
                ? 'প্রোফাইল আপডেট, নিবন্ধন, অর্ডার ও অ্যাডমিন কার্যক্রমের লাইভ অডিট টাইমলাইন।'
                : 'Live timeline of registrations, profile updates, orders, and moderation actions.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isBN ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>

        {logs.length === 0 ? (
          <p className="py-10 text-center text-xs font-bold text-slate-500 font-bangla">
            {isBN ? 'এখনো কোনো অ্যাক্টিভিটি লগ রেকর্ড হয়নি।' : 'No activity logs recorded yet.'}
          </p>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800 max-h-[28rem] overflow-y-auto">
            {logs.map((log, idx) => (
              <div key={log.id || idx} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <span className="text-xs font-black text-slate-900 dark:text-white font-bangla">
                    {log.userName || 'System'}{' '}
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      — {isBN ? log.actionBN || log.actionEN : log.actionEN || log.actionBN}
                    </span>
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-700 dark:text-slate-300 shrink-0 tabular-nums">
                  {log.timestamp ? String(log.timestamp).substring(0, 16).replace('T', ' ') : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ────────────────────────────────────────────────────────────────────────────
   5. ADMIN ANALYTICS & 7-DAY REAL-TIME VISITOR PULSE PANEL
   ──────────────────────────────────────────────────────────────────────────── */
interface AdminAnalyticsPanelProps {
  analytics: any;
  isBN: boolean;
  onRefresh: () => void;
  dynamicCategories?: any[];
  t?: (section: string, key: string) => string;
}

export const AdminAnalyticsPanel: React.FC<AdminAnalyticsPanelProps> = ({
  analytics,
  isBN,
  onRefresh,
  dynamicCategories = [],
  t,
}) => {
  const history7Days: any[] = Array.isArray(analytics?.history7Days) ? analytics.history7Days : [];

  const resolveCategoryLabel = (key: string) => {
    const found = (dynamicCategories || []).find((c: any) => c.key === key);
    if (found) return isBN ? found.labelBN || key : found.labelEN || key;
    if (t) {
      const translated = t('jobCategories', key);
      if (translated && translated !== key) return translated;
    }
    return key;
  };

  const categoryChartData =
    analytics?.categorySearches && Object.keys(analytics.categorySearches).length > 0
      ? Object.entries(analytics.categorySearches)
          .map(([rawKey, count]) => ({
            rawKey,
            name: resolveCategoryLabel(rawKey),
            count: Number(count),
          }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 8)
      : [];

  const keywordChartData =
    analytics?.searchQueries && Object.keys(analytics.searchQueries).length > 0
      ? Object.entries(analytics.searchQueries)
          .map(([name, count]) => ({ name, count: Number(count) }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 8)
      : [];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* 7-Day Real-Time Visitor Pulse */}
      <div className="bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-black text-white font-bangla flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-teal-400 shrink-0" />
              <span>{isBN ? 'রিয়েল-টাইম ভিজিটর পালস (গত ৭ দিন)' : 'Real-Time Visitor Pulse (Last 7 Days)'}</span>
            </h2>
            <p className="text-xs text-slate-300 font-bangla mt-0.5">
              {isBN
                ? 'দৈনিক মোট ভিজিট (TOTAL HITS) ও ইউনিক ভিজিটর (UNIQUE) এর ৭ দিনের বিস্তারিত ট্রেন্ড।'
                : 'Daily TOTAL HITS vs UNIQUE visitors over the last 7 days.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isBN ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>

        <div className="p-4 sm:p-6">
          {history7Days.length === 0 ? (
            <p className="py-10 text-center text-xs font-bold text-slate-700 dark:text-slate-300 font-bangla">
              {isBN ? 'গত ৭ দিনের ভিজিটর ডেটা এখনো সংগ্রহ হয়নি।' : 'No 7-day visitor data recorded yet.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-7 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={history7Days} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={11} fontWeight="bold" />
                    <YAxis stroke="#64748b" fontSize={11} fontWeight="bold" width={36} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderRadius: '10px',
                        border: 'none',
                        color: '#fff',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
                    <Bar dataKey="visitors" name="TOTAL HITS" fill="#0f766e" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="uniqueVisitors" name="UNIQUE" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="xl:col-span-5 overflow-x-auto border border-gray-200 dark:border-gray-800 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900 border-b border-gray-200 dark:border-gray-800 text-[10px] font-black uppercase text-slate-500">
                      <th className="py-2.5 px-3">তারিখ (Date)</th>
                      <th className="py-2.5 px-3 text-right">TOTAL HITS</th>
                      <th className="py-2.5 px-3 text-right">UNIQUE</th>
                      <th className="py-2.5 px-3 text-right">নিবন্ধন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {history7Days.map((day, idx) => (
                      <tr key={day.fullDate || idx} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                        <td className="py-2 px-3 font-mono font-bold text-slate-700 dark:text-slate-200">
                          {day.fullDate || day.date}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-black text-teal-700 dark:text-teal-400 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Eye className="w-3 h-3" />
                            {day.visitors ?? 0}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            {day.uniqueVisitors ?? 0}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                          {day.registrations ?? 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Category & Keyword Trends with Live Systemic Dynamic Links */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="p-5 sm:p-6 bg-white dark:bg-gray-850 border border-gray-200 dark:border-gray-800 rounded-2xl space-y-4">
          <div className="border-b border-gray-100 dark:border-gray-800 pb-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white font-bangla">
              {isBN ? 'শীর্ষ ক্যাটাগরি অনুসন্ধান (ডায়নামিক লিংকসহ)' : 'Top Searched Categories'}
            </h3>
            <p className="text-[11px] text-slate-700 dark:text-slate-300 font-bangla">
              {isBN
                ? 'ডিরেক্টরিতে কোন পেশা কতবার খোঁজা হচ্ছে — ক্যাটাগরিতে ক্লিক করে সরাসরি কর্মী দেখুন।'
                : 'Live search demand by trade category — click any category to view directory listings.'}
            </p>
          </div>
          {categoryChartData.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-700 dark:text-slate-300 font-bangla">
              {isBN ? 'এখনো কোনো ক্যাটাগরি অনুসন্ধান রেকর্ড হয়নি।' : 'No category searches recorded yet.'}
            </p>
          ) : (
            <>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData} layout="vertical" margin={{ top: 5, right: 20, left: 24, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" stroke="#64748b" fontSize={10} fontWeight="bold" />
                    <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={10} fontWeight="bold" width={95} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '10px', border: 'none', color: '#fff', fontSize: '11px' }}
                    />
                    <Bar dataKey="count" fill="#0d9488" radius={[0, 6, 6, 0]} barSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-gray-100 dark:border-gray-800">
                {categoryChartData.map((item) => (
                  <Link
                    key={item.rawKey}
                    to={`/workers?category=${encodeURIComponent(item.rawKey)}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/70 text-[11px] font-bold hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors font-bangla"
                  >
                    <span>{item.name}</span>
                    <span className="font-mono text-[10px] px-1 rounded bg-white/80 dark:bg-slate-900 tabular-nums">
                      {item.count}
                    </span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="p-5 sm:p-6 bg-white dark:bg-gray-850 border border-gray-200 dark:border-gray-800 rounded-2xl space-y-4">
          <div className="border-b border-gray-100 dark:border-gray-800 pb-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white font-bangla">
              {isBN ? 'লাইভ সার্চ কি-ওয়ার্ড (ডায়নামিক লিংকসহ)' : 'Live Search Queries'}
            </h3>
            <p className="text-[11px] text-slate-700 dark:text-slate-300 font-bangla">
              {isBN
                ? 'ভিজিটরদের টাইপ করা সর্বাধিক অনুসন্ধান শব্দসমূহ — ক্লিক করলে সরাসরি ডিরেক্টরি খুলবে।'
                : 'Top visitor search keywords with direct directory deep links.'}
            </p>
          </div>
          {keywordChartData.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-700 dark:text-slate-300 font-bangla">
              {isBN ? 'এখনো কোনো সার্চ কি-ওয়ার্ড রেকর্ড হয়নি।' : 'No search queries recorded yet.'}
            </p>
          ) : (
            <>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={keywordChartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={10} fontWeight="bold" tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} fontWeight="bold" width={30} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '10px', border: 'none', color: '#fff', fontSize: '11px' }}
                    />
                    <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} barSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-gray-100 dark:border-gray-800">
                {keywordChartData.map((item) => (
                  <Link
                    key={item.name}
                    to={`/workers?search=${encodeURIComponent(item.name)}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/70 text-[11px] font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors font-bangla"
                  >
                    <span>{item.name}</span>
                    <span className="font-mono text-[10px] px-1 rounded bg-white/80 dark:bg-slate-900 tabular-nums">
                      {item.count}
                    </span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                ))}
              </div>
            </>
          )}

          <div className="p-3.5 bg-teal-500/10 border border-teal-500/20 rounded-xl flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 shrink-0 text-teal-600 dark:text-teal-400 mt-0.5" />
            <p className="text-xs font-bold text-slate-700 dark:text-teal-200 font-bangla leading-relaxed">
              {keywordChartData[0]
                ? `বর্তমানে "${keywordChartData[0].name}" সম্পর্কিত অনুসন্ধান সবচেয়ে বেশি। এই ক্যাটাগরি ও এলাকায় নতুন যাচাইকৃত কর্মী ও ঠিকাদার যুক্ত করলে সার্ভিস অর্ডার দ্রুত বাড়বে।`
                : 'ভিজিটরদের রিয়েল-টাইম সার্চ ট্রেন্ড অনুযায়ী জনপ্রিয় এলাকা ও ক্যাটাগরিতে নতুন কর্মী অনুমোদন করুন।'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
