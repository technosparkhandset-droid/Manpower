import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import HeroSection from '../components/home/HeroSection';
import FeaturedArtisans from '../components/home/FeaturedArtisans';
import ServiceCostCalculator from '../components/home/ServiceCostCalculator';
import HowItWorks from '../components/home/HowItWorks';
import CustomerTestimonials from '../components/home/CustomerTestimonials';
import WorkerAndB2BHub from '../components/home/WorkerAndB2BHub';
import PlatformActivityStats from '../components/home/PlatformActivityStats';
import ContactBusiness from '../components/home/ContactBusiness';
import QuickJobModal from '../components/home/QuickJobModal';
import DistrictMapModal from '../components/home/DistrictMapModal';
import GuestTrackerModal from '../components/common/GuestTrackerModal';
import {
  MessageSquare,
  Search,
  PlusCircle,
  Bookmark,
  CalendarPlus,
  History,
  MapPin,
} from 'lucide-react';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { useLanguage } from '../context/LanguageContext';
import { useSavedWorkers } from '../utils/savedWorkers';

const downloadMaintenanceIcs = (isBN: boolean) => {
  const now = new Date();
  const future = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const dtStamp = `${future.getUTCFullYear()}${pad(future.getUTCMonth() + 1)}${pad(
    future.getUTCDate()
  )}T090000Z`;
  const summary = isBN
    ? 'ম্যানপাওয়ার হাব — এসি ও বাসাবাড়ি সার্ভিসিং রিমাইন্ডার'
    : 'Manpower Hub — Periodic Home Maintenance Reminder';
  const desc = isBN
    ? 'আপনার সংরক্ষিত যাচাইকৃত কর্মীর সাথে সরাসরি যোগাযোগ করতে ম্যানপাওয়ার হাব ভিজিট করুন।'
    : 'Visit Manpower Hub to reconnect with your saved verified workers at 0% fee.';
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ManpowerHub//ServiceReminder//EN',
    'BEGIN:VEVENT',
    `UID:mh-reminder-${Date.now()}@manpowerhub.com`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStamp}`,
    `DTEND:${dtStamp}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${desc}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'manpower-hub-service-reminder.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const HomePage: React.FC = () => {
  const { settings } = useSiteSettings();
  const { isBN } = useLanguage();
  const location = useLocation();
  const vis = settings.sectionsVisibility;
  const { savedWorkers, savedCount } = useSavedWorkers();

  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [jobModalDefaults, setJobModalDefaults] = useState<{
    title?: string;
    category?: string;
    budget?: string;
    urgent?: boolean;
  }>({});
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [lastTrackQuery] = useState(() => {
    try {
      return localStorage.getItem('mh_last_track_query') || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.slice(1);
      const timer = window.setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [location.hash]);

  const handleOpenPostJob = (opts?: {
    title?: string;
    category?: string;
    budget?: string;
    urgent?: boolean;
  }) => {
    setJobModalDefaults(opts || {});
    setJobModalOpen(true);
  };

  const whatsappNum = (settings.whatsappNumber || '8801717968098').replace(/\D/g, '');
  const showRetentionStrip = savedCount > 0 || Boolean(lastTrackQuery);
  const firstSaved = savedWorkers[0];

  return (
    <div className="flex flex-col min-h-screen relative pb-14 md:pb-0">
      {/* 1. Focused 5-Second Hero + Auto-Location + Quick Rate Guide */}
      {vis.hero !== false && <HeroSection onOpenPostJob={handleOpenPostJob} />}

      {/* 1b. Conditional Returning Visitor Retention Strip (Zero clutter for first-time visitors) */}
      {showRetentionStrip && (
        <div className="bg-teal-950/5 dark:bg-teal-950/30 border-b border-teal-200/80 dark:border-teal-900/50 py-3 px-4">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs font-bangla">
            <div className="flex flex-wrap items-center gap-2 text-slate-900 dark:text-slate-100">
              <History className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
              <span className="font-bold">
                {isBN ? 'আপনার দ্রুত ফিরে আসার শর্টকাট:' : 'Quick Return Shortcuts:'}
              </span>
              {firstSaved && (
                <Link
                  to={`/workers/${firstSaved.slug}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-700 hover:border-teal-600 font-bold text-teal-800 dark:text-teal-300"
                >
                  <Bookmark className="w-3.5 h-3.5 fill-current" />
                  <span>{firstSaved.fullName}</span>
                </Link>
              )}
              {savedCount > 1 && (
                <Link
                  to="/workers?saved=1"
                  className="font-bold text-teal-800 dark:text-teal-400 hover:underline"
                >
                  {isBN ? `সব সংরক্ষিত (${savedCount}) →` : `All Saved (${savedCount}) →`}
                </Link>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {lastTrackQuery && (
                <button
                  type="button"
                  onClick={() => setTrackerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-700 hover:border-teal-600 font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <span>{isBN ? 'সর্বশেষ কাজ ট্র্যাক করুন' : 'Track Last Job'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => downloadMaintenanceIcs(isBN)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-700 hover:border-teal-600 font-bold text-teal-800 dark:text-teal-300 cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                <span>{isBN ? '৩ মাস পর রিমাইন্ডার (.ics)' : '90-Day Reminder (.ics)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setMapModalOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-300 hover:text-teal-700 font-bold cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{isBN ? 'এলাকা ম্যাপ দেখুন' : 'Coverage Map'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Featured Verified Workers Immediately After Hero */}
      {vis.featuredArtisans !== false && <FeaturedArtisans onOpenPostJob={handleOpenPostJob} />}

      {/* 2b. Interactive Service Cost & Time Estimator */}
      <ServiceCostCalculator onOpenPostJob={handleOpenPostJob} />

      {/* 3. Verified Customer Testimonials (Trust proof right after Estimator) */}
      {vis.testimonials !== false && <CustomerTestimonials />}

      {/* 4. Compact Platform Reliability & Coverage Stats */}
      {vis.liveStats !== false && <PlatformActivityStats />}

      {/* 5. Interactive How It Works */}
      {vis.howItWorks !== false && <HowItWorks />}

      {/* 6. Unified Worker Onboarding + Merchant/B2B Contracting 2-Tab Hub */}
      {(vis.recruitment !== false || vis.merchants !== false) && <WorkerAndB2BHub />}

      {/* 7. Contact & Direct Contracting Inquiry */}
      {vis.contact !== false && <ContactBusiness />}

      {/* Modals */}
      <QuickJobModal
        isOpen={jobModalOpen}
        onClose={() => setJobModalOpen(false)}
        initialTitle={jobModalDefaults.title}
        initialCategory={jobModalDefaults.category}
        initialBudget={jobModalDefaults.budget}
        initialUrgent={jobModalDefaults.urgent}
      />
      <DistrictMapModal
        isOpen={mapModalOpen}
        onClose={() => setMapModalOpen(false)}
      />
      <GuestTrackerModal
        isOpen={trackerOpen}
        onClose={() => setTrackerOpen(false)}
        initialQuery={lastTrackQuery}
      />

      {/* Sticky Mobile Bottom Action Bar ONLY (md:hidden) — Primary Quote + Directory + WhatsApp Quick Help */}
      <div
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-12 px-2.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shadow-lg"
        id="mobile-sticky-action-bar"
      >
        <button
          type="button"
          onClick={() => handleOpenPostJob()}
          className="flex-[3] h-9 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer font-bangla shadow-xs"
        >
          <PlusCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{isBN ? 'বিনা খরচে দর জানুন' : 'Get Free Quotes'}</span>
        </button>
        <Link
          to="/workers"
          className="flex-[2] h-9 rounded-xl border border-teal-700 bg-teal-50 hover:bg-teal-100 text-teal-900 dark:border-teal-500 dark:bg-teal-950/40 dark:text-teal-300 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-bangla"
        >
          <Search className="w-3.5 h-3.5 shrink-0" />
          <span>{isBN ? 'কর্মী খুঁজুন' : 'Find Workers'}</span>
        </Link>
        <a
          href={`https://wa.me/${whatsappNum}?text=Hello%20Admin%2C%20I%20need%20help%20finding%20a%20worker.`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={isBN ? 'WhatsApp সহায়তা' : 'WhatsApp Help'}
          title={isBN ? 'WhatsApp সহায়তা' : 'WhatsApp Help'}
          className="w-9 h-9 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white inline-flex items-center justify-center shrink-0 shadow-xs"
        >
          <MessageSquare className="w-4 h-4 fill-current" />
        </a>
      </div>

      {/* Desktop-only Floating WhatsApp Support (hidden on mobile to prevent bottom button clutter) */}
      <a
        href={`https://wa.me/${whatsappNum}?text=Hello%20Admin%2C%20I%20am%20contacting%20you%20from%20the%20Smart%20Verified%20Manpower%20Platform%20hotline.`}
        target="_blank"
        rel="noopener noreferrer"
        className="hidden md:flex fixed bottom-5 right-5 z-40 px-4 py-3 bg-emerald-700 text-white rounded-full shadow-xl hover:bg-emerald-800 transition-colors items-center gap-2 border border-white/20"
        title="Admin WhatsApp Support Hotline"
        aria-label="Admin WhatsApp Support Hotline"
        id="floating-whatsapp-btn"
      >
        <MessageSquare className="w-5 h-5 fill-current text-white shrink-0" />
        <span className="font-semibold text-xs whitespace-nowrap">
          WhatsApp
        </span>
      </a>
    </div>
  );
};

export default HomePage;
