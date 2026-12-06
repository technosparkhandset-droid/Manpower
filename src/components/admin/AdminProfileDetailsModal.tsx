import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Eye,
  TrendingUp,
  PhoneCall,
  ExternalLink,
  Edit3,
  Trash2,
  ShieldCheck,
  PauseCircle,
  KeyRound,
  Copy,
  Check,
  Loader2,
  Printer,
  FileText,
  X,
} from 'lucide-react';
import {
  downloadSingleProfileText,
  openSingleProfilePdfBioData,
} from '../../utils/adminExports';
import {
  EMPLOYMENT_STATUS_OPTIONS,
  OWN_ASSET_OPTIONS,
  REFERENCE_RELATION_OPTIONS,
  WORK_SHIFT_OPTIONS,
  resolveOptionLabel,
} from '../../data/youthCatalog';

interface AdminProfileDetailsModalProps {
  profile: any | null;
  isBN: boolean;
  t: (section: string, key: string) => string;
  onClose: () => void;
  onEdit: (profile: any) => void;
  onDelete: (profileId: string) => void;
  onSaveVerificationDecision: (
    profileId: string,
    payload: {
      approved: boolean;
      nidVerified: boolean;
      skillVerified: boolean;
      trustedWorker: boolean;
      referenceVerified: boolean;
      trainedBadge: boolean;
      adminFeedback: string;
    }
  ) => Promise<void>;
  onResetUserPassword: (userId: string, customPassword?: string) => Promise<string | null>;
  setSuccess: (msg: string) => void;
}

const FEEDBACK_PRESETS_BN = [
  'NID ছবি অস্পষ্ট — পরিষ্কার সামনের ও পেছনের ছবি আপলোড করুন।',
  'সচল মোবাইল নম্বর ও বিস্তারিত কাজের এলাকা যুক্ত করুন।',
  'অভিজ্ঞতা ও কাজের ধরন বাংলায় পরিষ্কারভাবে লিখুন।',
];

