export type EmploymentStatusKey =
  | 'student'
  | 'job_seeker_fulltime'
  | 'part_time_seeker'
  | 'experienced_pro';

export type WorkShiftKey =
  | 'morning'
  | 'afternoon_evening'
  | 'weekend_only'
  | 'anytime_fulltime';

export type OwnAssetKey =
  | 'bicycle'
  | 'motorcycle'
  | 'smartphone'
  | 'laptop';

export type PreferredWorkTypeKey =
  | 'apprentice_learn'
  | 'delivery_field'
  | 'office_showroom'
  | 'event_support';

export interface CatalogOption<K extends string = string> {
  key: K;
  bn: string;
  en: string;
}

export const EMPLOYMENT_STATUS_OPTIONS: CatalogOption<EmploymentStatusKey>[] = [
  { key: 'student', bn: 'শিক্ষার্থী (পড়াশোনার পাশাপাশি কাজ)', en: 'Student (Part-Time)' },
  { key: 'job_seeker_fulltime', bn: 'চাকরিপ্রার্থী (ফুল-টাইম ফ্রি)', en: 'Job Seeker (Full-Time Free)' },
  { key: 'part_time_seeker', bn: 'পার্ট-টাইম কাজ খুঁজছি', en: 'Looking for Part-Time' },
  { key: 'experienced_pro', bn: 'অভিজ্ঞ পেশাদার / টেকনিশিয়ান', en: 'Experienced Professional' },
];

export const WORK_SHIFT_OPTIONS: CatalogOption<WorkShiftKey>[] = [
  { key: 'morning', bn: 'সকাল শিফট (৮টা–১টা)', en: 'Morning Shift (8am–1pm)' },
  { key: 'afternoon_evening', bn: 'বিকাল ও সন্ধ্যা (২টা–৯টা)', en: 'Afternoon / Evening (2pm–9pm)' },
  { key: 'weekend_only', bn: 'শুধুমাত্র শুক্র-শনিবার', en: 'Weekends Only (Fri-Sat)' },
  { key: 'anytime_fulltime', bn: 'যেকোনো সময় (ফুল-টাইম)', en: 'Anytime (Full-Time)' },
];

export const OWN_ASSET_OPTIONS: CatalogOption<OwnAssetKey>[] = [
  { key: 'bicycle', bn: 'বাইসাইকেল আছে', en: 'Has Bicycle' },
  { key: 'motorcycle', bn: 'মোটরসাইকেল আছে', en: 'Has Motorcycle' },
  { key: 'smartphone', bn: 'স্মার্টফোন আছে', en: 'Has Smartphone' },
  { key: 'laptop', bn: 'ল্যাপটপ / কম্পিউটার আছে', en: 'Has Laptop / PC' },
];

export const PREFERRED_WORK_TYPE_OPTIONS: CatalogOption<PreferredWorkTypeKey>[] = [
  { key: 'apprentice_learn', bn: 'হাতে-কলমে কাজ শিখতে চাই (হেল্পার)', en: 'Learn Hands-on (Apprentice/Helper)' },
  { key: 'delivery_field', bn: 'ডেলিভারি ও ফিল্ড ওয়ার্ক', en: 'Delivery & Field Work' },
  { key: 'office_showroom', bn: 'দোকান, শোরুম বা অফিস সহায়তা', en: 'Shop, Showroom or Office' },
  { key: 'event_support', bn: 'ইভেন্ট ও ক্যাটারিং সাপোর্ট', en: 'Event & Catering Support' },
];

export const REFERENCE_RELATION_OPTIONS: CatalogOption[] = [
  { key: 'father_guardian', bn: 'পিতা / মাতা / অভিভাবক', en: 'Parent / Guardian' },
  { key: 'elder_sibling', bn: 'বড় ভাই / বোন', en: 'Elder Sibling' },
  { key: 'local_ostad', bn: 'ওস্তাদ / প্রশিক্ষক / সিনিয়র', en: 'Master / Ostad / Trainer' },
  { key: 'neighbor_known', bn: 'এলাকার পরিচিত / জনপ্রতিনিধি', en: 'Local Elder / Known Reference' },
];

