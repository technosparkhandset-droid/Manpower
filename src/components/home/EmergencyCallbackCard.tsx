import React, { useState } from 'react';
import { PhoneCall, CheckCircle2, AlertCircle, Zap, MapPin, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface EmergencyCallbackCardProps {
  highlighted?: boolean;
  phoneInputRef?: React.RefObject<HTMLInputElement | null>;
}

const AREA_SUGGESTIONS = [
  { bn: 'কুষ্টিয়া সদর', en: 'Kushtia Sadar' },
  { bn: 'ভেড়ামারা', en: 'Bheramara' },
  { bn: 'ঢাকা (মিরপুর/উত্তরা)', en: 'Dhaka (Mirpur/Uttara)' },
  { bn: 'খুলনা সদর', en: 'Khulna Sadar' },
];

const TRADE_QUICK_OPTIONS = [
  { key: '', bn: 'যেকোনো জরুরি কর্মী', en: 'Any Urgent Worker' },
  { key: 'ac_technician', bn: 'এসি / ফ্রিজ টেকনিশিয়ান', en: 'AC / Fridge Tech' },
  { key: 'electrician', bn: 'ইলেকট্রিশিয়ান', en: 'Electrician' },
  { key: 'plumber', bn: 'প্লাম্বার (কলের মিস্ত্রি)', en: 'Plumber' },
  { key: 'mason', bn: 'রাজমিস্ত্রি ও নির্মাণ', en: 'Mason / Construction' },
  { key: 'technical_repair', bn: 'ফ্যান / মোটর / আইপিএস', en: 'Fan / Motor / IPS' },
];

const EmergencyCallbackCard: React.FC<EmergencyCallbackCardProps> = ({
  highlighted = false,
  phoneInputRef,
}) => {
  const { isBN } = useLanguage();
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [category, setCategory] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanDigits = phone
      .replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
      .replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      setError(
        isBN
          ? 'অনুগ্রহ করে ১১ ডিজিটের সচল মোবাইল নম্বর লিখুন।'
          : 'Please enter a valid 11-digit mobile number.'
      );
      return;
    }
    if (area.trim().length < 2) {
      setError(
        isBN
          ? 'অনুগ্রহ করে আপনার এলাকার নাম লিখুন বা বেছে নিন।'
          : 'Please enter or select your area.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/public/callback-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: cleanDigits,
          area: area.trim(),
          category: category || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data?.message || 'Submission failed');
      }
      setSuccessMsg(
        isBN
          ? '৫ মিনিটের মধ্যে ম্যানপাওয়ার হাব টিম কল করে সেরা কর্মী ঠিক করে দেবে!'
          : 'Success! Our team will call you within 5 minutes with the best local worker!'
      );
      setPhone('');
      setArea('');
      setCategory('');
    } catch (err: any) {
      setError(
        err?.message ||
          (isBN ? 'কলব্যাক অনুরোধ পাঠানো যায়নি। আবার চেষ্টা করুন।' : 'Could not send callback request.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="emergency-callback-card"
      className={`bg-white dark:bg-gray-850 rounded-2xl border p-4 sm:p-5 shadow-sm transition-all flex-1 flex flex-col justify-between ${
        highlighted
          ? 'border-rose-500 ring-2 ring-rose-500/35'
          : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 fill-current" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-slate-950 dark:text-white font-bangla truncate">
                {isBN ? '৩০ সেকেন্ডে ইমার্জেন্সি কলব্যাক' : '30-Sec Emergency Callback'}
              </h2>
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 font-bangla truncate">
                {isBN
                  ? 'খুঁজতে ঝামেলা? নম্বর দিন — আমরাই সেরা কর্মী পাঠাব'
                  : 'No searching needed — leave number & we match a pro'}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 font-bangla whitespace-nowrap shrink-0">
            {isBN ? '৫ মি. কলব্যাক' : '5m Call'}
          </span>
        </div>

        {successMsg ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 space-y-2.5 my-2">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm font-bold text-emerald-900 dark:text-emerald-200 font-bangla leading-relaxed">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMsg('')}
              className="text-xs font-bold text-teal-800 dark:text-teal-300 hover:underline cursor-pointer font-bangla"
            >
              {isBN ? 'আরেকটি কলব্যাক রিকোয়েস্ট দিন →' : 'Request another callback →'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-2.5">
            {error && (
              <div className="flex items-start gap-1.5 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 font-bangla">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                {isBN ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
              </label>
              <input
                ref={phoneInputRef}
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-semibold text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 tabular-nums"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 font-bangla">
                  {isBN ? 'আপনার এলাকা *' : 'Your Area *'}
                </label>
                <div className="flex flex-wrap gap-1">
                  {AREA_SUGGESTIONS.slice(0, 2).map((item) => (
                    <button
                      key={item.en}
                      type="button"
                      onClick={() => setArea(isBN ? item.bn : item.en)}
                      className="text-[10px] font-bold text-teal-800 dark:text-teal-400 hover:underline cursor-pointer font-bangla"
                    >
                      {isBN ? item.bn : item.en}
                    </button>
                  ))}
                </div>
              </div>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder={isBN ? 'যেমন: কুষ্টিয়া সদর / ভেড়ামারা / মিরপুর' : 'e.g. Kushtia Sadar / Mirpur'}
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
                />
              </div>
            </div>

            <div>
              <select
                aria-label={isBN ? 'কাজের ধরন (ঐচ্ছিক)' : 'Service type (optional)'}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
              >
                {TRADE_QUICK_OPTIONS.map((opt) => (
                  <option key={opt.key || 'any'} value={opt.key}>
                    {isBN ? opt.bn : opt.en}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 font-bangla shadow-xs"
            >
              <PhoneCall className="w-4 h-4 shrink-0" />
              <span>
                {submitting
                  ? isBN
                    ? 'পাঠানো হচ্ছে...'
                    : 'Requesting...'
                  : isBN
                  ? '৩০ সেকেন্ডে কলব্যাক পান →'
                  : 'Get 30-Sec Callback →'}
              </span>
            </button>
          </form>
        )}
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300 font-bangla">
        <span className="inline-flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
          <span>{isBN ? '০% গ্রাহক ফি · NID যাচাইকৃত কর্মী' : '0% Fee · NID Verified'}</span>
        </span>
        <span className="text-emerald-700 dark:text-emerald-400 font-bold">
          {isBN ? 'নম্বর সুরক্ষিত' : 'Private'}
        </span>
      </div>
    </div>
  );
};

export default EmergencyCallbackCard;
