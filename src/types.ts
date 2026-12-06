export type UserRole = 'worker' | 'doctor' | 'dentist' | 'business' | 'contractor' | 'admin' | 'customer' | 'employer';

export interface User {
  id: string;
  email?: string;
  phone?: string;
  fullName?: string;
  role: UserRole;
  isVerified?: boolean;
  isPremium?: boolean;
  createdAt?: string;
}

export interface CmsTestimonial {
  id: string;
  slug?: string;
  quote: string;
  quoteBN?: string;
  quoteEN?: string;
  customer: string;
  customerEN?: string;
  category: string;
  categoryBN?: string;
  categoryEN?: string;
  artisan: string;
  artisanEN?: string;
  query: string;
  rating?: number;
  verifiedHire?: boolean;
}

export interface CmsNavLink {
  id: string;
  to: string;
  labelBN: string;
  labelEN: string;
  visible: boolean;
}

export type CategoryGroupKey =
  | 'trades'
  | 'home_logistics'
  | 'entry_parttime'
  | 'specialists_emergency'
  | 'merchants_b2b';

export interface CmsCategoryItem {
  key: string;
  group?: CategoryGroupKey;
  labelBN: string;
  labelEN: string;
  subCategoriesBN: string[];
  subCategoriesEN: string[];
  badgeCount?: number;
  featuredOnHero?: boolean;
  isEntryLevel?: boolean;
}

export interface CmsAreaItem {
  id: string;
  nameBN: string;
  nameEN: string;
  district: string;
  thana?: string;
  query?: string;
  featured?: boolean;
}

export interface SiteSectionsVisibility {
  hero: boolean;
  mission: boolean;
  featuredArtisans: boolean;
  howItWorks: boolean;
  testimonials: boolean;
  coverageMap: boolean;
  recruitment: boolean;
  liveStats: boolean;
  categories: boolean;
  specialists: boolean;
  merchants: boolean;
  contact: boolean;
}

export interface BroadcastBannerConfig {
  active: boolean;
  messageBN: string;
  messageEN: string;
  linkTo?: string;
  updatedAt?: string;
}

export interface CommissionConfig {
  b2bRatePercent: number;
  escrowRatePercent: number;
  minContractWorkers: number;
  contractingNoteBN: string;
  contractingNoteEN: string;
  updatedAt?: string;
}

export interface PluginsConfig {
  enableInAppChat: boolean;
  maskPhoneNumbers: boolean;
  allowGuestJobs: boolean;
  enableOfflinePwa: boolean;
  enableReviews: boolean;
}

export interface SiteSettings {
  brandNameBN: string;
  brandNameEN: string;
  brandTaglineBN?: string;
  brandTaglineEN?: string;
  platformBadgeBN?: string;
  platformBadgeEN?: string;
  heroTitleBN: string;
  heroTitleEN: string;
  heroSubtitleBN: string;
  heroSubtitleEN: string;
  heroSubDescBN: string;
  heroSubDescEN: string;
  missionKickerBN: string;
  missionKickerEN: string;
  missionTitleBN: string;
  missionTitleEN: string;
  missionBodyBN: string;
  missionBodyEN: string;
  featuredTitleBN: string;
  featuredTitleEN: string;
  featuredSubtitleBN: string;
  featuredSubtitleEN: string;
  featuredProfileSlugs: string[];
  showCardPricing: boolean;
  showProfilePricing: boolean;
  contactPhone: string;
  whatsappNumber: string;
  supportEmail: string;
  hqAddressBN: string;
  hqAddressEN: string;
  footerTaglineBN: string;
  footerTaglineEN: string;
  footerDisclaimerBN: string;
  footerDisclaimerEN: string;
  b2bTitleBN?: string;
  b2bTitleEN?: string;
  b2bDescBN?: string;
  b2bDescEN?: string;
  broadcastBanner?: BroadcastBannerConfig;
  commissionConfig?: CommissionConfig;
  pluginsConfig?: PluginsConfig;
  navLinks?: CmsNavLink[];
  dynamicCategories?: CmsCategoryItem[];
  popularAreas?: CmsAreaItem[];
  sectionsVisibility: SiteSectionsVisibility;
  testimonials: CmsTestimonial[];
  updatedAt?: string;
}

export type RoleType = 'worker' | 'doctor' | 'dentist' | 'business' | 'contractor' | 'admin' | 'customer';