const AdminProfileDetailsModal: React.FC<AdminProfileDetailsModalProps> = ({
  profile,
  isBN,
  t,
  onClose,
  onEdit,
  onDelete,
  onSaveVerificationDecision,
  onResetUserPassword,
  setSuccess,
}) => {
  const [nidVerified, setNidVerified] = useState(false);
  const [skillVerified, setSkillVerified] = useState(false);
  const [trustedWorker, setTrustedWorker] = useState(false);
  const [referenceVerified, setReferenceVerified] = useState(false);
  const [trainedBadge, setTrainedBadge] = useState(false);
  const [adminFeedback, setAdminFeedback] = useState('');
  const [savingDecision, setSavingDecision] = useState(false);

  const [resetBoxOpen, setResetBoxOpen] = useState(false);
  const [customTempPass, setCustomTempPass] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [issuedTempPass, setIssuedTempPass] = useState('');
  const [copiedTempPass, setCopiedTempPass] = useState(false);

  const [customResetMsg, setCustomResetMsg] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setNidVerified(Boolean(profile.verification?.nidVerified));
    setSkillVerified(Boolean(profile.verification?.skillVerified));
    setTrustedWorker(Boolean(profile.verification?.trustedWorker));
    setReferenceVerified(Boolean(profile.verification?.referenceVerified));
    setTrainedBadge(Boolean(profile.verification?.trainedBadge));
    setAdminFeedback(profile.adminFeedback || '');
    setResetBoxOpen(false);
    setCustomTempPass('');
    setIssuedTempPass('');
    setCustomResetMsg(false);
    setCopiedTempPass(false);
  }, [profile]);

  if (!profile) return null;

  const isApproved = profile.verification?.approved !== false;
  const viewsToday = Number(profile.viewsToday || 0);
  const shareTotal = Number(profile.shareCount?.total || 0);
  const reviewCount = Array.isArray(profile.reviews) ? profile.reviews.length : 0;
  const hasAnyNidProof = Boolean(profile.nidNumber || profile.nidPhotoFront || profile.nidPhotoBack);
  const workPhotosList: string[] = Array.isArray(profile.workPhotos) ? profile.workPhotos.filter(Boolean) : [];

  const handleDecision = async (approved: boolean) => {
    setSavingDecision(true);
    try {
      await onSaveVerificationDecision(profile.id, {
        approved,
        nidVerified,
        skillVerified,
        trustedWorker,
        referenceVerified,
        trainedBadge,
        adminFeedback: adminFeedback.trim(),
      });
      onClose();
    } finally {
      setSavingDecision(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!profile.user) return;
    setResetBusy(true);
    setCustomResetMsg(false);
    const trimmedCustom = customTempPass.trim();
    try {
      const issued = await onResetUserPassword(
        String(profile.user),
        trimmedCustom || undefined
      );
      if (issued) {
        setIssuedTempPass(issued);
        setCustomTempPass('');
      } else if (trimmedCustom) {
        setCustomResetMsg(true);
        setCustomTempPass('');
      }
    } finally {
      setResetBusy(false);
    }
  };

  const copyTempPass = () => {
    if (!issuedTempPass) return;
    navigator.clipboard?.writeText(issuedTempPass);
    setCopiedTempPass(true);
    setTimeout(() => setCopiedTempPass(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/80 backdrop-blur-sm overflow-y-auto animate-fade-in"
      id="admin-detail-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-gray-850 rounded-3xl border border-slate-200 dark:border-gray-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black uppercase text-teal-300 tracking-widest">
              {isBN
                ? 'সদস্য যাচাই ও সম্পূর্ণ প্রোফাইল বিবরণ'
                : 'Member Verification & Full Profile Detail'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openSingleProfilePdfBioData(profile, setSuccess)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3 h-3" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={() => downloadSingleProfileText(profile, setSuccess)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <FileText className="w-3 h-3" />
              <span>TXT</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Detail Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Header Banner */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center pb-4 border-b border-gray-100 dark:border-gray-800">
            <img
              src={profile.profilePhoto}
              className="w-20 h-20 rounded-2xl object-cover shadow-md border-2 border-teal-500/20"
              alt={profile.fullName}
            />
            <div className="space-y-1 flex-1 min-w-0">
              <div className="flex flex-wrap gap-2 items-center">
                <h2 className="text-xl font-black font-bangla text-slate-950 dark:text-white leading-tight truncate">
                  {profile.fullName}
                </h2>
                {profile.isPremium && (
                  <span className="text-[9px] px-1.5 py-0.5 bg-amber-500 text-white rounded-md font-black uppercase tracking-wider">
                    PREMIUM
                  </span>
                )}
              </div>
              <span className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                ID: {profile.id} · /{profile.slug}
              </span>

              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {isApproved ? (
                  <span className="text-[10px] px-2 py-0.5 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 rounded-md font-black uppercase">
                    Approved
                  </span>
                ) : (
                  <span className="text-[10px] px-2 py-0.5 bg-amber-500/15 text-amber-700 dark:text-amber-400 rounded-md font-black uppercase">
                    Pending Approval
                  </span>
                )}
                {profile.verification?.nidVerified && (
                  <span className="text-[10px] px-2 py-0.5 bg-blue-500/15 text-blue-700 dark:text-blue-400 rounded-md font-black uppercase">
                    NID Verified
                  </span>
                )}
                {profile.verification?.skillVerified && (
                  <span className="text-[10px] px-2 py-0.5 bg-purple-500/15 text-purple-700 dark:text-purple-400 rounded-md font-black uppercase">
                    Skill Badge
                  </span>
                )}
                {profile.verification?.referenceVerified && (
                  <span className="text-[10px] px-2 py-0.5 bg-teal-500/15 text-teal-700 dark:text-teal-400 rounded-md font-black uppercase">
                    Ref Verified
                  </span>
                )}
                {profile.verification?.trainedBadge && (
                  <span className="text-[10px] px-2 py-0.5 bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 rounded-md font-black uppercase">
                    Trained Badge
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Genuine Analytics Stats Grid (Zero Fake Math) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-2xl border border-indigo-500/15 flex items-center justify-between">
              <div>
                <span className="block text-[10px] font-black uppercase text-indigo-700 dark:text-indigo-400 font-bangla">
                  মোট প্রোফাইল ভিউ
                </span>
                <div className="text-lg font-mono font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {profile.profileViews || 0}
                </div>
              </div>
              <Eye className="w-5 h-5 text-indigo-500 shrink-0" />
            </div>

            <div className="p-3.5 bg-teal-500/5 dark:bg-teal-500/10 rounded-2xl border border-teal-500/15 flex items-center justify-between">
              <div>
                <span className="block text-[10px] font-black uppercase text-teal-700 dark:text-teal-400 font-bangla">
                  আজকের প্রকৃত ভিউ
                </span>
                <div className="text-lg font-mono font-black text-teal-700 dark:text-teal-400 mt-0.5 tabular-nums">
                  {viewsToday}
                </div>
              </div>
              <TrendingUp className="w-5 h-5 text-teal-600 shrink-0" />
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800">
              <span className="block text-[10px] font-black uppercase text-slate-600 dark:text-slate-300 font-bangla">
                শেয়ার ও রিভিউ এনগেজমেন্ট
              </span>
              <div className="text-sm font-black text-slate-900 dark:text-white mt-1 tabular-nums font-bangla">
                {shareTotal} শেয়ার · {reviewCount} রিভিউ
              </div>
            </div>
          </div>

          {/* Identification Details */}
          <div className="space-y-3 bg-gray-50/70 dark:bg-gray-900/40 p-4 rounded-2xl border border-gray-100 dark:border-gray-800">
            <h3 className="text-xs font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-wider font-bangla">
              ডাটাশিট পরিচিতি বিবরণ
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold">
                  নিবন্ধিত মোবাইল ফোন
                </span>
                <a
                  href={`tel:${profile.phone}`}
                  className="font-mono text-xs font-black text-indigo-600 hover:underline flex items-center gap-1 pt-0.5"
                >
                  <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                  <span>{profile.phone || 'N/A'}</span>
                </a>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold">
                  অ্যাকাউন্ট ইমেইল
                </span>
                <span className="font-mono text-xs font-bold block pt-0.5">
                  {profile.email || 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold">
                  জেলা ও বিভাগ
                </span>
                <span className="font-bangla font-black text-slate-800 dark:text-gray-100 block pt-0.5">
                  {profile.district || 'Kushtia'}, {profile.division || 'Khulna'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold">
                  সেবা এলাকা
                </span>
                <span className="font-bangla font-bold block pt-0.5">
                  {profile.serviceArea || 'Local'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold">
                  পেশা ক্যাটাগরি
                </span>
                <Link
                  to={`/workers?category=${encodeURIComponent(profile.primaryCategory || 'worker')}`}
                  className="capitalize font-black text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1 pt-0.5"
                >
                  <span>
                    {t('jobCategories', profile.primaryCategory || 'worker')} ({profile.role})
                  </span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold">
                  অভিজ্ঞতা ও রেটিং
                </span>
                <span className="font-bangla font-black text-amber-600 block pt-0.5 tabular-nums">
                  ★ {profile.rating || 5.0} · {profile.experienceYears || 0} বছর ·{' '}
                  {profile.jobsCompleted || 0} কাজ
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold">
                  জাতীয় পরিচয়পত্র নম্বর (NID)
                </span>
                <span className="font-mono font-black text-indigo-600 dark:text-indigo-400 block pt-0.5">
                  {profile.nidNumber || 'জমা দেওয়া হয়নি'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold">
                  নিবন্ধন / সর্বশেষ সক্রিয়তা
                </span>
                <span className="font-mono font-bold block pt-0.5 tabular-nums">
                  {profile.registrationDate
                    ? String(profile.registrationDate).substring(0, 16).replace('T', ' ')
                    : 'N/A'}
                </span>
              </div>
            </div>

            {(profile.employmentStatus ||
              profile.apprenticeMode ||
              profile.trainingCenterName ||
              profile.referenceName ||
              profile.referencePhone ||
              (Array.isArray(profile.availableShifts) && profile.availableShifts.length > 0) ||
              (Array.isArray(profile.ownAssets) && profile.ownAssets.length > 0)) && (
              <div className="border-t border-gray-200/70 dark:border-gray-800 pt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {profile.employmentStatus && (
                  <div>
                    <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold font-bangla">
                      কর্মসংস্থান অবস্থা
                    </span>
                    <span className="font-bangla font-bold text-slate-800 dark:text-slate-200">
                      {resolveOptionLabel(EMPLOYMENT_STATUS_OPTIONS, profile.employmentStatus, isBN)}
                    </span>
                  </div>
                )}
                {profile.apprenticeMode && (
                  <div>
                    <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold font-bangla">
                      হেল্পার / শিক্ষানবিশ মোড
                    </span>
                    <span className="font-bangla font-bold text-teal-700 dark:text-teal-400">
                      সক্রিয় ({profile.apprenticeDailyWage || 'দৈনিক রেট'})
                    </span>
                  </div>
                )}
                {Array.isArray(profile.availableShifts) && profile.availableShifts.length > 0 && (
                  <div>
                    <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold font-bangla">
                      পছন্দের শিফট
                    </span>
                    <span className="font-bangla font-bold text-slate-800 dark:text-slate-200">
                      {profile.availableShifts
                        .map((s: string) => resolveOptionLabel(WORK_SHIFT_OPTIONS, s, isBN))
                        .join(', ')}
                    </span>
                  </div>
                )}
                {Array.isArray(profile.ownAssets) && profile.ownAssets.length > 0 && (
                  <div>
                    <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold font-bangla">
                      নিজস্ব সরঞ্জাম / বাহন
                    </span>
                    <span className="font-bangla font-bold text-slate-800 dark:text-slate-200">
                      {profile.ownAssets
                        .map((a: string) => resolveOptionLabel(OWN_ASSET_OPTIONS, a, isBN))
                        .join(', ')}
                    </span>
                  </div>
                )}
                {profile.trainingCenterName && (
                  <div className="sm:col-span-2">
                    <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold font-bangla">
                      প্রশিক্ষণ কেন্দ্র / একাডেমি
                    </span>
                    <span className="font-bangla font-bold text-indigo-700 dark:text-indigo-300">
                      {profile.trainingCenterName}
                    </span>
                  </div>
                )}
                {(profile.referenceName || profile.referencePhone) && (
                  <div className="sm:col-span-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-teal-700 dark:text-teal-400 block font-black uppercase font-bangla">
                      জরুরি অভিভাবক / স্থানীয় রেফারেন্স (গোপনীয় — শুধু অ্যাডমিনের জন্য)
                    </span>
                    <div className="font-bangla font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {profile.referenceName || 'N/A'}
                      {profile.referenceRelation && (
                        <span> · {resolveOptionLabel(REFERENCE_RELATION_OPTIONS, profile.referenceRelation, isBN)}</span>
                      )}
                      {profile.referencePhone && (
                        <span className="font-mono ml-2 text-indigo-600 dark:text-indigo-400">
                          ({profile.referencePhone})
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="border-t border-gray-200/70 dark:border-gray-800 pt-2.5">
              <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold font-bangla">
                কর্মী পরিচিতি (Bio)
              </span>
              <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-200 font-bangla pt-1 whitespace-pre-wrap">
                {profile.bio || 'প্রোফাইল বিবরণী এখনো যুক্ত করা হয়নি।'}
              </p>
            </div>
          </div>

          {/* NID Front / Back Photos */}
          {(profile.nidPhotoFront || profile.nidPhotoBack) && (
            <div className="space-y-3 bg-gray-50/70 dark:bg-gray-900/40 p-4 rounded-2xl border border-gray-100 dark:border-gray-800">
              <h3 className="text-xs font-black uppercase text-blue-600 dark:text-blue-400 tracking-wider font-bangla">
                এনআইডি ডকুমেন্টস প্রুফ
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {profile.nidPhotoFront && (
                  <div>
                    <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold uppercase mb-1">
                      NID Front Image
                    </span>
                    <img
                      src={profile.nidPhotoFront}
                      alt="NID Front"
                      className="w-full h-36 rounded-xl object-contain bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                )}
                {profile.nidPhotoBack && (
                  <div>
                    <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold uppercase mb-1">
                      NID Back Image
                    </span>
                    <img
                      src={profile.nidPhotoBack}
                      alt="NID Back"
                      className="w-full h-36 rounded-xl object-contain bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Work Portfolio Gallery Thumbnails (if uploaded) */}
          {workPhotosList.length > 0 && (
            <div className="space-y-2.5 bg-gray-50/70 dark:bg-gray-900/40 p-4 rounded-2xl border border-gray-100 dark:border-gray-800">
              <h3 className="text-xs font-black uppercase text-teal-700 dark:text-teal-400 tracking-wider font-bangla">
                {isBN ? `কাজের নমুনা ছবি (${workPhotosList.length}টি)` : `Work Gallery (${workPhotosList.length})`}
              </h3>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {workPhotosList.slice(0, 5).map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    alt={`Work ${i + 1}`}
                    className="w-full h-16 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                  />
                ))}
              </div>
            </div>
          )}

          {/* INLINE VERIFICATION & HOLD WORKFLOW */}
          <div className="space-y-3 bg-teal-50/60 dark:bg-teal-950/20 p-4 rounded-2xl border border-teal-200 dark:border-teal-900/60">
            <h3 className="text-xs font-black text-teal-900 dark:text-teal-200 font-bangla flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              <span>
                {isBN
                  ? 'সরাসরি যাচাই ও অনুমোদন সিদ্ধান্ত'
                  : 'Inline Verification & Moderation Decision'}
              </span>
            </h3>

            {!hasAnyNidProof && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-800 dark:text-amber-300 font-bangla">
                {isBN
                  ? 'সতর্কতা: এই সদস্য এখনো NID নম্বর বা ছবি আপলোড করেননি — ডকুমেন্ট ছাড়া "NID যাচাইকৃত" টিক দেবেন না।'
                  : 'Notice: Member has not uploaded an NID number or document yet.'}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer font-bangla">
                <input
                  type="checkbox"
                  checked={nidVerified}
                  onChange={(e) => setNidVerified(e.target.checked)}
                  className="w-4 h-4 accent-teal-600"
                />
                <span>NID যাচাইকৃত</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer font-bangla">
                <input
                  type="checkbox"
                  checked={skillVerified}
                  onChange={(e) => setSkillVerified(e.target.checked)}
                  className="w-4 h-4 accent-teal-600"
                />
                <span>দক্ষতা যাচাইকৃত</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer font-bangla">
                <input
                  type="checkbox"
                  checked={trustedWorker}
                  onChange={(e) => setTrustedWorker(e.target.checked)}
                  className="w-4 h-4 accent-teal-600"
                />
                <span>বিশ্বস্ত কর্মী ব্যাজ</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer font-bangla">
                <input
                  type="checkbox"
                  checked={referenceVerified}
                  onChange={(e) => setReferenceVerified(e.target.checked)}
                  className="w-4 h-4 accent-teal-600"
                />
                <span>পরিচয় ও রেফারেন্স যাচাইকৃত</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer font-bangla">
                <input
                  type="checkbox"
                  checked={trainedBadge}
                  onChange={(e) => setTrainedBadge(e.target.checked)}
                  className="w-4 h-4 accent-teal-600"
                />
                <span>প্রাথমিক প্রশিক্ষণপ্রাপ্ত (Trained)</span>
              </label>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 font-bangla">
                {isBN
                  ? 'কর্মীর ড্যাশবোর্ডে পাঠানোর নোট / সংশোধনের কারণ (ঐচ্ছিক)'
                  : 'Admin Note / Revision Feedback to Member'}
              </label>
              <textarea
                rows={2}
                value={adminFeedback}
                onChange={(e) => setAdminFeedback(e.target.value)}
                placeholder={
                  isBN
                    ? 'যেমন: অনুগ্রহ করে পরিষ্কার NID ছবি দিন...'
                    : 'Optional instructions shown in member dashboard...'
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bangla"
              />
              <div className="flex flex-wrap gap-1.5">
                {FEEDBACK_PRESETS_BN.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAdminFeedback(preset)}
                    className="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:border-teal-500 cursor-pointer font-bangla"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={savingDecision}
                onClick={() => handleDecision(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer font-bangla disabled:opacity-60"
              >
                {savingDecision ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5" />
                )}
                <span>{isBN ? 'যাচাই ও অনুমোদন করুন' : 'Verify & Approve'}</span>
              </button>

              <button
                type="button"
                disabled={savingDecision}
                onClick={() => handleDecision(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black cursor-pointer font-bangla disabled:opacity-60"
              >
                <PauseCircle className="w-3.5 h-3.5" />
                <span>{isBN ? 'সংশোধনের নোট পাঠিয়ে হোল্ড করুন' : 'Send Note & Hold'}</span>
              </button>
            </div>
          </div>

          {/* Secure One-Time Password Reset Box */}
          {profile.user && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                  <KeyRound className="w-4 h-4 text-slate-500" />
                  <span>{isBN ? 'মেম্বার পাসওয়ার্ড রিসেট (নিরাপদ হ্যাশ)' : 'Member Password Reset'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setResetBoxOpen((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-teal-700 dark:text-teal-400 cursor-pointer font-bangla"
                >
                  {resetBoxOpen
                    ? isBN
                      ? 'লুকান'
                      : 'Hide'
                    : isBN
                    ? 'অস্থায়ী পাসওয়ার্ড সেট করুন'
                    : 'Reset Password'}
                </button>
              </div>

              {resetBoxOpen && (
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={customTempPass}
                    onChange={(e) => setCustomTempPass(e.target.value)}
                    placeholder={
                      isBN
                        ? 'ফাঁকা রাখলে স্বয়ংক্রিয় শক্তিশালী পাসওয়ার্ড তৈরি হবে (অথবা ৬+ অক্ষর লিখুন)'
                        : 'Leave blank to auto-generate, or enter custom 6+ chars'
                    }
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs"
                  />
                  <button
                    type="button"
                    disabled={resetBusy}
                    onClick={handlePasswordReset}
                    className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-black cursor-pointer font-bangla disabled:opacity-60 shrink-0"
                  >
                    {resetBusy ? 'রিসেট হচ্ছে...' : isBN ? 'পাসওয়ার্ড রিসেট করুন' : 'Issue Temp Password'}
                  </button>
                </div>
              )}

              {customResetMsg && !issuedTempPass && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-200 font-bangla">
                  {isBN
                    ? 'আপনার নির্ধারিত নতুন পাসওয়ার্ডটি নিরাপদে সেট করা হয়েছে।'
                    : 'Custom password has been set successfully.'}
                </div>
              )}

              {issuedTempPass && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bangla text-emerald-900 dark:text-emerald-200">
                    <span>{isBN ? 'নতুন অস্থায়ী পাসওয়ার্ড (শুধু একবার দেখানো হচ্ছে): ' : 'Temporary Password: '}</span>
                    <code className="font-mono font-black bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-700">
                      {issuedTempPass}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={copyTempPass}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    {copiedTempPass ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedTempPass ? 'কপি হয়েছে' : 'কপি'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/10 flex flex-wrap gap-2 justify-between items-center shrink-0">
          <Link
            to={`/workers/${profile.slug}`}
            className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/25 dark:hover:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900 rounded-xl text-xs font-black tracking-wider transition-all cursor-pointer flex items-center gap-1.5 font-bangla"
          >
            <Eye className="w-4 h-4" />
            <span>{isBN ? 'লাইভ প্রোফাইল দেখুন' : 'Live Profile'}</span>
          </Link>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                const target = profile;
                onClose();
                onEdit(target);
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer font-bangla"
            >
              <Edit3 className="w-4 h-4" />
              <span>{isBN ? 'সম্পাদনা (Edit)' : 'Edit'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const targetId = profile.id;
                onClose();
                onDelete(targetId);
              }}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer font-bangla"
            >
              <Trash2 className="w-4 h-4" />
              <span>{isBN ? 'মুছে ফেলুন' : 'Delete'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminProfileDetailsModal;
