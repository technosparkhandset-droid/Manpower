import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  Send,
  ArrowRight,
  MessageSquare,
  MapPin,
  Zap,
  Calculator,
  Mic,
  MicOff,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { BANGLADESH_LOCATIONS, DIVISIONS_LIST } from '../../data/bangladeshData';
import { getActorHeaders, setStoredGuestName } from '../../context/RealtimeContext';
import { groupCategories, normalizeCategoriesList } from '../../data/categoryCatalog';
import { getServiceEstimate } from '../../data/serviceEstimates';
import { useBanglaVoiceInput } from '../../utils/useBanglaVoiceInput';

interface QuickJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTitle?: string;
  initialCategory?: string;
  initialBudget?: string;
  initialDistrict?: string;
  initialUrgent?: boolean;
  defaultTitle?: string;
  defaultCategory?: string;
  defaultDistrict?: string;
  onJobCreated?: () => void;
}

const KUSHTIA_AREAS = ['কুষ্টিয়া সদর', 'ভেড়ামারা', 'কুমারখালী', 'খোকসা', 'মিরপুর', 'দৌলতপুর'];
const QUICK_TRADE_KEYS = ['electrician', 'plumber', 'ac-fridge', 'mason', 'carpenter', 'painter'];

const QuickJobModal: React.FC<QuickJobModalProps> = ({
  isOpen,
  onClose,
  initialTitle = '',
  initialCategory = 'electrician',
  initialBudget = '',
  initialDistrict = 'Kushtia',
  initialUrgent = false,
  defaultTitle,
  defaultCategory,
  defaultDistrict,
  onJobCreated,
}) => {
  const { isBN } = useLanguage();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();

  const resolvedTitle = defaultTitle ?? initialTitle;
  const resolvedCategory = defaultCategory ?? initialCategory ?? 'electrician';
  const resolvedDistrict = defaultDistrict ?? initialDistrict ?? 'Kushtia';

  const [title, setTitle] = useState(resolvedTitle);
  const [category, setCategory] = useState(resolvedCategory);
  const [division, setDivision] = useState('Khulna');
  const [district, setDistrict] = useState(resolvedDistrict);
  const [serviceArea, setServiceArea] = useState('');
  const [budget, setBudget] = useState(initialBudget);
  const [contactPhone, setContactPhone] = useState('');
  const [postedByName, setPostedByName] = useState(() => localStorage.getItem('guestName') || '');
  const [description, setDescription] = useState('');
  const [isUrgent, setIsUrgent] = useState(initialUrgent);
  const [showOptionalDetails, setShowOptionalDetails] = useState(Boolean(initialBudget));

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [createdJobId, setCreatedJobId] = useState('');

  const {
    isListening: isVoiceDetailsListening,
    voiceError: detailsVoiceError,
    toggleListening: toggleDetailsVoice,
  } = useBanglaVoiceInput({
    isBN,
    onTranscript: (spoken) => {
      setDescription(spoken);
    },
  });

  useEffect(() => {
    if (isOpen) {
      setTitle(resolvedTitle);
      setCategory(resolvedCategory || 'electrician');
      setDistrict(resolvedDistrict || 'Kushtia');
      setDivision(resolvedDistrict === 'Kushtia' ? 'Khulna' : division);
      setBudget(initialBudget);
      setIsUrgent(Boolean(initialUrgent));
      setShowOptionalDetails(Boolean(initialBudget));
      setError('');
      setSuccessMsg('');
      setCreatedJobId('');
    }
  }, [isOpen, resolvedTitle, resolvedCategory, resolvedDistrict, initialBudget, initialUrgent]);

  if (!isOpen) return null;

  const districtsAvailable =
    BANGLADESH_LOCATIONS[division.toLowerCase()]?.districts || [];

  const normalizedCats = normalizeCategoriesList(settings.dynamicCategories);
  const groupedCats = groupCategories(settings.dynamicCategories);
  const costEstimate = getServiceEstimate(category);

  const selectedCatObj = normalizedCats.find((c) => c.key === category);
  const selectedCatLabel = selectedCatObj
    ? isBN
      ? selectedCatObj.labelBN
      : selectedCatObj.labelEN
    : category;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!contactPhone.trim() || !postedByName.trim()) {
      setError(
        isBN
          ? 'অনুগ্রহ করে আপনার নাম এবং মোবাইল নম্বর লিখুন।'
          : 'Please enter your name and mobile number.'
      );
      return;
    }

    const areaText = serviceArea.trim() || district;
    const finalTitle =
      title.trim() ||
      (isBN ? `${selectedCatLabel} প্রয়োজন (${areaText})` : `${selectedCatLabel} needed in ${areaText}`);
    const finalDescription =
      description.trim() ||
      (isBN
        ? `${areaText} এলাকায় ${selectedCatLabel} কাজের জন্য দক্ষ কর্মী প্রয়োজন।`
        : `Looking for a skilled ${selectedCatLabel} worker in ${areaText}.`);

    if (!localStorage.getItem('authToken') && postedByName.trim()) {
      setStoredGuestName(postedByName.trim());
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: getActorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          title: finalTitle,
          description: finalDescription,
          category,
          division,
          district,
          serviceArea: serviceArea.trim(),
          budget: budget.trim() || (isBN ? 'কাজ দেখে সাশ্রয়ী রেট' : 'Fair quote on site'),
          contactPhone: contactPhone.trim(),
          postedByName: postedByName.trim(),
          isUrgent,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.message || 'Failed to post job');
      }
      if (data.guestId && !localStorage.getItem('authToken')) {
        localStorage.setItem('guestId', data.guestId);
      }
      if (data.data?.id) {
        setCreatedJobId(data.data.id);
      }
      try {
        localStorage.setItem('mh_last_track_query', contactPhone.trim());
      } catch {
        // ignore
      }
      setSuccessMsg(
        isBN
          ? 'আপনার কাজের অনুরোধ সরাসরি জব বোর্ডে প্রকাশিত হয়েছে — কর্মীরা ইন-অ্যাপ চ্যাটে যোগাযোগ করতে পারবেন!'
          : 'Your job request has been published to the Job Board — workers can message you in-app!'
      );
      onJobCreated?.();
    } catch (err: any) {
      setError(
        err.message ||
          (isBN ? 'জব পোস্ট করতে সমস্যা হয়েছে।' : 'Failed to post job request.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappText = encodeURIComponent(
    `নতুন কাজের অনুরোধ:\nকাজের ধরন: ${selectedCatLabel}\nসমস্যা: ${title || selectedCatLabel}\nএলাকা: ${serviceArea || district}, ${division}\nবাজেট: ${budget || 'কাজ দেখে রেট'}\nনাম: ${postedByName}\nবিবরণ: ${description || `${serviceArea || district} এলাকায় কর্মী প্রয়োজন`}`
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-job-modal-title"
    >
      <div className="w-full max-w-xl bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-fade-in my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[11px] font-bold text-teal-800 dark:text-teal-400 font-bangla">
                {isBN ? 'ধাপ ১: কাজের ধরন ও যোগাযোগ' : 'Step 1: Service & Contact'}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 font-bangla">
                {isBN ? 'ধাপ ২: বাজেট ও বিবরণ (ঐচ্ছিক)' : 'Step 2: Budget & Notes (Optional)'}
              </span>
            </div>
            <h2
              id="quick-job-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-white font-bangla"
            >
              {isUrgent
                ? isBN
                  ? 'জরুরি কাজের অনুরোধ (অগ্রাধিকার)'
                  : 'Urgent Job Request (Priority)'
                : isBN
                ? 'ফ্রি কাজের অনুরোধ পাঠান (লগইন ছাড়াই)'
                : 'Post a Free Job Request (No Login Needed)'}
            </h2>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla">
              {isBN
                ? 'কোনো অগ্রিম ফি নেই — ২০ সেকেন্ডে পোস্ট করুন, নিকটস্থ যাচাইকৃত কর্মীরা চ্যাটে যোগাযোগ করবেন'
                : 'Zero advance fee — post in 20 seconds and verified local workers will reply in chat'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={isBN ? 'বন্ধ করুন' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-xs text-red-700 dark:text-red-300 font-bangla">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-300 font-semibold font-bangla">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{successMsg}</span>
              </div>
              {createdJobId && (
                <div className="text-xs font-mono font-bold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-800 font-bangla">
                  {isBN
                    ? `আপনার ট্র্যাকিং কোড: ${createdJobId} (পরে ফোন নম্বর বা এই কোড দিয়ে ট্র্যাক করতে পারবেন)`
                    : `Your tracking code: ${createdJobId} (track anytime by phone or ID)`}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('/jobs');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer font-bangla"
                >
                  <span>{isBN ? 'জব বোর্ডে দেখুন' : 'View on Job Board'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 1: Essential Fast Publish */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                {isBN ? 'কাজের ধরন বেছে নিন' : 'Choose Service Category'} *
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {QUICK_TRADE_KEYS.map((key) => {
                  const catItem = normalizedCats.find((c) => c.key === key);
                  const active = category === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCategory(key)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer font-bangla transition-colors ${
                        active
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-600'
                      }`}
                    >
                      {catItem ? (isBN ? catItem.labelBN : catItem.labelEN) : key}
                    </button>
                  );
                })}
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
              >
                {groupedCats.map(({ group, items }) => (
                  <optgroup key={group.key} label={isBN ? group.titleBN : group.titleEN}>
                    {items.map((c) => (
                      <option key={c.key} value={c.key}>
                        {isBN ? c.labelBN : c.labelEN}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                  {isBN ? 'বিভাগ' : 'Division'}
                </label>
                <select
                  value={division}
                  onChange={(e) => {
                    const nextDiv = e.target.value;
                    setDivision(nextDiv);
                    const firstDist =
                      BANGLADESH_LOCATIONS[nextDiv.toLowerCase()]?.districts?.[0]?.en || '';
                    setDistrict(firstDist);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {DIVISIONS_LIST.map((div) => (
                    <option key={div.key} value={div.en}>
                      {isBN ? div.bn : div.en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                  {isBN ? 'জেলা' : 'District'}
                </label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {districtsAvailable.map((d) => (
                    <option key={d.en} value={d.en}>
                      {isBN ? d.bn : d.en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                  {isBN ? 'এলাকা / থানা / পাড়া' : 'Area / Thana / Neighborhood'}
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {KUSHTIA_AREAS.map((area) => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => {
                        setDivision('Khulna');
                        setDistrict('Kushtia');
                        setServiceArea(area);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer font-bangla ${
                        serviceArea === area
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <MapPin className="w-3 h-3" />
                      <span>{area}</span>
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={serviceArea}
                  onChange={(e) => setServiceArea(e.target.value)}
                  placeholder={isBN ? 'যেমন: ভেড়ামারা, কুমারখালী বা মিরপুর ১০' : 'e.g. Bheramara, Kushtia or Mirpur 10'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                  {isBN ? 'আপনার নাম' : 'Your Name'} *
                </label>
                <input
                  type="text"
                  value={postedByName}
                  onChange={(e) => setPostedByName(e.target.value)}
                  placeholder={isBN ? 'পূর্ণ নাম' : 'Full name'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                  {isBN ? 'মোবাইল নম্বর (অ্যাডমিন অনুমোদন ছাড়া গোপন)' : 'Mobile Number (Private)'} *
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 tabular-nums"
                />
              </div>
            </div>

            {/* 1-Tap Urgent Fast-Track Toggle */}
            <button
              type="button"
              onClick={() => setIsUrgent((prev) => !prev)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                isUrgent
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-amber-950 dark:text-amber-200'
                  : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-amber-400'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Zap className={`w-4 h-4 shrink-0 ${isUrgent ? 'text-amber-600 fill-current' : 'text-slate-600 dark:text-slate-300'}`} />
                <div>
                  <div className="text-xs font-extrabold font-bangla">
                    {isBN ? 'জরুরি কাজ (অগ্রাধিকার)' : 'Urgent Request (Priority)'}
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-300 font-bangla">
                    {isBN
                      ? 'আজই ফ্রি থাকা নিকটস্থ কর্মীদের কাছে অগ্রাধিকার হিসেবে দেখাবে'
                      : 'Prioritized for nearby workers available today'}
                  </div>
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 font-bangla ${isUrgent ? 'bg-amber-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'}`}>
                {isUrgent ? (isBN ? 'চালু' : 'ON') : (isBN ? 'চালু করুন' : 'Enable')}
              </span>
            </button>
          </div>

          {/* STEP 2 Toggle: Optional Title, Budget & Voice Details */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
            <button
              type="button"
              onClick={() => setShowOptionalDetails((prev) => !prev)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-50/60 dark:hover:bg-teal-950/30 transition-colors cursor-pointer font-bangla"
            >
              <span>
                {showOptionalDetails
                  ? isBN
                    ? 'শিরোনাম, বাজেট ও বিবরণ লুকান'
                    : 'Hide Optional Title, Budget & Details'
                  : isBN
                  ? 'শিরোনাম, বাজেট ও ভয়েস বিবরণ যোগ করুন (ঐচ্ছিক)'
                  : 'Add Title, Budget & Voice Details (Optional)'}
              </span>
              {showOptionalDetails ? (
                <ChevronUp className="w-4 h-4 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" />
              )}
            </button>

            {showOptionalDetails && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                    {isBN ? 'কাজের শিরোনাম (ঐচ্ছিক)' : 'Job Title (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      isBN
                        ? 'যেমন: বাসার ফ্যান/লাইট মেরামত'
                        : 'e.g. Ceiling fan or wiring repair'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                    {isBN ? 'আনুমানিক বাজেট (৳)' : 'Estimated Budget (৳)'}
                  </label>
                  <input
                    type="text"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder={isBN ? 'যেমন: ৫০০ - ১,০০০ টাকা' : 'e.g. 500 - 1,000 BDT'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 tabular-nums"
                  />
                </div>

                <div className="sm:col-span-2 p-3.5 rounded-xl bg-teal-50/80 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-teal-900 dark:text-teal-300 font-bangla">
                      <Calculator className="w-4 h-4 shrink-0" />
                      {isBN ? 'তাৎক্ষণিক বাজার দর ও সময়ের ধারণা' : 'Instant Rate & Time Estimate'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setBudget(costEstimate.suggestedBudgetInput)}
                      className="text-xs font-bold text-teal-800 dark:text-teal-300 hover:underline cursor-pointer font-bangla"
                    >
                      {isBN ? 'রেট বাজেটে বসান →' : 'Use estimate →'}
                    </button>
                  </div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 font-bangla flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                    <span>
                      {isBN ? `সাধারণ রেট: ${costEstimate.typicalRangeBN}` : `Typical Rate: ${costEstimate.typicalRangeEN}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {isBN ? `ভিজিট চার্জ: ${costEstimate.visitFeeBN}` : `Visit Fee: ${costEstimate.visitFeeEN}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {isBN ? `সম্ভাব্য সময়: ${costEstimate.estimatedTimeBN}` : `Est. Time: ${costEstimate.estimatedTimeEN}`}
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 font-bangla">
                      {isBN ? 'সমস্যার বিস্তারিত (চাইলে ভয়েসে বলুন)' : 'Problem Details (or dictate by voice)'}
                    </label>
                    <button
                      type="button"
                      onClick={toggleDetailsVoice}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer font-bangla ${
                        isVoiceDetailsListening
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800 hover:bg-teal-100'
                      }`}
                    >
                      {isVoiceDetailsListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      <span>
                        {isVoiceDetailsListening
                          ? isBN
                            ? 'শুনছি... থামাতে ক্লিক করুন'
                            : 'Listening... Stop'
                          : isBN
                          ? 'ভয়েসে বলুন (বাংলা)'
                          : 'Voice Input'}
                      </span>
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={
                      isBN
                        ? 'কী সমস্যা হচ্ছে এবং কখন কর্মী প্রয়োজন লিখুন বা ভয়েসে বলুন...'
                        : 'Describe the issue and preferred timing...'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none font-bangla"
                  />
                  {detailsVoiceError && (
                    <p className="mt-1 text-xs font-semibold text-rose-700 dark:text-rose-400 font-bangla">
                      {detailsVoiceError}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className={`flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-white text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer font-bangla ${
                isUrgent
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-teal-700 hover:bg-teal-800'
              }`}
            >
              {isUrgent ? <Zap className="w-4 h-4" /> : <Send className="w-4 h-4" />}
              <span>
                {submitting
                  ? isBN
                    ? 'প্রকাশ করা হচ্ছে...'
                    : 'Publishing...'
                  : isUrgent
                  ? isBN
                    ? 'জরুরি কাজের অনুরোধ পাঠান →'
                    : 'Send Urgent Request →'
                  : isBN
                  ? 'ফ্রি কাজের অনুরোধ প্রকাশ করুন →'
                  : 'Publish Free Request →'}
              </span>
            </button>

            <a
              href={`https://wa.me/8801717968098?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-emerald-600/30 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-sm font-semibold transition-colors font-bangla"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{isBN ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
            </a>
          </div>
        </form>
      </div>
    </div>
  );
};

export default QuickJobModal;