export type JobCategory =
  | 'electrician'
  | 'fridge_ac'
  | 'ac_technician'
  | 'plumber'
  | 'washing_machine'
  | 'computer'
  | 'tv_repair'
  | 'cctv'
  | 'painter'
  | 'thai_glass'
  | 'carpenter'
  | 'mason'
  | 'welder'
  | 'driver'
  | 'cleaner'
  | 'cook'
  | 'security_guard'
  | 'gardener'
  | 'delivery'
  | 'event_catering'
  | 'shop_office_support'
  | 'personal_care_help'
  | 'education_tutoring'
  | 'apprentice_helper'
  | 'digital_micro_work'
  | 'digital_service'
  | 'technical_repair'
  | 'office_support'
  | 'emergency_services'
  | 'tailor'
  | 'tailoring'
  | 'business_owner'
  | 'medical_doctor'
  | 'training_development'
  | 'contractor';

export interface Review {
  id: string;
  customerName?: string;
  reviewerName?: string;
  reviewerPhone?: string;
  customerInitials?: string;
  employerCompany?: string;
  employerRole?: string;
  wouldRecommend?: boolean;
  verifiedHire?: boolean;
  helpfulCount?: number;
  workerReply?: {
    text: string;
    repliedAt: string;
  };
  rating: number;
  qualityRating?: number;
  pricingRating?: number;
  punctualityRating?: number;
  behaviorRating?: number;
  subRatings?: {
    quality: number;
    pricing: number;
    punctuality: number;
    behavior: number;
  };
  jobTag?: string;
  highlightTags?: string[];
  comment: string;
  createdAt: string;
}

export interface BeforeAfterSample {
  id?: string;
  titleBN?: string;
  titleEN?: string;
  beforeImage: string;
  afterImage: string;
}

export interface Profile {
  id: string;
  user?: string;
  slug: string;
  fullName: string;
  phone: string;
  age?: number;
  gender?: 'male' | 'female' | 'other';
  locationIndex?: number | null;
  division: string;
  district: string;
  thana?: string;
  union?: string;
  serviceArea: string;
  fullAddress?: string;
  nidNumber?: string;
  nidPhotoFront?: string;
  nidPhotoBack?: string;
  role: RoleType | string;
  primaryCategory?: JobCategory | string;
  subCategories?: string[];
  specialties: string[];
  experienceYears: number;
  rating: number;
  jobsCompleted: number;
  bio: string;
  profilePhoto: string;
  verification: {
    nidVerified: boolean;
    skillVerified: boolean;
    trustedWorker: boolean;
    premiumUser: boolean;
    referenceVerified?: boolean;
    trainedBadge?: boolean;
    approved?: boolean;
    phoneVerified?: boolean;
    approvedAt?: string;
  };
  employmentStatus?: 'student' | 'job_seeker_fulltime' | 'part_time_seeker' | 'experienced_pro' | string;
  availableShifts?: string[];
  ownAssets?: string[];
  preferredWorkTypes?: string[];
  apprenticeMode?: boolean;
  apprenticeDailyWage?: string;
  referenceName?: string;
  referencePhone?: string;
  referenceRelation?: string;
  trainingCenterName?: string;
  profileViews: number;
  dailyViews?: Record<string, number>;
  shareCount?: {
    facebook: number;
    whatsapp: number;
    messenger: number;
    native: number;
    total: number;
  };
  socialLinks?: Record<string, string>;
  isPublic: boolean;
  isActive: boolean;
  isPremium?: boolean;
  createdAt?: string;
  lastActiveAt?: string;
  startingPrice?: number;
  visitFee?: number;
  priceNote?: string;
  responseTimeText?: string;
  workMode?: 'home' | 'shop' | 'both';
  serviceAreasList?: string[];
  coverageRadiusKm?: number;
  mapLink?: string;
  workingHours?: string;
  availableToday?: boolean;
  paymentMethods?: string[];
  warrantyText?: string;
  warrantyTerms?: string;
  supportedBrands?: string[];
  priceList?: { service: string; priceFrom: number }[];
  serviceDetails?: { categoryKey: string; title: string; items: string[] }[];
  workPhotos?: string[];
  beforeAfterSamples?: BeforeAfterSample[];
  voiceIntroAudio?: string;
  voiceIntroNote?: string;
  trainingCert?: string;
  adminFeedback?: string;
  reports?: {
    id: string;
    reason: string;
    details: string;
    reporterContact?: string;
    status?: 'pending' | 'resolved';
    adminNote?: string;
    resolvedAt?: string;
    createdAt: string;
  }[];
  reviews?: Review[];
  distanceKm?: number;
  verified?: boolean;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: {
    id: string;
    email?: string;
    phone?: string;
    role: string;
    fullName?: string;
  } | null;
  token: string | null;
}

