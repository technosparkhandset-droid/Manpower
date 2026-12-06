import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { CmsAreaItem, CmsCategoryItem, CmsNavLink, SiteSettings } from '../types';

import { CANONICAL_CATEGORIES, normalizeCategoriesList } from '../data/categoryCatalog';

export const DEFAULT_CLIENT_NAV_LINKS: CmsNavLink[] = [
  { id: 'nav_home', to: '/', labelBN: 'হোম', labelEN: 'Home', visible: true },
  { id: 'nav_workers', to: '/workers', labelBN: 'কর্মী খুঁজুন', labelEN: 'Find Workers', visible: true },
  { id: 'nav_jobs', to: '/jobs', labelBN: 'লাইভ কাজের বোর্ড', labelEN: 'Live Job Board', visible: true },
  { id: 'nav_register', to: '/register', labelBN: 'মার্চেন্ট ও ঠিকাদারি', labelEN: 'Merchant & Contracting', visible: true },
  { id: 'nav_how', to: '/#how-it-works-section', labelBN: 'কীভাবে কাজ করে', labelEN: 'How It Works', visible: true },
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
  heroTitleBN: 'আপনার এলাকার যাচাইকৃত এসি, ইলেকট্রিক ও প্লাম্বিং কর্মী — কাজ শেষে পেমেন্ট, ০% ফি',
  heroTitleEN: 'Verified Local AC, Electrical & Plumbing Pros — Pay After Work, 0% Fee',
  heroSubtitleBN: 'বাসাবাড়ির মেরামত থেকে কারখানা-অফিসের ঠিকাদারি—কুষ্টিয়া, খুলনা ও ঢাকাসহ সারা দেশে ক্রমবর্ধমান NID-যাচাইকৃত কর্মী নেটওয়ার্ক। নিজে খুঁজতে ঝামেলা লাগছে? ১ মিনিটে সমস্যার কথা জানান — আমরাই সেরা কর্মী মিলিয়ে দেব।',
  heroSubtitleEN: 'From home repairs to corporate contracting — growing NID-verified worker network across Kushtia, Khulna & Dhaka. Want us to match the best pro? Share your issue in 1 minute.',
  heroSubDescBN: '✓ সকাল–রাত ৩০ মিনিটে সাড়া · ✓ ৭–৩০ দিনের সার্ভিস ওয়ারেন্টি · ✓ NID যাচাইকৃত কর্মী',
  heroSubDescEN: '✓ 30-Min Avg Response · ✓ 7–30 Day Service Warranty · ✓ NID Verified Pros',
  missionKickerBN: 'আমাদের লক্ষ্য ও কর্পোরেট ঠিকাদারি',
  missionKickerEN: 'Community Trust & B2B Contracting',
  missionTitleBN: 'মানুষের সেবায় যাচাইকৃত দক্ষ কর্মী এবং কর্পোরেট ঠিকাদারি নেটওয়ার্কের নির্ভরযোগ্য সেতুবন্ধন।',
  missionTitleEN: 'Connecting Verified Local Workers Today & Supplying Enterprise Contracting Teams.',
  missionBodyBN: 'ম্যানপাওয়ার হাব সাধারণ গ্রাহকদের জন্য ০% প্ল্যাটফর্ম ফি-তে কুষ্টিয়াসহ সারা দেশের যাচাইকৃত কর্মীদের সাথে নিরাপদ ডিজিটাল সংযোগ তৈরি করে এবং কাজ শেষে নিরাপদ পেমেন্ট নিশ্চিত করে। পাশাপাশি কারখানা ও কোম্পানির চাহিদা অনুযায়ী বাল্ক ম্যানপাওয়ার ও ঠিকাদারি টিম সরবরাহ করে থাকে।',
  missionBodyEN: 'Manpower Hub connects everyday citizens with NID-verified local workers at 0% customer platform fee and safe payment after work, while delivering custom bulk skilled manpower teams nationwide.',
  featuredTitleBN: 'এখনই কাজের জন্য প্রস্তুত সেরা কর্মীরা',
  featuredTitleEN: 'Top Verified Workers Ready Right Now',
  featuredSubtitleBN: 'রেটিং, কাজের ছবি ও আসল গ্রাহকের রিভিউ দেখে পছন্দমতো কর্মীর সাথে কথা বলুন',
  featuredSubtitleEN: 'Compare real ratings, work photos, and customer reviews, then chat directly at 0% fee.',
  featuredProfileSlugs: [
    'ac-fridge-servicing-center',
    'rahim-electrician-khulna',
    'amit-civil-engineer',
    'jesmin-tailoring',
    'dr-masud-rana',
  ],
  showCardPricing: true,
  showProfilePricing: true,
  contactPhone: '০১৭৩৩-৭৭৭৪৭৩',
  whatsappNumber: '8801717968098',
  supportEmail: 'support@manpowerhub.com',
  hqAddressBN: 'প্রধান কার্যালয়: রথপাড়া, ভেড়ামারা উপজেলা, কুষ্টিয়া জেলা।',
  hqAddressEN: 'HQ Office: Rathpara Ward-4, Bheramara, Kushtia, Bangladesh.',
  footerTaglineBN: 'কুষ্টিয়া, খুলনা ও ঢাকাসহ সারা দেশে ক্রমবর্ধমান নেটওয়ার্কের যাচাইকৃত পেশাদার কর্মী, বিশেষজ্ঞ ও ঠিকাদারি প্রতিষ্ঠানের সাথে সংযুক্ত হওয়ার নির্ভরযোগ্য ডিজিটাল প্ল্যাটফর্ম।',
  footerTaglineEN: 'Smart Verified Manpower Platform 2026 connecting verified workers, specialists, merchants, and B2B contractors across growing hubs in Bangladesh.',
  footerDisclaimerBN: 'গ্রাহকদের জন্য ০% প্ল্যাটফর্ম ফি · কাজ শেষে নিরাপদ পেমেন্ট এবং কর্পোরেট প্রতিষ্ঠানের জন্য চাহিদামাফিক বাল্ক কর্মী সরবরাহ সেবা।',
  footerDisclaimerEN: '0% platform fee for citizens with safe payment after work, plus structured B2B bulk manpower contracting.',
  b2bTitleBN: 'ভেরিফাইড কর্মী ও কর্পোরেট ঠিকাদারি সলিউশন — আজই অর্ডার করুন',
  b2bTitleEN: 'Verified Workers & Corporate Contracting Solutions — Order Today',
  b2bDescBN: 'ঠিকাদারি প্রতিষ্ঠান, ফ্যাক্টরি, কনস্ট্রাকশন ফার্ম বা মার্চেন্ট হিসেবে আমাদের সাথে যুক্ত হোন। আপনার প্রজেক্টের প্রয়োজন অনুযায়ী নির্দিষ্ট দক্ষতার বাল্ক কর্মী সাপ্লাই অথবা সাব-কন্ট্রাক্ট টিম পান।',
  b2bDescEN: 'Partner with us as a contractor, factory, or merchant. Order custom bulk skilled teams or commission-based contracting support.',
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
    contractingNoteBN: 'সাধারণ গ্রাহকদের জন্য ০% প্ল্যাটফর্ম ফি · কাজ শেষে নিরাপদ পেমেন্ট। বাণিজ্যিক B2B ঠিকাদারি ও অ্যাডমিন-সুরক্ষিত প্রজেক্টের ক্ষেত্রে কমিশন কাঠামো প্রযোজ্য।',
    contractingNoteEN: '0% platform fee for everyday customers with safe payment after work; structured commission tiers apply to B2B contracting and admin-protected projects.',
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
      slug: 'ac-fridge-servicing-center',
      quote: '“কাজের মান ভালোই ছিলো, সময়মতো এসে পুরো এসি ইউনিট চেক করে ঠিক করে দিয়েছেন।”',
      quoteBN: '“কাজের মান ভালোই ছিলো, সময়মতো এসে পুরো এসি ইউনিট চেক করে ঠিক করে দিয়েছেন।”',
      quoteEN: '“Great service quality — arrived on time, inspected the full AC unit, and fixed everything cleanly.”',
      customer: 'সিফাত হোসেন',
      customerEN: 'Sifat Hossan',
      category: 'এসি সার্ভিসিং · ভেড়ামারা · খরচ ৳১,২০০',
      categoryBN: 'এসি সার্ভিসিং · ভেড়ামারা · খরচ ৳১,২০০',
      categoryEN: 'AC Servicing · Bheramara · Cost ৳1,200',
      artisan: 'এসি ফ্রিজ সার্ভিসিং সেন্টার',
      artisanEN: 'AC Fridge Servicing Center',
      query: 'category=ac_technician',
      rating: 5,
      verifiedHire: true,
    },
    {
      id: 't_2',
      slug: 'md-al-amin-sarker',
      quote: '“দ্রুত এসে ওয়াশিং মেশিনের সমস্যা ঠিক করে দিয়েছেন। ব্যবহার খুবই ভদ্র ও পেশাদার।”',
      quoteBN: '“দ্রুত এসে ওয়াশিং মেশিনের সমস্যা ঠিক করে দিয়েছেন। ব্যবহার খুবই ভদ্র ও পেশাদার।”',
      quoteEN: '“Arrived quickly and fixed the washing machine issue neatly. Polite and professional behavior.”',
      customer: 'নাদিয়া চৌধুরী',
      customerEN: 'Nadia Chowdhury',
      category: 'ওয়াশিং মেশিন · কুষ্টিয়া সদর · খরচ ৳৯৫০',
      categoryBN: 'ওয়াশিং মেশিন · কুষ্টিয়া সদর · খরচ ৳৯৫০',
      categoryEN: 'Appliance Repair · Kushtia Sadar · Cost ৳950',
      artisan: 'মোঃ আল আমিন সরকার',
      artisanEN: 'MD Al Amin Sarker',
      query: 'category=ac_technician',
      rating: 5,
      verifiedHire: true,
    },
    {
      id: 't_3',
      slug: 'mohammad-shamim',
      quote: '“খুব যত্ন নিয়ে কাজ করেন এবং খরচও সাশ্রয়ী। নির্ধারিত সময়ের আগেই কাজ শেষ করেছেন।”',
      quoteBN: '“খুব যত্ন নিয়ে কাজ করেন এবং খরচও সাশ্রয়ী। নির্ধারিত সময়ের আগেই কাজ শেষ করেছেন।”',
      quoteEN: '“Works with great care at an affordable rate — finished the job ahead of schedule.”',
      customer: 'মাহমুদুল হাসান',
      customerEN: 'Mahmudul Hasan',
      category: 'ইলেকট্রিক ও এসি · মিরপুর · খরচ ৳১,৫০০',
      categoryBN: 'ইলেকট্রিক ও এসি · মিরপুর · খরচ ৳১,৫০০',
      categoryEN: 'Electrical & AC · Mirpur · Cost ৳1,500',
      artisan: 'মোহাম্মদ শামীম',
      artisanEN: 'Mohammad Shamim',
      query: 'category=ac_technician',
      rating: 5,
      verifiedHire: true,
    },
    {
      id: 't_4',
      slug: 'ac-repairing-centre',
      quote: '“সময়মতো এসে এসি সুন্দরভাবে সার্ভিসিং করে দিয়েছেন। কমার্শিয়াল ইউনিটের কাজে খুব দক্ষ।”',
      quoteBN: '“সময়মতো এসে এসি সুন্দরভাবে সার্ভিসিং করে দিয়েছেন। কমার্শিয়াল ইউনিটের কাজে খুব দক্ষ।”',
      quoteEN: '“Arrived right on time and serviced the AC thoroughly — very skilled with commercial units.”',
      customer: 'তারিকুল ইসলাম',
      customerEN: 'Tariqul Islam',
      category: 'এসি সার্ভিসিং · ঢাকা উত্তরা · খরচ ৳২,২০০',
      categoryBN: 'এসি সার্ভিসিং · ঢাকা উত্তরা · খরচ ৳২,২০০',
      categoryEN: 'AC Servicing · Dhaka Uttara · Cost ৳2,200',
      artisan: 'এসি রিপেয়ারিং সেন্টার',
      artisanEN: 'Ac repairing centre',
      query: 'category=ac_technician',
      rating: 5,
      verifiedHire: true,
    },
    {
      id: 't_5',
      slug: 'rahim-electrician-khulna',
      quote: '“হাউজ ওয়্যারিং ও আইপিএস সংযোগের কাজ পরিচ্ছন্নভাবে এবং ন্যায্য দামে সম্পন্ন করে দিয়েছেন।”',
      quoteBN: '“হাউজ ওয়্যারিং ও আইপিএস সংযোগের কাজ পরিচ্ছন্নভাবে এবং ন্যায্য দামে সম্পন্ন করে দিয়েছেন।”',
      quoteEN: '“Completed full house wiring and IPS setup neatly at a fair, transparent price.”',
      customer: 'কামরুল ইসলাম',
      customerEN: 'Kamrul Islam',
      category: 'ইলেকট্রিক · খুলনা সদর · খরচ ৳১,৮০০',
      categoryBN: 'ইলেকট্রিক · খুলনা সদর · খরচ ৳১,৮০০',
      categoryEN: 'Electrical · Khulna Sadar · Cost ৳1,800',
      artisan: 'আব্দুর রহিম',
      artisanEN: 'Abdur Rahim',
      query: 'category=electrician',
      rating: 5,
      verifiedHire: true,
    },
    {
      id: 't_6',
      slug: 'amit-civil-engineer',
      quote: '“বিল্ডিং ড্রয়িং থেকে সাইট সুপারভিশন—প্রতিটি ধাপে নির্ভুল ও দায়িত্বশীল পরামর্শ পেয়েছি।”',
      quoteBN: '“বিল্ডিং ড্রয়িং থেকে সাইট সুপারভিশন—প্রতিটি ধাপে নির্ভুল ও দায়িত্বশীল পরামর্শ পেয়েছি।”',
      quoteEN: '“From structural drawing to site supervision, every stage was handled accurately and responsibly.”',
      customer: 'শহীদুল হক',
      customerEN: 'Shahidul Haque',
      category: 'নির্মাণ ও ইঞ্জিনিয়ারিং · কুষ্টিয়া · ভিজিট ৳২,৫০০',
      categoryBN: 'নির্মাণ ও ইঞ্জিনিয়ারিং · কুষ্টিয়া · ভিজিট ৳২,৫০০',
      categoryEN: 'Civil & Construction · Kushtia · Visit ৳2,500',
      artisan: 'অমিত কুমার বিশ্বাস',
      artisanEN: 'Amit Kumar Biswas',
      query: 'category=civil_engineer',
      rating: 5,
      verifiedHire: true,
    },
  ],
  updatedAt: '2026-12-06T00:00:00.000Z',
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
            ? data.data.navLinks.filter((l: CmsNavLink) => l.to !== '/outreach')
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
