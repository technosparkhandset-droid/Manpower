import React, { useState } from 'react';
import { Phone, MessageSquare, ShieldCheck, Building2, CheckCircle2, Send, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { Link } from 'react-router-dom';
import { groupCategories } from '../../data/categoryCatalog';

const ContactBusiness: React.FC = () => {
  const { isBN } = useLanguage();
  const { settings } = useSiteSettings();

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

  const telDigits = (settings.contactPhone || '01733777473')
    .replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
    .replace(/\D/g, '');
  const telHref = `tel:+88${telDigits.startsWith('0') ? telDigits : '0' + telDigits}`;
  const waDigits = (settings.whatsappNumber || '8801717968098').replace(/\D/g, '');
  const waDisplay = waDigits.startsWith('880')
    ? `০${waDigits.slice(3, 7)}-${waDigits.slice(7)}`
    : settings.whatsappNumber;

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
      className="py-12 bg-gray-50 dark:bg-gray-950 transition-colors duration-300 border-b border-gray-100 dark:border-gray-800"
      id="contact-business-section"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Quick Support + Core Trust Pillars */}
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-bold text-teal-800 dark:text-teal-400 font-bangla">
              {isBN ? 'সহায়তা ও ঠিকাদারি ডেস্ক' : 'Support & Contracting Desk'}
            </p>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-950 dark:text-white tracking-tight leading-tight font-bangla">
              {isBN ? 'আমাদের সাথে যোগাযোগ ও পার্টনারশিপ' : 'Contact & B2B Contracting'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-semibold leading-relaxed font-bangla">
              {isBN
                ? 'গ্রাহকদের জন্য ০% প্ল্যাটফর্ম ফি ও কাজ শেষে নিরাপদ পেমেন্ট, এবং কর্পোরেট প্রতিষ্ঠানের জন্য বাল্ক কর্মী ও ঠিকাদারি সরবরাহ সেবা।'
                : '0% customer platform fee with safe payment after work, plus bulk skilled manpower contracting for enterprises.'}
            </p>

            {/* Support cards */}
            <div className="space-y-3">
              <a
                href={telHref}
                className="flex items-center gap-4 p-4 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800/80 shadow-xs hover:shadow-md transition-all group"
              >
                <div className="p-3 rounded-xl bg-zinc-900 group-hover:bg-teal-700 text-white shrink-0 transition-colors">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 font-bangla">
                    {isBN ? 'সরাসরি হটলাইন (সকাল ৯টা - রাত ৯টা)' : 'Direct Hotline (9 AM - 9 PM)'}
                  </span>
                  <span className="block text-base sm:text-lg font-black text-slate-950 dark:text-white font-mono tracking-wider">
                    {settings.contactPhone}
                  </span>
                </div>
              </a>

              <a
                href={`https://wa.me/${waDigits}?text=Hello%20Admin%2C%20I%20am%20contacting%20you%20from%20Manpower%20Hub.`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800/80 shadow-xs hover:shadow-md transition-all group"
              >
                <div className="p-3 rounded-xl bg-zinc-900 group-hover:bg-emerald-600 text-white shrink-0 transition-colors">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 font-bangla">
                    {isBN ? 'হোয়াটসঅ্যাপ সাপোর্ট ডেস্ক' : 'WhatsApp Support Desk'}
                  </span>
                  <span className="block text-base sm:text-lg font-black text-slate-950 dark:text-white font-mono tracking-wider">
                    {waDisplay}
                  </span>
                </div>
              </a>
            </div>

            {/* Compact Mission & Safety Guarantees */}
            <div className="p-4 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-gray-800 space-y-2 text-xs text-slate-800 dark:text-slate-200 font-bangla">
              <div className="flex items-center gap-2 font-bold text-slate-950 dark:text-white">
                <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                <span>{isBN ? 'নিরাপত্তা ও সেবার নিশ্চয়তা' : 'Trust & Payment Guarantee'}</span>
              </div>
              <p className="leading-relaxed">
                ✓ {isBN ? 'NID যাচাইকৃত কর্মী ও প্রোফাইল ব্যাজ' : 'NID-verified worker profiles'}
              </p>
              <p className="leading-relaxed">
                ✓ {isBN ? 'গ্রাহকের জন্য ০% প্ল্যাটফর্ম ফি · কাজ শেষে নিরাপদ পেমেন্ট' : '0% customer fee · Pay safely after completion'}
              </p>
              <p className="leading-relaxed">
                ✓ {isBN ? 'ফ্যাক্টরি ও প্রজেক্টের জন্য চাহিদামাফিক বাল্ক ঠিকাদারি টিম' : 'Custom bulk contracting teams for factories & builders'}
              </p>
            </div>
          </div>

          {/* Right Column: Interactive Bulk Manpower & Contracting Form */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleB2BSubmit}
              className="bg-white dark:bg-gray-850 p-6 sm:p-8 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-lg space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 dark:border-gray-800 pb-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase text-teal-700 dark:text-teal-400 font-bangla mb-1">
                    <Building2 className="w-4 h-4" />
                    <span>{isBN ? 'ঠিকাদারি ও বাল্ক কর্মী চাহিদা' : 'B2B Contracting & Bulk Supply'}</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-950 dark:text-white font-bangla">
                    {isBN
                      ? 'ঠিকাদারি ও বাল্ক কর্মী সাপ্লাই অনুরোধ ফর্ম'
                      : 'Request Bulk Skilled Workers / Contracting Team'}
                  </h3>
                </div>
                <Link
                  to="/register?mode=b2b"
                  className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline font-bangla whitespace-nowrap"
                >
                  {isBN ? 'টিম সাইজ হিসাব করতে চান? এস্টিমেটর দেখুন →' : 'Need team estimate? Open Estimator →'}
                </Link>
              </div>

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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
                    {isBN ? 'প্রয়োজনীয় কর্মীর সংখ্যা (কাস্টম টাইপ করুন) *' : 'Required Worker Count (Custom) *'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={workerCount}
                    onChange={(e) => setWorkerCount(e.target.value)}
                    placeholder={isBN ? 'কতজন কর্মী প্রয়োজন লিখুন (যেমন: ১৫ বা ৫০)' : 'Enter exact worker count (e.g. 15 or 80)'}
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
      </div>
    </section>
  );
};

export default ContactBusiness;
