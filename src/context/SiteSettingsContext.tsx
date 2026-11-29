import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { CmsAreaItem, CmsCategoryItem, CmsNavLink, SiteSettings } from '../types';

import { CANONICAL_CATEGORIES, normalizeCategoriesList } from '../data/categoryCatalog';

export const DEFAULT_CLIENT_NAV_LINKS: CmsNavLink[] = [
  { id: 'nav_home', to: '/', labelBN: 'হোম', labelEN: 'Home', visible: true },
  { id: 'nav_workers', to: '/workers', labelBN: 'কর্মী খুঁজুন', labelEN: 'Find Workers', visible: true },
  { id: 'nav_jobs', to: '/jobs', labelBN: 'লাইভ কাজের বোর্ড', labelEN: 'Live Job Board', visible: true },
  { id: 'nav_register', to: '/register', labelBN: 'মার্চেন্ট ও ঠিকাদারি', labelEN: 'Merchant & Contracting', visible: true },
  { id: 'nav_outreach', to: '/outreach', labelBN: 'কর্পোরেট হাব', labelEN: 'Corporate Hub', visible: true },
];

export const DEFAULT_CLIENT_CATEGORIES: CmsCategoryItem[] = CANONICAL_CATEGORIES;

export const DEFAULT_CLIENT_AREAS: CmsAreaItem[] = [
  { id: 'area_k_sadar', nameBN: 'কুষ্টিয়া সদর', nameEN: 'Kushtia Sadar', district: 'Kushtia', thana: 'Kushtia Sadar', featured: true },
  { id: 'area_k_bheramara', nameBN: 'ভেড়ামারা', nameEN: 'Bheramara', district: 'Kushtia', thana: 'Bheramara', featured: true },
  { id: 'area_k_kumarkhali', nameBN: 'কুমারখালী', nameEN: 'Kumarkhali', district: 'Kushtia', thana: 'Kumarkhali', featured: true },
  { id: 'area_k_khoksa', nameBN: 'খোকসা', nameEN: 'Khoksa', district: 'Kushtia', thana: 'Khoksa', featured: true },
  { id: 'area_k_mirpur', nameBN: 'মিরপুর (কুষ্টিয়া)', nameEN: 'Mirpur (Kushtia)', district: 'Kushtia', thana: 'Mirpur', featured: true },
  { id: 'area_k_daulatpur', nameBN: 'দৌলতপুর', nameEN: 'Daulatpur', district: 'Kushtia', thana: 'Daulatpur', featured: true },
  { id: 'area_d_mirpur', nameBN: 'মিরপুর (ঢাকা)', nameEN: 'Mirpur (Dhaka)', district: 'Dhaka', thana: 'Mirpur', featured: true },
  { id: 'area_d_uttara', nameBN: 'উত্তরা', nameEN: 'Uttara', district: 'Dhaka', thana: 'Uttara', featured: true },
  { id: 'area_khulna', nameBN: 'খুলনা সদর', nameEN: 'Khulna Sadar', district: 'Khulna', thana: 'Khulna Sadar', featured: true },
  { id: 'area_ctg', nameBN: 'চট্টগ্রাম', nameEN: 'Chattogram', district: 'Chattogram', featured: false },
];

