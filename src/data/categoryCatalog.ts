import { CategoryGroupKey, CmsCategoryItem } from '../types';

export interface CategoryGroupMeta {
  key: CategoryGroupKey;
  titleBN: string;
  titleEN: string;
}

export const CATEGORY_GROUPS: CategoryGroupMeta[] = [
  {
    key: 'trades',
    titleBN: 'টেকনিক্যাল ও শ্রম সেবা (কাজের ক্যাটাগরি)',
    titleEN: 'Skilled Trades & Technical Services',
  },
  {
    key: 'home_logistics',
    titleBN: 'গৃহস্থালি, পরিবহন ও সহায়ক সেবা',
    titleEN: 'Household, Transport & Support',
  },
  {
    key: 'entry_parttime',
    titleBN: 'পার্ট-টাইম ও নতুন কর্মী (শিক্ষার্থী ও যুব)',
    titleEN: 'Part-Time & Entry-Level (Youth & Students)',
  },
  {
    key: 'specialists_emergency',
    titleBN: 'বিশেষজ্ঞ জোন, জরুরী সেবা ও প্রশিক্ষণ',
    titleEN: 'Specialists Zone, Emergency & Training',
  },
  {
    key: 'merchants_b2b',
    titleBN: 'মার্চেন্ট হাব ও ব্যবসায়িক পার্টনারশিপ',
    titleEN: 'Merchant Hub & B2B Contracting',
  },
];

