import React, { useEffect, useState } from 'react';
import { Phone, MessageSquare, ShieldCheck, Building2, CheckCircle2, Send, AlertCircle, X, ArrowRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { Link } from 'react-router-dom';
import { groupCategories } from '../../data/categoryCatalog';
import { toBengaliDigits } from '../../utils/bnNormalize';

const ContactBusiness: React.FC = () => {
  const { isBN } = useLanguage();
  const { settings } = useSiteSettings();

  const [b2bModalOpen, setB2bModalOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [tradeCategory, setTradeCategory] = useState('mason');
  const [workerCount, setWorkerCount] = useState('');
  const [district, setDistrict] = useState('Kushtia');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [submitError, setSubmitError] = useState('');

  const groupedCats = groupCategories(settings.dynamicCategories);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ category?: string }>).detail;
      if (detail?.category) {
        setTradeCategory(detail.category);
      }
      setB2bModalOpen(true);
    };
    window.addEventListener('mh-select-b2b-category', handler);
    return () => window.removeEventListener('mh-select-b2b-category', handler);
  }, []);

  useEffect(() => {
    if (!b2bModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setB2bModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [b2bModalOpen]);

  const rawContactPhone = settings.contactPhone || '01733-777473';
  const telDigits = rawContactPhone
    .replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
    .replace(/\D/g, '');
  const normalizedTel = telDigits.startsWith('0') ? telDigits : `0${telDigits}`;
  const telHref = `tel:+88${normalizedTel}`;
  const hotlineDisplay = isBN
    ? toBengaliDigits(
        normalizedTel.length === 11
          ? `+88 ${normalizedTel.slice(0, 5)}-${normalizedTel.slice(5)}`
          : rawContactPhone
      )
    : normalizedTel.length === 11
    ? `+88 ${normalizedTel.slice(0, 5)}-${normalizedTel.slice(5)}`
    : rawContactPhone;

  const waDigits = (settings.whatsappNumber || '8801717968098').replace(/\D/g, '');
  const rawWaDisplay = waDigits.startsWith('880')
    ? `+88 0${waDigits.slice(3, 7)}-${waDigits.slice(7)}`
    : waDigits.startsWith('0')
    ? `+88 ${waDigits.slice(0, 5)}-${waDigits.slice(5)}`
    : settings.whatsappNumber || '01717-968098';
  const waDisplay = isBN ? toBengaliDigits(rawWaDisplay) : rawWaDisplay;

  const handleB2BSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');
    if (!companyName.trim() || !contactName.trim() || !contactPhone.trim() || !workerCount.trim()) {
      setSubmitError(
        isBN
          ? 'অনুগ্রহ করে প্রতিষ্ঠানের নাম, যোগাযোগকারীর নাম, মোবাইল নম্বর এবং প্রয়োজনীয় কর্মীর সংখ্যা লিখুন।'
          : 'Please enter company name, contact name, phone, and required worker count.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/b2b-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: companyName.trim(),
          contactPerson: contactName.trim(),
          phone: contactPhone.trim(),
          workerCategory: tradeCategory,
          workerCount: `${workerCount.trim()} জন`,
          district: district.trim() || 'Kushtia',
          engagementType: 'bulk_manpower_supply',
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Submission failed');
      }
      setSubmitSuccess(
        isBN
          ? 'আপনার ঠিকাদারি ও বাল্ক কর্মী চাহিদার আবেদন সফলভাবে জমা হয়েছে! অ্যাডমিন টিম শীঘ্রই যোগাযোগ করবে।'
          : 'Your bulk manpower & contracting inquiry has been submitted!'
      );
      setCompanyName('');
      setContactName('');
      setContactPhone('');
      setWorkerCount('');
      setNotes('');
    } catch (err: any) {
      setSubmitError(err.message || (isBN ? 'আবেদন জমা দেওয়া যায়নি।' : 'Failed to submit inquiry.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className="py-8 sm:py-10 bg-gray-50 dark:bg-gray-950 transition-colors duration-300 border-b border-gray-100 dark:border-gray-800"
      id="contact-business-section"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Hotline + WhatsApp Compact Cards */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <a
              href={telHref}
              className="flex items-center gap-4 p-5 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800/80 shadow-xs hover:shadow-md hover:border-teal-500/60 transition-all group"
            >
              <div className="p-3.5 rounded-xl bg-zinc-900 group-hover:bg-teal-700 text-white shrink-0 transition-colors">
                <Phone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-bold text-slate-600 dark:text-slate-300 font-bangla">
                  {isBN ? 'সরাসরি হটলাইন (সকাল ৯টা – রাত ৯টা)' : 'Direct Hotline (9 AM – 9 PM)'}
                </span>
                <span className="block text-base sm:text-lg font-black text-slate-950 dark:text-white tracking-wide font-bangla tabular-nums mt-0.5">
                  {hotlineDisplay}
                </span>
              </div>
            </a>

            <a
              href={`https://wa.me/${waDigits}?text=Hello%20Admin%2C%20I%20am%20contacting%20you%20from%20Manpower%20Hub.`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 p-5 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800/80 shadow-xs hover:shadow-md hover:border-emerald-500/60 transition-all group"
            >
              <div className="p-3.5 rounded-xl bg-zinc-900 group-hover:bg-emerald-600 text-white shrink-0 transition-colors">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-bold text-slate-600 dark:text-slate-300 font-bangla">
                  {isBN ? 'হোয়াটসঅ্যাপ সাপোর্ট ডেস্ক' : 'WhatsApp Support Desk'}
                </span>
                <span className="block text-base sm:text-lg font-black text-slate-950 dark:text-white tracking-wide font-bangla tabular-nums mt-0.5">
                  {waDisplay}
                </span>
              </div>
            </a>
          </div>

          {/* Compact B2B Banner Triggering Pop-up Modal */}
          <div className="lg:col-span-5 bg-slate-900 dark:bg-gray-850 rounded-2xl border border-slate-800 p-5 text-white flex flex-col justify-between gap-3 shadow-sm">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-teal-300 font-bangla mb-1">
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span>{isBN ? 'কর্পোরেট ও ঠিকাদারি ডেস্ক' : 'Corporate & Contracting Desk'}</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white font-bangla leading-snug">
                {isBN
                  ? 'ফ্যাক্টরি বা কনস্ট্রাকশনে একসাথে বেশি কর্মী প্রয়োজন?'
                  : 'Need Bulk Skilled Workers for a Project?'}
              </h3>
              <p className="text-xs text-slate-300 font-bangla mt-1">
                {isBN
                  ? '২৪ ঘণ্টার মধ্যে যাচাইকৃত মিস্ত্রি ও লেবার টিমের কোটেশন পান।'
                  : 'Get a vetted team quotation within 24 hours.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSubmitError('');
                  setSubmitSuccess('');
                  setB2bModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-bold cursor-pointer font-bangla transition-colors"
              >
                <span>
                  {isBN ? 'বাল্ক কর্মী ও ঠিকাদারি চাহিদা জানান' : 'Request Bulk Team Quote'}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
              <Link
                to="/register?mode=b2b"
                className="text-xs font-semibold text-teal-300 hover:underline font-bangla"
              >
                {isBN ? 'টিম এস্টিমেটর →' : 'Team Estimator →'}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* B2B Bulk Contracting Pop-up Modal */}
      {b2bModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="b2b-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setB2bModalOpen(false);
          }}
        >
          <div className="w-full max-w-2xl bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto">
            <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase text-teal-700 dark:text-teal-400 font-bangla mb-1">
                  <Building2 className="w-4 h-4" />
                  <span>{isBN ? 'ঠিকাদারি ও বাল্ক কর্মী চাহিদা' : 'B2B Contracting & Bulk Supply'}</span>
                </div>
                <h3
                  id="b2b-modal-title"
                  className="text-lg sm:text-xl font-black text-slate-950 dark:text-white font-bangla"
                >
                  {isBN
                    ? 'ঠিকাদারি ও বাল্ক কর্মী সাপ্লাই অনুরোধ ফর্ম'
                    : 'Request Bulk Skilled Workers / Contracting Team'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setB2bModalOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label={isBN ? 'বন্ধ করুন' : 'Close'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleB2BSubmit} className="p-6 space-y-4">
              {submitError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-bangla">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              {submitSuccess && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 font-bold font-bangla">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submitSuccess}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
                    {isBN ? 'প্রতিষ্ঠান / ঠিকাদারি প্রতিষ্ঠানের নাম *' : 'Company / Contractor Name *'}
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder={isBN ? 'যেমন: পদ্মা কনস্ট্রাকশন লিমিটেড' : 'e.g. Padma Builders Ltd'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
                    {isBN ? 'যোগাযোগকারীর নাম *' : 'Contact Person Name *'}
                  </label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder={isBN ? 'পূর্ণ নাম' : 'Full name'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
                    {isBN ? 'মোবাইল নম্বর *' : 'Phone Number *'}
                  </label>
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
                    {isBN ? 'প্রয়োজনীয় কর্মীর সংখ্যা *' : 'Required Worker Count *'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={workerCount}
                    onChange={(e) => setWorkerCount(e.target.value)}
                    placeholder={isBN ? 'যেমন: ১৫ বা ৫০' : 'e.g. 15 or 50'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
                    {isBN ? 'দক্ষতার ধরন / ক্যাটাগরি' : 'Trade / Skill Category'}
                  </label>
                  <select
                    value={tradeCategory}
                    onChange={(e) => setTradeCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
                  >
                    {groupedCats.map(({ group, items }) => (
                      <optgroup key={group.key} label={isBN ? group.titleBN : group.titleEN}>
                        {items.map((c) => (
                          <option key={c.key} value={c.key}>
                            {isBN ? c.labelBN : c.labelEN}
                            {(isBN ? c.subCategoriesBN : c.subCategoriesEN).length > 0
                              ? ` (${(isBN ? c.subCategoriesBN : c.subCategoriesEN).slice(0, 2).join(', ')})`
                              : ''}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
                    {isBN ? 'প্রজেক্টের জেলা / এলাকা' : 'Project District / Area'}
                  </label>
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder={isBN ? 'যেমন: কুষ্টিয়া / ভেড়ামারা / ঢাকা' : 'e.g. Kushtia / Dhaka'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
                    {isBN ? 'প্রজেক্টের বিবরণ ও সময়কাল' : 'Project Details & Timeline'}
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={isBN ? 'কোন কাজের জন্য কতদিন কর্মী লাগবে তা সংক্ষেপে লিখুন...' : 'Briefly describe project scope and duration...'}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-black text-xs sm:text-sm tracking-wide transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 font-bangla"
              >
                <Send className="w-4 h-4" />
                <span>
                  {submitting
                    ? isBN
                      ? 'জমা হচ্ছে...'
                      : 'Submitting...'
                    : isBN
                    ? 'বাল্ক কর্মীর প্রস্তাব পান (২৪ ঘণ্টায়)'
                    : 'Get Bulk Worker Proposal (24h)'}
                </span>
              </button>

              <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="font-bangla">
                  {isBN ? 'যাচাইকৃত ঠিকাদারি ও কমিশন-ভিত্তিক ম্যানপাওয়ার নেটওয়ার্ক' : 'Verified Commission-Based Contracting Network'}
                </span>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};

export default ContactBusiness;