export const DEFAULT_CLIENT_SITE_SETTINGS: SiteSettings = {
  brandNameBN: 'ম্যানপাওয়ার হাব',
  brandNameEN: 'Manpower Hub',
  platformBadgeBN: 'স্মার্ট ভেরিফায়েড জনবল ও ঠিকাদারি নেটওয়ার্ক ২০২৬',
  platformBadgeEN: 'Smart Verified Manpower & Contracting Hub 2026',
  heroTitleBN: 'দক্ষ কর্মী ও স্মার্ট টিম — এখন আপনার এলাকাতেই',
  heroTitleEN: 'Skilled Workers & Smart Teams — Right in Your Area',
  heroSubtitleBN: 'কুষ্টিয়াসহ বাংলাদেশের ৬৪ জেলার বিভাগ, জেলা, থানা ও ইউনিয়নের যাচাইকৃত কর্মী, বিশেষজ্ঞ, মার্চেন্ট ও ঠিকাদারদের সাথে সংযুক্ত হোন।',
  heroSubtitleEN: 'Connect with verified skilled workers, specialists, merchants, and contractors across Kushtia and all 64 districts of Bangladesh.',
  heroSubDescBN: 'বর্তমানে সাধারণ মানুষের উপকারে সম্পূর্ণ অলাভজনক ডিজিটাল সংযোগ — ভবিষ্যতে বাল্ক কর্মী সরবরাহকারী কমিশন-ভিত্তিক ঠিকাদারি নেটওয়ার্ক।',
  heroSubDescEN: 'Currently a non-profit community service hub — scaling into commission-based contracting & bulk skilled manpower supply for companies.',
  missionKickerBN: 'আমাদের লক্ষ্য ও ভবিষ্যৎ রূপকল্প',
  missionKickerEN: 'Our Mission & Future Vision',
  missionTitleBN: 'মানুষের সেবায় দক্ষ কর্মী এবং ভবিষ্যৎ ঠিকাদারি নেটওয়ার্কের সেতুবন্ধন।',
  missionTitleEN: 'Empowering Community Workers Today & Scaling B2B Manpower Contracting.',
  missionBodyBN: 'ম্যানপাওয়ার হাব বর্তমানে মানুষের উপকারে সম্পূর্ণ অলাভজনক ডিজিটাল প্ল্যাটফর্ম হিসেবে কুষ্টিয়া ও সারা দেশের যাচাইকৃত কর্মী এবং গ্রাহকদের সরাসরি যুক্ত করছে। ভবিষ্যতে এই যাচাইকৃত জনশক্তি নেটওয়ার্ককে ভিত্তি করে বড় ও মাঝারি ঠিকাদারি প্রতিষ্ঠান ও কোম্পানিকে কমিশন-ভিত্তিক নির্দিষ্ট দক্ষতার বাল্ক ম্যানপাওয়ার সাপ্লাই দেওয়ার পূর্ণাঙ্গ ঠিকাদারি প্ল্যাটফর্মে রূপান্তর করা হবে।',
  missionBodyEN: 'Manpower Hub starts as a non-profit platform connecting everyday citizens with verified local workers. Our roadmap scales this verified workforce into a commission-based contracting hub supplying bulk specialized workers to contractors and enterprises nationwide.',
  featuredTitleBN: 'আপনার এলাকার যাচাইকৃত দক্ষ কর্মী এখন ডিজিটাল প্ল্যাটফর্মে',
  featuredTitleEN: 'Verified Skilled Workers in Your Area',
  featuredSubtitleBN: 'কুষ্টিয়া ও সারা দেশের শীর্ষ দক্ষ এবং ভেরিফায়েড কর্মীদের প্রোফাইল দেখুন। ইন-অ্যাপ চ্যাট ও কল রিকোয়েস্টের মাধ্যমে নিরাপদভাবে যোগাযোগ করুন।',
  featuredSubtitleEN: 'Browse verified worker profiles across Kushtia and Bangladesh. Connect safely via in-app chat and admin-verified call requests.',
  featuredProfileSlugs: ['ac-fridge-servicing-center', 'sahin-ahmed', 'md-tayub-ali'],
  showCardPricing: false,
  showProfilePricing: true,
  contactPhone: '০১৭৩৩-৭৭৭৪৭৩',
  whatsappNumber: '8801717968098',
  supportEmail: 'support@manpowerhub.com',
  hqAddressBN: 'প্রধান কার্যালয়: রথপাড়া, ভেড়ামারা উপজেলা, কুষ্টিয়া জেলা।',
  hqAddressEN: 'HQ Office: Rathpara Ward-4, Bheramara, Kushtia, Bangladesh.',
  footerTaglineBN: 'কুষ্টিয়াসহ বাংলাদেশের ৬৪ জেলার বিভাগ, জেলা, থানা ও ইউনিয়নের যাচাইকৃত পেশাদার কর্মী, বিশেষজ্ঞ ও ব্যবসায়িক ঠিকাদারি প্রতিষ্ঠানের সাথে সংযুক্ত হওয়ার স্মার্ট ডিজিটাল প্ল্যাটফর্ম।',
  footerTaglineEN: 'Smart Verified Manpower Platform 2026 connecting verified workers, specialists, merchants, and B2B contractors across Bangladesh.',
  footerDisclaimerBN: 'প্ল্যাটফর্মটি বর্তমানে অলাভজনক জনসেবামূলক উদ্যোগ হিসেবে স্বাধীন কর্মী ও গ্রাহকদের নিরাপদ চ্যাটে যুক্ত করে এবং ভবিষ্যৎ ঠিকাদারি ও বাল্ক ম্যানপাওয়ার সাপ্লাইয়ের ভিত্তি তৈরি করছে।',
  footerDisclaimerEN: 'Currently operating as a non-profit connection platform while building infrastructure for future B2B contracting and bulk manpower supply.',
  b2bTitleBN: 'ব্যবসায়িক পার্টনারশিপ, মার্চেন্ট ও ঠিকাদারি (বাল্ক কর্মী সাপ্লাই)',
  b2bTitleEN: 'Business Partnership, Merchant Hub & Bulk Manpower Contracting',
  b2bDescBN: 'ঠিকাদারি প্রতিষ্ঠান, ফ্যাক্টরি, কনস্ট্রাকশন ফার্ম বা মার্চেন্ট হিসেবে আমাদের সাথে যুক্ত হোন। আপনার প্রজেক্টের প্রয়োজন অনুযায়ী নির্দিষ্ট দক্ষতার বাল্ক কর্মী সাপ্লাই অথবা কমিশন-ভিত্তিক সাব-কন্ট্রাক্ট নিন।',
  b2bDescEN: 'Partner with us as a contractor, factory, or merchant. Request custom bulk skilled workers or launch commission-based subcontracting.',
  broadcastBanner: {
    active: false,
    messageBN: 'স্বাগতম! লগইন ছাড়াই কাজ পোস্ট করুন এবং নিরাপদ ইন-অ্যাপ চ্যাটে যাচাইকৃত কর্মীর সাথে যোগাযোগ করুন।',
    messageEN: 'Welcome! Post a job without login and connect with verified workers via protected in-app chat.',
    linkTo: '/jobs',
  },
  commissionConfig: {
    b2bRatePercent: 8,
    escrowRatePercent: 5,
    minContractWorkers: 10,
    contractingNoteBN: 'সাধারণ গ্রাহকদের জন্য ফ্রি ও অলাভজনক। বাণিজ্যিক B2B ঠিকাদারি ও এসক্রো প্রজেক্টের ক্ষেত্রে কমিশন কাঠামো প্রযোজ্য।',
    contractingNoteEN: 'Free & non-profit for everyday citizens; structured commission tiers apply to B2B contracting and escrow projects.',
  },
  pluginsConfig: {
    enableInAppChat: true,
    maskPhoneNumbers: true,
    allowGuestJobs: true,
    enableOfflinePwa: true,
    enableReviews: true,
  },
  navLinks: DEFAULT_CLIENT_NAV_LINKS,
  dynamicCategories: DEFAULT_CLIENT_CATEGORIES,
  popularAreas: DEFAULT_CLIENT_AREAS,
  sectionsVisibility: {
    hero: true,
    mission: true,
    featuredArtisans: true,
    howItWorks: true,
    testimonials: true,
    coverageMap: true,
    recruitment: true,
    liveStats: true,
    categories: true,
    specialists: true,
    merchants: true,
    contact: true,
  },
  testimonials: [
    {
      id: 't_1',
      quote: '“খুবিই ভালো কাজ করছেন”',
      customer: 'Rubel Choiyal',
      category: 'ইলেকট্রিক',
      artisan: 'Nahid Choiyal',
      query: 'category=electrician',
    },
    {
      id: 't_2',
      quote: '“হাতের কাজ সুন্দর”',
      customer: 'Rafi',
      category: 'এসি',
      artisan: 'MD.Ismail',
      query: 'category=ac_technician',
    },
    {
      id: 't_3',
      quote: '“আলহামদুলিল্লাহ, সব কিছু ঠিক মত এবং সময় মত পেয়েছি, ধন্যবাদ টেকনিশিয়ান ভাইকে, ধন্যবাদ আমাদের প্ল্যাটফর্মকে”',
      customer: 'Mis jahan',
      category: 'ইলেকট্রিক',
      artisan: 'Nazmul Suzan Biswas',
      query: 'category=electrician',
    },
    {
      id: 't_4',
      quote: '“আলহামদুলিল্লাহ টেকনিশিয়ান ভাই খুব ভালো তার কাজে আমি ১০০% খুশি”',
      customer: 'Maruf Hossain',
      category: 'সিসিটিভি ও নিরাপত্তা',
      artisan: 'HT technology',
      query: 'category=security_guard',
    },
    {
      id: 't_5',
      quote: '“বলার আগেই কাজ ঠিকঠাক ভাবে করে দিয়েছে সবকিছু তার মতো মানুষ হয় না অত্যন্ত ভদ্রলোক”',
      customer: 'Anamul Hasan',
      category: 'ইলেকট্রিক',
      artisan: 'Md Ridoy',
      query: 'category=electrician',
    },
    {
      id: 't_6',
      quote: '“হাতের কাজ খুব ভালো তার ব্যবহার খুব ভালো এবং কাজও ছিল একদম নিখুঁত”',
      customer: 'Rana',
      category: 'ইলেকট্রিক',
      artisan: 'ইলেকট্রিশিয়ান রবিন মন্ডল',
      query: 'category=electrician',
    },
  ],
  updatedAt: '2026-11-26T00:00:00.000Z',
};

