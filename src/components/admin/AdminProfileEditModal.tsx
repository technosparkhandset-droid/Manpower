import React, { useState } from 'react';
import { MessageSquare, Plus, Trash2, Upload, X, KeyRound, Copy, Check } from 'lucide-react';
import { DIVISIONS_LIST } from '../../data/bangladeshData';
import { compressImageFile } from '../../utils/imageCompress';
import { CategoryGroupMeta } from '../../data/categoryCatalog';
import { BeforeAfterSample, CmsCategoryItem } from '../../types';
import {
  EMPLOYMENT_STATUS_OPTIONS,
  OWN_ASSET_OPTIONS,
  PREFERRED_WORK_TYPE_OPTIONS,
  REFERENCE_RELATION_OPTIONS,
  WORK_SHIFT_OPTIONS,
} from '../../data/youthCatalog';

export interface AdminProfileFormState {
  email: string;
  phone: string;
  initialPassword?: string;
  fullName: string;
  role: string;
  primaryCategory: string;
  subCategories: string[];
  employmentStatus: string;
  availableShifts: string[];
  ownAssets: string[];
  preferredWorkTypes: string[];
  apprenticeMode: boolean;
  apprenticeDailyWage: string;
  trainingCenterName: string;
  referenceName: string;
  referencePhone: string;
  referenceRelation: string;
  division: string;
  district: string;
  thana: string;
  union: string;
  serviceArea: string;
  serviceAreasInput: string;
  experienceYears: string;
  rating: string;
  jobsCompleted: string;
  bio: string;
  adminFeedback: string;
  profilePhoto: string;
  fullAddress: string;
  nidNumber: string;
  nidPhotoFront: string;
  nidPhotoBack: string;
  isPremium: boolean;
  isPublic: boolean;
  isActive: boolean;
  nidVerified: boolean;
  skillVerified: boolean;
  trustedWorker: boolean;
  referenceVerified: boolean;
  trainedBadge: boolean;
  approved: boolean;
  startingPrice: string;
  visitFee: string;
  priceNote: string;
  workMode: 'home' | 'shop' | 'both' | string;
  workingHours: string;
  availableToday: boolean;
  responseTimeText: string;
  coverageRadiusKm: string;
  mapLink: string;
  warrantyText: string;
  warrantyTerms: string;
  trainingCert: string;
  paymentMethodsText: string;
  supportedBrandsText: string;
  priceListText: string;
  workPhotos: string[];
  beforeAfterSamples: BeforeAfterSample[];
}

interface AdminProfileEditModalProps {
  isOpen: boolean;
  isBN: boolean;
  adminEditingProfileId: string | null;
  editingUserId?: string;
  adminProfileForm: AdminProfileFormState;
  setAdminProfileForm: React.Dispatch<React.SetStateAction<AdminProfileFormState>>;
  adminDistrictsAvailable: { bn: string; en: string }[];
  groupedCategories: { group: CategoryGroupMeta; items: CmsCategoryItem[] }[];
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onAdminFileChange: (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'profilePhoto' | 'nidPhotoFront' | 'nidPhotoBack'
  ) => void;
  onResetUserPassword?: (userId: string, customPassword?: string) => Promise<string | null>;
}