export const DAILY_GIG_TEMPLATES = [
  {
    id: 'event_volunteer',
    jobType: 'daily_gig' as const,
    category: 'event_catering',
    labelBN: 'অনুষ্ঠানের ভলান্টিয়ার / সার্ভিং (১ দিন)',
    labelEN: 'Event Volunteer / Serving (1 Day)',
    titleBN: 'বিয়ে ও সামাজিক অনুষ্ঠানের জন্য ৫ জন ভলান্টিয়ার/সার্ভিং কর্মী প্রয়োজন',
    titleEN: 'Need 5 Event Volunteers / Serving Helpers for 1-Day Function',
    budgetBN: 'দৈনিক ৬০০ টাকা + খাবার',
    budgetEN: '৳600/day + meal',
    workersNeeded: 5,
    durationBN: '১ দিন (বিকাল–রাত)',
    shiftSlot: 'afternoon_evening' as WorkShiftKey,
    descBN: 'অনুষ্ঠানে অতিথি রিসিপশন, খাবার পরিবেশন ও ডেকোরেশন গোছানোর জন্য ৫ জন চটপটে শিক্ষার্থী/যুবক প্রয়োজন।',
  },
  {
    id: 'shop_stock_helper',
    jobType: 'daily_gig' as const,
    category: 'shop_office_support',
    labelBN: 'দোকান/গোডাউনের স্টক হেল্পার (১–২ দিন)',
    labelEN: 'Shop / Stock Helper (1–2 Days)',
    titleBN: 'শোরুম ও গোডাউনের মালামাল সাজাতে ২ জন পার্ট-টাইম হেল্পার প্রয়োজন',
    titleEN: 'Need 2 Part-Time Stock / Inventory Helpers for Shop',
    budgetBN: 'দৈনিক ৫০০ টাকা',
    budgetEN: '৳500/day',
    workersNeeded: 2,
    durationBN: '১ দিন (সকাল শিফট)',
    shiftSlot: 'morning' as WorkShiftKey,
    descBN: 'দোকানের নতুন মালামাল গুছিয়ে রাখা, ইনভেন্টরি হিসাব ও কাস্টমার সহায়তার জন্য ২ জন পরিশ্রমী তরুণ প্রয়োজন।',
  },
  {
    id: 'apprentice_helper_pair',
    jobType: 'apprentice_pair' as const,
    category: 'apprentice_helper',
    labelBN: 'মিস্ত্রির সাথে হেল্পার/শিক্ষানবিশ পেয়ারিং',
    labelEN: 'Helper / Apprentice Pairing with Pro',
    titleBN: 'সিনিয়র এসি/ইলেকট্রিশিয়ানের সাথে কাজ শেখা ও সহায়তার জন্য ১ জন হেল্পার প্রয়োজন',
    titleEN: 'Apprentice Helper Needed to Work & Learn with Senior Technician',
    budgetBN: 'দৈনিক ৪০০ – ৬০০ টাকা',
    budgetEN: '৳400 – ৳600/day',
    workersNeeded: 1,
    durationBN: 'দৈনিক / সাপ্তাহিক (কাজ শেখার সুযোগ)',
    shiftSlot: 'anytime_fulltime' as WorkShiftKey,
    descBN: 'সিনিয়র টেকনিশিয়ানের সাথে যন্ত্রপাতি বহন, টুলস এগিয়ে দেওয়া ও হাতে-কলমে এসি/ইলেকট্রিক্যাল কাজ শেখার সুযোগ।',
  },
];

export const ENTRY_LEVEL_CATEGORY_KEYS = new Set([
  'delivery',
  'event_catering',
  'shop_office_support',
  'personal_care_help',
  'education_tutoring',
  'apprentice_helper',
  'digital_micro_work',
]);

export function resolveOptionLabel(
  list: CatalogOption[],
  key: string | undefined,
  isBN: boolean
): string {
  if (!key) return '';
  const match = list.find((item) => item.key === key);
  if (!match) return key;
  return isBN ? match.bn : match.en;
}