interface SiteSettingsContextType {
  settings: SiteSettings;
  categoryCounts: Record<string, number>;
  loading: boolean;
  refreshSettings: () => Promise<void>;
}

const SiteSettingsContext = createContext<SiteSettingsContextType | undefined>(undefined);

export const SiteSettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_CLIENT_SITE_SETTINGS);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState<boolean>(true);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/public/site-settings');
      const data = await res.json();
      if (data.success && data.data) {
        setSettings({
          ...DEFAULT_CLIENT_SITE_SETTINGS,
          ...data.data,
          navLinks: Array.isArray(data.data.navLinks) && data.data.navLinks.length > 0
            ? data.data.navLinks
            : DEFAULT_CLIENT_NAV_LINKS,
          dynamicCategories: normalizeCategoriesList(
            Array.isArray(data.data.dynamicCategories) && data.data.dynamicCategories.length > 0
              ? data.data.dynamicCategories
              : DEFAULT_CLIENT_CATEGORIES
          ),
          popularAreas: Array.isArray(data.data.popularAreas) && data.data.popularAreas.length > 0
            ? data.data.popularAreas
            : DEFAULT_CLIENT_AREAS,
          sectionsVisibility: {
            ...DEFAULT_CLIENT_SITE_SETTINGS.sectionsVisibility,
            ...(data.data.sectionsVisibility || {}),
          },
          broadcastBanner: {
            ...DEFAULT_CLIENT_SITE_SETTINGS.broadcastBanner!,
            ...(data.data.broadcastBanner || {}),
          },
          commissionConfig: {
            ...DEFAULT_CLIENT_SITE_SETTINGS.commissionConfig!,
            ...(data.data.commissionConfig || {}),
          },
          pluginsConfig: {
            ...DEFAULT_CLIENT_SITE_SETTINGS.pluginsConfig!,
            ...(data.data.pluginsConfig || {}),
          },
          testimonials: Array.isArray(data.data.testimonials)
            ? data.data.testimonials
            : DEFAULT_CLIENT_SITE_SETTINGS.testimonials,
          featuredProfileSlugs: Array.isArray(data.data.featuredProfileSlugs)
            ? data.data.featuredProfileSlugs
            : DEFAULT_CLIENT_SITE_SETTINGS.featuredProfileSlugs,
        });
      }
      if (data.categoryCounts && typeof data.categoryCounts === 'object') {
        setCategoryCounts(data.categoryCounts);
      }
    } catch {
      // keep safe defaults silently
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  return (
    <SiteSettingsContext.Provider value={{ settings, categoryCounts, loading, refreshSettings }}>
      {children}
    </SiteSettingsContext.Provider>
  );
};

export const useSiteSettings = (): SiteSettingsContextType => {
  const ctx = useContext(SiteSettingsContext);
  if (!ctx) {
    throw new Error('useSiteSettings must be used within SiteSettingsProvider');
  }
  return ctx;
};
