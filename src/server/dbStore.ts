import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import admin from 'firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import {
  User,
  Profile,
  UserRole,
  Job,
  OutreachLead,
  OutreachCampaign,
  SiteSettings,
  ChatConversation,
  ChatMessage,
  ChatParticipant,
  ServiceOrder,
  OrderStatus,
  EscrowStatus,
  CmsNavLink,
  CmsCategoryItem,
  CmsAreaItem,
  B2BManpowerRequest,
  JobProposal,
  CallbackRequest,
} from '../types';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
let adminDb: any = null;
let firebaseAppInstance: admin.app.App | null = null;

if (fs.existsSync(configPath)) {
  try {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    firebaseAppInstance = admin.apps.length === 0 ? admin.initializeApp({
      projectId: config.projectId,
    }) : admin.app();
    adminDb = getFirestore(firebaseAppInstance, config.firestoreDatabaseId || '(default)');
    console.log('🔥 Firebase Admin initialized for Project:', config.projectId);
  } catch (err) {
    console.error('Firebase Admin init error:', err);
  }
}

export async function verifyFirebaseIdToken(idToken: string): Promise<admin.auth.DecodedIdToken | null> {
  if (!firebaseAppInstance) return null;
  try {
    return await getAuth(firebaseAppInstance).verifyIdToken(idToken);
  } catch (err) {
    return null;
  }
}

interface Schema {
  users: Record<string, any>; // Record of user ID -> User & { passwordHash: string }
  profiles: Record<string, Profile>;
  jobs: Record<string, Job>;
  conversations?: Record<string, ChatConversation>;
  chatMessages?: Record<string, ChatMessage[]>; // conversationId -> messages
  orders?: Record<string, ServiceOrder>;
  b2bRequests?: Record<string, B2BManpowerRequest>;
  callbackRequests?: Record<string, CallbackRequest>;
  analytics: {
    dailyVisitors: Record<string, number>; // date YYYY-MM-DD -> count
    registrations: Record<string, number>; // date YYYY-MM-DD -> count
    dailyUniqueMap?: Record<string, string[]>;
    deviceBreakdown?: Record<string, number>;
    browserBreakdown?: Record<string, number>;
    countryBreakdown?: Record<string, number>;
  };
  outreachLeads?: Record<string, OutreachLead>;
  outreachCampaigns?: Record<string, OutreachCampaign>;
  siteSettings?: SiteSettings;
}

export const DEFAULT_NAV_LINKS: CmsNavLink[] = [
  { id: 'nav_home', to: '/', labelBN: 'হোম', labelEN: 'Home', visible: true },
  { id: 'nav_workers', to: '/workers', labelBN: 'কর্মী খুঁজুন', labelEN: 'Find Workers', visible: true },
  { id: 'nav_jobs', to: '/jobs', labelBN: 'লাইভ কাজের বোর্ড', labelEN: 'Live Job Board', visible: true },
  { id: 'nav_register', to: '/register', labelBN: 'মার্চেন্ট ও ঠিকাদারি', labelEN: 'Merchant & Contracting', visible: true },
  { id: 'nav_how', to: '/#how-it-works-section', labelBN: 'কীভাবে কাজ করে', labelEN: 'How It Works', visible: true },
];

import { CANONICAL_CATEGORIES, normalizeCategoriesList } from '../data/categoryCatalog';
import { ENTRY_LEVEL_CATEGORY_KEYS } from '../data/youthCatalog';

export const DEFAULT_DYNAMIC_CATEGORIES: CmsCategoryItem[] = CANONICAL_CATEGORIES;