export const CANONICAL_CATEGORIES: CmsCategoryItem[] = [
  // 1. Skilled Trades & Technical Services
  {
    key: 'mason',
    group: 'trades',
    labelBN: 'নির্মাণ কাজ',
    labelEN: 'Construction Work',
    subCategoriesBN: ['রাজমিস্ত্রি', 'লেবার', 'হেল্পার'],
    subCategoriesEN: ['Mason', 'Labor', 'Helper'],
    featuredOnHero: true,
  },
  {
    key: 'electrician',
    group: 'trades',
    labelBN: 'ইলেকট্রিক্যাল',
    labelEN: 'Electrical',
    subCategoriesBN: ['ওয়ারিং', 'রিপেয়ার', 'হাউজ বোর্ড'],
    subCategoriesEN: ['Wiring', 'Repair', 'Panel Setup'],
    featuredOnHero: true,
  },
  {
    key: 'plumber',
    group: 'trades',
    labelBN: 'প্লাম্বিং',
    labelEN: 'Plumbing',
    subCategoriesBN: ['পাইপ ফিটিং', 'স্যানিটারি', 'পাম্প সেটআপ'],
    subCategoriesEN: ['Pipe Fitting', 'Sanitary', 'Pump'],
    featuredOnHero: true,
  },
  {
    key: 'welder',
    group: 'trades',
    labelBN: 'ওয়েল্ডিং',
    labelEN: 'Welding',
    subCategoriesBN: ['লোহার গেট', 'গ্রিল', 'স্টীল ও টিনশেড'],
    subCategoriesEN: ['Iron Gate', 'Grill', 'Steel Work'],
    featuredOnHero: true,
  },
  {
    key: 'painter',
    group: 'trades',
    labelBN: 'পেন্টিং ও ডেকোরেশন',
    labelEN: 'Painting & Decoration',
    subCategoriesBN: ['রং মিস্ত্রি', 'থাই গ্লাস', 'ইন্টেরিয়র'],
    subCategoriesEN: ['Painter', 'Thai Glass', 'Interior'],
    featuredOnHero: true,
  },
  {
    key: 'carpenter',
    group: 'trades',
    labelBN: 'কাঠমিস্ত্রি ও ফার্নিচার',
    labelEN: 'Carpentry & Furniture',
    subCategoriesBN: ['আসবাবপত্র', 'দরজা-জানালা', 'মিস্ত্রি কাজ'],
    subCategoriesEN: ['Furniture', 'Doors & Windows', 'Woodwork'],
    featuredOnHero: true,
  },
  {
    key: 'technical_repair',
    group: 'trades',
    labelBN: 'টেকনিক্যাল রিপেয়ার',
    labelEN: 'Technical Repair',
    subCategoriesBN: ['এসি', 'ফ্রিজ', 'টিভি ও ওয়াশিং মেশিন'],
    subCategoriesEN: ['AC', 'Fridge', 'TV & Washer'],
    featuredOnHero: true,
  },
  {
    key: 'digital_service',
    group: 'trades',
    labelBN: 'ডিজিটাল সার্ভিস',
    labelEN: 'Digital Service',
    subCategoriesBN: ['কম্পিউটার', 'অ্যাপ', 'সিসিটিভি ও নেটওয়ার্ক'],
    subCategoriesEN: ['Computer', 'App', 'CCTV & Network'],
    featuredOnHero: true,
  },

  // 2. Household, Transport & Support
  {
    key: 'cleaner',
    group: 'home_logistics',
    labelBN: 'গৃহস্থালি কাজ',
    labelEN: 'Household Work',
    subCategoriesBN: ['রান্না', 'ক্লিনিং', 'হোম কেয়ার'],
    subCategoriesEN: ['Cooking', 'Cleaning', 'Home Care'],
    featuredOnHero: true,
  },
  {
    key: 'driver',
    group: 'home_logistics',
    labelBN: 'ড্রাইভার',
    labelEN: 'Driver',
    subCategoriesBN: ['কার', 'পিকআপ', 'ট্রাক'],
    subCategoriesEN: ['Car', 'Pickup', 'Truck'],
    featuredOnHero: true,
  },
  {
    key: 'security_guard',
    group: 'home_logistics',
    labelBN: 'নিরাপত্তা কর্মী',
    labelEN: 'Security Staff',
    subCategoriesBN: ['গার্ড', 'কনস্টেবল', 'ফ্যাক্টরি প্রহরী'],
    subCategoriesEN: ['Guard', 'Constable', 'Site Patrol'],
    featuredOnHero: true,
  },
  {
    key: 'gardener',
    group: 'home_logistics',
    labelBN: 'কৃষি ও বাগান',
    labelEN: 'Agriculture & Gardening',
    subCategoriesBN: ['মালী', 'কৃষি শ্রমিক', 'খামার সহায়তা'],
    subCategoriesEN: ['Gardener', 'Farm Labor', 'Agro Care'],
    featuredOnHero: false,
  },
  {
    key: 'office_support',
    group: 'home_logistics',
    labelBN: 'অফিস সাপোর্ট',
    labelEN: 'Office Support',
    subCategoriesBN: ['আইটি সাপোর্ট', 'অফিস অ্যাসিস্ট্যান্ট', 'সিকিউরিটি'],
    subCategoriesEN: ['IT Support', 'Office Assistant', 'Security'],
    featuredOnHero: false,
  },

  // 2B. Part-Time & Entry-Level (Youth, Students & Unemployed Transformation)
  {
    key: 'delivery',
    group: 'entry_parttime',
    isEntryLevel: true,
    labelBN: 'ডেলিভারি ও লজিস্টিকস',
    labelEN: 'Delivery & Logistics',
    subCategoriesBN: ['পার্সেল ডেলিভারি', 'ফুড ডেলিভারি', 'বাজার-সদাই পৌঁছে দেওয়া', 'কুরিয়ার হেল্পার'],
    subCategoriesEN: ['Parcel Delivery', 'Food Delivery', 'Grocery Drop-off', 'Courier Helper'],
    featuredOnHero: true,
  },
  {
    key: 'event_catering',
    group: 'entry_parttime',
    isEntryLevel: true,
    labelBN: 'ইভেন্ট ও ক্যাটারিং সাপোর্ট',
    labelEN: 'Event & Catering Support',
    subCategoriesBN: ['বিয়ে/অনুষ্ঠানের ভলান্টিয়ার', 'ওয়েটার/সার্ভিং টিম', 'স্টেজ ও ডেকোরেশন হেল্পার', 'গেস্ট রিসিপশন'],
    subCategoriesEN: ['Event Volunteer', 'Waiter / Serving Team', 'Stage & Decor Helper', 'Guest Reception'],
    featuredOnHero: false,
  },
  {
    key: 'shop_office_support',
    group: 'entry_parttime',
    isEntryLevel: true,
    labelBN: 'দোকান, শোরুম ও অফিস সহায়তা',
    labelEN: 'Shop, Showroom & Office Support',
    subCategoriesBN: ['সেলস অ্যাসিস্ট্যান্ট', 'স্টক/ইনভেন্টরি হেল্পার', 'ডাটা এন্ট্রি অপারেটর', 'অফিস পিয়ন/রিসিভিং'],
    subCategoriesEN: ['Sales Assistant', 'Stock / Inventory Helper', 'Data Entry Operator', 'Office Peon / Receiving'],
    featuredOnHero: false,
  },
  {
    key: 'personal_care_help',
    group: 'entry_parttime',
    isEntryLevel: true,
    labelBN: 'গৃহস্থালী ও ব্যক্তিগত সহায়তা',
    labelEN: 'Household & Personal Help',
    subCategoriesBN: ['বয়স্ক বা রোগীর কেয়ারগিভার (সহচর)', 'বাচ্চাদের দেখাশোনা', 'বাজার ও বিল পরিশোধ সহায়ক'],
    subCategoriesEN: ['Elderly / Patient Companion', 'Childcare Assistant', 'Grocery & Bill Errands'],
    featuredOnHero: false,
  },
  {
    key: 'education_tutoring',
    group: 'entry_parttime',
    isEntryLevel: true,
    labelBN: 'শিক্ষা ও স্কিল সাপোর্ট',
    labelEN: 'Education & Skill Support',
    subCategoriesBN: ['হোম টিউটর (প্রাথমিক/মাধ্যমিক)', 'হাতের লেখা/ড্রয়িং শেখানো', 'কম্পিউটার বেসিক শেখানো'],
    subCategoriesEN: ['Home Tutor (Primary/Secondary)', 'Handwriting / Drawing', 'Basic Computer Coaching'],
    featuredOnHero: false,
  },
  {
    key: 'apprentice_helper',
    group: 'entry_parttime',
    isEntryLevel: true,
    labelBN: 'অ্যাপ্রেন্টিস / শিক্ষানবিশ (হেল্পার)',
    labelEN: 'Apprentice / Trainee Helper',
    subCategoriesBN: ['ইলেকট্রিক্যাল হেল্পার', 'এসি টেকনিশিয়ান হেল্পার', 'রাজমিস্ত্রি/রংমিস্ত্রি জোগালি', 'গাড়ি/বাইক মেকানিক হেল্পার'],
    subCategoriesEN: ['Electrical Helper', 'AC Tech Apprentice', 'Mason / Painter Assistant', 'Auto / Bike Mechanic Helper'],
    featuredOnHero: false,
  },
  {
    key: 'digital_micro_work',
    group: 'entry_parttime',
    isEntryLevel: true,
    labelBN: 'ডিজিটাল ও অনলাইন মাইক্রো-কাজ',
    labelEN: 'Digital & Online Micro-Work',
    subCategoriesBN: ['ফেসবুক পেজ মডারেটর', 'প্রোডাক্ট ফটোগ্রাফি (মোবাইল)', 'কাস্টমার কল রিসিভিং', 'পোস্টার/ক্যানভা ডিজাইন'],
    subCategoriesEN: ['Facebook Page Moderator', 'Mobile Product Photography', 'Customer Call Handling', 'Poster / Canva Design'],
    featuredOnHero: false,
  },

  // 3. Specialists Zone, Emergency & Training
  {
    key: 'general_physician',
    group: 'specialists_emergency',
    labelBN: 'ডাক্তার (জেনারেল ফিজিশিয়ান)',
    labelEN: 'Doctor (General Physician)',
    subCategoriesBN: ['স্বাস্থ্য পরামর্শ', 'প্রাথমিক চিকিৎসা', 'হোম ভিজিট'],
    subCategoriesEN: ['Consultation', 'Primary Care', 'Home Visit'],
    featuredOnHero: false,
  },
  {
    key: 'dentist_specialist',
    group: 'specialists_emergency',
    labelBN: 'ডেন্টিস্ট (দাঁত বিশেষজ্ঞ)',
    labelEN: 'Dentist (Dental Specialist)',
    subCategoriesBN: ['দাঁতের চিকিৎসা', 'স্কেলিং', 'ডেন্টাল কেয়ার'],
    subCategoriesEN: ['Dental Care', 'Scaling', 'Checkup'],
    featuredOnHero: false,
  },
  {
    key: 'civil_engineer',
    group: 'specialists_emergency',
    labelBN: 'সিভিল ইঞ্জিনিয়ার ও ভূমি সেবা',
    labelEN: 'Civil Engineer & Land Survey',
    subCategoriesBN: ['ভবন নকশা', 'প্রজেক্ট সুপারভিশন', 'জমি জরিপ'],
    subCategoriesEN: ['Building Design', 'Supervision', 'Land Survey'],
    featuredOnHero: false,
  },
  {
    key: 'emergency_services',
    group: 'specialists_emergency',
    labelBN: 'জরুরী সেবা',
    labelEN: 'Emergency Services',
    subCategoriesBN: ['রক্ত সহায়তা', 'অক্সিজেন', 'অ্যাম্বুলেন্স'],
    subCategoriesEN: ['Blood Help', 'Oxygen', 'Ambulance'],
    featuredOnHero: false,
  },
  {
    key: 'training_development',
    group: 'specialists_emergency',
    labelBN: 'প্রশিক্ষণ ও উন্নয়ন',
    labelEN: 'Training & Development',
    subCategoriesBN: ['ট্রেনিং সেন্টার', 'দক্ষতা উন্নয়ন', 'ভোকেশনাল কোর্স'],
    subCategoriesEN: ['Training Center', 'Skill Workshop', 'Vocational'],
    featuredOnHero: false,
  },

  // 4. Merchant Hub & Business Partnership
  {
    key: 'contractor',
    group: 'merchants_b2b',
    labelBN: 'ঠিকাদার ও বাল্ক কর্মী টিম',
    labelEN: 'Contractor & Bulk Crew',
    subCategoriesBN: ['বাল্ক কর্মী সাপ্লাই', 'কমিশন ঠিকাদারি', 'প্রজেক্ট টিম'],
    subCategoriesEN: ['Bulk Manpower', 'Commission Contract', 'Project Crew'],
    featuredOnHero: false,
  },
  {
    key: 'hardware_service_center',
    group: 'merchants_b2b',
    labelBN: 'বাণিজ্যিক হাব ও সার্ভিস সেন্টার',
    labelEN: 'Commercial Hub & Service Center',
    subCategoriesBN: ['হার্ডওয়্যার দোকান', 'ওয়ার্কশপ', 'যন্ত্রাংশ সরবরাহ'],
    subCategoriesEN: ['Hardware Shop', 'Workshop', 'Parts Supply'],
    featuredOnHero: false,
  },
  {
    key: 'grocery_retail',
    group: 'merchants_b2b',
    labelBN: 'মুদি ও নিত্যপণ্য',
    labelEN: 'Grocery & Daily Essentials',
    subCategoriesBN: ['মুদি দোকান', 'নিত্যপণ্য সরবরাহ', 'হোম ডেলিভারি'],
    subCategoriesEN: ['Grocery Store', 'Daily Goods', 'Home Delivery'],
    featuredOnHero: false,
  },
  {
    key: 'pharmacy_medicine',
    group: 'merchants_b2b',
    labelBN: 'ফার্মেসী ও মেডিসিন',
    labelEN: 'Pharmacy & Medicine',
    subCategoriesBN: ['ঔষধ সরবরাহ', 'হেলথ কেয়ার', 'মেডিকেল স্টোর'],
    subCategoriesEN: ['Medicine Supply', 'Healthcare', 'Medical Store'],
    featuredOnHero: false,
  },
  {
    key: 'business_partnership',
    group: 'merchants_b2b',
    labelBN: 'ব্যবসায়িক পার্টনারশিপ',
    labelEN: 'Business Partnership',
    subCategoriesBN: ['মার্চেন্ট পার্টনার', 'সাব-কন্ট্রাক্ট', 'কর্পোরেট সাপ্লাই'],
    subCategoriesEN: ['Merchant Partner', 'Sub-Contract', 'Corporate Supply'],
    featuredOnHero: false,
  },
];