export interface JobProposal {
  id: string;
  jobId: string;
  workerUserId: string;
  workerProfileId?: string;
  workerSlug?: string;
  workerName: string;
  workerCategory?: string;
  proposedBudget: string;
  estimatedTime: string;
  message: string;
  workerPhone?: string;
  status?: 'pending' | 'shortlisted' | 'accepted';
  createdAt: string;
}

export interface Job {
  id: string;
  userId?: string;
  title: string;
  description: string;
  category: string;
  division: string;
  district: string;
  thana?: string;
  union?: string;
  serviceArea: string;
  budget: string;
  postedByName: string;
  contactPhone: string;
  contactEmail?: string;
  status: 'open' | 'closed';
  isUrgent?: boolean;
  jobType?: 'standard' | 'daily_gig' | 'apprentice_pair';
  shiftSlot?: string;
  workersNeeded?: number;
  durationText?: string;
  issuePhoto?: string;
  audioNote?: string;
  createdAt: string;
  postedBy?: string;
  isGuest?: boolean;
  proposals?: JobProposal[];
}

export interface CallbackRequest {
  id: string;
  phone: string;
  area: string;
  category?: string;
  status: 'pending' | 'contacted' | 'resolved';
  createdAt: string;
}

export interface OutreachLead {
  id: string;
  brandName: string;
  officialWebsite: string;
  professionalEmail: string;
  contactPage: string;
  notes: string;
  status: 'pending' | 'researched' | 'valid_email' | 'invalid_email' | 'sent' | 'replied' | 'bounce';
  domainTrustRange: number;
  sentAt?: string;
  error?: string;
  history?: { timestamp: string; status: string; note: string }[];
}

export interface OutreachCampaign {
  id: string;
  name: string;
  subject: string;
  emailTemplate: string;
  status: 'draft' | 'running' | 'paused' | 'completed';
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  antiSpamDelay: number;
  createdAt: string;
}

export interface ChatParticipant {
  id: string;
  name: string;
  role: string;
  slug?: string;
  profileSlug?: string;
  phone?: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  text: string;
  imageUrl?: string;
  audioUrl?: string;
  messageType?: 'text' | 'call_request' | 'booking_notice' | 'media';
  createdAt: string;
  readBy?: string[];
}

export interface ChatConversation {
  id: string;
  participantIds: string[];
  participants: ChatParticipant[];
  artisanProfileId?: string;
  artisanSlug?: string;
  artisanName?: string;
  jobId?: string;
  lastMessage?: string;
  lastMessageAt: string;
  createdAt: string;
  unreadCount?: Record<string, number>;
  callRequested?: boolean;
  callRequestedAt?: string;
  callRequestedBy?: string;
  callPermissionGranted?: boolean;
  callGrantedAt?: string;
}

export type OrderStatus = 'pending' | 'ongoing' | 'completed' | 'cancelled';
export type EscrowStatus = 'unpaid' | 'escrow_held' | 'released' | 'refunded';
export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'card' | 'cash';

export interface ServiceOrder {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  artisanProfileId: string;
  artisanUserId?: string;
  artisanName: string;
  artisanSlug: string;
  serviceTitle: string;
  category?: string;
  district: string;
  serviceArea: string;
  notes?: string;
  amount: number;
  platformFee?: number;
  paymentMethod: PaymentMethod;
  transactionId?: string;
  senderWalletNumber?: string;
  status: OrderStatus;
  escrowStatus: EscrowStatus;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface B2BManpowerRequest {
  id: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  district: string;
  workerCategory: string;
  workerCount: string;
  engagementType: 'bulk_manpower_supply' | 'sub_contracting' | 'merchant_partner' | 'annual_maintenance';
  projectDuration?: string;
  notes?: string;
  status: 'pending' | 'contacted' | 'active_contract' | 'closed';
  createdAt: string;
}