const AdminProfileEditModal: React.FC<AdminProfileEditModalProps> = ({
  isOpen,
  isBN,
  adminEditingProfileId,
  editingUserId,
  adminProfileForm,
  setAdminProfileForm,
  adminDistrictsAvailable,
  groupedCategories,
  onClose,
  onSubmit,
  onAdminFileChange,
  onResetUserPassword,
}) => {
  const [newWorkPhotoUrl, setNewWorkPhotoUrl] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [issuedTempPass, setIssuedTempPass] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [copiedTemp, setCopiedTemp] = useState(false);

  if (!isOpen) return null;

  const workPhotos = Array.isArray(adminProfileForm.workPhotos)
    ? adminProfileForm.workPhotos
    : [];
  const beforeAfterSamples = Array.isArray(adminProfileForm.beforeAfterSamples)
    ? adminProfileForm.beforeAfterSamples
    : [];
  const selectedCategoryObj = groupedCategories
    .flatMap((g) => g.items)
    .find((c) => c.key === adminProfileForm.primaryCategory);
  const availableSubCategories: string[] =
    (isBN ? selectedCategoryObj?.subCategoriesBN : selectedCategoryObj?.subCategoriesEN) ||
    selectedCategoryObj?.subCategoriesBN ||
    [];

  const toggleArrayField = (
    field: 'subCategories' | 'availableShifts' | 'ownAssets' | 'preferredWorkTypes',
    val: string
  ) => {
    setAdminProfileForm((prev) => {
      const current = Array.isArray(prev[field]) ? prev[field] : [];
      const next = current.includes(val)
        ? current.filter((item) => item !== val)
        : [...current, val];
      return { ...prev, [field]: next };
    });
  };

  const handleWorkPhotoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || workPhotos.length >= 5) return;
    setPhotoBusy(true);
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 840,
        maxHeight: 840,
        quality: 0.72,
      });
      setAdminProfileForm((prev) => ({
        ...prev,
        workPhotos: [...(prev.workPhotos || []), compressed].slice(0, 5),
      }));
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleAddExternalWorkUrl = () => {
    const trimmed = newWorkPhotoUrl.trim();
    if (!trimmed || workPhotos.length >= 5) return;
    setAdminProfileForm((prev) => ({
      ...prev,
      workPhotos: [...(prev.workPhotos || []), trimmed].slice(0, 5),
    }));
    setNewWorkPhotoUrl('');
  };

  const handleRemoveWorkPhoto = (index: number) => {
    setAdminProfileForm((prev) => ({
      ...prev,
      workPhotos: (prev.workPhotos || []).filter((_, i) => i !== index),
    }));
  };

  const handleBeforeAfterUpload = async (
    pairIndex: number,
    side: 'beforeImage' | 'afterImage',
    file?: File
  ) => {
    if (!file) return;
    setPhotoBusy(true);
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 840,
        maxHeight: 840,
        quality: 0.72,
      });
      setAdminProfileForm((prev) => {
        const next = [...(prev.beforeAfterSamples || [])];
        if (!next[pairIndex]) return prev;
        next[pairIndex] = { ...next[pairIndex], [side]: compressed };
        return { ...prev, beforeAfterSamples: next };
      });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleInlineResetPassword = async () => {
    if (!editingUserId || !onResetUserPassword) return;
    setResetBusy(true);
    try {
      const issued = await onResetUserPassword(editingUserId);
      if (issued) {
        setIssuedTempPass(issued);
        setCopiedTemp(false);
      }
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/85 backdrop-blur-md overflow-y-auto animate-fade-in"
      id="admin-crud-modal"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-gray-850 rounded-3xl border border-slate-200 dark:border-gray-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col justify-between">
        <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white">
          <span className="text-xs font-black uppercase text-teal-300 tracking-widest font-bangla">
            {adminEditingProfileId
              ? 'প্রোফাইল সম্পাদনা ও অনুমোদন নিয়ন্ত্রণ'
              : 'নতুন পেশাদার প্রোফাইল তৈরি ও যাচাইকরণ'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                পূর্ণ নাম / Full Name *
              </label>
              <input
                type="text"
                required
                value={adminProfileForm.fullName}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, fullName: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                মোবাইল নম্বর / Phone *
              </label>
              <input
                type="text"
                required
                value={adminProfileForm.phone}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, phone: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                ইমেইল ঠিকানা / Email Account *
              </label>
              <input
                type="email"
                required
                disabled={!!adminEditingProfileId}
                value={adminProfileForm.email}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, email: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none disabled:opacity-50"
                placeholder="user@manpowerhub.com"
              />
            </div>

            {!adminEditingProfileId ? (
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                  প্রাথমিক পাসওয়ার্ড (ঐচ্ছিক, ৬+ অক্ষর)
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={adminProfileForm.initialPassword || ''}
                  onChange={(e) =>
                    setAdminProfileForm((prev) => ({ ...prev, initialPassword: e.target.value }))
                  }
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
                  placeholder="ফাঁকা রাখলে ডিফল্ট র‍্যান্ডম পাসওয়ার্ড তৈরি হবে"
                />
              </div>
            ) : (
              editingUserId &&
              onResetUserPassword && (
                <div className="flex flex-col justify-end">
                  <button
                    type="button"
                    disabled={resetBusy}
                    onClick={handleInlineResetPassword}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/30 text-teal-800 dark:text-teal-300 text-xs font-bold cursor-pointer font-bangla"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>
                      {resetBusy ? 'রিসেট হচ্ছে...' : 'অস্থায়ী পাসওয়ার্ড রিসেট করুন'}
                    </span>
                  </button>
                  {issuedTempPass && (
                    <div className="mt-1.5 flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-[11px]">
                      <code className="font-mono font-black text-emerald-800 dark:text-emerald-300">
                        {issuedTempPass}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(issuedTempPass);
                          setCopiedTemp(true);
                        }}
                        className="text-emerald-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedTemp ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedTemp ? 'কপি' : 'Copy'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )
            )}

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                পেশা টাইপ / Role Category
              </label>
              <select
                value={adminProfileForm.role}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, role: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              >
                <option value="worker">কর্মী / Worker</option>
                <option value="business">ব্যবসায়ী / Business</option>
                <option value="doctor">চিকিৎসক / Doctor</option>
                <option value="contractor">ঠিকাদার / Contractor</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                মূল দক্ষতা বিভাগ / Primary Trade
              </label>
              <select
                value={adminProfileForm.primaryCategory}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, primaryCategory: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none font-bangla"
              >
                {groupedCategories.map(({ group, items }) => (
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

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                অভিজ্ঞতার বছর / Years
              </label>
              <input
                type="number"
                value={adminProfileForm.experienceYears}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, experienceYears: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                রেটিং দিন / Rating (1-5 Stars) *
              </label>
              <select
                value={adminProfileForm.rating}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, rating: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none font-bold text-amber-600"
              >
                <option value="5.0">★★★★★ 5.0</option>
                <option value="4.8">★★★★☆ 4.8</option>
                <option value="4.5">★★★★☆ 4.5</option>
                <option value="4.0">★★★★☆ 4.0</option>
                <option value="3.0">★★★☆☆ 3.0</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                সম্পূর্ণ কৃত কাজ / Jobs Completed
              </label>
              <input
                type="number"
                value={adminProfileForm.jobsCompleted}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, jobsCompleted: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                বিভাগ (Division)
              </label>
              <select
                value={adminProfileForm.division}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({
                    ...prev,
                    division: e.target.value,
                    district: '',
                  }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              >
                {DIVISIONS_LIST.map((div) => (
                  <option key={div.key} value={div.en}>
                    {div.bn} / {div.en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                জেলা (District)
              </label>
              <select
                value={adminProfileForm.district}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, district: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              >
                <option value="">জেলা নির্বাচন করুন</option>
                {adminDistrictsAvailable.map((dist, idx) => (
                  <option key={idx} value={dist.en}>
                    {dist.bn} / {dist.en}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                সার্ভিস এরিয়া বিবরণী / Service Area
              </label>
              <input
                type="text"
                value={adminProfileForm.serviceArea}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, serviceArea: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
                placeholder="কুষ্টিয়া সদর এবং মীরপুর উপজেলা"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                পূর্ণ ঠিকানা / Public Address *
              </label>
              <input
                type="text"
                required
                value={adminProfileForm.fullAddress}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, fullAddress: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
                placeholder="মধ্যবাজার, কর্মকার রোড, ভেড়ামারা, কুষ্টিয়া"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                জাতীয় পরিচয়পত্র নম্বর / NID Card Number
              </label>
              <input
                type="text"
                value={adminProfileForm.nidNumber || ''}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, nidNumber: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
                placeholder="e.g. 1993471822830"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                প্রোফাইল ছবি আপলোড
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => onAdminFileChange(e, 'profilePhoto')}
                className="w-full text-xs text-slate-700 dark:text-slate-300 file:mr-2 file:py-1 file:px-3 file:rounded-xl file:border-0 file:text-[10px] file:font-semibold file:bg-teal-50 file:text-teal-700"
              />
              {adminProfileForm.profilePhoto && (
                <div className="mt-2 flex items-center gap-2">
                  <img
                    src={adminProfileForm.profilePhoto}
                    className="w-14 h-14 rounded-xl object-cover border border-gray-200 dark:border-gray-700"
                    alt="Preview"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setAdminProfileForm((prev) => ({ ...prev, profilePhoto: '' }))
                    }
                    className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    ছবি সরান
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                এনআইডি সামনের অংশ (NID Front)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => onAdminFileChange(e, 'nidPhotoFront')}
                className="w-full text-xs text-slate-700 dark:text-slate-300 file:mr-2 file:py-1 file:px-3 file:rounded-xl file:border-0 file:text-[10px] file:font-semibold file:bg-teal-50 file:text-teal-700"
              />
              {adminProfileForm.nidPhotoFront && (
                <div className="mt-2 flex items-center gap-2">
                  <img
                    src={adminProfileForm.nidPhotoFront}
                    className="w-20 h-12 rounded-lg object-contain border border-gray-200 dark:border-gray-700 bg-gray-100"
                    alt="Preview Front"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setAdminProfileForm((prev) => ({ ...prev, nidPhotoFront: '' }))
                    }
                    className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    সরান
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                এনআইডি পেছনের অংশ (NID Back)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => onAdminFileChange(e, 'nidPhotoBack')}
                className="w-full text-xs text-slate-700 dark:text-slate-300 file:mr-2 file:py-1 file:px-3 file:rounded-xl file:border-0 file:text-[10px] file:font-semibold file:bg-teal-50 file:text-teal-700"
              />
              {adminProfileForm.nidPhotoBack && (
                <div className="mt-2 flex items-center gap-2">
                  <img
                    src={adminProfileForm.nidPhotoBack}
                    className="w-20 h-12 rounded-lg object-contain border border-gray-200 dark:border-gray-700 bg-gray-100"
                    alt="Preview Back"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setAdminProfileForm((prev) => ({ ...prev, nidPhotoBack: '' }))
                    }
                    className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    সরান
                  </button>
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                বায়োগ্রাফি পরিচিতি / Bio Details
              </label>
              <textarea
                rows={3}
                value={adminProfileForm.bio}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, bio: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl resize-none focus:outline-none font-bangla"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                শুরুর দাম (৳) / Starting Price (ঐচ্ছিক)
              </label>
              <input
                type="number"
                value={adminProfileForm.startingPrice}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, startingPrice: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none text-slate-950 dark:text-white"
                placeholder="800"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                ভিজিট ফি (৳) / Visit Fee (ঐচ্ছিক)
              </label>
              <input
                type="number"
                value={adminProfileForm.visitFee}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, visitFee: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none text-slate-950 dark:text-white"
                placeholder="300"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                দাম নির্ধারণ নোট
              </label>
              <input
                type="text"
                value={adminProfileForm.priceNote}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, priceNote: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none font-bangla"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                কাজের ধরন / Work Mode
              </label>
              <select
                value={adminProfileForm.workMode}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, workMode: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              >
                <option value="both">বাসায় এসে ও দোকানে কাজ করেন</option>
                <option value="home">বাসায় গিয়ে কাজ করেন</option>
                <option value="shop">দোকানে/ওয়ার্কশপে কাজ করেন</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                কাজের সময় / Working Hours
              </label>
              <input
                type="text"
                value={adminProfileForm.workingHours}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, workingHours: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                কভারেজ পরিধি (কিমি)
              </label>
              <input
                type="number"
                value={adminProfileForm.coverageRadiusKm}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, coverageRadiusKm: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                ওয়ারেন্টি / Warranty
              </label>
              <input
                type="text"
                value={adminProfileForm.warrantyText}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, warrantyText: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                ওয়ারেন্টি শর্তাবলি
              </label>
              <input
                type="text"
                value={adminProfileForm.warrantyTerms}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, warrantyTerms: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none font-bangla"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                এলাকাসমূহ (কমা দিয়ে) / Service Areas List
              </label>
              <input
                type="text"
                value={adminProfileForm.serviceAreasInput}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, serviceAreasInput: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                গুগল ম্যাপ লিংক / Map URL
              </label>
              <input
                type="url"
                value={adminProfileForm.mapLink}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, mapLink: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                দামের তালিকা (প্রতি লাইনে: কাজ : দাম)
              </label>
              <textarea
                rows={3}
                value={adminProfileForm.priceListText}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, priceListText: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none font-bangla"
                placeholder={'এসি সার্ভিসিং : 800\nএসি লাগানো : 2000'}
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                পেমেন্ট মাধ্যম (কমা দিয়ে)
              </label>
              <input
                type="text"
                value={adminProfileForm.paymentMethodsText}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({
                    ...prev,
                    paymentMethodsText: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                প্রশিক্ষণ / Training
              </label>
              <input
                type="text"
                value={adminProfileForm.trainingCert}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, trainingCert: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                ব্র্যান্ডসমূহ (কমা দিয়ে)
              </label>
              <input
                type="text"
                value={adminProfileForm.supportedBrandsText}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({
                    ...prev,
                    supportedBrandsText: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
              />
            </div>

            {/* Youth, Part-Time, Shift, Apprentice & Reference Section */}
            <div className="sm:col-span-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="text-[11px] font-black text-teal-800 dark:text-teal-300 font-bangla">
                পার্ট-টাইম / শিক্ষার্থী, হেল্পার মোড ও রেফারেন্স তথ্য
              </div>

              {availableSubCategories.length > 0 && (
                <div>
                  <label className="block text-[10px] font-black text-slate-600 dark:text-slate-400 mb-1 font-bangla">
                    সাব-ক্যাটাগরি (কাজের নির্দিষ্ট ক্ষেত্র)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {availableSubCategories.map((sub) => {
                      const active = (adminProfileForm.subCategories || []).includes(sub);
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => toggleArrayField('subCategories', sub)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer font-bangla ${
                            active
                              ? 'bg-teal-700 text-white border-teal-700'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {sub}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                    বর্তমান অবস্থা (Employment Status)
                  </label>
                  <select
                    value={adminProfileForm.employmentStatus}
                    onChange={(e) =>
                      setAdminProfileForm((prev) => ({ ...prev, employmentStatus: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bangla"
                  >
                    <option value="">নির্বাচন করুন</option>
                    {EMPLOYMENT_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {isBN ? opt.bn : opt.en}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                    প্রশিক্ষণ কেন্দ্রের নাম (Training Center)
                  </label>
                  <input
                    type="text"
                    value={adminProfileForm.trainingCenterName}
                    onChange={(e) =>
                      setAdminProfileForm((prev) => ({
                        ...prev,
                        trainingCenterName: e.target.value,
                      }))
                    }
                    placeholder="যেমন: যুব উন্নয়ন / টিটিসি"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bangla"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="block text-[10px] font-black text-slate-600 dark:text-slate-400 mb-1 font-bangla">
                    পছন্দের শিফট
                  </span>
                  <div className="space-y-1">
                    {WORK_SHIFT_OPTIONS.map((opt) => (
                      <label key={opt.key} className="flex items-center gap-2 text-[11px] font-bold cursor-pointer font-bangla">
                        <input
                          type="checkbox"
                          checked={(adminProfileForm.availableShifts || []).includes(opt.key)}
                          onChange={() => toggleArrayField('availableShifts', opt.key)}
                          className="w-3.5 h-3.5 accent-teal-600"
                        />
                        <span>{isBN ? opt.bn : opt.en}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[10px] font-black text-slate-600 dark:text-slate-400 mb-1 font-bangla">
                    নিজস্ব বাহন / সরঞ্জাম
                  </span>
                  <div className="space-y-1">
                    {OWN_ASSET_OPTIONS.map((opt) => (
                      <label key={opt.key} className="flex items-center gap-2 text-[11px] font-bold cursor-pointer font-bangla">
                        <input
                          type="checkbox"
                          checked={(adminProfileForm.ownAssets || []).includes(opt.key)}
                          onChange={() => toggleArrayField('ownAssets', opt.key)}
                          className="w-3.5 h-3.5 accent-teal-600"
                        />
                        <span>{isBN ? opt.bn : opt.en}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <span className="block text-[10px] font-black text-slate-600 dark:text-slate-400 mb-1 font-bangla">
                  পছন্দের কাজের ধরণ
                </span>
                <div className="flex flex-wrap gap-2">
                  {PREFERRED_WORK_TYPE_OPTIONS.map((opt) => (
                    <label key={opt.key} className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer font-bangla">
                      <input
                        type="checkbox"
                        checked={(adminProfileForm.preferredWorkTypes || []).includes(opt.key)}
                        onChange={() => toggleArrayField('preferredWorkTypes', opt.key)}
                        className="w-3.5 h-3.5 accent-teal-600"
                      />
                      <span>{isBN ? opt.bn : opt.en}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer font-bangla">
                  <input
                    type="checkbox"
                    checked={adminProfileForm.apprenticeMode}
                    onChange={(e) =>
                      setAdminProfileForm((prev) => ({
                        ...prev,
                        apprenticeMode: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-teal-600"
                  />
                  <span>হেল্পার / শিক্ষানবিশ মোড সক্রিয়</span>
                </label>

                <input
                  type="text"
                  value={adminProfileForm.apprenticeDailyWage}
                  onChange={(e) =>
                    setAdminProfileForm((prev) => ({
                      ...prev,
                      apprenticeDailyWage: e.target.value,
                    }))
                  }
                  placeholder="দৈনিক হেল্পার ভাতা (৳৪০০-৬০০)"
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bangla"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                <input
                  type="text"
                  value={adminProfileForm.referenceName}
                  onChange={(e) =>
                    setAdminProfileForm((prev) => ({ ...prev, referenceName: e.target.value }))
                  }
                  placeholder="অভিভাবক / রেফারেন্স নাম"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bangla"
                />
                <select
                  value={adminProfileForm.referenceRelation}
                  onChange={(e) =>
                    setAdminProfileForm((prev) => ({
                      ...prev,
                      referenceRelation: e.target.value,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bangla"
                >
                  <option value="">সম্পর্ক</option>
                  {REFERENCE_RELATION_OPTIONS.map((rel) => (
                    <option key={rel.key} value={rel.key}>
                      {isBN ? rel.bn : rel.en}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  value={adminProfileForm.referencePhone}
                  onChange={(e) =>
                    setAdminProfileForm((prev) => ({ ...prev, referencePhone: e.target.value }))
                  }
                  placeholder="রেফারেন্স ফোন (গোপনীয়)"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                />
              </div>
            </div>

            {/* Clean Visual Work Photos Gallery (No Base64 Strings Dumped in Textareas) */}
            <div className="sm:col-span-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-black text-slate-800 dark:text-slate-200 font-bangla">
                  কাজের ছবির গ্যালারি ({workPhotos.length}/5)
                </label>
                {workPhotos.length < 5 && (
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-[11px] font-bold cursor-pointer font-bangla">
                    <Upload className="w-3 h-3" />
                    <span>{photoBusy ? 'প্রসেস হচ্ছে...' : '+ ছবি আপলোড'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={photoBusy}
                      onChange={handleWorkPhotoFileUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {workPhotos.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {workPhotos.map((src, idx) => (
                    <div
                      key={idx}
                      className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 h-20"
                    >
                      <img src={src} alt={`Work ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemoveWorkPhoto(idx)}
                        className="absolute top-1 right-1 p-1 rounded-md bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                        title="মুছুন"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {workPhotos.length < 5 && (
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={newWorkPhotoUrl}
                    onChange={(e) => setNewWorkPhotoUrl(e.target.value)}
                    placeholder="অথবা বাহ্যিক ছবির https:// লিংক যোগ করুন..."
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleAddExternalWorkUrl}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-bold cursor-pointer font-bangla"
                  >
                    + URL
                  </button>
                </div>
              )}
            </div>

            {/* Clean Before / After Samples Manager */}
            <div className="sm:col-span-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-black text-slate-800 dark:text-slate-200 font-bangla">
                  আগের ও পরের কাজের তুলনা (Before / After — {beforeAfterSamples.length}/3)
                </label>
                {beforeAfterSamples.length < 3 && (
                  <button
                    type="button"
                    onClick={() =>
                      setAdminProfileForm((prev) => ({
                        ...prev,
                        beforeAfterSamples: [
                          ...(prev.beforeAfterSamples || []),
                          {
                            id: `ba_${Date.now()}`,
                            titleBN: '',
                            beforeImage: '',
                            afterImage: '',
                          },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-white text-[11px] font-bold cursor-pointer font-bangla"
                  >
                    <Plus className="w-3 h-3" />
                    <span>নতুন জোড়া</span>
                  </button>
                )}
              </div>

              {beforeAfterSamples.map((pair, idx) => (
                <div
                  key={pair.id || idx}
                  className="p-3 rounded-xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={pair.titleBN || ''}
                      onChange={(e) =>
                        setAdminProfileForm((prev) => {
                          const next = [...(prev.beforeAfterSamples || [])];
                          next[idx] = { ...next[idx], titleBN: e.target.value };
                          return { ...prev, beforeAfterSamples: next };
                        })
                      }
                      placeholder="কাজের শিরোনাম (যেমন: এসি কয়েল পরিষ্কার)"
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bangla"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setAdminProfileForm((prev) => ({
                          ...prev,
                          beforeAfterSamples: (prev.beforeAfterSamples || []).filter(
                            (_, i) => i !== idx
                          ),
                        }))
                      }
                      className="p-1.5 rounded-lg bg-rose-100 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 block font-bangla">
                        আগের ছবি (Before)
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          handleBeforeAfterUpload(idx, 'beforeImage', e.target.files?.[0])
                        }
                        className="w-full text-[10px]"
                      />
                      {pair.beforeImage && (
                        <img
                          src={pair.beforeImage}
                          alt="Before"
                          className="w-full h-16 object-cover rounded-lg border"
                        />
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 block font-bangla">
                        পরের ছবি (After)
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          handleBeforeAfterUpload(idx, 'afterImage', e.target.files?.[0])
                        }
                        className="w-full text-[10px]"
                      />
                      {pair.afterImage && (
                        <img
                          src={pair.afterImage}
                          alt="After"
                          className="w-full h-16 object-cover rounded-lg border"
                        />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Admin Feedback Note */}
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black uppercase text-amber-600 dark:text-amber-400 tracking-wider flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>ব্যবহারকারীর ড্যাশবোর্ডে সরাসরি পাঠানোর নোট</span>
              </label>
              <textarea
                rows={2}
                value={adminProfileForm.adminFeedback}
                onChange={(e) =>
                  setAdminProfileForm((prev) => ({ ...prev, adminFeedback: e.target.value }))
                }
                placeholder="যেমন: আপনার সচল নম্বর বা পরিষ্কার NID ছবি আপলোড করুন..."
                className="w-full px-3 py-2 bg-amber-500/5 dark:bg-amber-950/10 border border-amber-200 dark:border-amber-900/50 text-xs rounded-xl resize-none focus:outline-none font-bangla"
              />
            </div>

            {/* Badges Toggles */}
            <div className="sm:col-span-2 grid grid-cols-2 gap-3 pt-2">
              <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={adminProfileForm.nidVerified}
                  onChange={(e) =>
                    setAdminProfileForm((prev) => ({ ...prev, nidVerified: e.target.checked }))
                  }
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>NID কার্ড যাচাই হয়েছে</span>
              </label>

              <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={adminProfileForm.skillVerified}
                  onChange={(e) =>
                    setAdminProfileForm((prev) => ({
                      ...prev,
                      skillVerified: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>কাজের দক্ষতা যাচাই হয়েছে</span>
              </label>

              <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={adminProfileForm.trustedWorker}
                  onChange={(e) =>
                    setAdminProfileForm((prev) => ({
                      ...prev,
                      trustedWorker: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>বিশ্বস্ত কর্মী ব্যাজ (Trusted)</span>
              </label>

              <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={adminProfileForm.referenceVerified}
                  onChange={(e) =>
                    setAdminProfileForm((prev) => ({
                      ...prev,
                      referenceVerified: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>পরিচয় ও রেফারেন্স যাচাইকৃত</span>
              </label>

              <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={adminProfileForm.trainedBadge}
                  onChange={(e) =>
                    setAdminProfileForm((prev) => ({
                      ...prev,
                      trainedBadge: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>প্রাথমিক প্রশিক্ষণপ্রাপ্ত (Trained)</span>
              </label>

              <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={adminProfileForm.isPremium}
                  onChange={(e) =>
                    setAdminProfileForm((prev) => ({ ...prev, isPremium: e.target.checked }))
                  }
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>প্রিমিয়াম গোল্ড মেম্বার</span>
              </label>

              <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={adminProfileForm.isActive}
                  onChange={(e) =>
                    setAdminProfileForm((prev) => ({ ...prev, isActive: e.target.checked }))
                  }
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>প্রোফাইল সচল রাখুন</span>
              </label>

              <label className="flex items-center gap-2 text-[11px] font-extrabold cursor-pointer col-span-2 p-2.5 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                <input
                  type="checkbox"
                  checked={adminProfileForm.approved}
                  onChange={(e) =>
                    setAdminProfileForm((prev) => ({ ...prev, approved: e.target.checked }))
                  }
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                <span className="text-emerald-700 dark:text-emerald-400 font-bangla">
                  প্রোফাইল অনুমোদন করুন (ডিরেক্টরিতে লাইভ)
                </span>
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-xs font-bold rounded-xl cursor-pointer font-bangla"
            >
              বাতিল করুন
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-black rounded-xl cursor-pointer shadow-sm font-bangla"
            >
              প্রোফাইল সংরক্ষণ করুন
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminProfileEditModal;
