import React, { useState } from 'react';
import HeroSection from '../components/home/HeroSection';
import MissionSection from '../components/home/MissionSection';
import FeaturedArtisans from '../components/home/FeaturedArtisans';
import HowItWorks from '../components/home/HowItWorks';
import CustomerTestimonials from '../components/home/CustomerTestimonials';
import CoverageMapBanner from '../components/home/CoverageMapBanner';
import ArtisanRecruitmentBanner from '../components/home/ArtisanRecruitmentBanner';
import PlatformActivityStats from '../components/home/PlatformActivityStats';
import TrustedCategories from '../components/home/TrustedCategories';
import SpecialistZone from '../components/home/SpecialistZone';
import MerchantHub from '../components/home/MerchantHub';
import ContactBusiness from '../components/home/ContactBusiness';
import RealTimeVisitorBadge from '../components/home/RealTimeVisitorBadge';
import QuickJobModal from '../components/home/QuickJobModal';
import DistrictMapModal from '../components/home/DistrictMapModal';
import { MessageSquare } from 'lucide-react';
import { useSiteSettings } from '../context/SiteSettingsContext';

const HomePage: React.FC = () => {
  const { settings } = useSiteSettings();
  const vis = settings.sectionsVisibility;

  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [jobModalDefaults, setJobModalDefaults] = useState<{
    title?: string;
    category?: string;
    budget?: string;
  }>({});
  const [mapModalOpen, setMapModalOpen] = useState(false);

  const handleOpenPostJob = (opts?: {
    title?: string;
    category?: string;
    budget?: string;
  }) => {
    setJobModalDefaults(opts || {});
    setJobModalOpen(true);
  };

  const whatsappNum = (settings.whatsappNumber || '8801717968098').replace(/\D/g, '');

  return (
    <div className="flex flex-col min-h-screen relative">
      {/* 1. Hero with role tabs, 19+ service categories, quick job post, and live scale ticker */}
      {vis.hero !== false && <HeroSection onOpenPostJob={handleOpenPostJob} />}

      {/* 2. Our Mission (দক্ষ জনশক্তি এবং সঠিক কাজের মধ্যে সেতুবন্ধন) */}
      {vis.mission !== false && <MissionSection />}

      {/* 3. Featured Artisans Nationwide & 3 Value Pillars */}
      {vis.featuredArtisans !== false && <FeaturedArtisans onOpenPostJob={handleOpenPostJob} />}

      {/* 4. Interactive How It Works (Customers & Artisans + 28s Walkthrough) */}
      {vis.howItWorks !== false && <HowItWorks />}

      {/* 5. Verified Customer Reviews */}
      {vis.testimonials !== false && <CustomerTestimonials />}

      {/* 6. 64-District Coverage Banner & Interactive Explorer */}
      {vis.coverageMap !== false && <CoverageMapBanner onOpenMap={() => setMapModalOpen(true)} />}

      {/* 7. Artisan Recruitment & Incoming Request Preview */}
      {vis.recruitment !== false && <ArtisanRecruitmentBanner />}

      {/* 8. Platform Real-Time Activity & Stats Widgets */}
      {vis.liveStats !== false && <PlatformActivityStats />}

      {/* 9. Core Trade Categories, Specialist Zone & Merchant Hub */}
      {vis.categories !== false && <TrustedCategories />}
      {vis.specialists !== false && <SpecialistZone />}
      {vis.merchants !== false && <MerchantHub />}

      {/* 10. Contact & Business Digitalization Section */}
      {vis.contact !== false && <ContactBusiness />}

      {/* Modals */}
      <QuickJobModal
        isOpen={jobModalOpen}
        onClose={() => setJobModalOpen(false)}
        initialTitle={jobModalDefaults.title}
        initialCategory={jobModalDefaults.category}
        initialBudget={jobModalDefaults.budget}
      />
      <DistrictMapModal
        isOpen={mapModalOpen}
        onClose={() => setMapModalOpen(false)}
      />

      {/* Floating Real-Time Live Visitor Badge */}
      <RealTimeVisitorBadge />

      {/* Floating 1-Click WhatsApp Support */}
      <a
        href={`https://wa.me/${whatsappNum}?text=Hello%20Admin%2C%20I%20am%20contacting%20you%20from%20the%20Smart%20Verified%20Manpower%20Platform%20hotline.`}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-5 right-5 z-40 px-4 py-3 bg-emerald-600 text-white rounded-full shadow-xl hover:bg-emerald-700 transition-colors flex items-center gap-2 group border border-white/20"
        title="Admin WhatsApp Support Hotline"
        id="floating-whatsapp-btn"
      >
        <MessageSquare className="w-5 h-5 fill-current text-white shrink-0" />
        <span className="hidden sm:inline font-semibold text-xs whitespace-nowrap">
          WhatsApp
        </span>
      </a>
    </div>
  );
};

export default HomePage;