export const DEFAULT_POPULAR_AREAS: CmsAreaItem[] = [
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

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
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
  navLinks: DEFAULT_NAV_LINKS,
  dynamicCategories: DEFAULT_DYNAMIC_CATEGORIES,
  popularAreas: DEFAULT_POPULAR_AREAS,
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

// Pre-hashed passwords for seed users
const SEED_PASSHASH = bcrypt.hashSync('password123', 10);
const ADMIN_PASSHASH = bcrypt.hashSync('AdminSecure2026!', 10);

const ALLOWED_NUMBERS = ['01717968098', '01644549105', '01733777473'];

const WORK_IMG_AC = '/src/assets/images/ac_repair_work_1795734826167.jpg';
const WORK_IMG_ELEC = '/src/assets/images/electrical_work_1795734827248.jpg';
const WORK_IMG_PLUMB = '/src/assets/images/plumbing_work_1795734826827.jpg';
const WORK_IMG_CARP = '/src/assets/images/carpentry_glass_work_1795734827580.jpg';

export function sanitizePhoneNumber(phone: string, idForFallback?: string): string {
  const cleanPhone = (phone || '').trim();
  if (cleanPhone.length >= 6) {
    return cleanPhone;
  }
  const idx = idForFallback ? (idForFallback.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % ALLOWED_NUMBERS.length) : 0;
  return ALLOWED_NUMBERS[idx];
}

const SEED_USERS = [
  { id: 'usr_admin', email: 'admin@manpowerhub.com', role: 'admin' as UserRole, passwordHash: ADMIN_PASSHASH, isActive: true, createdAt: '2026-01-10T08:00:00.000Z' },
  { id: 'usr_1', email: 'dr.masud@manpowerhub.com', role: 'doctor' as UserRole, passwordHash: SEED_PASSHASH, isActive: true, createdAt: '2026-02-14T09:00:00.000Z' },
  { id: 'usr_2', email: 'jesmin.tailor@manpowerhub.com', role: 'worker' as UserRole, passwordHash: SEED_PASSHASH, isActive: true, createdAt: '2026-03-02T10:00:00.000Z' },
  { id: 'usr_3', email: 'rahim.electrician@manpowerhub.com', role: 'worker' as UserRole, passwordHash: SEED_PASSHASH, isActive: true, createdAt: '2026-03-20T11:00:00.000Z' },
  { id: 'usr_4', email: 'amit.engineer@manpowerhub.com', role: 'contractor' as UserRole, passwordHash: SEED_PASSHASH, isActive: true, createdAt: '2026-04-05T10:30:00.000Z' },
  { id: 'usr_5', email: 'care.pharmacy@manpowerhub.com', role: 'business' as UserRole, passwordHash: SEED_PASSHASH, isActive: true, createdAt: '2026-04-18T12:00:00.000Z' },
  { id: 'usr_6', email: 'acfridge@manpowerhub.com', role: 'worker' as UserRole, passwordHash: SEED_PASSHASH, isActive: true, createdAt: '2026-08-06T08:30:00.000Z' },
  { id: 'usr_7', email: 'sahin.ac@manpowerhub.com', role: 'worker' as UserRole, passwordHash: SEED_PASSHASH, isActive: true, createdAt: '2026-07-12T09:15:00.000Z' },
  { id: 'usr_8', email: 'tayub.tech@manpowerhub.com', role: 'worker' as UserRole, passwordHash: SEED_PASSHASH, isActive: true, createdAt: '2026-09-01T11:20:00.000Z' },
  { id: 'usr_9', email: 'acrepairing.badda@manpowerhub.com', role: 'worker' as UserRole, passwordHash: SEED_PASSHASH, isActive: true, createdAt: '2026-06-15T10:00:00.000Z' },
  { id: 'usr_10', email: 'shamim.ac@manpowerhub.com', role: 'worker' as UserRole, passwordHash: SEED_PASSHASH, isActive: true, createdAt: '2026-06-28T14:00:00.000Z' },
  { id: 'usr_11', email: 'alamin.mirpur@manpowerhub.com', role: 'worker' as UserRole, passwordHash: SEED_PASSHASH, isActive: true, createdAt: '2026-07-22T15:30:00.000Z' },
  { id: 'usr_12', email: 'rafi.youth@manpowerhub.com', role: 'worker' as UserRole, passwordHash: SEED_PASSHASH, isActive: true, createdAt: '2026-10-12T09:00:00.000Z' },
  { id: 'usr_13', email: 'tanvir.parttime@manpowerhub.com', role: 'worker' as UserRole, passwordHash: SEED_PASSHASH, isActive: true, createdAt: '2026-10-18T11:30:00.000Z' }
];

const SEED_PROFILES: Profile[] = [
  {
    id: 'prof_admin',
    user: 'usr_admin',
    fullName: 'সিস্টেম এডমিন (System Admin)',
    phone: '01717968098',
    age: 30,
    gender: 'male',
    locationIndex: 0,
    division: 'Khulna',
    district: 'Kushtia',
    serviceArea: 'All Over Bangladesh',
    fullAddress: 'মধ্যবাজার, কর্মকার রোড, ভেড়ামারা, কুষ্টিয়া',
    role: 'admin',
    specialties: ['emergency_services'],
    experienceYears: 10,
    rating: 5.0,
    jobsCompleted: 99,
    bio: 'ম্যানপাওয়ার হাব প্ল্যাটফর্মের প্রধান রক্ষণাবেক্ষণকারী ও যাচাইকারী এডমিন কর্মকর্তা।',
    socialLinks: { website: 'https://manpowerhub.com' },
    profilePhoto: WORK_IMG_ELEC,
    slug: 'system-admin',
    verification: { nidVerified: true, skillVerified: true, trustedWorker: true, premiumUser: true, approved: true, phoneVerified: true, approvedAt: '2026-01-10T08:00:00.000Z' },
    profileViews: 100,
    shareCount: { facebook: 10, whatsapp: 10, messenger: 10, native: 10, total: 40 },
    isPublic: true,
    isActive: true,
    isPremium: true,
    createdAt: '2026-01-10T08:00:00.000Z',
    lastActiveAt: '2026-11-26T09:00:00.000Z',
    workMode: 'both',
    workingHours: 'প্রতিদিন · সকাল ৯টা – রাত ৯টা',
    availableToday: true,
    paymentMethods: ['বিকাশ', 'নগদ', 'ক্যাশ']
  },
  {
    id: 'prof_6',
    user: 'usr_6',
    fullName: 'এসি ফ্রিজ সার্ভিসিং সেন্টার',
    phone: '01717968098',
    age: 31,
    gender: 'male',
    locationIndex: 0,
    division: 'Dhaka',
    district: 'Dhaka',
    thana: 'শ্যামলী',
    serviceArea: 'শ্যামলী',
    serviceAreasList: [
      'শ্যামলী (প্রধান)',
      'আদাবর',
      'মোহাম্মদপুর',
      'শেরেবাংলা নগর',
      'দারুস সালাম',
      'মিরপুর',
      'গুলশান',
      'ধানমন্ডি',
      'ঢাকা'
    ],
    fullAddress: 'শ্যামলী, আদাবর রোড, ঢাকা-১২০৭',
    role: 'worker',
    primaryCategory: 'ac_technician',
    specialties: ['fridge_repair', 'tv_repair', 'washing_machine'],
    experienceYears: 5,
    rating: 5.0,
    jobsCompleted: 1,
    bio: `এসি ও ফ্রিজ সকল ধরনের কাজ করি আমাদের সাথে যোগাযোগ করতে পারেন ঠিকানা

🔧 এসি • ফ্রিজ • মাইক্রোওয়েভ ওভেন • ওয়াশিং মেশিন সার্ভিসিং সেন্টার

আমাদের রয়েছে ৫ বছরের বাস্তব অভিজ্ঞতাসম্পন্ন দক্ষ টেকনিশিয়ান, যারা যত্নসহকারে ও আধুনিক যন্ত্রপাতির মাধ্যমে যেকোনো হোম অ্যাপ্লায়েন্স মেরামত ও সার্ভিসিং করে থাকেন।

আমাদের সেবাসমূহ:
• সকল ব্র্যান্ডের স্প্লিট ও উইন্ডো এসি সার্ভিসিং, ইন্সটলেশন ও গ্যাস রিফিল
• ইনভার্টার ও নন-ইনভার্টার এসি এবং ফ্রিজ মেরামত
• মাইক্রোওয়েভ ওভেন ও অটোমেটিক ওয়াশিং মেশিন সার্ভিসিং
• জরুরি সময়ে দ্রুত হোম সার্ভিস সুবিধা

কেন আমাদের বেছে নেবেন:
✔ স্বচ্ছ ও ন্যায্য মূল্য (কাজ শুরুর আগে চূড়ান্ত দর নির্ধারণ)
✔ নির্ধারিত সময়ে উপস্থিতি ও বিশ্বস্ত সেবা
✔ প্রতিটি মেরামতে ৭ দিনের সার্ভিস ওয়ারেন্টি

যেকোনো সমস্যায় সরাসরি কাজের অনুরোধ পাঠান বা মেসেজ করুন — দ্রুত ও নির্ভরযোগ্য সার্ভিস পেতে।`,
    socialLinks: { facebook: 'https://facebook.com/acfridgeshamoli' },
    profilePhoto: WORK_IMG_AC,
    slug: 'ac-fridge-servicing-center',
    verification: {
      nidVerified: true,
      skillVerified: true,
      trustedWorker: true,
      premiumUser: true,
      approved: true,
      phoneVerified: true,
      approvedAt: '2026-08-06T09:00:00.000Z'
    },
    profileViews: 486,
    shareCount: { facebook: 14, whatsapp: 28, messenger: 8, native: 5, total: 55 },
    isPublic: true,
    isActive: true,
    isPremium: true,
    createdAt: '2026-08-06T08:30:00.000Z',
    lastActiveAt: '2026-10-18T11:30:00.000Z',
    workMode: 'both',
    startingPrice: 800,
    visitFee: 300,
    responseTimeText: 'সাধারণত ৫ মিনিটে উত্তর দেন',
    coverageRadiusKm: 25,
    workingHours: 'প্রতিদিন · সকাল ৮টা – রাত ১০টা',
    availableToday: true,
    paymentMethods: ['রকেট', 'নগদ', 'ক্যাশ', 'বিকাশ'],
    warrantyText: '৭ দিন',
    supportedBrands: ['Gree', 'LG', 'General', 'Walton', 'Samsung', 'Midea', 'Singer', 'Carrier', 'Haier', 'Daikin', 'Panasonic', 'Hitachi', 'Chigo', 'Minister', 'Vision'],
    trainingCert: 'RSC (২০২৪)',
    workPhotos: [WORK_IMG_AC, WORK_IMG_ELEC, WORK_IMG_PLUMB, WORK_IMG_AC, WORK_IMG_CARP],
    beforeAfterSamples: [
      {
        id: 'ba_prof6_1',
        titleBN: 'এসি ও বোর্ড সার্ভিসিং (আগে ও পরে)',
        titleEN: 'AC & Distribution Board Servicing (Before & After)',
        beforeImage: WORK_IMG_ELEC,
        afterImage: WORK_IMG_AC,
      },
    ],
    priceList: [
      { service: 'এসি সার্ভিসিং', priceFrom: 800 },
      { service: 'এসি মেরামত (দেখা)', priceFrom: 1000 },
      { service: 'মাইক্রোওয়েভ মেরামত', priceFrom: 1000 },
      { service: 'এসি লাগানো', priceFrom: 2000 },
      { service: 'এসির গ্যাস রিফিল', priceFrom: 2000 },
      { service: 'এসি খুলে অন্য জায়গায় লাগানো', priceFrom: 2500 },
      { service: 'ফ্রিজের গ্যাস রিফিল', priceFrom: 2500 },
      { service: 'কম্প্রেসর বদল', priceFrom: 3000 }
    ],
    serviceDetails: [
      {
        categoryKey: 'ac_technician',
        title: 'এসি',
        items: ['এসি', 'এসি সার্ভিসিং', 'ইনভার্টার এসি', 'স্প্লিট এসি', 'উইন্ডো এসি']
      },
      {
        categoryKey: 'fridge_repair',
        title: 'ফ্রিজ',
        items: ['ফ্রিজ', 'ইনভার্টার ফ্রিজ', 'ডিপ ফ্রিজ']
      },
      {
        categoryKey: 'tv_repair',
        title: 'টিভি',
        items: ['মাইক্রোওয়েভ', 'এলইডি টিভি']
      },
      {
        categoryKey: 'washing_machine',
        title: 'ওয়াশিং মেশিন',
        items: ['ওয়াশিং মেশিন', 'ফ্রন্ট লোড ও টপ লোড']
      }
    ],
    reviews: [
      {
        id: 'rev_seed_sh',
        reviewerName: 'Sifat Hossan',
        reviewerPhone: '01711002233',
        employerCompany: 'গ্রীনভিউ অ্যাপার্টমেন্টস, কুষ্টিয়া',
        employerRole: 'বিল্ডিং সুপারভাইজার',
        wouldRecommend: true,
        verifiedHire: true,
        helpfulCount: 6,
        rating: 5,
        comment: 'কাজের মান ভালোই ছিলো, সময়মতো এসে পুরো এসি ইউনিট চেক করে ঠিক করে দিয়েছেন।',
        createdAt: '2026-10-12T14:20:00.000Z',
        jobTag: 'এসি',
        subRatings: { quality: 5, pricing: 5, punctuality: 5, behavior: 5 },
        workerReply: {
          text: 'ধন্যবাদ সিফাত ভাই! ভবিষ্যতেও যেকোনো প্রয়োজনে পাশে পাবেন।',
          repliedAt: '2026-10-13T09:00:00.000Z'
        }
      }
    ]
  },
  {
    id: 'prof_7',
    user: 'usr_7',
    fullName: 'Sahin Ahmed',
    phone: '01644549105',
    age: 34,
    gender: 'male',
    locationIndex: 0,
    division: 'Rangpur',
    district: 'Gaibandha',
    thana: 'সুন্দরগঞ্জ',
    serviceArea: 'সুন্দরগঞ্জ',
    serviceAreasList: ['সুন্দরগঞ্জ (প্রধান)', 'সাদুল্লাপুর', 'পীরগাছা', 'গাইবান্ধা সদর'],
    fullAddress: 'বাইপাস মোড়, সুন্দরগঞ্জ বাজার, গাইবান্ধা',
    role: 'worker',
    primaryCategory: 'ac_technician',
    specialties: ['fridge_repair', 'electrician'],
    experienceYears: 10,
    rating: 4.9,
    jobsCompleted: 18,
    bio: '১০ বছরের অভিজ্ঞতাসম্পন্ন এসি, ফ্রিজ এবং হাউজ ওয়্যারিং টেকনিশিয়ান। সুন্দরগঞ্জ ও আশপাশের এলাকায় বাসা ও দোকানে দ্রুত হোম সার্ভিস দেওয়া হয়।',
    socialLinks: {},
    profilePhoto: WORK_IMG_ELEC,
    slug: 'sahin-ahmed',
    verification: { nidVerified: true, skillVerified: true, trustedWorker: true, premiumUser: true, approved: true, phoneVerified: true, approvedAt: '2026-07-12T09:15:00.000Z' },
    profileViews: 245,
    shareCount: { facebook: 8, whatsapp: 14, messenger: 3, native: 2, total: 27 },
    isPublic: true,
    isActive: true,
    isPremium: true,
    createdAt: '2026-07-12T09:15:00.000Z',
    lastActiveAt: '2026-11-24T10:15:00.000Z',
    workMode: 'both',
    startingPrice: 500,
    visitFee: 250,
    responseTimeText: 'সাধারণত ১০ মিনিটে উত্তর দেন',
    coverageRadiusKm: 30,
    workingHours: 'প্রতিদিন · সকাল ৮টা – রাত ৯টা',
    availableToday: true,
    paymentMethods: ['ক্যাশ', 'বিকাশ', 'নগদ'],
    warrantyText: '৭ দিন',
    supportedBrands: ['Walton', 'Gree', 'Samsung', 'LG', 'Singer', 'Minister', 'Vision'],
    trainingCert: 'বিটিইবি টেকনিক্যাল সার্টিফিকেট',
    workPhotos: [WORK_IMG_ELEC, WORK_IMG_AC, WORK_IMG_CARP, WORK_IMG_PLUMB],
    beforeAfterSamples: [
      {
        id: 'ba_prof7_1',
        titleBN: 'ইলেকট্রিক ওয়্যারিং ও সুইচ বোর্ড ফিনিশিং',
        titleEN: 'Electrical Wiring & Switchboard Finish',
        beforeImage: WORK_IMG_CARP,
        afterImage: WORK_IMG_ELEC,
      },
    ],
    priceList: [
      { service: 'ফ্যান বা লাইট লাগানো', priceFrom: 300 },
      { service: 'এসি সার্ভিসিং', priceFrom: 800 },
      { service: 'ফ্রিজের গ্যাস রিফিল', priceFrom: 2200 },
      { service: 'কম্প্রেসর পরিবর্তন', priceFrom: 2800 }
    ],
    serviceDetails: [
      { categoryKey: 'ac_technician', title: 'এসি', items: ['এসি সার্ভিসিং', 'গ্যাস রিফিল', 'এসি ফিটিং'] },
      { categoryKey: 'fridge_repair', title: 'ফ্রিজ', items: ['ডিপ ফ্রিজ', 'নন-ফ্রস্ট ফ্রিজ'] },
      { categoryKey: 'electrician', title: 'ইলেকট্রিক', items: ['হাউজ ওয়্যারিং', 'সুইচ বোর্ড মেরামত', 'আইপিএস সংযোগ'] }
    ],
    reviews: []
  },
  {
    id: 'prof_8',
    user: 'usr_8',
    fullName: 'MD Tayub Ali',
    phone: '01733777473',
    age: 27,
    gender: 'male',
    locationIndex: 0,
    division: 'Dhaka',
    district: 'Dhaka',
    thana: 'মিরপুর',
    serviceArea: 'মিরপুর',
    serviceAreasList: ['মিরপুর-১০', 'মিরপুর-১', 'মিরপুর-১২', 'পল্লবী', 'কাজীপাড়া', 'শ্যামলী'],
    fullAddress: 'সেকশন-১০, মিরপুর, ঢাকা-১২১৬',
    role: 'worker',
    primaryCategory: 'fridge_repair',
    specialties: ['tv_repair', 'plumber'],
    experienceYears: 3,
    rating: 4.8,
    jobsCompleted: 11,
    bio: 'মিরপুর এলাকায় ৩ বছরের অভিজ্ঞতায় ফ্রিজ, স্মার্ট এলইডি টিভি ও প্লাম্বিং সার্ভিসিং কাজ করি। নির্ধারিত সময়ে নির্ভরযোগ্য ও সাশ্রয়ী সমাধান।',
    socialLinks: {},
    profilePhoto: WORK_IMG_AC,
    slug: 'md-tayub-ali',
    verification: { nidVerified: true, skillVerified: true, trustedWorker: true, premiumUser: false, approved: true, phoneVerified: true, approvedAt: '2026-09-01T11:20:00.000Z' },
    profileViews: 192,
    shareCount: { facebook: 5, whatsapp: 11, messenger: 2, native: 3, total: 21 },
    isPublic: true,
    isActive: true,
    isPremium: true,
    createdAt: '2026-09-01T11:20:00.000Z',
    lastActiveAt: '2026-11-25T16:45:00.000Z',
    workMode: 'home',
    startingPrice: 500,
    visitFee: 200,
    responseTimeText: 'সাধারণত ১৫ মিনিটে উত্তর দেন',
    coverageRadiusKm: 15,
    workingHours: 'শনি–বৃহস্পতি · সকাল ৯টা – রাত ৯টা',
    availableToday: true,
    paymentMethods: ['ক্যাশ', 'বিকাশ', 'নগদ'],
    warrantyText: '৭ দিন',
    supportedBrands: ['Samsung', 'Walton', 'Sony', 'LG', 'Singer', 'Vision'],
    workPhotos: [WORK_IMG_PLUMB, WORK_IMG_CARP, WORK_IMG_AC, WORK_IMG_ELEC],
    beforeAfterSamples: [
      {
        id: 'ba_prof8_1',
        titleBN: 'প্লাম্বিং ও পাইপলাইন রিপিয়ার (আগে ও পরে)',
        titleEN: 'Plumbing & Pipeline Overhaul (Before & After)',
        beforeImage: WORK_IMG_CARP,
        afterImage: WORK_IMG_PLUMB,
      },
    ],
    priceList: [
      { service: 'ফ্রিজ চেকআপ ও মেরামত', priceFrom: 500 },
      { service: 'ফ্রিজের গ্যাস রিফিল', priceFrom: 2400 },
      { service: 'টিভি পাওয়ার বোর্ড মেরামত', priceFrom: 900 },
      { service: 'কল বা বেসিন ঠিক করা', priceFrom: 500 }
    ],
    serviceDetails: [
      { categoryKey: 'fridge_repair', title: 'ফ্রিজ', items: ['ফ্রিজ সার্ভিসিং', 'থার্মোস্ট্যাট পরিবর্তন', 'গ্যাস রিফিল'] },
      { categoryKey: 'tv_repair', title: 'টিভি', items: ['স্মার্ট টিভি', 'এলইডি টিভি ব্যাকলাইট'] },
      { categoryKey: 'plumber', title: 'প্লাম্বিং', items: ['কল ও বেসিন', 'পাইপ লিকেজ মেরামত'] }
    ],
    reviews: []
  },
  {
    id: 'prof_9',
    user: 'usr_9',
    fullName: 'Ac repairing centre',
    phone: '01717968098',
    age: 37,
    gender: 'male',
    locationIndex: 0,
    division: 'Dhaka',
    district: 'Dhaka',
    thana: 'বাড্ডা',
    serviceArea: 'বাড্ডা',
    serviceAreasList: ['বাড্ডা (প্রধান)', 'গুলশান', 'বনানী', 'রামপুরা', 'বারিধারা'],
    fullAddress: 'মধ্য বাড্ডা, প্রগতি সরণি, ঢাকা',
    role: 'worker',
    primaryCategory: 'ac_technician',
    specialties: ['fridge_repair'],
    experienceYears: 14,
    rating: 5.0,
    jobsCompleted: 1,
    bio: '১৪ বছরের অভিজ্ঞতাসম্পন্ন বাড্ডা ও গুলশান এলাকার নির্ভরযোগ্য এসি ও ফ্রিজ মেরামত কেন্দ্র। কমার্শিয়াল ও আবাসিক উভয় ধরনের এসির সার্ভিস দেওয়া হয়।',
    socialLinks: {},
    profilePhoto: WORK_IMG_AC,
    slug: 'ac-repairing-centre',
    verification: { nidVerified: true, skillVerified: true, trustedWorker: true, premiumUser: false, approved: true, phoneVerified: true, approvedAt: '2026-06-15T10:00:00.000Z' },
    profileViews: 178,
    shareCount: { facebook: 4, whatsapp: 9, messenger: 1, native: 1, total: 15 },
    isPublic: true,
    isActive: true,
    isPremium: false,
    createdAt: '2026-06-15T10:00:00.000Z',
    lastActiveAt: '2026-11-22T12:00:00.000Z',
    workMode: 'both',
    startingPrice: 800,
    visitFee: 300,
    responseTimeText: 'সাধারণত ১০ মিনিটে উত্তর দেন',
    coverageRadiusKm: 20,
    workingHours: 'প্রতিদিন · সকাল ৮টা – রাত ১০টা',
    availableToday: true,
    paymentMethods: ['ক্যাশ', 'বিকাশ', 'নগদ'],
    warrantyText: '১০ দিন',
    supportedBrands: ['Gree', 'General', 'Daikin', 'LG', 'Walton', 'Carrier', 'Midea'],
    workPhotos: [WORK_IMG_AC, WORK_IMG_ELEC, WORK_IMG_PLUMB],
    priceList: [
      { service: 'এসি সার্ভিসিং', priceFrom: 800 },
      { service: 'এসি লাগানো', priceFrom: 2000 },
      { service: 'এসির গ্যাস রিফিল', priceFrom: 2200 }
    ],
    serviceDetails: [
      { categoryKey: 'ac_technician', title: 'এসি', items: ['স্প্লিট এসি', 'ক্যাসট এসি', 'ইনভার্টার এসি'] },
      { categoryKey: 'fridge_repair', title: 'ফ্রিজ', items: ['ফ্রিজ মেরামত', 'গ্যাস চার্জিং'] }
    ],
    reviews: [
      {
        id: 'rev_seed_badda',
        reviewerName: 'Tariqul Islam',
        employerCompany: 'বাড্ডা ডায়াগনস্টিক সেন্টার',
        employerRole: 'অপারেশনস ম্যানেজার',
        wouldRecommend: true,
        verifiedHire: true,
        helpfulCount: 4,
        rating: 5,
        comment: 'সময়মতো এসে এসি সুন্দরভাবে সার্ভিসিং করে দিয়েছেন। কমার্শিয়াল ইউনিটের কাজে খুব দক্ষ।',
        createdAt: '2026-09-18T11:00:00.000Z',
        jobTag: 'এসি',
        subRatings: { quality: 5, pricing: 5, punctuality: 5, behavior: 5 }
      }
    ]
  },
  {
    id: 'prof_10',
    user: 'usr_10',
    fullName: 'Mohammad Shamim',
    phone: '01644549105',
    age: 35,
    gender: 'male',
    locationIndex: 0,
    division: 'Dhaka',
    district: 'Dhaka',
    thana: 'খিলগাঁও',
    serviceArea: 'খিলগাঁও',
    serviceAreasList: ['খিলগাঁও (প্রধান)', 'রামপুরা', 'মালিবাগ', 'মগবাজার', 'মতিঝিল', 'ধানমন্ডি'],
    fullAddress: 'তালতলা, খিলগাঁও, ঢাকা-১২১৯',
    role: 'worker',
    primaryCategory: 'ac_technician',
    specialties: ['fridge_repair', 'electrician'],
    experienceYears: 12,
    rating: 5.0,
    jobsCompleted: 2,
    bio: '১২ বছরের অভিজ্ঞতায় খিলগাঁও ও ঢাকা সিটির ভেতর দ্রুত এসি সার্ভিসিং, ওয়্যারিং ও ফ্রিজ মেরামত কাজ করে থাকি।',
    socialLinks: {},
    profilePhoto: WORK_IMG_ELEC,
    slug: 'mohammad-shamim',
    verification: { nidVerified: true, skillVerified: true, trustedWorker: true, premiumUser: false, approved: true, phoneVerified: true, approvedAt: '2026-06-28T14:00:00.000Z' },
    profileViews: 210,
    shareCount: { facebook: 6, whatsapp: 12, messenger: 2, native: 2, total: 22 },
    isPublic: true,
    isActive: true,
    isPremium: false,
    createdAt: '2026-06-28T14:00:00.000Z',
    lastActiveAt: '2026-11-23T18:00:00.000Z',
    workMode: 'home',
    startingPrice: 700,
    visitFee: 300,
    responseTimeText: 'সাধারণত ১০ মিনিটে উত্তর দেন',
    coverageRadiusKm: 20,
    workingHours: 'প্রতিদিন · সকাল ৮টা – রাত ৯টা',
    availableToday: true,
    paymentMethods: ['ক্যাশ', 'বিকাশ', 'রকেট'],
    warrantyText: '৭ দিন',
    supportedBrands: ['Gree', 'Walton', 'LG', 'Samsung', 'General', 'Singer'],
    workPhotos: [WORK_IMG_AC, WORK_IMG_ELEC, WORK_IMG_CARP],
    priceList: [
      { service: 'এসি সার্ভিসিং', priceFrom: 700 },
      { service: 'এসি লাগানো', priceFrom: 2000 },
      { service: 'ফ্যান বা লাইট লাগানো', priceFrom: 300 }
    ],
    serviceDetails: [
      { categoryKey: 'ac_technician', title: 'এসি', items: ['এসি সার্ভিসিং', 'লিকেজ ফিক্স', 'গ্যাস চার্জিং'] },
      { categoryKey: 'electrician', title: 'ইলেকট্রিক', items: ['সার্কিট ব্রেকার', 'ডিস্ট্রিবিউশন বোর্ড'] }
    ],
    reviews: [
      {
        id: 'rev_seed_shamim_1',
        reviewerName: 'Mahmudul Hasan',
        employerCompany: 'তালতলা রেসিডেন্স',
        employerRole: 'ফ্ল্যাট মালিক',
        wouldRecommend: true,
        verifiedHire: true,
        helpfulCount: 5,
        rating: 5,
        comment: 'খুব যত্ন নিয়ে কাজ করেন এবং খরচও সাশ্রয়ী। নির্ধারিত সময়ের আগেই কাজ শেষ করেছেন।',
        createdAt: '2026-10-02T15:30:00.000Z',
        jobTag: 'এসি',
        subRatings: { quality: 5, pricing: 5, punctuality: 5, behavior: 5 }
      }
    ]
  },
  {
    id: 'prof_11',
    user: 'usr_11',
    fullName: 'MD Al Amin Sarker',
    phone: '01733777473',
    age: 29,
    gender: 'male',
    locationIndex: 0,
    division: 'Dhaka',
    district: 'Dhaka',
    thana: 'মিরপুর',
    serviceArea: 'মিরপুর',
    serviceAreasList: ['মিরপুর (প্রধান)', 'শ্যামলী', 'আদাবর', 'মোহাম্মদপুর', 'উত্তরা'],
    fullAddress: 'মিরপুর-১, মাজার রোড, ঢাকা-১২১৬',
    role: 'worker',
    primaryCategory: 'ac_technician',
    specialties: ['fridge_repair', 'washing_machine'],
    experienceYears: 5,
    rating: 5.0,
    jobsCompleted: 4,
    bio: 'মিরপুর ও শ্যামলী অঞ্চলে এসি, ফ্রিজ ও ওয়াশিং মেশিন সার্ভিসিংয়ের নির্ভরযোগ্য টেকনিশিয়ান।',
    socialLinks: {},
    profilePhoto: WORK_IMG_AC,
    slug: 'md-al-amin-sarker',
    verification: { nidVerified: true, skillVerified: true, trustedWorker: true, premiumUser: false, approved: true, phoneVerified: true, approvedAt: '2026-07-22T15:30:00.000Z' },
    profileViews: 268,
    shareCount: { facebook: 9, whatsapp: 15, messenger: 3, native: 4, total: 31 },
    isPublic: true,
    isActive: true,
    isPremium: false,
    createdAt: '2026-07-22T15:30:00.000Z',
    lastActiveAt: '2026-11-25T14:20:00.000Z',
    workMode: 'both',
    startingPrice: 600,
    visitFee: 250,
    responseTimeText: 'সাধারণত ৮ মিনিটে উত্তর দেন',
    coverageRadiusKm: 18,
    workingHours: 'প্রতিদিন · সকাল ৮টা – রাত ১০টা',
    availableToday: true,
    paymentMethods: ['ক্যাশ', 'বিকাশ', 'নগদ'],
    warrantyText: '৭ দিন',
    supportedBrands: ['Gree', 'LG', 'Walton', 'Samsung', 'Midea', 'Haier'],
    workPhotos: [WORK_IMG_AC, WORK_IMG_PLUMB, WORK_IMG_ELEC],
    priceList: [
      { service: 'এসি সার্ভিসিং', priceFrom: 600 },
      { service: 'ওয়াশিং মেশিন সার্ভিসিং', priceFrom: 800 },
      { service: 'ফ্রিজের গ্যাস রিফিল', priceFrom: 2400 }
    ],
    serviceDetails: [
      { categoryKey: 'ac_technician', title: 'এসি', items: ['স্প্লিট এসি', 'ইনভার্টার এসি', 'গ্যাস রিফিল'] },
      { categoryKey: 'washing_machine', title: 'ওয়াশিং মেশিন', items: ['ড্রাম ক্লিনিং', 'মোটর ও ড্রেন পাম্প'] }
    ],
    reviews: [
      {
        id: 'rev_seed_alamin_1',
        reviewerName: 'Nadia Chowdhury',
        employerCompany: 'মিরপুর-১ গৃহস্থালি সেবা',
        employerRole: 'নিয়োগদাতা',
        wouldRecommend: true,
        verifiedHire: true,
        helpfulCount: 3,
        rating: 5,
        comment: 'দ্রুত এসে ওয়াশিং মেশিনের সমস্যা ঠিক করে দিয়েছেন। ব্যবহার খুবই ভদ্র ও পেশাদার।',
        createdAt: '2026-10-08T10:15:00.000Z',
        jobTag: 'ওয়াশিং মেশিন',
        subRatings: { quality: 5, pricing: 5, punctuality: 5, behavior: 5 }
      }
    ]
  },
  {
    id: 'prof_1',
    user: 'usr_1',
    fullName: 'ডা. মাসুদ রানা (Dr. Masud Rana)',
    phone: '01644549105',
    age: 42,
    gender: 'male',
    locationIndex: 0,
    division: 'Khulna',
    district: 'Kushtia',
    thana: 'কুষ্টিয়া সদর',
    serviceArea: 'কুষ্টিয়া সদর',
    serviceAreasList: ['কুষ্টিয়া সদর (প্রধান)', 'মজমপুর', 'ভেড়ামারা', 'কুমারখালী'],
    fullAddress: 'হাসপাতাল মোড়, কুষ্টিয়া সদর, কুষ্টিয়া',
    role: 'doctor',
    primaryCategory: 'general_physician',
    specialties: ['healthcare', 'emergency_services'],
    experienceYears: 15,
    rating: 4.9,
    jobsCompleted: 340,
    bio: 'আমি কুষ্টিয়া সদর এলাকার একজন অভিজ্ঞ সাধারণ চিকিৎসক। বিগত ১৫ বছর ধরে আমি কুষ্টিয়া জেনারেল হাসপাতাল এবং আমার নিজস্ব চেম্বারে কুষ্টিয়ার সাধারণ মানুষকে আন্তরিক ও সুদক্ষ চিকিৎসা সেবা প্রদান করে আসছি। যেকোনো জরুরি স্বাস্থ্য পরামর্শ বা সেবার জন্য বিনা দ্বিধায় যোগাযোগ করুন।',
    socialLinks: { facebook: 'https://facebook.com/drmasud', website: 'https://masud-health.com.bd' },
    profilePhoto: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?q=80&w=200&auto=format&fit=crop',
    slug: 'dr-masud-rana',
    verification: { nidVerified: true, skillVerified: true, trustedWorker: true, premiumUser: true, approved: true, phoneVerified: true, approvedAt: '2026-02-14T09:00:00.000Z' },
    profileViews: 1240,
    shareCount: { facebook: 45, whatsapp: 52, messenger: 12, native: 15, total: 124 },
    isPublic: true,
    isActive: true,
    isPremium: true,
    createdAt: '2026-02-14T09:00:00.000Z',
    lastActiveAt: '2026-11-25T10:00:00.000Z',
    workMode: 'both',
    startingPrice: 500,
    visitFee: 500,
    responseTimeText: 'সাধারণত ১৫ মিনিটে উত্তর দেন',
    coverageRadiusKm: 20,
    workingHours: 'প্রতিদিন · বিকাল ৪টা – রাত ৯টা',
    availableToday: true,
    paymentMethods: ['ক্যাশ', 'বিকাশ', 'নগদ'],
    trainingCert: 'MBBS (DMC), BMDC Reg.',
    priceList: [
      { service: 'চেম্বার কনসাল্টেশন', priceFrom: 500 },
      { service: 'হোম ভিজিট চিকিৎসা', priceFrom: 1200 }
    ],
    serviceDetails: [
      { categoryKey: 'general_physician', title: 'মেডিসিন ও স্বাস্থ্যসেবা', items: ['সাধারণ রোগ চিকিৎসা', 'প্রেসক্রিপশন ও ফলোআপ', 'হোম ভিজিট'] }
    ]
  },
  {
    id: 'prof_2',
    user: 'usr_2',
    fullName: 'জেসমিন আক্তার (Jesmin Akter)',
    phone: '01733777473',
    age: 28,
    gender: 'female',
    locationIndex: 5,
    division: 'Khulna',
    district: 'Kushtia',
    thana: 'ভেড়ামারা',
    serviceArea: 'ভেড়ামারা ও রথপাড়া',
    serviceAreasList: ['ভেড়ামারা', 'রথপাড়া', 'বাহাদুরপুর'],
    fullAddress: 'মধ্যবাজার, কর্মকার রোড, ভেড়ামারা, কুষ্টিয়া',
    role: 'worker',
    primaryCategory: 'tailoring',
    specialties: ['beauty_fashion'],
    experienceYears: 6,
    rating: 4.8,
    jobsCompleted: 180,
    bio: 'ভেড়ামারা অঞ্চলের একজন পেশাদার দর্জি ও ফ্যাশন ডিজাইনার। আমি কুটির শিল্প ও মেয়েদের আধুনিক পোশাক তৈরির দীর্ঘ ৬ বছরের অভিজ্ঞতা সম্পন্ন। সঠিক মাপ ও সময়মতো কাজ বুঝিয়ে দেওয়া আমার মূল বৈশিষ্ট্য।',
    socialLinks: { facebook: 'https://facebook.com/jesmintailor' },
    profilePhoto: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=200&auto=format&fit=crop',
    slug: 'jesmin-tailoring',
    verification: { nidVerified: true, skillVerified: true, trustedWorker: true, premiumUser: false, approved: true, phoneVerified: true, approvedAt: '2026-03-02T10:00:00.000Z' },
    profileViews: 412,
    shareCount: { facebook: 12, whatsapp: 19, messenger: 5, native: 4, total: 40 },
    isPublic: true,
    isActive: true,
    isPremium: false,
    createdAt: '2026-03-02T10:00:00.000Z',
    lastActiveAt: '2026-11-24T17:00:00.000Z',
    workMode: 'shop',
    startingPrice: 350,
    coverageRadiusKm: 10,
    workingHours: 'শনি–বৃহস্পতি · সকাল ১০টা – রাত ৮টা',
    availableToday: true,
    paymentMethods: ['ক্যাশ', 'বিকাশ', 'নগদ'],
    priceList: [
      { service: 'থ্রি-পিস সেলাই', priceFrom: 450 },
      { service: 'ব্লাউজ ও কাস্টম ড্রেস', priceFrom: 350 }
    ],
    serviceDetails: [
      { categoryKey: 'tailoring', title: 'দর্জি ও বুটিক', items: ['মেয়েদের থ্রি-পিস', 'ব্লাউজ ও গাউন', 'কাস্টম ইউনিফর্ম'] }
    ]
  },
  {
    id: 'prof_3',
    user: 'usr_3',
    fullName: 'আব্দুর রহিম (Rahim Uddin)',
    phone: '01717968098',
    age: 35,
    gender: 'male',
    locationIndex: 6,
    division: 'Khulna',
    district: 'Khulna',
    thana: 'খুলনা সদর',
    serviceArea: 'খুলনা সিটি কর্পোরেশন এলাকা',
    serviceAreasList: ['খুলনা সদর', 'সোনাডাঙ্গা', 'খালিশপুর', 'দৌলতপুর'],
    fullAddress: 'শিববাড়ি মোড়, খুলনা সদর, খুলনা',
    role: 'worker',
    primaryCategory: 'electrician',
    specialties: ['ac_technician', 'emergency_services'],
    experienceYears: 8,
    rating: 4.7,
    jobsCompleted: 215,
    bio: 'হাউজ ওয়্যারিং, থ্রি-ফেজ ব্যালেন্সিং, এসি রিপেয়ার ও সব ধরণের ইলেকট্রিক যন্ত্রাংশ মেরামত করার সুদক্ষ মিস্ত্রি। আমি খুলনা শহরের যেকোনো এলাকাতেই হোম সার্ভিস দিয়ে থাকি। সততা এবং কাজের গুণগত মান আমার প্রথম লক্ষ্য।',
    socialLinks: {},
    profilePhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop',
    slug: 'rahim-electrician-khulna',
    verification: { nidVerified: true, skillVerified: true, trustedWorker: false, premiumUser: false, approved: true, phoneVerified: true, approvedAt: '2026-03-20T11:00:00.000Z' },
    profileViews: 320,
    shareCount: { facebook: 8, whatsapp: 10, messenger: 2, native: 3, total: 23 },
    isPublic: true,
    isActive: true,
    isPremium: false,
    createdAt: '2026-03-20T11:00:00.000Z',
    lastActiveAt: '2026-11-24T12:00:00.000Z',
    workMode: 'home',
    startingPrice: 300,
    visitFee: 200,
    responseTimeText: 'সাধারণত ১০ মিনিটে উত্তর দেন',
    coverageRadiusKm: 20,
    workingHours: 'প্রতিদিন · সকাল ৮টা – রাত ১০টা',
    availableToday: true,
    paymentMethods: ['ক্যাশ', 'বিকাশ', 'নগদ'],
    warrantyText: '৭ দিন',
    workPhotos: [WORK_IMG_ELEC, WORK_IMG_AC, WORK_IMG_PLUMB],
    priceList: [
      { service: 'ফ্যান বা লাইট লাগানো', priceFrom: 300 },
      { service: 'সুইচ বা সকেট ঠিক করা', priceFrom: 300 },
      { service: 'আইপিএস সংযোগ ও মেরামত', priceFrom: 800 }
    ],
    serviceDetails: [
      { categoryKey: 'electrician', title: 'ইলেকট্রিক ওয়্যারিং', items: ['হাউজ ওয়্যারিং', 'থ্রি-ফেজ লাইন', 'আইপিএস ও সাব-মিটার'] }
    ]
  },
  {
    id: 'prof_4',
    user: 'usr_4',
    fullName: 'অমিত কুমার বিশ্বাস (Amit Kumar)',
    phone: '01644549105',
    age: 38,
    gender: 'male',
    locationIndex: 3,
    division: 'Khulna',
    district: 'Kushtia',
    thana: 'মিরপুর',
    serviceArea: 'মিরপুর ও ভেড়ামারা',
    serviceAreasList: ['মিরপুর', 'ভেড়ামারা', 'কুষ্টিয়া সদর'],
    fullAddress: 'মিরপুর বাজার রোড, কুষ্টিয়া',
    role: 'contractor',
    primaryCategory: 'civil_engineer',
    specialties: ['construction', 'land_services'],
    experienceYears: 11,
    rating: 4.9,
    jobsCompleted: 42,
    bio: 'বাণিজ্যিক ও আবাসিক ভবন নির্মাণ ও ড্রয়িং-ডিজাইন কাজের প্রকৌশলী ও ঠিকাদার। ডিজাইন থেকে শুরু করে রাজমিস্ত্রি পরিচালনা ও সম্পূর্ণ রাজকীয় বাড়ি বুঝিয়ে দেওয়ার নির্ভরযোগ্য প্রতিষ্ঠান। মিরপুর ও বিআরবি ক্যাবলস সংলগ্ন অঞ্চলে কাজ করে থাকি।',
    socialLinks: { linkedin: 'https://linkedin.com/in/amitengineer', website: 'https://amitconstruction.bd' },
    profilePhoto: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=200&auto=format&fit=crop',
    slug: 'amit-civil-engineer',
    verification: { nidVerified: true, skillVerified: true, trustedWorker: true, premiumUser: true, approved: true, phoneVerified: true, approvedAt: '2026-04-05T10:30:00.000Z' },
    profileViews: 852,
    shareCount: { facebook: 34, whatsapp: 41, messenger: 10, native: 8, total: 93 },
    isPublic: true,
    isActive: true,
    isPremium: true,
    createdAt: '2026-04-05T10:30:00.000Z',
    lastActiveAt: '2026-11-25T09:00:00.000Z',
    workMode: 'both',
    startingPrice: 2000,
    visitFee: 500,
    coverageRadiusKm: 40,
    workingHours: 'প্রতিদিন · সকাল ৮টা – সন্ধ্যা ৭টা',
    availableToday: true,
    paymentMethods: ['ক্যাশ', 'ব্যাংক ট্রান্সফার', 'বিকাশ'],
    trainingCert: 'B.Sc in Civil Engineering',
    workPhotos: [WORK_IMG_CARP, WORK_IMG_ELEC, WORK_IMG_PLUMB],
    priceList: [
      { service: 'বিল্ডিং ড্রয়িং ও সয়েল টেস্ট পরামর্শ', priceFrom: 2000 },
      { service: 'সাইট সুপারভিশন', priceFrom: 5000 }
    ],
    serviceDetails: [
      { categoryKey: 'civil_engineer', title: 'নির্মাণ ও ইঞ্জিনিয়ারিং', items: ['ভবন নকশা ও প্ল্যান', 'সুপারভিশন', 'রেনোভেশন কন্ট্রাক্ট'] }
    ]
  },
  {
    id: 'prof_5',
    user: 'usr_5',
    fullName: 'কেয়ার ফার্মা (Care Pharmacy)',
    phone: '01733777473',
    age: 32,
    gender: 'other',
    locationIndex: 0,
    division: 'Khulna',
    district: 'Kushtia',
    thana: 'কুষ্টিয়া সদর',
    serviceArea: 'কুষ্টিয়া জেলা',
    serviceAreasList: ['কুষ্টিয়া সদর', 'হাসপাতাল গেট', 'মজমপুর'],
    fullAddress: 'সদর হাসপাতাল গেট, কুষ্টিয়া',
    role: 'business',
    primaryCategory: 'pharmacy_medicine',
    specialties: ['grocery_retail', 'emergency_services'],
    experienceYears: 5,
    rating: 4.9,
    jobsCompleted: 850,
    bio: 'কুষ্টিয়া সদর হাসপাতালের সম্মুখে অবস্থিত একটি বিশ্বস্ত ফার্মেসী ও মেডিসিন শপ। আমরা ২৪ ঘণ্টাই কুষ্টিয়ার মানুষের সুবিধার্থে জরুরি জীবন রক্ষাকারী ইনজেকশন, ল্যাব টেস্ট পরামর্শ ও মেডিসিন হোম ডেলিভারির সাহায্য করে থাকি।',
    socialLinks: { facebook: 'https://facebook.com/carepharmacykushtia' },
    profilePhoto: 'https://images.unsplash.com/photo-1586015555751-63bb77f4322a?q=80&w=200&auto=format&fit=crop',
    slug: 'care-pharmacy-med',
    verification: { nidVerified: true, skillVerified: true, trustedWorker: true, premiumUser: true, approved: true, phoneVerified: true, approvedAt: '2026-04-18T12:00:00.000Z' },
    profileViews: 990,
    shareCount: { facebook: 50, whatsapp: 30, messenger: 15, native: 12, total: 107 },
    isPublic: true,
    isActive: true,
    isPremium: true,
    createdAt: '2026-04-18T12:00:00.000Z',
    lastActiveAt: '2026-11-26T08:00:00.000Z',
    workMode: 'both',
    startingPrice: 100,
    coverageRadiusKm: 15,
    workingHours: 'প্রতিদিন · ২৪ ঘণ্টা খোলা',
    availableToday: true,
    paymentMethods: ['ক্যাশ', 'বিকাশ', 'নগদ', 'রকেট'],
    priceList: [
      { service: 'জরুরি মেডিসিন হোম ডেলিভারি', priceFrom: 100 }
    ],
    serviceDetails: [
      { categoryKey: 'pharmacy_medicine', title: 'ফার্মেসি ও জরুরি সেবা', items: ['প্রেসক্রিপশন মেডিসিন', 'অক্সিজেন ও ইনজেকশন সাপ্লাই'] }
    ]
  },
  {
    id: 'prof_12',
    user: 'usr_12',
    fullName: 'রাফি আহমেদ (শিক্ষার্থী ও শিক্ষানবিশ)',
    phone: '01717968098',
    age: 21,
    gender: 'male',
    locationIndex: 0,
    division: 'Khulna',
    district: 'Kushtia',
    thana: 'কুষ্টিয়া সদর',
    serviceArea: 'কুষ্টিয়া সদর ও ভেড়ামারা',
    serviceAreasList: ['কুষ্টিয়া সদর', 'মজমপুর', 'ভেড়ামারা'],
    fullAddress: 'মজমপুর গেট, কুষ্টিয়া',
    role: 'worker',
    primaryCategory: 'apprentice_helper',
    subCategories: ['ইলেকট্রিক্যাল হেল্পার', 'এসি টেকনিশিয়ান হেল্পার', 'পার্সেল ডেলিভারি'],
    specialties: ['delivery', 'electrician'],
    experienceYears: 1,
    rating: 4.9,
    jobsCompleted: 14,
    bio: 'কুষ্টিয়া পলিটেকনিকের শিক্ষার্থী। দুপুর ২টার পর থেকে রাত ৯টা পর্যন্ত এবং শুক্র-শনিবার সিনিয়র এসি বা ইলেকট্রিক মিস্ত্রির সাথে হেল্পার/জোগালি হিসেবে কাজ করতে ও শিখতে আগ্রহী। পাশাপাশি নিজস্ব বাইসাইকেলে লোকাল পার্সেল ডেলিভারি করি।',
    profilePhoto: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=200&auto=format&fit=crop',
    slug: 'rafi-ahmed-apprentice',
    verification: {
      nidVerified: true,
      skillVerified: true,
      trustedWorker: false,
      premiumUser: false,
      referenceVerified: true,
      trainedBadge: true,
      approved: true,
      phoneVerified: true,
      approvedAt: '2026-10-14T10:00:00.000Z',
    },
    employmentStatus: 'student',
    availableShifts: ['afternoon_evening', 'weekend_only'],
    ownAssets: ['bicycle', 'smartphone'],
    preferredWorkTypes: ['apprentice_learn', 'delivery_field'],
    apprenticeMode: true,
    apprenticeDailyWage: '৳৪৫০–৳৫৫০ / দিন',
    referenceName: 'মোঃ কামাল আহমেদ',
    referencePhone: '01711000000',
    referenceRelation: 'father_guardian',
    trainingCenterName: 'যুব উন্নয়ন অধিদপ্তর (ইলেকট্রিক্যাল বেসিক), কুষ্টিয়া',
    trainingCert: 'যুব উন্নয়ন অধিদপ্তর প্রাথমিক প্রশিক্ষণ',
    profileViews: 145,
    shareCount: { facebook: 8, whatsapp: 11, messenger: 4, native: 2, total: 25 },
    isPublic: true,
    isActive: true,
    isPremium: false,
    createdAt: '2026-10-12T09:00:00.000Z',
    lastActiveAt: '2026-11-28T14:00:00.000Z',
    workMode: 'home',
    startingPrice: 450,
    coverageRadiusKm: 12,
    workingHours: 'বিকাল ২টা – রাত ৯টা ও শুক্র-শনি',
    availableToday: true,
    responseTimeText: 'দ্রুত উত্তর দেন',
    paymentMethods: ['ক্যাশ', 'বিকাশ', 'নগদ'],
    priceList: [
      { service: 'মিস্ত্রি সহায়তা / শিক্ষানবিশ (১ দিন)', priceFrom: 500 },
      { service: 'স্থানীয় পার্সেল / বাজার ডেলিভারি', priceFrom: 100 }
    ]
  },
  {
    id: 'prof_13',
    user: 'usr_13',
    fullName: 'তানভীর হাসান (পার্ট-টাইম ও ইভেন্ট টিম)',
    phone: '01644549105',
    age: 22,
    gender: 'male',
    locationIndex: 1,
    division: 'Dhaka',
    district: 'Dhaka',
    thana: 'Mirpur',
    serviceArea: 'মিরপুর, উত্তরা ও ধানমন্ডি',
    serviceAreasList: ['মিরপুর-১০', 'উত্তরা', 'ধানমন্ডি'],
    fullAddress: 'মিরপুর ১০, ঢাকা',
    role: 'worker',
    primaryCategory: 'event_catering',
    subCategories: ['বিয়ে/অনুষ্ঠানের ভলান্টিয়ার', 'গেস্ট রিসিপশন', 'সেলস অ্যাসিস্ট্যান্ট', 'ফেসবুক পেজ মডারেটর'],
    specialties: ['shop_office_support', 'digital_micro_work'],
    experienceYears: 1,
    rating: 4.8,
    jobsCompleted: 19,
    bio: 'স্নাতক পর্যায়ের শিক্ষার্থী। বিয়ে ও কর্পোরেট ইভেন্টে ভলান্টিয়ার/গেস্ট রিসিপশন, শোরুমে সেলস/স্টক সহায়তা এবং বাসা থেকে স্মার্টফোন/ল্যাপটপে ফেসবুক পেজ মডারেটরের পার্ট-টাইম কাজ করি।',
    profilePhoto: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?q=80&w=200&auto=format&fit=crop',
    slug: 'tanvir-hasan-parttime',
    verification: {
      nidVerified: true,
      skillVerified: false,
      trustedWorker: false,
      premiumUser: false,
      referenceVerified: true,
      trainedBadge: true,
      approved: true,
      phoneVerified: true,
      approvedAt: '2026-10-20T12:00:00.000Z',
    },
    employmentStatus: 'student',
    availableShifts: ['afternoon_evening', 'weekend_only'],
    ownAssets: ['smartphone', 'laptop'],
    preferredWorkTypes: ['event_support', 'office_showroom'],
    apprenticeMode: false,
    referenceName: 'জাহিদুল ইসলাম',
    referencePhone: '01722000000',
    referenceRelation: 'elder_sibling',
    trainingCenterName: 'টিটিসি ডিজিটাল ও অফিস সাপোর্ট ওয়ার্কশপ',
    trainingCert: 'কম্পিউটার ও কাস্টমার সার্ভিস বেসিক',
    profileViews: 190,
    shareCount: { facebook: 10, whatsapp: 14, messenger: 3, native: 5, total: 32 },
    isPublic: true,
    isActive: true,
    isPremium: false,
    createdAt: '2026-10-18T11:30:00.000Z',
    lastActiveAt: '2026-11-29T16:00:00.000Z',
    workMode: 'both',
    startingPrice: 500,
    coverageRadiusKm: 18,
    workingHours: 'বিকাল ও শুক্র-শনি ফুল ডে',
    availableToday: true,
    responseTimeText: '১০ মিনিটে উত্তর দেন',
    paymentMethods: ['ক্যাশ', 'বিকাশ', 'নগদ', 'রকেট'],
    priceList: [
      { service: 'ইভেন্ট ভলান্টিয়ার / রিসিপশন (১ দিন)', priceFrom: 600 },
      { service: 'শোরুম/স্টক পার্ট-টাইম সাপোর্ট', priceFrom: 500 }
    ]
  }
];

const SEED_JOBS: Record<string, Job> = {
  job_1: {
    id: 'job_1',
    userId: 'usr_3',
    title: 'জরুরি বাড়ির ওয়্যারিং এবং ফ্যান ইনস্টলেশন',
    description: 'আমার নতুন তৈরি দোতলা বাড়ির জন্য সম্পূর্ণ হাউজ ওয়্যারিং করতে হবে। রাজমিস্ত্রির পাইপ ড্রয়িং করা শেষ। ৮টি ফ্যান ও ৪২টি লাইট পয়েন্ট বসাতে হবে। খুলনার দক্ষ ইলেকট্রিশিয়ান প্রয়োজন।',
    category: 'electrician',
    jobType: 'standard',
    division: 'Khulna',
    district: 'Khulna',
    serviceArea: 'খুলনা সদর',
    budget: '২৫,০০০ টাকা',
    contactPhone: '01811223344',
    contactEmail: 'rahim.electrician@manpowerhub.com',
    postedByName: 'নূর কনস্ট্রাকশন গ্রুপ',
    createdAt: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(),
    status: 'open'
  },
  job_2: {
    id: 'job_2',
    userId: 'usr_2',
    title: '৫০ সেট কাস্টম কারখানার ইউনিফর্ম সেলাই',
    description: 'আমাদের ভেড়ামারা ডেকোরেশন কারখানার জন্য ৫০ সেট নতুন কটন ইউনিফর্ম সেলাই করা আবশ্যক। ডিজাইন ও কাপড় আমরা সরবরাহ করব। গুণগত সেলাই সম্পন্ন কর্মী আবশ্যক।',
    category: 'tailoring',
    jobType: 'standard',
    division: 'Khulna',
    district: 'Kushtia',
    serviceArea: 'ভেড়ামারা',
    budget: '১৫,০০০ টাকা',
    contactPhone: '01998765432',
    contactEmail: 'jesmin.tailor@manpowerhub.com',
    postedByName: 'এপেক্স ফ্যাশন ভেড়ামারা',
    createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    status: 'open'
  },
  job_3: {
    id: 'job_3',
    userId: 'usr_5',
    title: 'শুক্রবারের অনুষ্ঠানে ৫ জন ভলান্টিয়ার ও সার্ভিং কর্মী প্রয়োজন',
    description: 'কুষ্টিয়া সদর কমিউনিটি সেন্টারে বিয়ের অনুষ্ঠানে অতিথি রিসিপশন ও খাবার পরিবেশনে সহযোগিতার জন্য ৫ জন চটপটে শিক্ষার্থী বা পার্ট-টাইম কর্মী প্রয়োজন। দুপুর ও রাতের খাবার সাথে দেওয়া হবে।',
    category: 'event_catering',
    jobType: 'daily_gig',
    shiftSlot: 'afternoon_evening',
    workersNeeded: 5,
    durationText: '১ দিন (বিকাল ২টা – রাত ১০টা)',
    division: 'Khulna',
    district: 'Kushtia',
    serviceArea: 'মজমপুর, কুষ্টিয়া সদর',
    budget: 'দৈনিক ৬০০ টাকা + খাবার',
    contactPhone: '01733777473',
    contactEmail: 'care.pharmacy@manpowerhub.com',
    postedByName: 'রহমান কমিউনিটি ইভেন্টস',
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    status: 'open'
  },
  job_4: {
    id: 'job_4',
    userId: 'usr_6',
    title: 'এসি সার্ভিসিং ও ইলেকট্রিক কাজে ১ জন শিক্ষানবিশ (হেল্পার) প্রয়োজন',
    description: 'আমাদের সিনিয়র এসি টেকনিশিয়ানের সাথে কাজ শেখা ও টুলস সহায়তার জন্য একজন তরুণ হেল্পার প্রয়োজন। আগের অভিজ্ঞতা না থাকলেও চলবে, কাজ শেখার আগ্রহ থাকতে হবে।',
    category: 'apprentice_helper',
    jobType: 'apprentice_pair',
    shiftSlot: 'anytime_fulltime',
    workersNeeded: 1,
    durationText: 'দৈনিক / সাপ্তাহিক (কাজ শেখার সুযোগ)',
    division: 'Khulna',
    district: 'Kushtia',
    serviceArea: 'ভেড়ামারা ও কুষ্টিয়া সদর',
    budget: 'দৈনিক ৫০০ টাকা',
    contactPhone: '01717968098',
    contactEmail: 'acfridge@manpowerhub.com',
    postedByName: 'এসি ফ্রিজ সার্ভিসিং সেন্টার',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    status: 'open'
  }
};

class DBStore {
  public schema!: Schema;
  private db: admin.firestore.Firestore | null = adminDb;
  public activityLogs: { id: string; name: string; actionBn: string; actionEn: string; time: string; timestamp: number }[] = [
    {
      id: 'log_seed_1',
      name: 'আলী হাসান (Ali Hasan)',
      actionBn: 'নতুন দক্ষ ইলেকট্রিশিয়ান হিশেবে জয়েন করেছেন',
      actionEn: 'registered as a new skilled Electrician',
      time: '১ মিনিট আগে',
      timestamp: Date.now() - 60000
    },
    {
      id: 'log_seed_2',
      name: 'সালাম এন্টারপ্রাইজ (Salam)',
      actionBn: 'নতুন রাজমিস্ত্রি সহযোগী কাজের অফার পোস্ট করেছেন',
      actionEn: 'posted a masonry assistant job opening',
      time: '১০ মিনিট আগে',
      timestamp: Date.now() - 600000
    },
    {
      id: 'log_seed_3',
      name: 'সিস্টেম এডমিন (System Admin)',
      actionBn: 'ডা. মাসুদ রানা এর আইডি ভেরিফিকেশন সম্পন্ন করেছেন',
      actionEn: 'approved identity verification of Dr. Masud Rana',
      time: '৩২ মিনিট আগে',
      timestamp: Date.now() - 32 * 60000
    }
  ];

  public addActivityLog(name: string, actionBn: string, actionEn: string) {
    const id = `log_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const newLog = {
      id,
      name,
      actionBn,
      actionEn,
      time: 'এইমাত্র',
      timestamp: Date.now()
    };
    this.activityLogs.unshift(newLog);
    if (this.activityLogs.length > 30) {
      this.activityLogs = this.activityLogs.slice(0, 30);
    }
  }

  constructor() {
    this.init();
    const lockPath = path.join(DATA_DIR, 'reset_trigger.lock');
    if (fs.existsSync(lockPath)) {
      console.log('🚨 Python manual reset lockfile discovered! Triggering clean database purge and synchronization...');
      this.wipeAndRebuildDbFromLock(lockPath);
    } else {
      this.syncFromFirestore();
    }
  }

  private async clearFirestoreCollections() {
    if (!this.db) return;
    try {
      console.log('🧹 Wiping all Firestore collections because of a Python manual database reset lock...');
      const collections = ['users', 'profiles', 'jobs', 'analytics', 'outreachLeads', 'outreachCampaigns'];
      for (const colName of collections) {
        const snap = await this.db.collection(colName).get();
        if (snap.size > 0) {
          const batch = this.db.batch();
          snap.forEach((doc) => {
            batch.delete(doc.ref);
          });
          await batch.commit();
          console.log(`🧹 Wiped Firestore collection: ${colName}`);
        }
      }
      console.log('✅ Firestore wipe completed successfully!');
    } catch (err: any) {
      console.error('Failed to wipe Firestore collections:', err.message || err);
    }
  }

  public async wipeAndRebuildDbFromLock(lockPath: string) {
    if (this.db) {
      await this.clearFirestoreCollections();
    }
    try {
      if (fs.existsSync(lockPath)) {
        fs.unlinkSync(lockPath);
        console.log('🔓 Removed reset lockfile successfully.');
      }
    } catch (e: any) {
      console.error('Error removing lockfile:', e.message);
    }
    // Now upload our local db.json data directly to Firestore
    await this.syncToFirestore();
    console.log('🎉 Successfully rebuilt both local DB and Cloud Firestore with clean reset data!');
  }

  private init() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    const initialSchema: Schema = {
      users: SEED_USERS.reduce((acc, u) => ({ ...acc, [u.id]: u }), {}),
      profiles: SEED_PROFILES.reduce((acc, p) => ({ ...acc, [p.id]: p }), {}),
      jobs: SEED_JOBS,
      conversations: {},
      chatMessages: {},
      orders: {},
      b2bRequests: {},
      callbackRequests: {},
      analytics: {
        dailyVisitors: {},
        registrations: {}
      },
      outreachLeads: {},
      outreachCampaigns: {},
      siteSettings: JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS))
    };

    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(initialSchema, null, 2), 'utf-8');
      this.schema = initialSchema;
    } else {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.schema = JSON.parse(raw);

        // Ensure backward compatibility extensions
        if (!this.schema.jobs) {
          this.schema.jobs = SEED_JOBS;
        }
        // Normalize any legacy "কারিগর" phrasing in persisted jobs/profiles/settings to "কর্মী"
        const replaceWorkerTerm = (val: string) =>
          val
            .replace(/mিরপুর/gi, 'মিরপুর')
            .replace(/কারিগরদের/g, 'কর্মীদের')
            .replace(/কারিগররাই/g, 'কর্মীরাই')
            .replace(/কারিগররা/g, 'কর্মীরা')
            .replace(/কারিগরকে/g, 'কর্মীকে')
            .replace(/কারিগরের/g, 'কর্মীর')
            .replace(/কারিগর/g, 'কর্মী');

        Object.values(this.schema.jobs).forEach((j) => {
          if (j?.description) j.description = replaceWorkerTerm(j.description);
          if (j?.title) j.title = replaceWorkerTerm(j.title);
          if (j?.serviceArea) j.serviceArea = replaceWorkerTerm(j.serviceArea);
        });
        Object.values(this.schema.profiles || {}).forEach((p) => {
          if (p?.bio) p.bio = replaceWorkerTerm(p.bio);
          if (p?.serviceArea) p.serviceArea = replaceWorkerTerm(p.serviceArea);
          if (p?.thana) p.thana = replaceWorkerTerm(p.thana);
        });
        if (!this.schema.conversations) {
          this.schema.conversations = {};
        }
        if (!this.schema.chatMessages) {
          this.schema.chatMessages = {};
        }
        if (!this.schema.orders) {
          this.schema.orders = {};
        }
        if (!this.schema.b2bRequests) {
          this.schema.b2bRequests = {};
        }
        if (!this.schema.callbackRequests) {
          this.schema.callbackRequests = {};
        }
        if (!this.schema.outreachLeads) {
          this.schema.outreachLeads = {};
        }
        if (!this.schema.outreachCampaigns) {
          this.schema.outreachCampaigns = {};
        }
        if (!this.schema.siteSettings) {
          this.schema.siteSettings = JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS));
        } else {
          const s = this.schema.siteSettings;
          const cleanSettings: any = { ...s };
          const cleanBulkNumbers = (val: string) =>
            replaceWorkerTerm(val)
              .replace(/১০০\s*[–-]\s*২০০\s*(জন)?/g, 'বাল্ক')
              .replace(/100\s*[–-]\s*200\s*/g, 'Bulk ');
          Object.keys(cleanSettings).forEach((k) => {
            if (typeof cleanSettings[k] === 'string') {
              cleanSettings[k] = cleanBulkNumbers(cleanSettings[k]);
            }
          });
          // Ensure BN mission fields stay in Bengali even if legacy English text was saved
          if (cleanSettings.missionKickerBN && !/[\u0980-\u09FF]/.test(cleanSettings.missionKickerBN)) {
            cleanSettings.missionKickerBN = DEFAULT_SITE_SETTINGS.missionKickerBN;
          }
          // Merge missing canonical categories & upgrade entry-level category groups/subCategories cleanly
          const existingCats: CmsCategoryItem[] = Array.isArray(cleanSettings.dynamicCategories)
            ? cleanSettings.dynamicCategories
            : [];
          const canonicalByKey = new Map(DEFAULT_DYNAMIC_CATEGORIES.map((c) => [c.key, c]));
          const mergedCats = normalizeCategoriesList([
            ...existingCats.map((c) => {
              const canonical = canonicalByKey.get(c.key);
              const isYouthKey = ENTRY_LEVEL_CATEGORY_KEYS.has(c.key);
              return {
                ...c,
                ...(isYouthKey && canonical
                  ? {
                      group: canonical.group,
                      isEntryLevel: true,
                      labelBN: canonical.labelBN,
                      labelEN: canonical.labelEN,
                      subCategoriesBN: Array.from(new Set([...(canonical.subCategoriesBN || []), ...(c.subCategoriesBN || [])])).slice(0, 8),
                      subCategoriesEN: Array.from(new Set([...(canonical.subCategoriesEN || []), ...(c.subCategoriesEN || [])])).slice(0, 8),
                    }
                  : {}),
                subCategoriesBN: (isYouthKey && canonical ? canonical.subCategoriesBN : c.subCategoriesBN || []).map((sub) =>
                  sub.replace(/১০০\s*[–-]\s*২০০/g, 'বাল্ক')
                ),
                subCategoriesEN: (isYouthKey && canonical ? canonical.subCategoriesEN : c.subCategoriesEN || []).map((sub) =>
                  sub.replace(/100\s*[–-]\s*200/g, 'Bulk')
                ),
              };
            }),
            ...DEFAULT_DYNAMIC_CATEGORIES,
          ]);
          this.schema.siteSettings = {
            ...JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)),
            ...cleanSettings,
            heroTitleBN:
              !cleanSettings.heroTitleBN ||
              cleanSettings.heroTitleBN.includes('এখন আপনার এলাকাতেই') ||
              cleanSettings.heroTitleBN.includes('সারা বাংলাদেশ (৬৪ জেলা)') ||
              cleanSettings.heroTitleBN.includes('মাত্র ৫ মিনিটে') ||
              cleanSettings.heroTitleBN.includes('বাসাবাড়ি ও প্রতিষ্ঠানের জন্য যাচাইকৃত কর্মী খুঁজুন')
                ? DEFAULT_SITE_SETTINGS.heroTitleBN
                : cleanSettings.heroTitleBN,
            heroTitleEN:
              !cleanSettings.heroTitleEN ||
              cleanSettings.heroTitleEN.includes('in 5 Minutes') ||
              cleanSettings.heroTitleEN.includes('Hire NID-Verified Workers for Home & Business')
                ? DEFAULT_SITE_SETTINGS.heroTitleEN
                : cleanSettings.heroTitleEN,
            heroSubDescBN:
              !cleanSettings.heroSubDescBN ||
              cleanSettings.heroSubDescBN.includes('ভবিষ্যতে বাল্ক কর্মী সরবরাহকারী') ||
              cleanSettings.heroSubDescBN.includes('কাজ দেখে সাশ্রয়ী রেট') ||
              cleanSettings.heroSubDescBN.includes('~৫ মি. রেসপন্স') ||
              cleanSettings.heroSubDescBN.includes('এসক্রো পেমেন্ট') ||
              cleanSettings.heroSubDescBN.includes('০% গ্রাহক ফি')
                ? DEFAULT_SITE_SETTINGS.heroSubDescBN
                : cleanSettings.heroSubDescBN,
            heroSubDescEN:
              !cleanSettings.heroSubDescEN ||
              cleanSettings.heroSubDescEN.includes('~5 Min Response') ||
              cleanSettings.heroSubDescEN.includes('or Escrow') ||
              cleanSettings.heroSubDescEN.includes('0% Customer Fee')
                ? DEFAULT_SITE_SETTINGS.heroSubDescEN
                : cleanSettings.heroSubDescEN,
            featuredTitleBN:
              !cleanSettings.featuredTitleBN ||
              cleanSettings.featuredTitleBN.includes('এখন ডিজিটাল প্ল্যাটফর্মে')
                ? DEFAULT_SITE_SETTINGS.featuredTitleBN
                : cleanSettings.featuredTitleBN,
            featuredTitleEN:
              !cleanSettings.featuredTitleEN ||
              cleanSettings.featuredTitleEN === 'Verified Skilled Workers in Your Area'
                ? DEFAULT_SITE_SETTINGS.featuredTitleEN
                : cleanSettings.featuredTitleEN,
            featuredSubtitleBN:
              !cleanSettings.featuredSubtitleBN ||
              cleanSettings.featuredSubtitleBN.includes('ইন-অ্যাপ চ্যাট ও কল রিকোয়েস্টের মাধ্যমে')
                ? DEFAULT_SITE_SETTINGS.featuredSubtitleBN
                : cleanSettings.featuredSubtitleBN,
            featuredSubtitleEN:
              !cleanSettings.featuredSubtitleEN ||
              cleanSettings.featuredSubtitleEN.includes('Browse verified worker profiles across growing hubs')
                ? DEFAULT_SITE_SETTINGS.featuredSubtitleEN
                : cleanSettings.featuredSubtitleEN,
            showCardPricing:
              cleanSettings.updatedAt && cleanSettings.updatedAt >= '2026-12-03T00:00:00.000Z'
                ? cleanSettings.showCardPricing
                : true,
            featuredProfileSlugs:
              !Array.isArray(cleanSettings.featuredProfileSlugs) ||
              cleanSettings.featuredProfileSlugs.length === 0 ||
              (cleanSettings.featuredProfileSlugs.length === 3 &&
                cleanSettings.featuredProfileSlugs.includes('ac-fridge-servicing-center') &&
                cleanSettings.featuredProfileSlugs.includes('sahin-ahmed') &&
                cleanSettings.featuredProfileSlugs.includes('md-tayub-ali'))
                ? DEFAULT_SITE_SETTINGS.featuredProfileSlugs
                : cleanSettings.featuredProfileSlugs,
            heroSubtitleBN:
              !cleanSettings.heroSubtitleBN ||
              cleanSettings.heroSubtitleBN.includes('বাংলাদেশের সর্বত্র সকল বিভাগ') ||
              cleanSettings.heroSubtitleBN.includes('রাজশাহীসহ সারা দেশের ৬৪ জেলার থানা ও ইউনিয়নের') ||
              cleanSettings.heroSubtitleBN.includes('৬৪ জেলার NID-যাচাইকৃত কর্মী ও ঠিকাদারি টিমের') ||
              cleanSettings.heroSubtitleBN.includes('কুষ্টিয়া, ঢাকা, খুলনাসহ বাংলাদেশের NID-যাচাইকৃত') ||
              cleanSettings.heroSubtitleBN.includes('এলাকায় কর্মী না পেলে ১ ক্লিকে আমরাই ব্যবস্থা করে দেই')
                ? DEFAULT_SITE_SETTINGS.heroSubtitleBN
                : cleanSettings.heroSubtitleBN,
            heroSubtitleEN:
              !cleanSettings.heroSubtitleEN ||
              cleanSettings.heroSubtitleEN.includes('across all 64 districts of Bangladesh') ||
              cleanSettings.heroSubtitleEN.includes('at fair transparent rates.') ||
              cleanSettings.heroSubtitleEN.includes('Need a pro locally?')
                ? DEFAULT_SITE_SETTINGS.heroSubtitleEN
                : cleanSettings.heroSubtitleEN,
            footerTaglineBN:
              !cleanSettings.footerTaglineBN ||
              cleanSettings.footerTaglineBN.includes('বাংলাদেশের সর্বত্র সকল বিভাগ') ||
              cleanSettings.footerTaglineBN.includes('বাংলাদেশের ৬৪ জেলার বিভাগ')
                ? DEFAULT_SITE_SETTINGS.footerTaglineBN
                : cleanSettings.footerTaglineBN,
            missionBodyBN:
              cleanSettings.missionBodyBN?.includes('অলাভজনক') ||
              cleanSettings.missionBodyBN?.includes('উদ্ভাবনী ডিজিটাল প্ল্যাটফর্ম')
                ? DEFAULT_SITE_SETTINGS.missionBodyBN
                : cleanSettings.missionBodyBN,
            footerDisclaimerBN:
              cleanSettings.footerDisclaimerBN?.includes('সম্পূর্ণ বিনা খরচে নিরাপদ কর্মী সংযোগ') ||
              cleanSettings.footerDisclaimerBN?.includes('অলাভজনক')
                ? DEFAULT_SITE_SETTINGS.footerDisclaimerBN
                : cleanSettings.footerDisclaimerBN,
            commissionConfig: {
              ...DEFAULT_SITE_SETTINGS.commissionConfig!,
              ...(cleanSettings.commissionConfig || {}),
              contractingNoteBN:
                cleanSettings.commissionConfig?.contractingNoteBN?.includes('অলাভজনক') ||
                cleanSettings.commissionConfig?.contractingNoteBN?.includes('এসক্রো প্রজেক্টের')
                  ? DEFAULT_SITE_SETTINGS.commissionConfig!.contractingNoteBN
                  : cleanSettings.commissionConfig?.contractingNoteBN ||
                    DEFAULT_SITE_SETTINGS.commissionConfig!.contractingNoteBN,
              contractingNoteEN:
                cleanSettings.commissionConfig?.contractingNoteEN?.includes('non-profit') ||
                cleanSettings.commissionConfig?.contractingNoteEN?.includes('escrow projects')
                  ? DEFAULT_SITE_SETTINGS.commissionConfig!.contractingNoteEN
                  : cleanSettings.commissionConfig?.contractingNoteEN ||
                    DEFAULT_SITE_SETTINGS.commissionConfig!.contractingNoteEN,
            },
            b2bTitleBN: cleanSettings.b2bTitleBN?.includes('ব্যবসায়িক পার্টনারশিপ, মার্চেন্ট ও ঠিকাদারি')
              ? DEFAULT_SITE_SETTINGS.b2bTitleBN
              : cleanSettings.b2bTitleBN,
            missionKickerBN: cleanSettings.missionKickerBN?.includes('ভবিষ্যৎ রূপকল্প')
              ? DEFAULT_SITE_SETTINGS.missionKickerBN
              : cleanSettings.missionKickerBN,
            navLinks: (() => {
              if (!Array.isArray(cleanSettings.navLinks) || cleanSettings.navLinks.length === 0) {
                return DEFAULT_NAV_LINKS;
              }
              const mapped = cleanSettings.navLinks
                .filter((l: CmsNavLink) => l.to !== '/outreach')
                .map((l: CmsNavLink) =>
                  l.to === '/profile?tab=orders' || l.id === 'nav_orders'
                    ? {
                        id: 'nav_how',
                        to: '/#how-it-works-section',
                        labelBN: 'কীভাবে কাজ করে',
                        labelEN: 'How It Works',
                        visible: true,
                      }
                    : l
                );
              if (!mapped.some((l: CmsNavLink) => l.to === '/#how-it-works-section')) {
                mapped.push({
                  id: 'nav_how',
                  to: '/#how-it-works-section',
                  labelBN: 'কীভাবে কাজ করে',
                  labelEN: 'How It Works',
                  visible: true,
                });
              }
              return mapped;
            })(),
            dynamicCategories: mergedCats,
            popularAreas: Array.isArray(cleanSettings.popularAreas) && cleanSettings.popularAreas.length > 0
              ? cleanSettings.popularAreas
              : DEFAULT_POPULAR_AREAS,
            sectionsVisibility: {
              ...DEFAULT_SITE_SETTINGS.sectionsVisibility,
              ...(this.schema.siteSettings.sectionsVisibility || {})
            },
            testimonials: (() => {
              const savedList = Array.isArray(this.schema.siteSettings.testimonials)
                ? this.schema.siteSettings.testimonials
                : [];
              const hasLegacyUnlinked =
                savedList.length === 0 ||
                savedList.some((tm) => !tm.slug && ['Nahid Choiyal', 'নাহিদ চোয়াল', 'MD.Ismail', 'মোঃ ইসমাইল'].includes(tm.artisan));
              if (hasLegacyUnlinked) {
                return DEFAULT_SITE_SETTINGS.testimonials;
              }
              return savedList.map((tm) => {
                const defMatch = DEFAULT_SITE_SETTINGS.testimonials.find((d) => d.id === tm.id);
                const useRichContext = defMatch && !(tm.categoryBN || '').includes('৳');
                return {
                  ...defMatch,
                  ...tm,
                  ...(useRichContext
                    ? {
                        customer: defMatch.customer,
                        customerEN: defMatch.customerEN,
                        category: defMatch.category,
                        categoryBN: defMatch.categoryBN,
                        categoryEN: defMatch.categoryEN,
                      }
                    : {}),
                  quote: replaceWorkerTerm(tm.quote || defMatch?.quote || ''),
                  quoteBN: replaceWorkerTerm(tm.quoteBN || tm.quote || defMatch?.quoteBN || ''),
                  quoteEN: tm.quoteEN || defMatch?.quoteEN || tm.quote,
                  artisan: replaceWorkerTerm(tm.artisan || defMatch?.artisan || ''),
                };
              });
            })()
          };
        }
        if (!this.schema.analytics) {
          this.schema.analytics = { dailyVisitors: {}, registrations: {} };
        }
        if (!this.schema.analytics.dailyVisitors) {
          this.schema.analytics.dailyVisitors = {};
        }
        if (!this.schema.analytics.registrations) {
          this.schema.analytics.registrations = {};
        }

        // Ensure rolling 7 days keys exist at 0 if not recorded yet (no fake counts)
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const dateStr = d.toISOString().split('T')[0];
          if (this.schema.analytics.dailyVisitors[dateStr] === undefined) {
            this.schema.analytics.dailyVisitors[dateStr] = 0;
          }
          if (this.schema.analytics.registrations[dateStr] === undefined) {
            this.schema.analytics.registrations[dateStr] = 0;
          }
        }

        // Purge any legacy plaintext passwords stored on user records
        if (this.schema.users) {
          Object.keys(this.schema.users).forEach(id => {
            const user = this.schema.users[id];
            if (user && 'plainPassword' in user) {
              delete user.plainPassword;
            }
          });
        }

        // Ensure all seed users & profiles exist (safe upsert for new real artisan profiles)
        SEED_USERS.forEach((su) => {
          if (!this.schema.users[su.id]) {
            this.schema.users[su.id] = su;
          }
        });

        SEED_PROFILES.forEach((sp) => {
          if (!this.schema.profiles[sp.id]) {
            this.schema.profiles[sp.id] = sp;
          }
        });

        // Seed showcase Daily Gig & Apprentice Pairing sample jobs once if none exist yet
        const hasAnyGig = Object.values(this.schema.jobs || {}).some(
          (j) => j?.jobType === 'daily_gig' || j?.jobType === 'apprentice_pair'
        );
        if (!hasAnyGig) {
          if (!this.schema.jobs.job_3) this.schema.jobs.job_3 = SEED_JOBS.job_3;
          if (!this.schema.jobs.job_4) this.schema.jobs.job_4 = SEED_JOBS.job_4;
        }

        // Backfill missing rich fields without overwriting user/admin edits
        Object.keys(this.schema.profiles).forEach(id => {
          const profile = this.schema.profiles[id];
          if (!profile.fullAddress) {
            profile.fullAddress = 'মধ্যবাজার, কর্মকার রোড, ভেড়ামারা, কুষ্টিয়া';
          }
          profile.phone = sanitizePhoneNumber(profile.phone || '', profile.id);
          const matchedSeed = SEED_PROFILES.find(sp => sp.id === id);
          if (matchedSeed) {
            if (!profile.division) profile.division = matchedSeed.division || 'Khulna';
            if (!profile.district) profile.district = matchedSeed.district || 'Kushtia';
            if (!profile.thana && matchedSeed.thana) profile.thana = matchedSeed.thana;
            if (!profile.serviceArea) profile.serviceArea = matchedSeed.serviceArea || 'ভেড়ামারা সকল এরিয়া';
            if (!profile.serviceAreasList && matchedSeed.serviceAreasList) profile.serviceAreasList = matchedSeed.serviceAreasList;
            if (!profile.workMode && matchedSeed.workMode) profile.workMode = matchedSeed.workMode;
            if (profile.startingPrice === undefined && matchedSeed.startingPrice !== undefined) profile.startingPrice = matchedSeed.startingPrice;
            if (profile.visitFee === undefined && matchedSeed.visitFee !== undefined) profile.visitFee = matchedSeed.visitFee;
            if (!profile.responseTimeText && matchedSeed.responseTimeText) profile.responseTimeText = matchedSeed.responseTimeText;
            if (profile.coverageRadiusKm === undefined && matchedSeed.coverageRadiusKm !== undefined) profile.coverageRadiusKm = matchedSeed.coverageRadiusKm;
            if (!profile.workingHours && matchedSeed.workingHours) profile.workingHours = matchedSeed.workingHours;
            if (profile.availableToday === undefined && matchedSeed.availableToday !== undefined) profile.availableToday = matchedSeed.availableToday;
            if (!profile.paymentMethods && matchedSeed.paymentMethods) profile.paymentMethods = matchedSeed.paymentMethods;
            if (!profile.warrantyText && matchedSeed.warrantyText) profile.warrantyText = matchedSeed.warrantyText;
            if (!profile.supportedBrands && matchedSeed.supportedBrands) profile.supportedBrands = matchedSeed.supportedBrands;
            if (!profile.trainingCert && matchedSeed.trainingCert) profile.trainingCert = matchedSeed.trainingCert;
            if (!profile.workPhotos && matchedSeed.workPhotos) profile.workPhotos = matchedSeed.workPhotos;
            if (!profile.beforeAfterSamples && matchedSeed.beforeAfterSamples) profile.beforeAfterSamples = matchedSeed.beforeAfterSamples;
            if (!profile.priceList && matchedSeed.priceList) profile.priceList = matchedSeed.priceList;
            if (!profile.serviceDetails && matchedSeed.serviceDetails) profile.serviceDetails = matchedSeed.serviceDetails;
            if (!profile.lastActiveAt && matchedSeed.lastActiveAt) profile.lastActiveAt = matchedSeed.lastActiveAt;
            if ((!profile.reviews || profile.reviews.length === 0) && matchedSeed.reviews && matchedSeed.reviews.length > 0) {
              profile.reviews = matchedSeed.reviews;
            }
          }
        });

        this.reconcileChatHistory(false);
        this.save();
      } catch (e) {
        console.error("Failed to parse database, reset with updated seeds:", e);
        fs.writeFileSync(DB_FILE, JSON.stringify(initialSchema, null, 2), 'utf-8');
        this.schema = initialSchema;
      }
    }
  }

  private async syncFromFirestore() {
    if (!this.db) return;
    try {
      console.log('🔄 Syncing local memory database with Cloud Firestore...');
      
      const usersSnap = await this.db.collection('users').get();
      usersSnap.forEach((doc) => {
        this.schema.users[doc.id] = doc.data();
      });

      const profilesSnap = await this.db.collection('profiles').get();
      profilesSnap.forEach((doc) => {
        const profile = doc.data() as Profile;
        if (!profile.fullAddress) {
          profile.fullAddress = 'মধ্যবাজার, কর্মকার রোড, ভেড়ামারা, কুষ্টিয়া';
        }
        profile.phone = sanitizePhoneNumber(profile.phone || '', profile.id);
        this.schema.profiles[doc.id] = profile;
      });

      const jobsSnap = await this.db.collection('jobs').get();
      jobsSnap.forEach((doc) => {
        this.schema.jobs[doc.id] = doc.data() as Job;
      });

      const analyticsDoc = await this.db.collection('analytics').doc('counters').get();
      if (analyticsDoc.exists) {
        const data = analyticsDoc.data() || {};
        if (!this.schema.analytics) {
          this.schema.analytics = { dailyVisitors: {}, registrations: {} };
        }
        if (data.dailyVisitors) this.schema.analytics.dailyVisitors = data.dailyVisitors;
        if (data.registrations) this.schema.analytics.registrations = data.registrations;
      }

      const siteSettingsDoc = await this.db.collection('siteSettings').doc('main').get();
      if (siteSettingsDoc.exists) {
        const remoteSettings = siteSettingsDoc.data() as Partial<SiteSettings>;
        this.schema.siteSettings = {
          ...JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)),
          ...remoteSettings,
          sectionsVisibility: {
            ...DEFAULT_SITE_SETTINGS.sectionsVisibility,
            ...(remoteSettings.sectionsVisibility || {}),
          },
          testimonials:
            Array.isArray(remoteSettings.testimonials) && remoteSettings.testimonials.length > 0
              ? remoteSettings.testimonials
              : DEFAULT_SITE_SETTINGS.testimonials,
        };
      }

      console.log(`✅ Cloud Firestore Sync successful: Synced ${usersSnap.size} users, ${profilesSnap.size} profiles, ${jobsSnap.size} jobs.`);

      if (usersSnap.size === 0) {
        console.log('🌱 Cloud Firestore is empty. Uploading in-memory seed data to Firestore...');
        await this.syncToFirestore();
      } else {
        this.saveLocally();
      }
    } catch (err: any) {
      console.warn('ℹ️ Firestore sync not active (normal for preview/sandbox environment):', err.message || err);
      console.warn('⚠️ Standing by with local standalone memory JSON DB.');
      this.db = null;
    }
  }

  private async syncToFirestore() {
    if (!this.db) return;
    try {
      const batchSize = 100;
      let batch = this.db.batch();
      let count = 0;

      for (const [id, user] of Object.entries(this.schema.users)) {
        batch.set(this.db.collection('users').doc(id), user);
        count++;
        if (count >= batchSize) {
          await batch.commit();
          batch = this.db.batch();
          count = 0;
        }
      }

      for (const [id, profile] of Object.entries(this.schema.profiles)) {
        batch.set(this.db.collection('profiles').doc(id), profile);
        count++;
        if (count >= batchSize) {
          await batch.commit();
          batch = this.db.batch();
          count = 0;
        }
      }

      for (const [id, job] of Object.entries(this.schema.jobs || {})) {
        batch.set(this.db.collection('jobs').doc(id), job);
        count++;
        if (count >= batchSize) {
          await batch.commit();
          batch = this.db.batch();
          count = 0;
        }
      }

      if (count > 0) {
        await batch.commit();
      }

      // Sync outreach data if collections exist
      for (const [id, lead] of Object.entries(this.schema.outreachLeads || {})) {
        batch.set(this.db.collection('outreachLeads').doc(id), lead);
      }
      for (const [id, campaign] of Object.entries(this.schema.outreachCampaigns || {})) {
        batch.set(this.db.collection('outreachCampaigns').doc(id), campaign);
      }
      await batch.commit();

      await this.db.collection('analytics').doc('counters').set(this.schema.analytics || { dailyVisitors: {}, registrations: {} });
      await this.db.collection('siteSettings').doc('main').set(this.getSiteSettings());
      console.log('🌱 Initial database uploaded to Cloud Firestore successfully.');
    } catch (err) {
      console.error('Failed seeding to Firestore:', err);
    }
  }

  private saveLocally() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.schema, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to write db.json locally:', e);
    }
  }

  private save() {
    this.saveLocally();
  }

  // --- Core Methods ---

  public getUsersList(): any[] {
    return Object.values(this.schema.users);
  }

  public getProfilesList(): Profile[] {
    return Object.values(this.schema.profiles);
  }

  public getUserById(id: string): any | null {
    return this.schema.users[id] || null;
  }

  public getUserByEmail(email: string): any | null {
    const list = this.getUsersList();
    const clean = email.trim().toLowerCase();
    return list.find((u) => u.email.trim().toLowerCase() === clean) || null;
  }

  public getUserByPhone(phone: string): any | null {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 6) return null;
    const profiles = this.getProfilesList();
    const matchedProf = profiles.find((p) => p.phone && p.phone.replace(/\D/g, '') === digits);
    if (matchedProf) {
      return this.getUserById(matchedProf.user);
    }
    const syntheticEmail = `${digits}@phone.manpowerhub.local`;
    return this.getUserByEmail(syntheticEmail);
  }

  public getProfileByUserId(userId: string): Profile | null {
    const list = this.getProfilesList();
    return list.find((p) => p.user === userId) || null;
  }

  public getProfileBySlug(slug: string): Profile | null {
    const list = this.getProfilesList();
    return list.find((p) => p.slug === slug) || null;
  }

  public createUser(email: string, passwordHash: string, role: UserRole, fullName: string, phone: string): { user: any, profile: Profile } {
    const idNum = Object.keys(this.schema.users).length + 10;
    const userId = `usr_${idNum}`;
    const profId = `prof_${idNum}`;

    const newUser = {
      id: userId,
      email: email.trim().toLowerCase(),
      role,
      passwordHash,
      isActive: true,
      createdAt: new Date().toISOString()
    };

    const cleanName = fullName.trim();
    const baseSlug = cleanName
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');
    
    let slug = baseSlug || 'user-' + idNum;
    let counter = 1;
    while (this.getProfileBySlug(slug)) {
      slug = `${baseSlug}-${counter++}`;
    }

    const newProfile: Profile = {
      id: profId,
      user: userId,
      fullName: cleanName,
      phone: sanitizePhoneNumber(phone, userId),
      role,
      specialties: [],
      locationIndex: 0,
      division: 'Khulna', // Default starting division
      district: 'Kushtia', // Default starting district
      serviceArea: 'কুষ্টিয়া সদর', // Default service area text
      fullAddress: 'মধ্যবাজার, কর্মকার রোড, ভেড়ামারা, কুষ্টিয়া',
      experienceYears: 0,
      rating: 5.0,
      jobsCompleted: 0,
      bio: '',
      socialLinks: {},
      profilePhoto: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop', // Stock placeholder
      slug,
      verification: {
        nidVerified: false,
        skillVerified: false,
        trustedWorker: false,
        premiumUser: false,
        approved: email.trim().toLowerCase() === 'technosparkhandset@gmail.com' || email.trim().toLowerCase() === 'admin@manpowerhub.com',
        phoneVerified: false
      },
      profileViews: 0,
      shareCount: { facebook: 0, whatsapp: 0, messenger: 0, native: 0, total: 0 },
      isPublic: true,
      isActive: true,
      isPremium: false,
      createdAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      workMode: 'both',
      availableToday: true,
      paymentMethods: ['ক্যাশ', 'বিকাশ', 'নগদ']
    };

    this.schema.users[userId] = newUser;
    this.schema.profiles[profId] = newProfile;
    
    this.addActivityLog(cleanName, 'প্ল্যাটফর্মে নতুন অ্যাকাউন্ট নিবন্ধন সম্পন্ন করেছেন', 'successfully registered their profile account');
    this.trackRegistration();
    this.save();

    if (this.db) {
      this.db.collection('users').doc(userId).set(newUser).catch((e: any) => console.error('Firestore user creation write error:', e));
      this.db.collection('profiles').doc(profId).set(newProfile).catch((e: any) => console.error('Firestore profile creation write error:', e));
    }

    return { user: newUser, profile: newProfile };
  }

  public updateProfile(userId: string, updateData: Partial<Profile>): Profile | null {
    const profile = this.getProfileByUserId(userId);
    if (!profile) return null;

    if (updateData.phone !== undefined) {
      updateData.phone = sanitizePhoneNumber(updateData.phone, profile.user);
    }
    updateData.lastActiveAt = new Date().toISOString();

    Object.assign(profile, updateData);
    this.addActivityLog(profile.fullName, 'নিজের প্রোফাইল বা ব্যবসার বিবরণী আপডেট করেছেন', 'updated their profile or business descriptors');
    this.save();
    
    if (this.db) {
      this.db.collection('profiles').doc(profile.id).set(profile).catch((e: any) => console.error('Firestore updateProfile write error:', e));
    }
    
    return profile;
  }

  public incrementProfileViews(slug: string): void {
    const profile = this.getProfileBySlug(slug);
    if (profile) {
      const todayStr = new Date().toISOString().split('T')[0];
      profile.profileViews = (profile.profileViews || 0) + 1;
      if (!profile.dailyViews) {
        profile.dailyViews = {};
      }
      profile.dailyViews[todayStr] = (profile.dailyViews[todayStr] || 0) + 1;
      this.save();
      if (this.db) {
        this.db.collection('profiles').doc(profile.id).update({ profileViews: profile.profileViews, dailyViews: profile.dailyViews }).catch((e: any) => console.error('Firestore view increment error:', e));
      }
    }
  }

  public trackShare(slug: string, platform: 'facebook' | 'whatsapp' | 'messenger' | 'native'): void {
    const profile = this.getProfileBySlug(slug);
    if (profile) {
      if (!profile.shareCount) {
        profile.shareCount = { facebook: 0, whatsapp: 0, messenger: 0, native: 0, total: 0 };
      }
      profile.shareCount[platform] = (profile.shareCount[platform] || 0) + 1;
      profile.shareCount.total = 
        (profile.shareCount.facebook || 0) +
        (profile.shareCount.whatsapp || 0) +
        (profile.shareCount.messenger || 0) +
        (profile.shareCount.native || 0);
      this.save();
      if (this.db) {
        this.db.collection('profiles').doc(profile.id).update({ shareCount: profile.shareCount }).catch((e: any) => console.error('Firestore trackShare write error:', e));
      }
    }
  }

  // --- Job Posts CRUD ---

  public getJobsList(): Job[] {
    return Object.values(this.schema.jobs || {});
  }

  public createJob(userId: string, jobData: Omit<Job, 'id' | 'userId' | 'createdAt' | 'status'>): Job {
    const jobId = `job_${Date.now()}`;
    const newJob: Job = {
      ...jobData,
      id: jobId,
      userId,
      createdAt: new Date().toISOString(),
      status: 'open'
    };

    if (!this.schema.jobs) {
      this.schema.jobs = {};
    }
    this.schema.jobs[jobId] = newJob;
    this.addActivityLog(
      newJob.postedByName || 'সম্মানিত ইউজার',
      newJob.isUrgent
        ? `জরুরি কাজের অনুরোধ (২ ঘণ্টায়) "${newJob.title}" পোস্ট করেছেন`
        : `নতুন কাজের নিয়োগ বিজ্ঞপ্তি "${newJob.title}" পোস্ট করেছেন`,
      newJob.isUrgent
        ? `posted an URGENT dispatch request "${newJob.title}"`
        : `published a new job offer "${newJob.title}"`
    );
    this.save();
    if (this.db) {
      this.db.collection('jobs').doc(jobId).set(newJob).catch((e: any) => console.error('Firestore createJob write error:', e));
    }
    return newJob;
  }

  public deleteJob(jobId: string): boolean {
    if (this.schema.jobs && this.schema.jobs[jobId]) {
      delete this.schema.jobs[jobId];
      this.save();
      if (this.db) {
        this.db.collection('jobs').doc(jobId).delete().catch((e: any) => console.error('Firestore deleteJob error:', e));
      }
      return true;
    }
    return false;
  }

  public updateJobStatus(jobId: string, status: 'open' | 'closed'): boolean {
    if (this.schema.jobs && this.schema.jobs[jobId]) {
      this.schema.jobs[jobId].status = status;
      this.save();
      if (this.db) {
        this.db.collection('jobs').doc(jobId).update({ status }).catch((e: any) => console.error('Firestore updateJobStatus write error:', e));
      }
      return true;
    }
    return false;
  }

  public adminUpdateJob(jobId: string, patch: Partial<Job>): Job | null {
    const job = this.schema.jobs?.[jobId];
    if (!job) return null;
    Object.assign(job, patch);
    this.save();
    if (this.db) {
      this.db.collection('jobs').doc(jobId).set(job).catch((e: any) => console.error('Firestore adminUpdateJob error:', e));
    }
    return job;
  }

  public addJobProposal(jobId: string, proposal: Omit<JobProposal, 'id' | 'jobId' | 'createdAt' | 'status'>): Job | null {
    const job = this.schema.jobs?.[jobId];
    if (!job) return null;
    if (!Array.isArray(job.proposals)) {
      job.proposals = [];
    }
    const newProposal: JobProposal = {
      ...proposal,
      id: `prop_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      jobId,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    job.proposals.unshift(newProposal);
    this.addActivityLog(
      newProposal.workerName,
      `"${job.title}" কাজে একটি প্রস্তাব পাঠিয়েছেন`,
      `submitted a quote for job "${job.title}"`
    );
    this.save();
    if (this.db) {
      this.db.collection('jobs').doc(jobId).set(job).catch((e: any) => console.error('Firestore addJobProposal error:', e));
    }
    return job;
  }

  public updateJobProposalStatus(
    jobId: string,
    proposalId: string,
    status: 'pending' | 'shortlisted' | 'accepted'
  ): Job | null {
    const job = this.schema.jobs?.[jobId];
    if (!job || !Array.isArray(job.proposals)) return null;
    const prop = job.proposals.find((p) => p.id === proposalId);
    if (!prop) return null;
    prop.status = status;
    this.save();
    if (this.db) {
      this.db.collection('jobs').doc(jobId).set(job).catch((e: any) => console.error('Firestore updateJobProposalStatus error:', e));
    }
    return job;
  }

  // --- Visitor & Registration Analytics ---

  public trackVisitor(meta?: {
    visitorKey?: string;
    device?: string;
    browser?: string;
    country?: string;
  }): void {
    const today = new Date().toISOString().split('T')[0];
    if (!this.schema.analytics) {
      this.schema.analytics = { dailyVisitors: {}, registrations: {} };
    }
    const anal = this.schema.analytics;
    if (!anal.dailyVisitors) anal.dailyVisitors = {};
    if (!anal.dailyUniqueMap) anal.dailyUniqueMap = {};
    if (!anal.deviceBreakdown) anal.deviceBreakdown = {};
    if (!anal.browserBreakdown) anal.browserBreakdown = {};
    if (!anal.countryBreakdown) anal.countryBreakdown = {};

    anal.dailyVisitors[today] = (anal.dailyVisitors[today] || 0) + 1;

    const vKey = (meta?.visitorKey || 'anon').slice(0, 48);
    if (!Array.isArray(anal.dailyUniqueMap[today])) {
      anal.dailyUniqueMap[today] = [];
    }
    const isNewUnique = !anal.dailyUniqueMap[today].includes(vKey);
    if (isNewUnique && anal.dailyUniqueMap[today].length < 5000) {
      anal.dailyUniqueMap[today].push(vKey);
    }

    if (meta?.device) {
      anal.deviceBreakdown[meta.device] = (anal.deviceBreakdown[meta.device] || 0) + 1;
    }
    if (meta?.browser) {
      anal.browserBreakdown[meta.browser] = (anal.browserBreakdown[meta.browser] || 0) + 1;
    }
    if (meta?.country) {
      anal.countryBreakdown[meta.country] = (anal.countryBreakdown[meta.country] || 0) + 1;
    }

    this.save();
    if (this.db) {
      this.db.collection('analytics').doc('counters').set(this.schema.analytics).catch((e: any) => console.error('Firestore trackVisitor write error:', e));
    }
  }

  public trackRegistration(): void {
    const today = new Date().toISOString().split('T')[0];
    if (!this.schema.analytics) {
      this.schema.analytics = { dailyVisitors: {}, registrations: {} };
    }
    if (!this.schema.analytics.registrations) {
      this.schema.analytics.registrations = {};
    }
    this.schema.analytics.registrations[today] = (this.schema.analytics.registrations[today] || 0) + 1;
    this.save();
    if (this.db) {
      this.db.collection('analytics').doc('counters').set(this.schema.analytics).catch((e: any) => console.error('Firestore trackRegistration write error:', e));
    }
  }

  public trackSearch(searchQuery?: string, categoryQuery?: string) {
    if (!this.schema.analytics) {
      this.schema.analytics = { dailyVisitors: {}, registrations: {} };
    }
    const anal = this.schema.analytics as any;
    if (!anal.searchQueries) {
      anal.searchQueries = {};
    }
    if (!anal.categorySearches) {
      anal.categorySearches = {};
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase().trim();
      if (q && q.length > 1) {
        anal.searchQueries[q] = (anal.searchQueries[q] || 0) + 1;
      }
    }

    if (categoryQuery) {
      const cat = categoryQuery.toLowerCase().trim();
      if (cat && cat.length > 1) {
        anal.categorySearches[cat] = (anal.categorySearches[cat] || 0) + 1;
      }
    }
    this.save();
  }

  public getAnalyticsSummary(liveWsCount = 0): any {
    const today = new Date().toISOString().split('T')[0];

    const last7Days: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      last7Days.push(d.toISOString().split('T')[0]);
    }

    const anal = (this.schema.analytics || {}) as any;
    const visitorsData = last7Days.map(date => {
      const hits = this.schema.analytics?.dailyVisitors?.[date] || 0;
      const uniqueArr = Array.isArray(anal.dailyUniqueMap?.[date]) ? anal.dailyUniqueMap[date] : [];
      const uniqueVisitors = uniqueArr.length > 0 ? uniqueArr.length : (hits > 0 ? 1 : 0);
      return {
        date: date.substring(5), // MM-DD
        fullDate: date,
        visitors: hits,
        uniqueVisitors,
        registrations: this.schema.analytics?.registrations?.[date] || 0,
      };
    });

    const todayHits = this.schema.analytics?.dailyVisitors?.[today] || 0;
    const todayUniqueArr = Array.isArray(anal.dailyUniqueMap?.[today]) ? anal.dailyUniqueMap[today] : [];
    const uniqueVisitorsToday = todayUniqueArr.length > 0 ? todayUniqueArr.length : (todayHits > 0 ? 1 : 0);

    return {
      activeVisitors: liveWsCount,
      visitorsToday: todayHits,
      uniqueVisitorsToday,
      registrationsToday: this.schema.analytics?.registrations?.[today] || 0,
      history7Days: visitorsData,
      searchQueries: anal.searchQueries || {},
      categorySearches: anal.categorySearches || {},
      deviceBreakdown: anal.deviceBreakdown || { Mobile: 1, Desktop: 1 },
      browserBreakdown: anal.browserBreakdown || { Chrome: 1 },
      countryBreakdown: anal.countryBreakdown || { BD: 1 },
      activityLogs: this.activityLogs,
      totals: {
        users: Object.keys(this.schema.users).length,
        profiles: Object.keys(this.schema.profiles).length,
        jobs: Object.keys(this.schema.jobs || {}).length,
        orders: Object.keys(this.schema.orders || {}).length,
        conversations: Object.keys(this.schema.conversations || {}).length,
        totalViews: Object.values(this.schema.profiles).reduce((acc, p) => acc + (p.profileViews || 0), 0)
      }
    };
  }

  // --- Admin Powers ---

  public adminAddProfile(profileData: any): Profile {
    const idNum = Object.keys(this.schema.users).length + 20;
    const userId = `usr_adm_${idNum}`;
    const profId = `prof_adm_${idNum}`;

    const passwordHash = bcrypt.hashSync(profileData.initialPassword || 'password123', 10);
    const newUser = {
      id: userId,
      email: profileData.email.trim().toLowerCase(),
      role: profileData.role || 'worker',
      passwordHash,
      isActive: true,
      createdAt: new Date().toISOString()
    };

    const cleanName = profileData.fullName.trim();
    const baseSlug = cleanName
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');
    let slug = baseSlug || 'worker-' + idNum;
    let counter = 1;
    while (this.getProfileBySlug(slug)) {
      slug = `${baseSlug}-${counter++}`;
    }

    const newProfile: Profile = {
      id: profId,
      user: userId,
      fullName: cleanName,
      phone: sanitizePhoneNumber(profileData.phone || '', userId),
      role: profileData.role || 'worker',
      specialties: profileData.specialties || [],
      locationIndex: profileData.locationIndex ?? 0,
      division: profileData.division || 'Khulna',
      district: profileData.district || 'Kushtia',
      thana: profileData.thana || '',
      union: profileData.union || '',
      serviceArea: profileData.serviceArea || 'Local Area',
      serviceAreasList: profileData.serviceAreasList || [],
      fullAddress: profileData.fullAddress || 'ঢাকা, বাংলাদেশ',
      nidNumber: profileData.nidNumber || '',
      nidPhotoFront: profileData.nidPhotoFront || '',
      nidPhotoBack: profileData.nidPhotoBack || '',
      primaryCategory: profileData.primaryCategory || 'electrician',
      subCategories: Array.isArray(profileData.subCategories) ? profileData.subCategories : [],
      employmentStatus: profileData.employmentStatus || undefined,
      availableShifts: Array.isArray(profileData.availableShifts) ? profileData.availableShifts : [],
      ownAssets: Array.isArray(profileData.ownAssets) ? profileData.ownAssets : [],
      preferredWorkTypes: Array.isArray(profileData.preferredWorkTypes) ? profileData.preferredWorkTypes : [],
      apprenticeMode: Boolean(profileData.apprenticeMode),
      apprenticeDailyWage: profileData.apprenticeDailyWage || '',
      referenceName: profileData.referenceName || '',
      referencePhone: profileData.referencePhone || '',
      referenceRelation: profileData.referenceRelation || '',
      trainingCenterName: profileData.trainingCenterName || '',
      experienceYears: Number(profileData.experienceYears) || 0,
      rating: Number(profileData.rating) || 5.0,
      jobsCompleted: Number(profileData.jobsCompleted) || 0,
      bio: profileData.bio || '',
      socialLinks: profileData.socialLinks || {},
      profilePhoto: profileData.profilePhoto || WORK_IMG_AC,
      slug,
      adminFeedback: profileData.adminFeedback || '',
      verification: profileData.verification || {
        nidVerified: profileData.nidVerified ?? true,
        skillVerified: profileData.skillVerified ?? true,
        trustedWorker: profileData.trustedWorker ?? true,
        premiumUser: profileData.isPremium ?? false,
        referenceVerified: profileData.referenceVerified ?? false,
        trainedBadge: profileData.trainedBadge ?? false,
        approved: profileData.approved ?? true,
        phoneVerified: true
      },
      profileViews: 0,
      dailyViews: {},
      shareCount: { facebook: 0, whatsapp: 0, messenger: 0, native: 0, total: 0 },
      isPublic: profileData.isPublic ?? true,
      isActive: profileData.isActive ?? true,
      isPremium: profileData.isPremium ?? false,
      createdAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      workMode: profileData.workMode || 'both',
      startingPrice: profileData.startingPrice ? Number(profileData.startingPrice) : undefined,
      visitFee: profileData.visitFee ? Number(profileData.visitFee) : undefined,
      responseTimeText: profileData.responseTimeText || '',
      coverageRadiusKm: profileData.coverageRadiusKm ? Number(profileData.coverageRadiusKm) : undefined,
      workingHours: profileData.workingHours || '',
      availableToday: profileData.availableToday ?? true,
      paymentMethods: profileData.paymentMethods || ['ক্যাশ', 'বিকাশ', 'নগদ'],
      warrantyText: profileData.warrantyText || '',
      supportedBrands: profileData.supportedBrands || [],
      trainingCert: profileData.trainingCert || '',
      workPhotos: profileData.workPhotos || [],
      beforeAfterSamples: profileData.beforeAfterSamples || [],
      voiceIntroAudio: profileData.voiceIntroAudio || '',
      voiceIntroNote: profileData.voiceIntroNote || '',
      priceList: profileData.priceList || [],
      serviceDetails: profileData.serviceDetails || []
    };

    this.schema.users[userId] = newUser;
    this.schema.profiles[profId] = newProfile;
    this.save();
    if (this.db) {
      this.db.collection('users').doc(userId).set(newUser).catch((e: any) => console.error('Firestore adminAddProfile user write error:', e));
      this.db.collection('profiles').doc(profId).set(newProfile).catch((e: any) => console.error('Firestore adminAddProfile profile write error:', e));
    }
    return newProfile;
  }

  public adminUpdateProfile(profileId: string, profileData: Partial<Profile>): Profile | null {
    const profile = this.schema.profiles[profileId];
    if (!profile) return null;

    if (profileData.phone !== undefined) {
      profileData.phone = sanitizePhoneNumber(profileData.phone, profile.user);
    }
    profileData.lastActiveAt = new Date().toISOString();

    Object.assign(profile, profileData);
    
    // Keep user's email synced with user roles if edited
    if (profileData.role) {
      const user = this.schema.users[profile.user];
      if (user) {
        user.role = profileData.role;
        if (this.db) {
          this.db.collection('users').doc(user.id).set(user).catch((e: any) => console.error(e));
        }
      }
    }

    this.save();
    if (this.db) {
      this.db.collection('profiles').doc(profileId).set(profile).catch((e: any) => console.error('Firestore adminUpdateProfile error:', e));
    }
    return profile;
  }

  public addProfileReport(profileId: string, reason: string, details: string, reporterContact?: string): boolean {
    const list = this.getProfilesList();
    const profile = list.find(p => p.id === profileId || p.slug === profileId);
    if (!profile) return false;
    if (!profile.reports) {
      profile.reports = [];
    }
    profile.reports.unshift({
      id: `rep_${Date.now()}`,
      reason: reason.trim(),
      details: (details || '').trim(),
      reporterContact: (reporterContact || '').trim(),
      status: 'pending',
      createdAt: new Date().toISOString()
    });
    this.addActivityLog('সিস্টেম মডারেশন', `${profile.fullName} এর প্রোফাইলে একটি রিপোর্ট জমা হয়েছে (${reason})`, `received a report on ${profile.fullName}`);
    this.save();
    return true;
  }

  public updateProfileReportStatus(
    profileId: string,
    reportId: string,
    status: 'pending' | 'resolved',
    adminNote?: string
  ): Profile | null {
    const profile = this.getProfilesList().find(p => p.id === profileId || p.slug === profileId);
    if (!profile || !Array.isArray(profile.reports)) return null;
    const report = profile.reports.find(r => r.id === reportId);
    if (!report) return null;
    report.status = status;
    if (adminNote !== undefined) report.adminNote = adminNote;
    if (status === 'resolved') {
      report.resolvedAt = new Date().toISOString();
    }
    this.addActivityLog(
      'সিস্টেম এডমিন (Admin)',
      `${profile.fullName} এর অভিযোগ স্ট্যাটাস "${status === 'resolved' ? 'সমাধানকৃত' : 'পেন্ডিং'}" করেছেন`,
      `marked report on ${profile.fullName} as ${status}`
    );
    this.save();
    if (this.db) {
      this.db.collection('profiles').doc(profile.id).set(profile).catch((e: any) => console.error('Firestore report update error:', e));
    }
    return profile;
  }

  public deleteProfileReport(profileId: string, reportId: string): Profile | null {
    const profile = this.getProfilesList().find(p => p.id === profileId || p.slug === profileId);
    if (!profile || !Array.isArray(profile.reports)) return null;
    const before = profile.reports.length;
    profile.reports = profile.reports.filter(r => r.id !== reportId);
    if (profile.reports.length === before) return null;
    this.save();
    if (this.db) {
      this.db.collection('profiles').doc(profile.id).set(profile).catch((e: any) => console.error('Firestore report delete error:', e));
    }
    return profile;
  }

  public adminDeleteProfile(profileId: string): boolean {
    let profile = this.schema.profiles[profileId];
    let key = profileId;
    if (!profile) {
      const found = Object.entries(this.schema.profiles).find(([k, p]) => p.id === profileId);
      if (found) {
        key = found[0];
        profile = found[1];
      }
    }

    if (profile) {
      const userId = profile.user;
      delete this.schema.profiles[key];
      if (userId && this.schema.users[userId]) {
        delete this.schema.users[userId];
        if (this.db) {
          this.db.collection('users').doc(userId).delete().catch((e: any) => console.error('Firestore delete user error:', e));
        }
      }
      this.save();
      if (this.db) {
        this.db.collection('profiles').doc(key).delete().catch((e: any) => console.error('Firestore adminDeleteProfile error:', e));
      }
      return true;
    }
    return false;
  }

  public updateUserPassword(userId: string, newPasswordHash: string): boolean {
    const user = this.schema.users[userId];
    if (!user) return false;
    user.passwordHash = newPasswordHash;
    if ('plainPassword' in user) {
      delete user.plainPassword;
    }
    this.save();
    if (this.db) {
      this.db.collection('users').doc(user.id).set(user).catch((e: any) => console.error('Firestore password update error:', e));
    }
    return true;
  }

  public adminBulkUpdateApproval(profileIds: string[], approved: boolean): number {
    let updatedCount = 0;
    const nowIso = new Date().toISOString();
    profileIds.forEach((pid) => {
      const profile = this.schema.profiles[pid] || this.getProfilesList().find((p) => p.id === pid);
      if (profile) {
        profile.verification = {
          ...(profile.verification || {
            nidVerified: false,
            skillVerified: false,
            trustedWorker: false,
            premiumUser: Boolean(profile.isPremium),
          }),
          approved,
          ...(approved ? { approvedAt: nowIso } : {}),
        };
        profile.lastActiveAt = nowIso;
        updatedCount++;
        if (this.db) {
          this.db.collection('profiles').doc(profile.id).set(profile).catch((e: any) => console.error('Firestore bulk approval error:', e));
        }
      }
    });
    if (updatedCount > 0) {
      this.addActivityLog(
        'সিস্টেম এডমিন (Admin)',
        `${updatedCount}টি প্রোফাইল বাল্ক অ্যাকশনের মাধ্যমে ${approved ? 'অনুমোদন' : 'হোল্ড'} করেছেন`,
        `${approved ? 'bulk-approved' : 'bulk-held'} ${updatedCount} member profiles`
      );
      this.save();
    }
    return updatedCount;
  }

  public adminBulkRestore(
    users: any[],
    profiles: any[],
    conversations?: Record<string, ChatConversation> | ChatConversation[],
    chatMessages?: Record<string, ChatMessage[]>
  ): void {
    for (const u of users) {
      if (u && u.id) {
        this.schema.users[u.id] = {
          id: u.id,
          email: u.email,
          role: u.role || 'worker',
          passwordHash: u.passwordHash || bcrypt.hashSync('password123', 10),
          isActive: u.isActive !== false,
          createdAt: u.createdAt || new Date().toISOString()
        };
      }
    }

    for (const p of profiles) {
      if (p && p.id && p.user) {
        this.schema.profiles[p.id] = {
          id: p.id,
          user: p.user,
          fullName: p.fullName || 'Unnamed',
          phone: p.phone || '',
          role: p.role || 'worker',
          specialties: p.specialties || [],
          locationIndex: p.locationIndex ?? 0,
          division: p.division || 'Khulna',
          district: p.district || 'Kushtia',
          serviceArea: p.serviceArea || '',
          experienceYears: Number(p.experienceYears) || 0,
          rating: Number(p.rating) || 5.0,
          jobsCompleted: Number(p.jobsCompleted) || 0,
          bio: p.bio || '',
          socialLinks: p.socialLinks || {},
          profilePhoto: p.profilePhoto || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop',
          slug: p.slug || `user-${p.id}`,
          adminFeedback: p.adminFeedback || '',
          verification: p.verification || {
            nidVerified: true,
            skillVerified: true,
            trustedWorker: true,
            premiumUser: false,
            approved: true,
            phoneVerified: true
          },
          profileViews: p.profileViews || 0,
          shareCount: p.shareCount || { facebook: 0, whatsapp: 0, messenger: 0, native: 0, total: 0 },
          isPublic: p.isPublic !== false,
          isActive: p.isActive !== false,
          isPremium: p.isPremium || false,
          createdAt: p.createdAt || new Date().toISOString()
        };
      }
    }

    if (conversations) {
      if (!this.schema.conversations) this.schema.conversations = {};
      if (Array.isArray(conversations)) {
        conversations.forEach((c) => {
          if (c && c.id) this.schema.conversations![c.id] = c;
        });
      } else if (typeof conversations === 'object') {
        Object.entries(conversations).forEach(([cid, conv]) => {
          if (conv && cid) this.schema.conversations![cid] = conv;
        });
      }
    }

    if (chatMessages && typeof chatMessages === 'object') {
      if (!this.schema.chatMessages) this.schema.chatMessages = {};
      Object.entries(chatMessages).forEach(([cid, msgs]) => {
        if (!Array.isArray(msgs)) return;
        const existing = this.schema.chatMessages![cid] || [];
        const byId = new Map<string, ChatMessage>();
        [...existing, ...msgs].forEach((m) => {
          if (m && m.id) byId.set(m.id, m);
        });
        this.schema.chatMessages![cid] = Array.from(byId.values()).sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      });
    }

    this.reconcileChatHistory(false);
    this.save();

    if (this.db) {
      for (const u of users) {
        if (u && u.id) {
          this.db.collection('users').doc(u.id).set(this.schema.users[u.id]).catch((e: any) => console.error(e));
        }
      }
      for (const p of profiles) {
        if (p && p.id) {
          this.db.collection('profiles').doc(p.id).set(this.schema.profiles[p.id]).catch((e: any) => console.error(e));
        }
      }
    }
  }

  // --- Brand Outreach Leads methods ---
  public getOutreachLeads(): OutreachLead[] {
    return Object.values(this.schema.outreachLeads || {});
  }

  public saveOutreachLead(lead: OutreachLead): void {
    if (!this.schema.outreachLeads) {
      this.schema.outreachLeads = {};
    }
    this.schema.outreachLeads[lead.id] = lead;
    this.save();
    if (this.db) {
      this.db.collection('outreachLeads').doc(lead.id).set(lead).catch((e: any) => console.error('Firestore saveLead error:', e));
    }
  }

  public saveOutreachLeadsBulk(leads: OutreachLead[]): void {
    if (!this.schema.outreachLeads) {
      this.schema.outreachLeads = {};
    }
    leads.forEach(l => {
      this.schema.outreachLeads![l.id] = l;
    });
    this.save();
    if (this.db) {
      const batch = this.db.batch();
      leads.forEach(l => {
        batch.set(this.db!.collection('outreachLeads').doc(l.id), l);
      });
      batch.commit().catch((e: any) => console.error('Firestore saveLeadsBulk error:', e));
    }
  }

  public deleteOutreachLead(leadId: string): boolean {
    if (this.schema.outreachLeads && this.schema.outreachLeads[leadId]) {
      delete this.schema.outreachLeads[leadId];
      this.save();
      if (this.db) {
        this.db.collection('outreachLeads').doc(leadId).delete().catch((e: any) => console.error('Firestore deleteLead error:', e));
      }
      return true;
    }
    return false;
  }

  public clearAllOutreachLeads(): void {
    this.schema.outreachLeads = {};
    this.save();
    // note: firestore collection deletion left to manual or client-by-client cleanup
  }

  // --- Outreach Campaigns methods ---
  public getOutreachCampaigns(): OutreachCampaign[] {
    return Object.values(this.schema.outreachCampaigns || {});
  }

  public saveOutreachCampaign(campaign: OutreachCampaign): void {
    if (!this.schema.outreachCampaigns) {
      this.schema.outreachCampaigns = {};
    }
    this.schema.outreachCampaigns[campaign.id] = campaign;
    this.save();
    if (this.db) {
      this.db.collection('outreachCampaigns').doc(campaign.id).set(campaign).catch((e: any) => console.error('Firestore saveCampaign error:', e));
    }
  }

  public deleteOutreachCampaign(campaignId: string): boolean {
    if (this.schema.outreachCampaigns && this.schema.outreachCampaigns[campaignId]) {
      delete this.schema.outreachCampaigns[campaignId];
      this.save();
      if (this.db) {
        this.db.collection('outreachCampaigns').doc(campaignId).delete().catch((e: any) => console.error('Firestore deleteCampaign error:', e));
      }
      return true;
    }
    return false;
  }

  // --- Dynamic Site CMS Settings & Category Counts ---
  public getSiteSettings(): SiteSettings {
    if (!this.schema.siteSettings) {
      this.schema.siteSettings = JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS));
    }
    return this.schema.siteSettings!;
  }

  public updateSiteSettings(patch: Partial<SiteSettings>): SiteSettings {
    const current = this.getSiteSettings();
    const updated: SiteSettings = {
      ...current,
      ...patch,
      sectionsVisibility: {
        ...current.sectionsVisibility,
        ...(patch.sectionsVisibility || {}),
      },
      testimonials: Array.isArray(patch.testimonials)
        ? patch.testimonials
        : current.testimonials,
      featuredProfileSlugs: Array.isArray(patch.featuredProfileSlugs)
        ? patch.featuredProfileSlugs
        : current.featuredProfileSlugs,
      updatedAt: new Date().toISOString(),
    };
    this.schema.siteSettings = updated;
    this.addActivityLog(
      'সিস্টেম এডমিন (Admin)',
      'ওয়েবসাইটের ডায়নামিক সেটিংস ও কন্টেন্ট আপডেট করেছেন',
      'updated dynamic website settings and layout controls'
    );
    this.save();
    if (this.db) {
      this.db.collection('siteSettings').doc('main').set(updated).catch((e: any) => console.error('Firestore siteSettings update error:', e));
    }
    return updated;
  }

  public resetSiteSettings(): SiteSettings {
    const fresh: SiteSettings = {
      ...JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)),
      updatedAt: new Date().toISOString(),
    };
    this.schema.siteSettings = fresh;
    this.save();
    if (this.db) {
      this.db.collection('siteSettings').doc('main').set(fresh).catch((e: any) => console.error('Firestore siteSettings reset error:', e));
    }
    return fresh;
  }

  public getCategoryCounts(): Record<string, number> {
    const counts: Record<string, number> = {};
    const list = this.getProfilesList().filter((p) => p && p.isPublic && p.isActive && p.verification?.approved !== false);
    for (const p of list) {
      if (p.primaryCategory) {
        counts[p.primaryCategory] = (counts[p.primaryCategory] || 0) + 1;
      }
      if (Array.isArray(p.specialties)) {
        for (const sp of p.specialties) {
          counts[sp] = (counts[sp] || 0) + 1;
        }
      }
    }
    return counts;
  }

  // --- Two-Way In-App Chat & Admin Chat Logs ---

  public startOrGetConversation(params: {
    initiator: ChatParticipant;
    targetProfileId?: string;
    targetUserId?: string;
    targetName?: string;
    targetSlug?: string;
    jobId?: string;
  }): ChatConversation {
    if (!this.schema.conversations) this.schema.conversations = {};
    if (!this.schema.chatMessages) this.schema.chatMessages = {};

    const targetProfile = params.targetProfileId
      ? this.schema.profiles[params.targetProfileId] ||
        this.getProfilesList().find((p) => p.slug === params.targetProfileId || p.id === params.targetProfileId)
      : undefined;

    const targetId = targetProfile?.user || params.targetUserId || 'usr_admin';
    const targetParticipant: ChatParticipant = {
      id: targetId,
      name: targetProfile?.fullName || params.targetName || 'কর্মী / সাপোর্ট',
      role: targetProfile?.role || 'worker',
      phone: targetProfile?.phone,
      slug: targetProfile?.slug || params.targetSlug,
    };

    const existing = Object.values(this.schema.conversations).find((conv) => {
      const hasBoth =
        conv.participantIds.includes(params.initiator.id) &&
        conv.participantIds.includes(targetId);
      if (!hasBoth) return false;
      if (targetProfile && conv.artisanProfileId) {
        return conv.artisanProfileId === targetProfile.id;
      }
      return true;
    });

    if (existing) {
      return existing;
    }

    const now = new Date().toISOString();
    const convId = `conv_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const newConv: ChatConversation = {
      id: convId,
      participantIds: Array.from(new Set([params.initiator.id, targetId])),
      participants:
        params.initiator.id === targetId
          ? [params.initiator]
          : [params.initiator, targetParticipant],
      artisanProfileId: targetProfile?.id,
      artisanSlug: targetProfile?.slug || params.targetSlug,
      artisanName: targetParticipant.name,
      jobId: params.jobId,
      lastMessage: '',
      lastMessageAt: now,
      createdAt: now,
      unreadCount: {},
      callRequested: false,
      callPermissionGranted: false,
    };

    this.schema.conversations[convId] = newConv;
    this.schema.chatMessages[convId] = [];
    this.save();
    return newConv;
  }

  private sortMessagesChronological(messages: ChatMessage[] = []): ChatMessage[] {
    return [...messages].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }

  public reconcileChatHistory(saveIfChanged = true): boolean {
    if (!this.schema.conversations) this.schema.conversations = {};
    if (!this.schema.chatMessages) this.schema.chatMessages = {};

    let changed = false;
    const allConvIds = new Set<string>([
      ...Object.keys(this.schema.conversations),
      ...Object.keys(this.schema.chatMessages),
    ]);

    for (const convId of allConvIds) {
      const rawMsgs = this.schema.chatMessages[convId] || [];
      const sortedMsgs = this.sortMessagesChronological(rawMsgs);
      if (
        rawMsgs.length !== sortedMsgs.length ||
        rawMsgs.some((m, idx) => m?.id !== sortedMsgs[idx]?.id)
      ) {
        this.schema.chatMessages[convId] = sortedMsgs;
        changed = true;
      }

      let conv = this.schema.conversations[convId];

      // Recover orphaned message threads that exist in chatMessages without a conversation header
      if (!conv && sortedMsgs.length > 0) {
        const participantMap = new Map<string, ChatParticipant>();
        for (const msg of sortedMsgs) {
          if (!participantMap.has(msg.senderId)) {
            const prof =
              this.getProfileByUserId(msg.senderId) ||
              this.getProfilesList().find((p) => p.slug === msg.senderId || p.id === msg.senderId);
            participantMap.set(msg.senderId, {
              id: msg.senderId,
              name: prof?.fullName || msg.senderName || 'ব্যবহারকারী',
              role: prof?.role || msg.senderRole || 'guest',
              phone: prof?.phone || '',
              slug: prof?.slug,
            });
          }
        }
        const participants = Array.from(participantMap.values());
        if (participants.length === 1) {
          const adminProf = this.getProfileByUserId('usr_admin');
          participants.push({
            id: 'usr_admin',
            name: adminProf?.fullName || 'ম্যানপাওয়ার হাব সাপোর্ট',
            role: 'admin',
            phone: adminProf?.phone || '',
            slug: adminProf?.slug,
          });
        }
        const firstMsg = sortedMsgs[0];
        const lastMsg = sortedMsgs[sortedMsgs.length - 1];
        const callReqMsg = sortedMsgs.find((m) => m.messageType === 'call_request');
        const workerPart = participants.find((p) => p.role !== 'guest' && p.role !== 'user' && p.id !== 'usr_admin');
        const workerProf = workerPart ? this.getProfileByUserId(workerPart.id) : undefined;

        conv = {
          id: convId,
          participantIds: participants.map((p) => p.id),
          participants,
          artisanProfileId: workerProf?.id,
          artisanSlug: workerProf?.slug || workerPart?.slug,
          artisanName: workerProf?.fullName || workerPart?.name || participants[participants.length - 1]?.name,
          lastMessage: lastMsg.text,
          lastMessageAt: lastMsg.createdAt,
          createdAt: firstMsg.createdAt,
          unreadCount: {},
          callRequested: Boolean(callReqMsg),
          callRequestedAt: callReqMsg?.createdAt,
          callRequestedBy: callReqMsg?.senderId,
          callPermissionGranted: false,
        };
        this.schema.conversations[convId] = conv;
        changed = true;
      }

      if (conv) {
        // Keep participant phone/name metadata synced with latest registered profiles
        const enrichedParticipants = (conv.participants || []).map((p) => {
          if (p.id && !p.id.startsWith('guest_')) {
            const prof = this.getProfileByUserId(p.id);
            if (prof && ((!p.phone && prof.phone) || (!p.slug && prof.slug))) {
              changed = true;
              return {
                ...p,
                phone: p.phone || prof.phone,
                slug: p.slug || prof.slug,
              };
            }
          }
          return p;
        });
        conv.participants = enrichedParticipants;

        if (sortedMsgs.length > 0) {
          const latestMsg = sortedMsgs[sortedMsgs.length - 1];
          const latestTime = new Date(latestMsg.createdAt).getTime();
          const convLastTime = new Date(conv.lastMessageAt || 0).getTime();
          if (!conv.lastMessage || latestTime > convLastTime) {
            conv.lastMessage = latestMsg.text;
            conv.lastMessageAt = latestMsg.createdAt;
            changed = true;
          }
          if (!conv.callRequested && sortedMsgs.some((m) => m.messageType === 'call_request')) {
            const callMsg = sortedMsgs.find((m) => m.messageType === 'call_request')!;
            conv.callRequested = true;
            conv.callRequestedAt = callMsg.createdAt;
            conv.callRequestedBy = callMsg.senderId;
            changed = true;
          }
        }
      }
    }

    if (changed && saveIfChanged) {
      this.save();
    }
    return changed;
  }

  public getChatBackupData(): {
    conversations: Record<string, ChatConversation>;
    chatMessages: Record<string, ChatMessage[]>;
  } {
    this.reconcileChatHistory(false);
    return {
      conversations: this.schema.conversations || {},
      chatMessages: this.schema.chatMessages || {},
    };
  }

  public getConversationById(convId: string): ChatConversation | null {
    this.reconcileChatHistory(true);
    return this.schema.conversations?.[convId] || null;
  }

  public getUserConversations(userId: string): ChatConversation[] {
    this.reconcileChatHistory(true);
    const list = Object.values(this.schema.conversations || {}).filter((c) =>
      c.participantIds.includes(userId)
    );
    return list.sort(
      (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
    );
  }

  public getAllConversationsWithMessages(): {
    conversation: ChatConversation;
    messages: ChatMessage[];
  }[] {
    this.reconcileChatHistory(true);
    const items = Object.values(this.schema.conversations || {}).map((c) => {
      const messages = this.sortMessagesChronological(this.schema.chatMessages?.[c.id] || []);
      return { conversation: c, messages };
    });
    return items.sort((a, b) => {
      const aTime = new Date(
        a.messages[a.messages.length - 1]?.createdAt || a.conversation.lastMessageAt || a.conversation.createdAt
      ).getTime();
      const bTime = new Date(
        b.messages[b.messages.length - 1]?.createdAt || b.conversation.lastMessageAt || b.conversation.createdAt
      ).getTime();
      return bTime - aTime;
    });
  }

  public getMessagesByConversationId(convId: string): ChatMessage[] {
    return this.sortMessagesChronological(this.schema.chatMessages?.[convId] || []);
  }

  public addChatMessage(params: {
    conversationId: string;
    senderId: string;
    senderName: string;
    senderRole: string;
    text: string;
    imageUrl?: string;
    audioUrl?: string;
    messageType?: 'text' | 'call_request' | 'booking_notice' | 'media';
  }): ChatMessage | null {
    const conv = this.schema.conversations?.[params.conversationId];
    if (!conv) return null;
    if (!this.schema.chatMessages) this.schema.chatMessages = {};
    if (!this.schema.chatMessages[params.conversationId]) {
      this.schema.chatMessages[params.conversationId] = [];
    }

    const now = new Date().toISOString();
    const cleanedText = (params.text || '').trim();
    const msg: ChatMessage = {
      id: `msg_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      conversationId: params.conversationId,
      senderId: params.senderId,
      senderName: params.senderName,
      senderRole: params.senderRole,
      text: cleanedText,
      ...(params.imageUrl ? { imageUrl: params.imageUrl } : {}),
      ...(params.audioUrl ? { audioUrl: params.audioUrl } : {}),
      messageType: params.messageType || (params.imageUrl || params.audioUrl ? 'media' : 'text'),
      createdAt: now,
      readBy: [params.senderId],
    };

    this.schema.chatMessages[params.conversationId].push(msg);
    conv.lastMessage =
      cleanedText ||
      (params.imageUrl && params.audioUrl
        ? '📷 সমস্যার ছবি ও ভয়েস নোট'
        : params.imageUrl
        ? '📷 সমস্যার ছবি পাঠানো হয়েছে'
        : '🎤 ভয়েস মেসেজ পাঠানো হয়েছে');
    conv.lastMessageAt = now;
    if (params.messageType === 'call_request') {
      conv.callRequested = true;
      conv.callRequestedAt = now;
      conv.callRequestedBy = params.senderId;
    }
    if (!conv.unreadCount) conv.unreadCount = {};
    conv.participantIds.forEach((pid) => {
      if (pid !== params.senderId) {
        conv.unreadCount![pid] = (conv.unreadCount![pid] || 0) + 1;
      }
    });

    this.save();
    return msg;
  }

  public requestChatCallPermission(convId: string, requesterId: string): ChatConversation | null {
    const conv = this.schema.conversations?.[convId];
    if (!conv) return null;
    conv.callRequested = true;
    conv.callRequestedAt = new Date().toISOString();
    conv.callRequestedBy = requesterId;
    this.save();
    return conv;
  }

  public setChatCallPermission(convId: string, granted: boolean): ChatConversation | null {
    const conv = this.schema.conversations?.[convId];
    if (!conv) return null;
    conv.callPermissionGranted = granted;
    conv.callGrantedAt = granted ? new Date().toISOString() : undefined;
    if (granted) {
      // Backfill target participant phone if missing on older conversations
      conv.participants = conv.participants.map((p) => {
        if (!p.phone && p.id !== 'usr_admin' && !p.id.startsWith('guest_')) {
          const prof = this.getProfileByUserId(p.id);
          if (prof?.phone) return { ...p, phone: prof.phone };
        }
        return p;
      });
    }
    this.save();
    return conv;
  }

  public markConversationRead(convId: string, userId: string): void {
    const conv = this.schema.conversations?.[convId];
    if (!conv) return;
    if (conv.unreadCount) {
      conv.unreadCount[userId] = 0;
    }
    const msgs = this.schema.chatMessages?.[convId] || [];
    msgs.forEach((m) => {
      if (!m.readBy) m.readBy = [];
      if (!m.readBy.includes(userId)) {
        m.readBy.push(userId);
      }
    });
    this.save();
  }

  // --- Online Payment & Service Orders / Escrow ---

  public createOrder(input: Omit<ServiceOrder, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'escrowStatus'> & {
    escrowStatus?: EscrowStatus;
  }): ServiceOrder {
    if (!this.schema.orders) this.schema.orders = {};
    const now = new Date().toISOString();
    const id = `ord_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const isDigital = input.paymentMethod !== 'cash';
    const order: ServiceOrder = {
      ...input,
      id,
      status: 'pending',
      escrowStatus: input.escrowStatus || (isDigital ? 'escrow_held' : 'unpaid'),
      createdAt: now,
      updatedAt: now,
    };

    this.schema.orders[id] = order;
    this.addActivityLog(
      order.customerName,
      `${order.artisanName}-এর জন্য "${order.serviceTitle}" সার্ভিস বুক করেছেন`,
      `booked "${order.serviceTitle}" with ${order.artisanName}`
    );
    this.save();
    return order;
  }

  public getOrderById(orderId: string): ServiceOrder | null {
    return this.schema.orders?.[orderId] || null;
  }

  public getOrdersForUser(userId: string): ServiceOrder[] {
    return Object.values(this.schema.orders || {})
      .filter((o) => o.customerId === userId || o.artisanUserId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getAllOrders(): ServiceOrder[] {
    return Object.values(this.schema.orders || {}).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public updateOrder(
    orderId: string,
    patch: { status?: OrderStatus; escrowStatus?: EscrowStatus; adminNotes?: string }
  ): ServiceOrder | null {
    const order = this.schema.orders?.[orderId];
    if (!order) return null;

    const prevStatus = order.status;
    if (patch.status) order.status = patch.status;
    if (patch.escrowStatus) order.escrowStatus = patch.escrowStatus;
    if (patch.adminNotes !== undefined) order.adminNotes = patch.adminNotes;
    order.updatedAt = new Date().toISOString();

    if (patch.status === 'completed' && prevStatus !== 'completed') {
      order.completedAt = order.updatedAt;
      if (order.escrowStatus === 'escrow_held') {
        order.escrowStatus = 'released';
      }
      const artisanProf =
        this.schema.profiles[order.artisanProfileId] ||
        this.getProfileByUserId(order.artisanUserId);
      if (artisanProf) {
        artisanProf.jobsCompleted = (artisanProf.jobsCompleted || 0) + 1;
      }
    }

    this.addActivityLog(
      'অর্ডার সিস্টেম',
      `অর্ডার #${order.id.slice(-6)} এর অবস্থা "${order.status}" করা হয়েছে`,
      `updated order #${order.id.slice(-6)} status to ${order.status}`
    );
    this.save();
    return order;
  }

  // --- B2B Contracting & Bulk Manpower Requests (100-200 Workers) ---

  public createB2BRequest(
    input: Omit<B2BManpowerRequest, 'id' | 'status' | 'createdAt'>
  ): B2BManpowerRequest {
    if (!this.schema.b2bRequests) this.schema.b2bRequests = {};
    const id = `b2b_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const record: B2BManpowerRequest = {
      ...input,
      id,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    this.schema.b2bRequests[id] = record;
    this.addActivityLog(
      record.companyName,
      `${record.workerCount} জন ${record.workerCategory} ম্যানপাওয়ার/ঠিকাদারি চাহিদা পাঠিয়েছেন`,
      `submitted B2B manpower request for ${record.workerCount} ${record.workerCategory}`
    );
    this.save();
    return record;
  }

  public getAllB2BRequests(): B2BManpowerRequest[] {
    return Object.values(this.schema.b2bRequests || {}).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public updateB2BRequestStatus(
    id: string,
    status: B2BManpowerRequest['status']
  ): B2BManpowerRequest | null {
    const item = this.schema.b2bRequests?.[id];
    if (!item) return null;
    item.status = status;
    this.save();
    return item;
  }

  public deleteB2BRequest(id: string): boolean {
    if (this.schema.b2bRequests?.[id]) {
      delete this.schema.b2bRequests[id];
      this.save();
      return true;
    }
    return false;
  }

  // --- 30-Second Emergency Callback Requests ---

  public createCallbackRequest(input: {
    phone: string;
    area: string;
    category?: string;
  }): CallbackRequest {
    if (!this.schema.callbackRequests) this.schema.callbackRequests = {};
    const id = `cb_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const record: CallbackRequest = {
      id,
      phone: input.phone.trim(),
      area: input.area.trim(),
      category: input.category ? input.category.trim() : undefined,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    this.schema.callbackRequests[id] = record;
    this.addActivityLog(
      'ইমার্জেন্সি কলব্যাক',
      `${record.area} এলাকা থেকে ৩০ সেকেন্ডের কলব্যাক অনুরোধ (${record.phone.slice(0, 3)}****${record.phone.slice(-3)})`,
      `requested 30-second emergency callback from ${record.area}`
    );
    this.save();
    return record;
  }

  public getAllCallbackRequests(): CallbackRequest[] {
    return Object.values(this.schema.callbackRequests || {}).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public updateCallbackRequestStatus(
    id: string,
    status: CallbackRequest['status']
  ): CallbackRequest | null {
    const item = this.schema.callbackRequests?.[id];
    if (!item) return null;
    item.status = status;
    this.save();
    return item;
  }

  public deleteCallbackRequest(id: string): boolean {
    if (this.schema.callbackRequests?.[id]) {
      delete this.schema.callbackRequests[id];
      this.save();
      return true;
    }
    return false;
  }
}

export const dbStore = new DBStore();
export type { Schema };

