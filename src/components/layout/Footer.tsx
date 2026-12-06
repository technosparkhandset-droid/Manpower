import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { MapPin, Phone, Mail, MessageSquare, Smartphone, X, ArrowRight } from 'lucide-react';
import DistrictMapModal from '../home/DistrictMapModal';
import GuestTrackerModal from '../common/GuestTrackerModal';
import PWAInstallButton from '../common/PWAInstallButton';
import { toBengaliDigits } from '../../utils/bnNormalize';

const Footer: React.FC = () => {
  const { t, isBN } = useLanguage();
  const { settings } = useSiteSettings();
  const [policyModal, setPolicyModal] = useState<{ title: string; body: string } | null>(null);
  const [showDistrictMap, setShowDistrictMap] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);

  const waDigits = (settings.whatsappNumber || '8801717968098').replace(/\D/g, '');
  const rawWaDisplay = waDigits.startsWith('880') ? `+88 0${waDigits.slice(3)}` : settings.whatsappNumber;
  const waDisplay = isBN ? toBengaliDigits(rawWaDisplay) : rawWaDisplay;

  const fallbackAreas = [
    { id: 'a1', nameBN: 'কুষ্টিয়া সদর', nameEN: 'Kushtia Sadar', query: 'Kushtia' },
    { id: 'a2', nameBN: 'ভেড়ামারা', nameEN: 'Bheramara', query: 'Bheramara' },
    { id: 'a3', nameBN: 'কুমারখালী', nameEN: 'Kumarkhali', query: 'Kumarkhali' },
    { id: 'a4', nameBN: 'খোকসা', nameEN: 'Khoksa', query: 'Khoksa' },
    { id: 'a5', nameBN: 'মিরপুর (কুষ্টিয়া)', nameEN: 'Mirpur (Kushtia)', query: 'Mirpur' },
    { id: 'a6', nameBN: 'দৌলতপুর', nameEN: 'Daulatpur', query: 'Daulatpur' },
    { id: 'a7', nameBN: 'ঢাকা (উত্তরা/মিরপুর)', nameEN: 'Dhaka (Uttara/Mirpur)', query: 'Dhaka' },
    { id: 'a8', nameBN: 'যশোর ও খুলনা', nameEN: 'Jashore & Khulna', query: 'Khulna' },
    { id: 'a9', nameBN: 'রাজশাহী ও পাবনা', nameEN: 'Rajshahi & Pabna', query: 'Rajshahi' },
    { id: 'a10', nameBN: 'চট্টগ্রাম ও সিলেট', nameEN: 'Chattogram & Sylhet', query: 'Chattogram' },
  ];

  const popularAreas =
    Array.isArray(settings.popularAreas) && settings.popularAreas.length > 0
      ? settings.popularAreas
      : fallbackAreas;

  const policyDocs: Record<string, { titleBN: string; titleEN: string; bodyBN: string; bodyEN: string }> = {
    privacy: {
      titleBN: 'গোপনীয়তা নীতি',
      titleEN: 'Privacy Policy',
      bodyBN:
        'ম্যানপাওয়ার হাব আপনার ব্যক্তিগত ফোন নম্বর, ঠিকানা ও এনআইডি তথ্য সুরক্ষিত রাখে। জনসাধারণের ডিরেক্টরিতে শুধুমাত্র যাচাইকৃত কাজের এলাকা ও দক্ষতা প্রদর্শিত হয়। প্রথমে ইন-অ্যাপ চ্যাটে কথা বলুন — উভয় পক্ষ সম্মত হলে বা অ্যাডমিন-অনুমোদিত কল রিকোয়েস্টের মাধ্যমে কল নম্বর শেয়ার পাবেন (স্প্যাম সুরক্ষার জন্য)।',
      bodyEN:
        'Manpower Hub safeguards your personal phone number, full address, and verification documents. Direct phone sharing in chat is restricted to prevent spam — talk via in-app chat first and unlock call numbers once mutually agreed or admin-approved.',
    },
    terms: {
      titleBN: 'ব্যবহারের শর্তাবলি',
      titleEN: 'Terms of Use',
      bodyBN:
        'এই প্ল্যাটফর্ম স্বাধীন কর্মী, বিশেষজ্ঞ, ঠিকাদার ও গ্রাহকদের মধ্যে নিরাপদ ডিজিটাল সংযোগ তৈরি করে। সাধারণ নাগরিকদের জন্য এটি সম্পূর্ণ ফ্রি, এবং কর্পোরেট ঠিকাদারি (চাহিদামতো বাল্ক ম্যানপাওয়ার সাপ্লাই) প্রকল্পের ক্ষেত্রে আলাদা চুক্তি ও কমিশন শর্ত প্রযোজ্য হয়।',
      bodyEN:
        'This platform safely connects independent workers, specialists, contractors, and clients. It is free for everyday citizens, with structured service agreements for enterprise B2B Bulk Manpower contracting supply.',
    },
    refund: {
      titleBN: 'সেবা ও ফি নীতিমালা',
      titleEN: 'Service & Fee Policy',
      bodyBN:
        'সাধারণ গ্রাহক ও একক কর্মীদের জন্য প্ল্যাটফর্মে কোনো চার্জ নেই — কাজের পারিশ্রমিক সরাসরি কর্মীকে প্রদান করা হয়। নিরাপদ পেমেন্ট বুকিং বা কর্পোরেট ঠিকাদারি সংক্রান্ত সহায়তার জন্য support@manpowerhub.com এ যোগাযোগ করুন।',
      bodyEN:
        'Individual citizens and workers pay zero platform fee — wages go directly to the worker. For protected booking or B2B contracting support, contact support@manpowerhub.com.',
    },
    cookies: {
      titleBN: 'কুকি নীতি',
      titleEN: 'Cookie Policy',
      bodyBN:
        'আপনার ভাষা (বাংলা/English), থিম (Light/Dark) এবং লগইন সেশন সংরক্ষণের জন্য প্রয়োজনীয় কুকি ও লোকাল স্টোরেজ ব্যবহার করা হয়।',
      bodyEN:
        'Essential storage and cookies are used solely to remember your language preference, color theme, and authenticated session.',
    },
    deleteAccount: {
      titleBN: 'অ্যাকাউন্ট মুছে ফেলা',
      titleEN: 'Account Deletion',
      bodyBN:
        'আপনি চাইলে আপনার প্রোফাইল ড্যাশবোর্ড থেকে অথবা +88 01717968098 হোয়াটসঅ্যাপ ও support@manpowerhub.com এ অনুরোধ পাঠিয়ে আপনার অ্যাকাউন্ট ও সমস্ত তথ্য স্থায়ীভাবে মুছে ফেলতে পারেন।',
      bodyEN:
        'You can request permanent deletion of your account and profile records anytime by contacting support@manpowerhub.com or WhatsApp +88 01717968098.',
    },
  };

  const openPolicy = (key: string) => {
    const doc = policyDocs[key];
    if (!doc) return;
    setPolicyModal({
      title: isBN ? doc.titleBN : doc.titleEN,
      body: isBN ? doc.bodyBN : doc.bodyEN,
    });
  };

  return (
    <>
      <footer
        className="bg-slate-900 border-t border-slate-800 text-slate-300 transition-colors duration-300"
        id="main-footer"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
            {/* Column 1: Brand & Contact */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-teal-700 rounded-xl flex items-center justify-center">
                  <span className="text-white font-bold text-xs">MH</span>
                </div>
                <span className="text-white font-bold text-base tracking-tight font-bangla">
                  {isBN ? settings.brandNameBN : settings.brandNameEN}
                </span>
              </div>

              <p className="text-sm font-semibold text-white font-bangla">
                {isBN
                  ? 'খুঁজুন। কথা বলুন। দক্ষ কর্মী ও ঠিকাদারি টিম পান।'
                  : 'Find. Connect. Hire Verified Workers & Contracting Teams.'}
              </p>

              <p className="text-xs text-slate-300 leading-relaxed font-bangla">
                {isBN ? settings.footerTaglineBN : settings.footerTaglineEN}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href={`mailto:${settings.supportEmail || 'support@manpowerhub.com'}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-100 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-teal-400" />
                  <span>{settings.supportEmail || 'support@manpowerhub.com'}</span>
                </a>
                <a
                  href={`https://wa.me/${waDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-800/60 hover:bg-emerald-900/60 text-xs text-emerald-200 transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>

              <ul className="space-y-2 text-xs text-slate-300 pt-2">
                <li className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                  <span className="font-bangla">{isBN ? settings.hqAddressBN : settings.hqAddressEN}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-teal-400 shrink-0" />
                  <span className="tabular-nums">{waDisplay}</span>
                </li>
              </ul>
            </div>

            {/* Column 2: Popular Areas */}
            <div className="lg:col-span-3 space-y-3">
              <h3 className="text-white text-sm font-bold font-bangla">
                {isBN ? 'কুষ্টিয়া ও জনপ্রিয় এলাকা' : 'Kushtia & Popular Areas'}
              </h3>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs font-bangla">
                {popularAreas.map((area) => {
                  const areaQuery =
                    'query' in area && area.query
                      ? area.query
                      : ('thana' in area && area.thana) || ('district' in area && area.district) || area.nameEN;
                  return (
                    <Link
                      key={area.id || area.nameEN}
                      to={`/workers?search=${encodeURIComponent(areaQuery)}`}
                      className="text-slate-400 hover:text-white transition-colors truncate"
                    >
                      {isBN ? area.nameBN : area.nameEN}
                    </Link>
                  );
                })}
              </div>
              <div className="pt-2 space-y-1.5 text-xs font-semibold font-bangla">
                <button
                  type="button"
                  onClick={() => setShowDistrictMap(true)}
                  className="flex items-center gap-1 text-teal-400 hover:text-teal-300 cursor-pointer"
                >
                  <span>{isBN ? 'সব এলাকা দেখুন (৬৪ জেলা)' : 'View All Areas (64 Districts)'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <Link
                  to="/workers"
                  className="flex items-center gap-1 text-teal-400 hover:text-teal-300"
                >
                  <span>{isBN ? 'সব কর্মীর তালিকা' : 'Full Worker Directory'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Column 3: Quick Links */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="text-white text-sm font-bold font-bangla">
                {isBN ? 'দ্রুত লিঙ্ক' : 'Quick Links'}
              </h3>
              <ul className="space-y-2 text-xs text-slate-400 font-bangla">
                <li>
                  <Link to="/workers" className="hover:text-white transition-colors">
                    {isBN ? 'কর্মী তালিকা' : 'Worker Directory'}
                  </Link>
                </li>
                <li>
                  <Link to="/jobs" className="hover:text-white transition-colors">
                    {isBN ? 'লাইভ জব বোর্ড' : 'Live Job Board'}
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-white transition-colors">
                    {isBN ? 'মার্চেন্ট ও ঠিকাদারি হাব' : 'Merchant & Contracting Hub'}
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setShowDistrictMap(true)}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {isBN ? 'কভারেজ মানচিত্র' : 'Coverage Map'}
                  </button>
                </li>
                <li>
                  <a href="#how-it-works-section" className="hover:text-white transition-colors">
                    {isBN ? 'কীভাবে কাজ করে' : 'How It Works'}
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setTrackerOpen(true)}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {isBN ? 'আমার জব / বুকিং ট্র্যাক' : 'Track My Job / Order'}
                  </button>
                </li>
                <li>
                  <Link to="/register?mode=b2b" className="hover:text-white transition-colors">
                    {isBN ? 'ঠিকাদারি ও বাল্ক কর্মী' : 'B2B Contracting Team'}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 4: Support & Legal */}
            <div className="lg:col-span-3 space-y-3">
              <h3 className="text-white text-sm font-bold font-bangla">
                {isBN ? 'সহায়তা ও নীতিমালা' : 'Support & Legal'}
              </h3>
              <ul className="space-y-2 text-xs text-slate-400 font-bangla">
                <li>
                  <a
                    href={`https://wa.me/${waDigits}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    {isBN ? 'সাপোর্ট (২৪/৭ হোয়াটসঅ্যাপ)' : '24/7 WhatsApp Support'}
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openPolicy('privacy')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {isBN ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openPolicy('terms')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {isBN ? 'ব্যবহারের শর্তাবলি' : 'Terms of Use'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openPolicy('refund')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {isBN ? 'সেবা ও ফি নীতিমালা' : 'Service & Fee Policy'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openPolicy('cookies')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {isBN ? 'কুকি নীতি' : 'Cookie Policy'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openPolicy('deleteAccount')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {isBN ? 'অ্যাকাউন্ট মুছে ফেলা' : 'Delete Account'}
                  </button>
                </li>
              </ul>

              <div className="pt-2 space-y-2">
                <PWAInstallButton compact />
                <p className="flex items-center gap-2 text-xs font-medium text-slate-200 font-bangla pt-1">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{isBN ? '০% গ্রাহক ফি · কাজ শেষে নিরাপদ পেমেন্ট' : '0% Customer Fee · Safe Payment After Work'}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Disclaimer + Payment Methods + Copyright */}
          <div className="border-t border-slate-800 mt-10 pt-6 space-y-4 text-xs text-slate-300 font-bangla">
            <p className="leading-relaxed max-w-4xl">
              {isBN ? settings.footerDisclaimerBN : settings.footerDisclaimerEN}
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800/80 text-xs text-slate-300">
              <span>
                {isBN
                  ? 'অনলাইন পেমেন্ট ও বুকিং মাধ্যম: bKash · Nagad · Rocket · Bank Transfer · Direct Cash'
                  : 'Supported Channels: bKash · Nagad · Rocket · Bank Transfer · Direct Cash'}
              </span>
              <span>{t('footer.copyright')}</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Policy Modal */}
      {policyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-fade-in">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white font-bangla">
                {policyModal.title}
              </h3>
              <button
                type="button"
                onClick={() => setPolicyModal(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 text-sm text-slate-600 dark:text-slate-300 font-bangla leading-relaxed">
              {policyModal.body}
            </div>
          </div>
        </div>
      )}

      <DistrictMapModal
        isOpen={showDistrictMap}
        onClose={() => setShowDistrictMap(false)}
      />
      <GuestTrackerModal
        isOpen={trackerOpen}
        onClose={() => setTrackerOpen(false)}
      />
    </>
  );
};

export default Footer;
