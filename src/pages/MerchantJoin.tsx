import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import {
  Building,
  User,
  Phone,
  Mail,
  Lock,
  MapPin,
  Briefcase,
  Loader2,
  AlertCircle,
  CheckCircle,
  ArrowLeft,
  ShieldCheck,
  Smartphone,
  Info,
  Users,
  Handshake,
  Calculator,
} from 'lucide-react';
import { BANGLADESH_LOCATIONS, DIVISIONS_LIST } from '../data/bangladeshData';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { groupCategories } from '../data/categoryCatalog';
import { fallbackWorkerPhoto } from '../utils/imageCompress';

const MerchantJoin: React.FC = () => {
  const { isBN } = useLanguage();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const groupedCats = groupCategories(settings.dynamicCategories);

  const [activeMode, setActiveMode] = useState<'merchant' | 'b2b'>(() =>
    searchParams.get('mode') === 'b2b' ? 'b2b' : 'merchant'
  );

  useEffect(() => {
    const modeParam = searchParams.get('mode');
    if (modeParam === 'b2b') {
      setActiveMode('b2b');
    } else if (modeParam === 'merchant') {
      setActiveMode('merchant');
    }
  }, [searchParams]);

  const handleModeSwitch = (mode: 'merchant' | 'b2b') => {
    setActiveMode(mode);
    if (mode === 'b2b') {
      setSearchParams({ mode: 'b2b' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  // Interactive B2B Team Estimator States
  const [estCount, setEstCount] = useState<number>(25);
  const [estDurationDays, setEstDurationDays] = useState<number>(30);
  const [estShift, setEstShift] = useState<'day' | 'two_shift'>('day');

  // Merchant Registration States
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessCategory, setBusinessCategory] = useState('hardware_service_center');
  const [experienceYears, setExperienceYears] = useState('3');
  const [division, setDivision] = useState('Khulna');
  const [district, setDistrict] = useState('Kushtia');
  const [fullAddress, setFullAddress] = useState('মধ্যবাজার / কুষ্টিয়া সদর, কুষ্টিয়া');
  const [serviceArea, setServiceArea] = useState('কুষ্টিয়া সদর, ভেড়ামারা ও সারাদেশ');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // B2B Contracting (Bulk Manpower Supply) States
  const [b2bCompany, setB2bCompany] = useState('');
  const [b2bPerson, setB2bPerson] = useState('');
  const [b2bPhone, setB2bPhone] = useState('');
  const [b2bDistrict, setB2bDistrict] = useState('কুষ্টিয়া');
  const [b2bCategory, setB2bCategory] = useState('mason');
  const [b2bWorkerCount, setB2bWorkerCount] = useState('25');
  const [b2bEngagement, setB2bEngagement] = useState<'bulk_manpower_supply' | 'commission_contracting' | 'merchant_partner'>('bulk_manpower_supply');
  const [b2bDuration, setB2bDuration] = useState('১ মাস / ৩০ দিন');
  const [b2bNotes, setB2bNotes] = useState('');
  const [b2bLoading, setB2bLoading] = useState(false);
  const [b2bError, setB2bError] = useState('');
  const [b2bSuccess, setB2bSuccess] = useState('');

  const getCategoryDefaults = (cat: string) => {
    switch (cat) {
      case 'contractor':
        return {
          photo: fallbackWorkerPhoto,
          bio: 'আমাদের অধীনে দক্ষ রাজমিস্ত্রি, হেল্পার, ইলেকট্রিশিয়ান ও ওয়েল্ডার টিম রয়েছে। কমিশন ও চুক্তিভিত্তিক ঠিকাদারি ও বাল্ক কর্মী সরবরাহের জন্য যোগাযোগ করুন।',
        };
      case 'hardware_service_center':
        return {
          photo: fallbackWorkerPhoto,
          bio: 'হার্ডওয়্যার, স্যানিটারি, ইলেকট্রিক্যাল মালামাল ও দক্ষ কর্মী সরবরাহকারী বিশ্বস্ত প্রতিষ্ঠান।',
        };
      case 'tailoring':
        return {
          photo: fallbackWorkerPhoto,
          bio: 'আমরা সঠিক পরিমাপে এবং আকর্ষণীয় ডিজাইনে আধুনিক পোশাক তৈরি করি। উৎসব ও বাল্ক অর্ডারের জন্য যোগাযোগ করুন।',
        };
      case 'cooking_catering':
        return {
          photo: fallbackWorkerPhoto,
          bio: 'যেকোনো অনুষ্ঠান, বিবাহ বা কর্পোরেট ইভেন্টের জন্য মানসম্মত খাবার ও দক্ষ বাবুর্চি টিম সরবরাহ করি।',
        };
      case 'pharmacy_medicine':
        return {
          photo: fallbackWorkerPhoto,
          bio: 'আমাদের কাস্টমারদের বিশ্বস্ততার সাথে জীবন রক্ষাকারী সব ধরণের ওষুধ ও স্বাস্থ্যসেবা প্রদান করে থাকি।',
        };
      case 'digital_service':
        return {
          photo: fallbackWorkerPhoto,
          bio: 'কম্পিউটার, নেটওয়ার্কিং, সিসিটিভি, ওয়েবসাইট ও ডিজিটাল সার্ভিস সেন্টার।',
        };
      default:
        return {
          photo: fallbackWorkerPhoto,
          bio: 'আমরা আন্তরিকতা ও সর্বোচ্চ সততার সাথে কুষ্টিয়া ও সারাদেশে আমাদের ব্যবসায়িক সেবা ও জনবল সাপ্লাই পরিচালনা করছি।',
        };
    }
  };

  const handleMerchantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !phone.trim() || !email.trim() || !password.trim()) {
      setError(isBN ? 'অনুগ্রহ করে সব তারকা (*) চিহ্নিত তথ্য সঠিকভাবে পূরণ করুন।' : 'Please fill all required (*) fields.');
      return;
    }
    if (password.length < 4) {
      setError(isBN ? 'পাসওয়ার্ডটি ন্যূনতম ৪ অক্ষরের হতে হবে।' : 'Password must be at least 4 characters.');
      return;
    }

    setLoading(true);
    try {
      const regRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          role: businessCategory === 'contractor' ? 'contractor' : 'business',
          fullName: fullName.trim(),
          phone: phone.trim(),
        }),
      });
      const regData = await regRes.json();
      if (!regData.success) {
        throw new Error(regData.message || 'নিবন্ধন প্রক্রিয়া ব্যর্থ হয়েছে।');
      }

      const token = regData.token;
      localStorage.setItem('authToken', token);
      window.dispatchEvent(new Event('auth-changed'));

      const defaults = getCategoryDefaults(businessCategory);
      const profileRes = await fetch('/api/profiles/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          primaryCategory: businessCategory,
          experienceYears: Number(experienceYears) || 3,
          fullAddress: fullAddress.trim(),
          serviceArea: serviceArea.trim(),
          bio: bio.trim() || defaults.bio,
          profilePhoto: defaults.photo,
          locationIndex: 0,
          division: division || 'Khulna',
          district: district || 'Kushtia',
          isPublic: true,
          isActive: true,
        }),
      });

      const profileData = await profileRes.json();
      if (!profileData.success) {
        throw new Error(profileData.message || 'প্রোফাইল তথ্য আপডেট ব্যর্থ হয়েছে।');
      }

      setSuccess(true);
      setTimeout(() => navigate('/profile'), 1800);
    } catch (err: any) {
      setError(err.message || 'কানেকশন সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  };

  const handleB2bSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setB2bError('');
    setB2bSuccess('');
    if (!b2bCompany.trim() || !b2bPerson.trim() || !b2bPhone.trim() || !String(b2bWorkerCount).trim()) {
      setB2bError(isBN ? 'প্রতিষ্ঠানের নাম, যোগাযোগকারীর নাম, মোবাইল ও কর্মী সংখ্যা দিন।' : 'Company, contact person, phone, and worker count are required.');
      return;
    }

    const numericCount = Math.max(1, Number(String(b2bWorkerCount).replace(/[^\d]/g, '')) || 1);
    const formattedWorkerCount = isBN ? `${numericCount} জন` : `${numericCount} Workers`;

    setB2bLoading(true);
    try {
      const res = await fetch('/api/b2b-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: b2bCompany.trim(),
          contactPerson: b2bPerson.trim(),
          phone: b2bPhone.trim(),
          district: b2bDistrict.trim(),
          workerCategory: b2bCategory,
          workerCount: formattedWorkerCount,
          engagementType: b2bEngagement,
          projectDuration: b2bDuration.trim(),
          notes: b2bNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Failed');
      setB2bSuccess(data.message);
      setB2bCompany('');
      setB2bPerson('');
      setB2bPhone('');
      setB2bNotes('');
    } catch (err: any) {
      setB2bError(err.message || (isBN ? 'অনুরোধ জমা দিতে ব্যর্থ।' : 'Failed to submit request.'));
    } finally {
      setB2bLoading(false);
    }
  };

  const districtsForSelectedDiv =
    BANGLADESH_LOCATIONS[division.toLowerCase()]?.districts || [];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-900 transition-colors duration-300 py-10 px-4 sm:px-6 lg:px-8" id="merchant-join-view">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="p-2.5 bg-white dark:bg-gray-850 border border-slate-200 dark:border-gray-800 rounded-xl text-slate-600 dark:text-gray-300 hover:text-teal-700 transition-all cursor-pointer shadow-xs"
              title="Back to Home"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <p className="text-xs font-extrabold text-teal-800 dark:text-teal-400 tracking-wider uppercase mb-1 font-bangla">
                {isBN ? 'মার্চেন্ট হাব ও ঠিকাদারি (B2B) প্রোগ্রাম' : 'Merchant & B2B Contracting Hub'}
              </p>
              <h1 className="text-xl sm:text-2xl font-black text-slate-950 dark:text-white font-bangla tracking-tight">
                {isBN
                  ? 'ব্যবসায়িক পার্টনারশিপ / মার্চেন্ট ও ঠিকাদার হিসেবে যুক্ত হোন'
                  : 'Merchant Partner & Bulk Contracting Registration'}
              </h1>
            </div>
          </div>

          <div className="flex p-1 rounded-xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => handleModeSwitch('merchant')}
              className={`px-4 py-2 rounded-lg text-xs font-bold font-bangla cursor-pointer transition-colors ${
                activeMode === 'merchant'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              {isBN ? 'মার্চেন্ট অ্যাকাউন্ট খুলুন' : 'Merchant Sign Up'}
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('b2b')}
              className={`px-4 py-2 rounded-lg text-xs font-bold font-bangla cursor-pointer transition-colors ${
                activeMode === 'b2b'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              {isBN ? 'বাল্ক কর্মী / ঠিকাদারি' : 'B2B Bulk Manpower'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6">
            {activeMode === 'b2b' ? (
              <>
                {/* Interactive B2B Bulk Manpower Team Estimator */}
                {(() => {
                  const supervisors = Math.max(1, Math.ceil(estCount / 15));
                  const effectiveWorkers = estShift === 'two_shift' ? estCount * 2 : estCount;
                  const totalManDays = effectiveWorkers * estDurationDays;
                  const teamTier =
                    effectiveWorkers >= 80
                      ? isBN
                        ? 'বৃহৎ কর্পোরেট সাইট ফ্লিট'
                        : 'Enterprise Fleet'
                      : effectiveWorkers >= 25
                      ? isBN
                        ? 'মাঝারি ঠিকাদারি টিম'
                        : 'Mid-Size Project Crew'
                      : isBN
                      ? 'ক্ষুদ্র / দ্রুত টিম'
                      : 'Compact Quick Team';
                  const durationLabel =
                    estDurationDays === 15
                      ? isBN
                        ? '১৫ দিন'
                        : '15 Days'
                      : estDurationDays === 30
                      ? isBN
                        ? '১ মাস (৩০ দিন)'
                        : '1 Month (30 Days)'
                      : estDurationDays === 90
                      ? isBN
                        ? '৩ মাস (৯০ দিন)'
                        : '3 Months (90 Days)'
                      : isBN
                      ? '৬+ মাস (১৮০ দিন)'
                      : '6+ Months (180 Days)';

                  const applyEstimatorToForm = () => {
                    setB2bWorkerCount(String(effectiveWorkers));
                    setB2bDuration(durationLabel);
                    const shiftText =
                      estShift === 'two_shift'
                        ? isBN
                          ? 'দিন ও রাত (২ শিফট)'
                          : 'Day & Night (Two Shifts)'
                        : isBN
                        ? 'শুধু দিনের শিফট'
                        : 'Day Shift';
                    const summaryLine = isBN
                      ? `এস্টিমেটর সারাংশ: ${effectiveWorkers} জন কর্মী (${shiftText}), সময়কাল: ${durationLabel}, প্রস্তাবিত সুপারভাইজার: ${supervisors} জন (${totalManDays} ম্যান-ডে)।`
                      : `Estimator Summary: ${effectiveWorkers} workers (${shiftText}), Duration: ${durationLabel}, Recommended Supervisors: ${supervisors} (${totalManDays} man-days).`;
                    setB2bNotes((prev) =>
                      prev.trim() ? `${summaryLine}\n${prev}` : summaryLine
                    );
                  };

                  return (
                    <div className="bg-white dark:bg-gray-850 border border-teal-200 dark:border-teal-800/70 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-400 flex items-center justify-center">
                            <Calculator className="w-4 h-4" />
                          </div>
                          <div>
                            <h2 className="text-sm sm:text-base font-black text-slate-950 dark:text-white font-bangla">
                              {isBN ? 'বাল্ক কর্মী চাহিদা এস্টিমেটর' : 'Bulk Manpower Team Estimator'}
                            </h2>
                            <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla">
                              {isBN
                                ? 'প্রকল্পের আকার ও মেয়াদ অনুযায়ী টিম ও সুপারভাইজার হিসাব করুন'
                                : 'Estimate crew size, supervisors, and total man-days before submitting'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={applyEstimatorToForm}
                          className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer font-bangla transition-colors"
                        >
                          {isBN ? 'ফর্মে যুক্ত করুন' : 'Apply to Form'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        <div>
                          <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5 font-bangla">
                            <span>{isBN ? 'প্রতি শিফটে কর্মী' : 'Workers / Shift'}</span>
                            <span className="text-teal-800 dark:text-teal-400 tabular-nums">
                              {estCount}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={5}
                            max={150}
                            step={5}
                            value={estCount}
                            onChange={(e) => setEstCount(Number(e.target.value))}
                            className="w-full accent-teal-700 cursor-pointer"
                          />
                          <div className="flex gap-1.5 mt-1.5">
                            {[10, 25, 50, 100].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setEstCount(preset)}
                                className={`flex-1 py-1 rounded-lg text-xs font-bold tabular-nums cursor-pointer ${
                                  estCount === preset
                                    ? 'bg-teal-700 text-white'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                                }`}
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5 font-bangla">
                            {isBN ? 'প্রকল্পের মেয়াদ' : 'Project Duration'}
                          </label>
                          <select
                            value={estDurationDays}
                            onChange={(e) => setEstDurationDays(Number(e.target.value))}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white font-bangla"
                          >
                            <option value={15}>{isBN ? '১৫ দিন' : '15 Days'}</option>
                            <option value={30}>{isBN ? '১ মাস (৩০ দিন)' : '1 Month (30 Days)'}</option>
                            <option value={90}>{isBN ? '৩ মাস (৯০ দিন)' : '3 Months (90 Days)'}</option>
                            <option value={180}>{isBN ? '৬+ মাস (১৮০ দিন)' : '6+ Months (180 Days)'}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5 font-bangla">
                            {isBN ? 'সাইট শিফট' : 'Site Shift'}
                          </label>
                          <select
                            value={estShift}
                            onChange={(e) => setEstShift(e.target.value as 'day' | 'two_shift')}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white font-bangla"
                          >
                            <option value="day">{isBN ? 'দিনের শিফট (৮ ঘণ্টা)' : 'Day Shift (8h)'}</option>
                            <option value="two_shift">{isBN ? 'দিন ও রাত (২ শিফট)' : 'Day & Night (2 Shifts)'}</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900">
                          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 font-bangla">
                            {isBN ? 'টিম ধাপ' : 'Crew Tier'}
                          </div>
                          <div className="text-xs sm:text-sm font-black text-slate-950 dark:text-white font-bangla mt-0.5">
                            {teamTier}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900">
                          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 font-bangla">
                            {isBN ? 'প্রস্তাবিত সুপারভাইজার' : 'Supervisors'}
                          </div>
                          <div className="text-xs sm:text-sm font-black text-teal-800 dark:text-teal-400 font-bangla tabular-nums mt-0.5">
                            {supervisors} {isBN ? 'জন' : 'Lead(s)'}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900">
                          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 font-bangla">
                            {isBN ? 'মোট ম্যান-ডে' : 'Total Man-Days'}
                          </div>
                          <div className="text-xs sm:text-sm font-black text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                            {totalManDays.toLocaleString('en-IN')}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}

              <form
                onSubmit={handleB2bSubmit}
                className="bg-white dark:bg-gray-850 border border-slate-200 dark:border-gray-800 shadow-xl rounded-3xl p-6 sm:p-8 space-y-5"
              >
                <div className="border-b border-slate-100 dark:border-gray-800 pb-4">
                  <h2 className="text-base font-black text-slate-900 dark:text-white font-bangla flex items-center gap-2">
                    <Users className="w-5 h-5 text-teal-700 dark:text-teal-400" />
                    <span>
                      {isBN
                        ? 'ঠিকাদারি ও বাল্ক কর্মী সরবরাহের আবেদন'
                        : 'Contractor & Bulk Manpower Supply Request'}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla mt-1">
                    {isBN
                      ? 'ছোট-বড় ঠিকাদারি প্রতিষ্ঠান, ফ্যাক্টরি বা নির্মাণ কোম্পানিগুলোর জন্য নির্দিষ্ট দক্ষতার চাহিদামতো যাচাইকৃত বাল্ক কর্মী কমিশনভিত্তিক চুক্তিতে সরবরাহ করা হয়।'
                      : 'Request custom-sized teams of verified skilled workers for construction companies, factories, or commission-based contracting projects.'}
                  </p>
                </div>

                {b2bError && (
                  <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-700 font-bangla">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{b2bError}</span>
                  </div>
                )}

                {b2bSuccess && (
                  <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 rounded-xl flex items-start gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 font-bangla">
                    <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{b2bSuccess}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                      {isBN ? 'প্রতিষ্ঠান / ঠিকাদারি কোম্পানির নাম *' : 'Company / Contractor Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={b2bCompany}
                      onChange={(e) => setB2bCompany(e.target.value)}
                      placeholder={isBN ? 'যেমন: পদ্মা কনস্ট্রাকশন লিমিটেড' : 'e.g. Padma Builders Ltd.'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white font-bangla"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                      {isBN ? 'যোগাযোগকারীর নাম *' : 'Contact Person *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={b2bPerson}
                      onChange={(e) => setB2bPerson(e.target.value)}
                      placeholder={isBN ? 'প্রকল্প পরিচালক / ম্যানেজার' : 'Project Manager'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white font-bangla"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                      {isBN ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
                    </label>
                    <input
                      type="tel"
                      required
                      value={b2bPhone}
                      onChange={(e) => setB2bPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                      {isBN ? 'চুক্তির ধরন' : 'Engagement Type'}
                    </label>
                    <select
                      value={b2bEngagement}
                      onChange={(e) => setB2bEngagement(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white font-bangla"
                    >
                      <option value="bulk_manpower_supply">{isBN ? 'বাল্ক ম্যানপাওয়ার সাপ্লাই' : 'Bulk Manpower Supply'}</option>
                      <option value="commission_contracting">{isBN ? 'কমিশন ভিত্তিক ঠিকাদারি চুক্তি' : 'Commission-Based Contracting'}</option>
                      <option value="merchant_partner">{isBN ? 'মার্চেন্ট / সার্ভিস সেন্টার পার্টনার' : 'Merchant / Service Center Partner'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                      {isBN ? 'প্রয়োজনীয় কর্মী সংখ্যা (নিজে লিখুন) *' : 'Worker Count Needed *'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={b2bWorkerCount}
                      onChange={(e) => setB2bWorkerCount(e.target.value)}
                      placeholder={isBN ? 'যেমন: ২৫ বা ১৫০' : 'e.g. 25 or 150'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white font-bangla tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                      {isBN ? 'দক্ষতার ধরন (ট্রেড)' : 'Worker Trade Category'}
                    </label>
                    <select
                      value={b2bCategory}
                      onChange={(e) => setB2bCategory(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white font-bangla"
                    >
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
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                      {isBN ? 'প্রকল্পের জেলা / এলাকা' : 'Project District / Area'}
                    </label>
                    <input
                      type="text"
                      value={b2bDistrict}
                      onChange={(e) => setB2bDistrict(e.target.value)}
                      placeholder="কুষ্টিয়া / ঢাকা / খুলনা"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white font-bangla"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                      {isBN ? 'প্রকল্পের সময়কাল ও বিস্তারিত চাহিদা' : 'Duration & Requirements'}
                    </label>
                    <textarea
                      rows={3}
                      value={b2bNotes}
                      onChange={(e) => setB2bNotes(e.target.value)}
                      placeholder={isBN ? 'প্রকল্পের সময়কাল, কাজের স্থান ও দৈনিক/মাসিক মজুরি বা কমিশন প্রস্তাব লিখুন...' : 'Describe project timeline and staffing requirements...'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white font-bangla resize-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={b2bLoading}
                  className="w-full py-3.5 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer font-bangla disabled:opacity-50"
                >
                  {b2bLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isBN ? 'ঠিকাদারি / বাল্ক কর্মী অনুরোধ পাঠান' : 'Submit Bulk Manpower Request'}</span>
                </button>
              </form>
              </>
            ) : success ? (
              <div className="p-8 text-center bg-white dark:bg-gray-850 rounded-3xl border border-emerald-500/20 shadow-xl space-y-4">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-full mb-2">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-black text-emerald-700 dark:text-emerald-400 font-bangla">
                  {isBN ? 'অভিনন্দন! আপনার মার্চেন্ট নিবন্ধন সফল হয়েছে' : 'Merchant Registration Successful!'}
                </h3>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-normal font-semibold font-bangla">
                  {isBN
                    ? 'আপনার ব্যবসায়ী / ঠিকাদার প্রোফাইল তৈরি হয়েছে। ড্যাশবোর্ডে নিয়ে যাওয়া হচ্ছে...'
                    : 'Your partner profile is ready. Redirecting to dashboard...'}
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleMerchantSubmit}
                className="bg-white dark:bg-gray-850 border border-slate-200 dark:border-gray-800 shadow-xl rounded-3xl p-6 sm:p-8 space-y-6"
              >
                <div className="border-b border-gray-100 dark:border-gray-800 pb-4">
                  <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2 font-bangla">
                    <Building className="w-4.5 h-4.5 text-teal-600" />
                    <span>{isBN ? 'মার্চেন্ট / সার্ভিস সেন্টার / ঠিকাদার অ্যাকাউন্ট তথ্য' : 'Merchant & Contractor Details'}</span>
                  </h2>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium leading-relaxed mt-1 font-bangla">
                    {isBN
                      ? 'কুষ্টিয়া, খুলনা ও ঢাকাসহ সারা দেশে গ্রাহকদের কাজের প্রস্তাব, ঠিকাদারি চুক্তি ও রিভিউ পেতে সঠিক তথ্য দিন।'
                      : 'Register your shop, service center, or contracting business across Kushtia, Khulna, Dhaka & Bangladesh.'}
                  </p>
                </div>

                {error && (
                  <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 rounded-xl flex items-start gap-2.5">
                    <AlertCircle className="w-4.5 h-4.5 text-red-500 shrink-0 mt-0.5" />
                    <p className="text-xs font-bold text-red-700 dark:text-red-400 font-bangla">{error}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider mb-1.5 font-bangla">
                      {isBN ? 'প্রতিষ্ঠান বা মার্চেন্টের নাম *' : 'Business / Partner Name *'}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-600 dark:text-slate-300 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={isBN ? 'যেমন: কুষ্টিয়া ইলেকট্রিক অ্যান্ড সার্ভিস সেন্টার' : 'e.g. Kushtia Hardware & Engineering'}
                        className="w-full pl-9 pr-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-700 text-xs text-slate-900 dark:text-gray-50 font-bold rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider mb-1.5 font-bangla">
                      {isBN ? 'মোবাইল নম্বর *' : 'Contact Phone *'}
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-600 dark:text-slate-300 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="017XXXXXXXX"
                        className="w-full pl-9 pr-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-700 text-xs text-slate-900 dark:text-gray-50 font-bold rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider mb-1.5 font-bangla">
                      {isBN ? 'ইমেইল ঠিকানা *' : 'Email Address *'}
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-600 dark:text-slate-300 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="example@gmail.com"
                        className="w-full pl-9 pr-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-700 text-xs text-slate-900 dark:text-gray-50 font-bold rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider mb-1.5 font-bangla">
                      {isBN ? 'পাসওয়ার্ড / পিন *' : 'Password *'}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-600 dark:text-slate-300 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="ন্যূনতম ৪ অক্ষর"
                        className="w-full pl-9 pr-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-700 text-xs text-slate-900 dark:text-gray-50 font-bold rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider mb-1.5 font-bangla">
                      {isBN ? 'ব্যবসা / ঠিকাদারি ক্যাটাগরি *' : 'Business Type *'}
                    </label>
                    <div className="relative">
                      <Briefcase className="w-4 h-4 text-slate-600 dark:text-slate-300 absolute left-3 top-1/2 -translate-y-1/2" />
                      <select
                        value={businessCategory}
                        onChange={(e) => setBusinessCategory(e.target.value)}
                        className="w-full pl-9 pr-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-700 text-xs text-slate-900 dark:text-gray-50 font-bold rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
                      >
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
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider mb-1.5 font-bangla">
                      {isBN ? 'অভিজ্ঞতা (বছর)' : 'Experience'}
                    </label>
                    <select
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-700 text-xs text-slate-900 dark:text-gray-50 font-bold rounded-xl"
                    >
                      <option value="1">{isBN ? '১ বছর' : '1 Year'}</option>
                      <option value="3">{isBN ? '৩ বছর' : '3 Years'}</option>
                      <option value="5">{isBN ? '৫ বছর' : '5 Years'}</option>
                      <option value="10">{isBN ? '১০+ বছর' : '10+ Years'}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider mb-1.5 font-bangla">
                      {isBN ? 'বিভাগ' : 'Division'}
                    </label>
                    <select
                      value={division}
                      onChange={(e) => {
                        setDivision(e.target.value);
                        setDistrict('');
                      }}
                      className="w-full px-3 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-700 text-xs text-slate-900 dark:text-gray-50 font-bold rounded-xl"
                    >
                      {DIVISIONS_LIST.map((d) => (
                        <option key={d.key} value={d.en}>
                          {d.bn} / {d.en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider mb-1.5 font-bangla">
                      {isBN ? 'জেলা' : 'District'}
                    </label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full px-3 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-700 text-xs text-slate-900 dark:text-gray-50 font-bold rounded-xl"
                    >
                      <option value="">{isBN ? 'জেলা বেছে নিন' : 'Select District'}</option>
                      {districtsForSelectedDiv.map((dist: any) => (
                        <option key={dist.en} value={dist.en}>
                          {dist.bn} / {dist.en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider mb-1.5 font-bangla">
                      {isBN ? 'সেবা দানের এলাকা (নিজে লিখুন) *' : 'Service Delivery Area *'}
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-600 dark:text-slate-300 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={serviceArea}
                        onChange={(e) => setServiceArea(e.target.value)}
                        placeholder="যেমন: কুষ্টিয়া সদর, ভেড়ামারা, কুমারখালী বা ঢাকা"
                        className="w-full pl-9 pr-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-700 text-xs text-slate-900 dark:text-gray-50 font-bold rounded-xl font-bangla"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider mb-1.5 font-bangla">
                      {isBN ? 'দোকান / অফিসের পূর্ণাঙ্গ ঠিকানা' : 'Shop/Office Address'}
                    </label>
                    <input
                      type="text"
                      value={fullAddress}
                      onChange={(e) => setFullAddress(e.target.value)}
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-700 text-xs text-slate-900 dark:text-gray-50 font-bold rounded-xl font-bangla"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider mb-1.5 font-bangla">
                      {isBN ? 'ব্যবসা ও সেবার সংক্ষিপ্ত বিবরণ' : 'Business Description'}
                    </label>
                    <textarea
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      rows={3}
                      placeholder={
                        isBN
                          ? 'আপনার সার্ভিস সেন্টার, যন্ত্রাংশ, বা ঠিকাদারি টিম সম্পর্কে সংক্ষেপে লিখুন...'
                          : 'Briefly describe your services and capabilities...'
                      }
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-700 text-xs text-slate-900 dark:text-gray-50 font-bold rounded-2xl resize-none font-bangla"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 bg-teal-700 hover:bg-teal-800 text-white rounded-2xl text-xs font-black uppercase tracking-widest cursor-pointer transition-all flex items-center justify-center gap-2 disabled:opacity-50 font-bangla"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{isBN ? 'নিবন্ধন সম্পন্ন হচ্ছে...' : 'Processing...'}</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>{isBN ? 'নিবন্ধন সম্পূর্ণ করুন ও ড্যাশবোর্ডে যান' : 'Complete Merchant Registration'}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Right Column: Clear Explanation of Business Partnership & Contracting */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-slate-900 text-white border border-slate-800 p-6 rounded-3xl shadow-xl space-y-5">
              <div>
                <p className="text-xs font-extrabold text-amber-400 uppercase tracking-wider font-bangla">
                  {isBN ? 'ব্যবসায়িক পার্টনারশিপ ও ভবিষ্যৎ পরিকল্পনা' : 'Partnership & Contracting Model'}
                </p>
                <h3 className="text-lg font-black font-bangla text-white leading-tight mt-1.5">
                  {isBN
                    ? 'মার্চেন্ট ও ঠিকাদারি পার্টনার হিসেবে যুক্ত হলে কী কী সুবিধা পাবেন?'
                    : 'Benefits for Merchants & B2B Contractors'}
                </h3>
              </div>

              <div className="space-y-4 text-xs">
                <div className="flex gap-3">
                  <div className="p-2 bg-teal-500/20 text-teal-400 rounded-xl shrink-0 h-9 w-9 flex items-center justify-center">
                    <Handshake className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-100 font-bangla mb-0.5">
                      {isBN ? 'কমিশন ভিত্তিক ঠিকাদারি ও বাল্ক অর্ডার' : 'Commission-Based B2B Contracts'}
                    </h4>
                    <p className="text-xs text-slate-200 leading-relaxed font-bangla">
                      {isBN
                        ? 'সাধারণ গ্রাহকদের জন্য ০% প্ল্যাটফর্ম ফি ও কাজ শেষে নিরাপদ পেমেন্ট। পাশাপাশি বড় কোম্পানি ও ঠিকাদারদের চাহিদামতো বাল্ক কর্মী সরবরাহে কমিশনভিত্তিক প্রকল্প পরিচালিত হয়।'
                        : '0% platform fee for everyday customers with safe payment after work, scaling into commission-based B2B bulk manpower teams for contractors and companies.'}
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="p-2 bg-teal-500/20 text-teal-400 rounded-xl shrink-0 h-9 w-9 flex items-center justify-center">
                    <Smartphone className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-100 font-bangla mb-0.5">
                      {isBN ? 'ডিজিটাল মার্চেন্ট আইডি ও ভেরিফিকেশন' : 'Smart Merchant ID & Verification'}
                    </h4>
                    <p className="text-xs text-slate-200 leading-relaxed font-bangla">
                      {isBN
                        ? 'প্রতিটি দোকান, সার্ভিস সেন্টার ও ঠিকাদারি প্রতিষ্ঠান যাচাইকৃত ব্যাজ ও প্রিন্টেবল প্রোফাইল কার্ড পাবেন।'
                        : 'Verified profiles with QR-ready digital identity and service catalog.'}
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="p-2 bg-teal-500/20 text-teal-400 rounded-xl shrink-0 h-9 w-9 flex items-center justify-center">
                    <CheckCircle className="w-4.5 h-4.5 text-amber-400" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-amber-400 font-bangla mb-0.5">
                      {isBN ? 'নিরাপদ চ্যাট ও অ্যাডমিন তদারকি' : 'Admin-Supervised Safe Leads'}
                    </h4>
                    <p className="text-xs text-slate-200 leading-relaxed font-bangla">
                      {isBN
                        ? 'গ্রাহকরা সরাসরি ইন-অ্যাপ চ্যাটে কথা বলে এবং অ্যাডমিনের অনুমতিতে কল নম্বর পান — এতে ভুয়া কল ও প্রতারণা বন্ধ হয়।'
                        : 'Two-way protected chat with admin-approved call requests reduces spam leads.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-gray-800 space-y-2.5 shadow-xs">
              <div className="flex items-center gap-2 text-teal-800 dark:text-teal-400">
                <Info className="w-5 h-5 shrink-0" />
                <h4 className="text-xs font-black uppercase tracking-wider font-bangla">
                  {isBN ? 'গুরুত্বপূর্ণ তথ্য' : 'Important Note'}
                </h4>
              </div>
              <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium font-bangla">
                {isBN
                  ? 'কুষ্টিয়া জেলার ৬টি উপজেলা সহ খুলনা, ঢাকা ও দেশের বিভিন্ন জেলা থেকে মার্চেন্ট বা ঠিকাদারি টিমের আবেদন করা যাবে।'
                  : 'Partners and contractors can apply from Kushtia (all 6 upazilas), Khulna, Dhaka, and across Bangladesh.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MerchantJoin;