const KEY_TO_GROUP_MAP: Record<string, CategoryGroupKey> = CANONICAL_CATEGORIES.reduce(
  (acc, item) => {
    if (item.group) acc[item.key] = item.group;
    return acc;
  },
  {
    construction: 'trades',
    ac_technician: 'trades',
    fridge_ac: 'trades',
    fridge_repair: 'trades',
    washing_machine: 'trades',
    tv_repair: 'trades',
    computer: 'trades',
    computer_it: 'trades',
    cctv: 'trades',
    cctv_security: 'trades',
    thai_glass: 'trades',
    tailor: 'home_logistics',
    tailoring: 'home_logistics',
    cook: 'home_logistics',
    cooking_catering: 'home_logistics',
    cleaning_services: 'home_logistics',
    krishikaj: 'home_logistics',
    agriculture_farming: 'home_logistics',
    local_delivery: 'entry_parttime',
    delivery_logistics: 'entry_parttime',
    beauty_fashion: 'home_logistics',
    photography: 'home_logistics',
    medical_doctor: 'specialists_emergency',
    healthcare: 'specialists_emergency',
    land_services: 'specialists_emergency',
    business_owner: 'merchants_b2b',
  } as Record<string, CategoryGroupKey>
);

export function resolveCategoryGroup(cat: Partial<CmsCategoryItem>): CategoryGroupKey {
  if (cat.group && CATEGORY_GROUPS.some((g) => g.key === cat.group)) {
    return cat.group;
  }
  return (cat.key && KEY_TO_GROUP_MAP[cat.key]) || 'trades';
}

export function normalizeCategoriesList(list?: CmsCategoryItem[]): CmsCategoryItem[] {
  const source = Array.isArray(list) && list.length > 0 ? list : CANONICAL_CATEGORIES;
  const seen = new Set<string>();
  const result: CmsCategoryItem[] = [];

  for (const item of source) {
    const cleanKey = (item.key || '').trim();
    if (!cleanKey || seen.has(cleanKey)) continue;
    seen.add(cleanKey);
    result.push({
      ...item,
      key: cleanKey,
      group: resolveCategoryGroup(item),
      subCategoriesBN: Array.isArray(item.subCategoriesBN) ? item.subCategoriesBN : [],
      subCategoriesEN: Array.isArray(item.subCategoriesEN) ? item.subCategoriesEN : [],
    });
  }
  return result;
}

export function groupCategories(list?: CmsCategoryItem[]): {
  group: CategoryGroupMeta;
  items: CmsCategoryItem[];
}[] {
  const normalized = normalizeCategoriesList(list);
  return CATEGORY_GROUPS.map((group) => ({
    group,
    items: normalized.filter((c) => resolveCategoryGroup(c) === group.key),
  })).filter((entry) => entry.items.length > 0);
}
