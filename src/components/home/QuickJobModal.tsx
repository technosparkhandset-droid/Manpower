import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, AlertCircle, Send, ArrowRight, MessageSquare, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { BANGLADESH_LOCATIONS, DIVISIONS_LIST } from '../../data/bangladeshData';
import { getActorHeaders, setStoredGuestName } from '../../context/RealtimeContext';
import { groupCategories } from '../../data/categoryCatalog';

interface QuickJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTitle?: string;
  initialCategory?: string;
  initialBudget?: string;
  initialDistrict?: string;
  defaultTitle?: string;
  defaultCategory?: string;
  defaultDistrict?: string;
  onJobCreated?: () => void;
}

const KUSHTIA_AREAS = ['কুষ্টিয়া সদর', 'ভেড়ামারা', 'কুমারখালী', 'খোকসা', 'মিরপুর', 'দৌলতপুর'];

const QuickJobModal: React.FC<QuickJobModalProps> = ({
  isOpen,
  onClose,
  initialTitle = '',
  initialCategory = 'electrician',
  initialBudget = '',
  initialDistrict = 'Kushtia',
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

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle(resolvedTitle);
      setCategory(resolvedCategory || 'electrician');
      setDistrict(resolvedDistrict || 'Kushtia');
      setDivision(resolvedDistrict === 'Kushtia' ? 'Khulna' : division);
      setBudget(initialBudget);
      setError('');
      setSuccessMsg('');
    }
  }, [isOpen, resolvedTitle, resolvedCategory, resolvedDistrict, initialBudget]);

  if (!isOpen) return null;

  const districtsAvailable =
    BANGLADESH_LOCATIONS[division.toLowerCase()]?.districts || [];

  const groupedCats = groupCategories(settings.dynamicCategories);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!title.trim() || !description.trim() || !contactPhone.trim() || !postedByName.trim()) {
      setError(
        isBN
          ? 'অনুগ্রহ করে কাজের শিরোনাম, বিবরণ, আপনার নাম এবং মোবাইল নম্বর লিখুন।'
          : 'Please fill in title, description, your name, and mobile number.'
      );
      return;
    }

    if (!localStorage.getItem('authToken') && postedByName.trim()) {
      setStoredGuestName(postedByName.trim());
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: getActorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          division,
          district,
          serviceArea: serviceArea.trim(),
          budget: budget.trim() || (isBN ? 'আলোচনা সাপেক্ষ' : 'Negotiable'),
          contactPhone: contactPhone.trim(),
          postedByName: postedByName.trim(),
        }),
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.message || 'Failed to post job');
      }
      if (data.guestId && !localStorage.getItem('authToken')) {
        localStorage.setItem('guestId', data.guestId);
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
    `নতুন কাজের অনুরোধ:\nসমস্যা: ${title || category}\nএলাকা: ${serviceArea || district}, ${division}\nবাজেট: ${budget || 'আলোচনা সাপেক্ষ'}\nনাম: ${postedByName}\nবিবরণ: ${description}`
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
            <h2
              id="quick-job-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-white font-bangla"
            >
              {isBN ? 'কাজ পোস্ট করুন (লগইন ছাড়াই)' : 'Post a Job (No Login Required)'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-bangla">
              {isBN
                ? 'অলাভজনক সেবা — লগইন ছাড়াই পোস্ট করুন, দক্ষ কর্মীরাই ইন-অ্যাপ চ্যাটে যোগাযোগ করবেন'
                : 'Non-profit community posting — no login needed'}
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
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                {isBN ? 'কী কাজ বা সমস্যা?' : 'Job Title / Problem'} *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isBN
                    ? 'যেমন: বাসার ইলেকট্রিক ওয়্যারিং / রাজমিস্ত্রি / এসি সার্ভিসিং'
                    : 'e.g. Electrical wiring, masonry, or AC servicing'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                {isBN ? 'কাজের ধরন' : 'Service Category'}
              </label>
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
                {isBN ? 'এলাকা / থানা / ইউনিয়ন (নিজে লিখুন অথবা কুষ্টিয়া এলাকা বেছে নিন)' : 'Area / Thana / Union'}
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
                placeholder={isBN ? 'যেমন: ভেড়ামারা, কুমারখালী, বা মিরপুর ১০' : 'e.g. Bheramara, Kushtia or Mirpur 10'}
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
                {isBN ? 'মোবাইল নম্বর (অ্যাডমিন অনুমোদন ছাড়া গোপন থাকবে)' : 'Mobile Number (Hidden in public)'} *
              </label>
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 tabular-nums"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                {isBN ? 'সমস্যার বিস্তারিত' : 'Problem Details'} *
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  isBN
                    ? 'কী সমস্যা হচ্ছে এবং কখন কর্মী প্রয়োজন লিখুন...'
                    : 'Describe the issue and preferred timing...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer font-bangla"
            >
              <Send className="w-4 h-4" />
              <span>
                {submitting
                  ? isBN
                    ? 'প্রকাশ করা হচ্ছে...'
                    : 'Publishing...'
                  : isBN
                  ? 'কাজ পোস্ট করুন'
                  : 'Publish Job Request'}
              </span>
            </button>

            <a
              href={`https://wa.me/8801717968098?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-emerald-600/30 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-sm font-semibold transition-colors font-bangla"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{isBN ? 'হোয়াটসঅ্যাপে পাঠান' : 'Send via WhatsApp'}</span>
            </a>
          </div>
        </form>
      </div>
    </div>
  );
};

export default QuickJobModal;
