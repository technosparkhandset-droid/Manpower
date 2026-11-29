import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useSiteSettings, DEFAULT_CLIENT_SITE_SETTINGS } from '../../context/SiteSettingsContext';
import { useRealtime } from '../../context/RealtimeContext';
import { SiteSettings, SiteSectionsVisibility, Job, B2BManpowerRequest, CategoryGroupKey, ServiceOrder } from '../../types';
import { BANGLADESH_LOCATIONS, DIVISIONS_LIST } from '../../data/bangladeshData';
import {
  CATEGORY_GROUPS,
  groupCategories,
  normalizeCategoriesList,
  resolveCategoryGroup,
} from '../../data/categoryCatalog';
import { 
  Save, Loader2, Sparkles, Check, ArrowRight, User, Users, UserCheck, ShieldAlert, BadgeInfo,
  Briefcase, Activity, Calendar, MapPin, Star, Plus, Eye, Trash2, Edit3, MessageSquare, Megaphone,
  Download, Upload, FileText, Printer, TrendingUp, AlertCircle, ShoppingBag, EyeOff, Lock, Unlock, PhoneCall, Camera, RefreshCw, ExternalLink,
  Settings, RotateCcw, CheckCircle2, Globe, PackageCheck, Building2,
  Sliders, Layers, BadgeDollarSign, BarChart3
} from 'lucide-react';
import Spinner from '../common/Spinner';
import ChatInboxPanel from '../chat/ChatInboxPanel';
import OrdersEscrowPanel from '../orders/OrdersEscrowPanel';
import AdminChatLogsPanel from '../admin/AdminChatLogsPanel';
import AdminOrdersEscrowPanel from '../admin/AdminOrdersEscrowPanel';
import AdminMemberManager from '../admin/AdminMemberManager';
import {
  AdminReportsReviewsPanel,
  AdminBroadcastBox,
  AdminCommissionPanel,
  AdminActivityLogsPanel,
  AdminAnalyticsPanel,
} from '../admin/AdminExtraPanels';
import {
  downloadMasterJsonBackup,
  downloadMasterTextDatasheet,
  printMasterPdfDatasheet,
} from '../../utils/adminExports';
import { compressImageFile } from '../../utils/imageCompress';
import fallbackWorkerPhoto from '../../assets/images/electrical_work_1795734827248.jpg';

const parsePriceListText = (text: string) => {
  return (text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(/[:\-=]/);
      const service = (parts[0] || '').trim();
      const rawPrice = (parts[1] || '').replace(/[^0-9]/g, '');
      const priceFrom = Number(rawPrice) || 500;
      return service ? { service, priceFrom } : null;
    })
    .filter((x): x is { service: string; priceFrom: number } => Boolean(x));
};

const formatPriceListText = (list?: { service: string; priceFrom: number }[]) => {
  if (!Array.isArray(list) || list.length === 0) return '';
  return list.map((item) => `${item.service} : ${item.priceFrom}`).join('\n');
};

interface Profile {
  id: string;
  user: string;
  fullName: string;
  phone: string;
  age?: number;
  gender?: string;
  locationIndex: number | null;
  division?: string;
  district?: string;
  serviceArea?: string;
  adminFeedback?: string;
  fullAddress?: string;
  role: string;
  primaryCategory?: string;
  specialties: string[];
  experienceYears: number;
  rating: number;
  jobsCompleted: number;
  bio: string;
  profilePhoto: string;
  slug: string;
  verification: {
    nidVerified: boolean;
    skillVerified: boolean;
    trustedWorker: boolean;
    premiumUser: boolean;
    approved: boolean;
    phoneVerified: boolean;
  };
  profileViews: number;
  isPublic: boolean;
  isActive: boolean;
  isPremium: boolean;
  reviews?: any[];
}

const CreateEditProfile: React.FC = () => {
  const { t, isBN } = useLanguage();
  const { isDark } = useTheme();
  const { settings: siteSettings, categoryCounts, refreshSettings } = useSiteSettings();
  const { liveVisitors, unreadChatCount } = useRealtime();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialUrlTab = searchParams.get('tab');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'profile' | 'post-job' | 'merchant-hub' | 'inbox' | 'orders' | 'admin'>(
    initialUrlTab === 'inbox' ||
    initialUrlTab === 'orders' ||
    initialUrlTab === 'post-job' ||
    initialUrlTab === 'merchant-hub' ||
    initialUrlTab === 'profile' ||
    initialUrlTab === 'admin'
      ? initialUrlTab
      : 'profile'
  );
  const [userRole, setUserRole] = useState<string>('worker');
  const [myProfileId, setMyProfileId] = useState<string>('');
  const [profileSlug, setProfileSlug] = useState<string>('');

  // Auto save & completion states
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const isInitialMount = React.useRef(true);

  // Notifications
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // AI states
  const [generatingBio, setGeneratingBio] = useState(false);
  const [dbResetLoading, setDbResetLoading] = useState(false);
  const [aiNotes, setAiNotes] = useState('');

  // Logged-in client's own profile state
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    age: '',
    gender: 'male',
    division: 'Khulna',
    district: 'Kushtia',
    thana: '',
    union: '',
    serviceArea: '',
    serviceAreasInput: '', // e.g. "ভেড়ামারা সকল এরিয়া, মেহেরপুর সকল এরিয়া"
    fullAddress: '',
    nidNumber: '',
    nidPhotoFront: '',
    nidPhotoBack: '',
    role: 'worker',
    primaryCategory: 'electrician',
    specialties: [] as string[],
    experienceYears: '',
    bio: '',
    profilePhoto: '',
    isPublic: true,
    adminFeedback: '', // internal admin message box read-only
    startingPrice: '',
    visitFee: '',
    priceNote: '',
    workMode: 'both' as 'home' | 'shop' | 'both',
    workingHours: '',
    availableToday: true,
    responseTimeText: '',
    coverageRadiusKm: '',
    mapLink: '',
    warrantyText: '',
    warrantyTerms: '',
    trainingCert: '',
    paymentMethodsText: 'ক্যাশ, বিকাশ, নগদ',
    supportedBrandsText: '',
    priceListText: '',
    workPhotosText: ''
  });
  const [newAreaChip, setNewAreaChip] = useState('');
  const [compressingPhotoMsg, setCompressingPhotoMsg] = useState('');

  // --- MERCHANT & BUSINESS CALCULATOR STATE ---
  const [markupBaseWage, setMarkupBaseWage] = useState<number>(800);
  const [markupMaterialCost, setMarkupMaterialCost] = useState<number>(1200);
  const [markupPercent, setMarkupPercent] = useState<number>(20);
  const [activeSelectedTrade, setActiveSelectedTrade] = useState<'tailoring' | 'cooking_catering' | 'pharmacy_medicine' | 'construction'>('tailoring');

  // --- JOB POSTING TAB STATE ---
  const [jobForm, setJobForm] = useState({
    title: '',
    description: '',
    category: 'electrician',
    division: 'Khulna',
    district: 'Kushtia',
    thana: '',
    union: '',
    serviceArea: '',
    budget: '',
    contactPhone: '',
    postedByName: ''
  });
  const [postingJob, setPostingJob] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileApproved, setProfileApproved] = useState<boolean | null>(null);
  const [profileViewsCount, setProfileViewsCount] = useState<number>(0);

  // --- ADMIN PANEL TAB STATE ---
  type AdminSubTab =
    | 'pending'
    | 'users'
    | 'orders'
    | 'jobs'
    | 'chats'
    | 'reports'
    | 'b2b'
    | 'cms'
    | 'plugins'
    | 'categories'
    | 'activity'
    | 'commission'
    | 'analytics';

  const resolveAdminTab = (raw: string | null): AdminSubTab => {
    const mapped = raw === 'profiles' ? 'pending' : raw;
    const valid: AdminSubTab[] = [
      'pending', 'users', 'orders', 'jobs', 'chats', 'reports',
      'b2b', 'cms', 'plugins', 'categories', 'activity', 'commission', 'analytics'
    ];
    return valid.includes(mapped as AdminSubTab) ? (mapped as AdminSubTab) : 'pending';
  };

  const [adminSubTab, setAdminSubTab] = useState<AdminSubTab>(() =>
    resolveAdminTab(searchParams.get('adminTab'))
  );
  const [adminProfiles, setAdminProfiles] = useState<any[]>([]);
  const [adminProfileFilter, setAdminProfileFilter] = useState<'all' | 'pending' | 'approved'>(() =>
    resolveAdminTab(searchParams.get('adminTab')) === 'pending' ? 'pending' : 'all'
  );
  const [adminSearchQuery, setAdminSearchQuery] = useState('');
  const [adminDivisionFilter, setAdminDivisionFilter] = useState('all');
  const [adminRoleFilter, setAdminRoleFilter] = useState('all');
  const [adminCategoryFilter, setAdminCategoryFilter] = useState('all');
  const [pendingChatCallsCount, setPendingChatCallsCount] = useState(0);
  const [analytics, setAnalytics] = useState<any>(null);
  const [adminLoading, setAdminLoading] = useState(false);

  // Dynamic CMS & Job Board Admin State
  const [cmsForm, setCmsForm] = useState<SiteSettings>(siteSettings || DEFAULT_CLIENT_SITE_SETTINGS);
  const [cmsSaving, setCmsSaving] = useState(false);
  const [confirmDbReset, setConfirmDbReset] = useState(false);
  const [dbResetting, setDbResetting] = useState(false);
  const [adminJobs, setAdminJobs] = useState<Job[]>([]);
  const [adminOrders, setAdminOrders] = useState<ServiceOrder[]>([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [b2bRequests, setB2bRequests] = useState<B2BManpowerRequest[]>([]);
  const [b2bLoading, setB2bLoading] = useState(false);

  const switchAdminTab = (nextTab: AdminSubTab) => {
    setAdminSubTab(nextTab);
    if (nextTab === 'pending') setAdminProfileFilter('pending');
    if (nextTab === 'users') setAdminProfileFilter('all');
    setSearchParams({ tab: 'admin', adminTab: nextTab });
  };
  const [adminJobModalOpen, setAdminJobModalOpen] = useState(false);
  const [editingAdminJobId, setEditingAdminJobId] = useState<string | null>(null);
  const [adminJobForm, setAdminJobForm] = useState({
    title: '',
    category: 'electrician',
    division: 'Khulna',
    district: 'Kushtia',
    serviceArea: '',
    budget: '',
    postedByName: '',
    contactPhone: '',
    description: '',
    status: 'open' as 'open' | 'closed'
  });

  useEffect(() => {
    if (siteSettings) {
      setCmsForm(siteSettings);
    }
  }, [siteSettings]);

  // Admin form modal (for Admin CRUD add/edit profiles)
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminEditingProfileId, setAdminEditingProfileId] = useState<string | null>(null);
  const [selectedAdminProfileDetail, setSelectedAdminProfileDetail] = useState<any | null>(null);
  const [adminProfileForm, setAdminProfileForm] = useState({
    email: '',
    phone: '',
    fullName: '',
    role: 'worker',
    primaryCategory: 'electrician',
    division: 'Khulna',
    district: 'Kushtia',
    thana: '',
    union: '',
    serviceArea: '',
    serviceAreasInput: '',
    experienceYears: '3',
    rating: '5',
    jobsCompleted: '10',
    bio: '',
    adminFeedback: '',
    profilePhoto: '',
    fullAddress: '',
    nidNumber: '',
    nidPhotoFront: '',
    nidPhotoBack: '',
    isPremium: false,
    isPublic: true,
    isActive: true,
    nidVerified: true,
    skillVerified: true,
    trustedWorker: false,
    approved: true,
    startingPrice: '',
    visitFee: '',
    priceNote: '',
    workMode: 'both' as 'home' | 'shop' | 'both',
    workingHours: '',
    availableToday: true,
    responseTimeText: '',
    coverageRadiusKm: '',
    mapLink: '',
    warrantyText: '',
    warrantyTerms: '',
    trainingCert: '',
    paymentMethodsText: 'ক্যাশ, বিকাশ, নগদ',
    supportedBrandsText: '',
    priceListText: '',
    workPhotosText: ''
  });

  const normalizedCategories = normalizeCategoriesList(siteSettings?.dynamicCategories);
  const groupedCategories = groupCategories(normalizedCategories);

  // Form Wizard dynamic step tracking
  const [formStep, setFormStep] = useState(1);

  // Advanced real-time camera constraints
  const [cameraField, setCameraField] = useState<'profilePhoto' | 'nidPhotoFront' | 'nidPhotoBack' | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = async (field: 'profilePhoto' | 'nidPhotoFront' | 'nidPhotoBack') => {
    setCameraField(field);
    setCameraActive(true);
    setCameraError('');
    try {
      const facing = field === 'profilePhoto' ? 'user' : 'environment';
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing },
        audio: false
      });
      streamRef.current = stream;
      
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(e => {
            console.error('Play device video failed', e);
          });
        }
      }, 300);
    } catch (err: any) {
      console.error('Camera access failed:', err);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        streamRef.current = stream;
        setTimeout(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(e => console.error('Play video stream fallback fail:', e));
          }
        }, 300);
      } catch (err2) {
        setCameraError(isBN 
          ? 'ডিভাইসের ক্যামেরা এক্সেস করতে পারছি না। অনুগ্রহ করে ব্রাউজারের অনুমতি পেজে ক্যামেরা অ্যাক্সেস সচল করুন।' 
          : 'Failed to access device camera. Please grant browser camera permissions.');
      }
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setCameraField(null);
    setCameraError('');
  };

  const capturePhoto = () => {
    if (videoRef.current && cameraField) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        try {
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          setForm(prev => ({ ...prev, [cameraField]: dataUrl }));
        } catch (e) {
          console.error('Convert canvas to base64 URL failed', e);
        }
        stopCamera();
      }
    }
  };

  // Sync tab when query param changes
  useEffect(() => {
    const paramTab = searchParams.get('tab');
    const paramAdminTab = searchParams.get('adminTab');
    if (
      paramTab === 'inbox' ||
      paramTab === 'orders' ||
      paramTab === 'post-job' ||
      paramTab === 'merchant-hub' ||
      paramTab === 'profile' ||
      (paramTab === 'admin' && userRole === 'admin')
    ) {
      setActiveTab(paramTab);
    }
    if (paramAdminTab && userRole === 'admin') {
      const next = resolveAdminTab(paramAdminTab);
      setAdminSubTab(next);
      if (next === 'pending') setAdminProfileFilter('pending');
      else if (next === 'users') setAdminProfileFilter('all');
    }
  }, [searchParams, userRole]);

  // Fetch logged in profile on load
  const loadProfile = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');
      const requestedTab = searchParams.get('tab');
      if (!token) {
        setUserRole('guest');
        if (requestedTab === 'inbox' || requestedTab === 'orders') {
          setActiveTab(requestedTab);
        } else {
          setActiveTab('inbox');
        }
        setLoading(false);
        return;
      }

      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();

      if (data.success) {
        const pObj = data.data.profile;
        setUserRole(data.data.role);
        
        if (data.data.role === 'admin' && !requestedTab) {
          setActiveTab('admin');
        }

        if (pObj) {
          setMyProfileId(pObj.id);
          setProfileSlug(pObj.slug || '');
          setProfileApproved(pObj.verification?.approved !== false);
          setProfileViewsCount(pObj.profileViews || 0);
          setForm({
            fullName: pObj.fullName || '',
            phone: pObj.phone || '',
            age: pObj.age ? pObj.age.toString() : '',
            gender: pObj.gender || 'male',
            division: pObj.division || 'Khulna',
            district: pObj.district || 'Kushtia',
            thana: pObj.thana || '',
            union: pObj.union || '',
            serviceArea: pObj.serviceArea || '',
            serviceAreasInput: pObj.serviceAreasList ? pObj.serviceAreasList.join(', ') : (pObj.serviceArea || ''),
            nidNumber: pObj.nidNumber || '',
            nidPhotoFront: pObj.nidPhotoFront || '',
            nidPhotoBack: pObj.nidPhotoBack || '',
            fullAddress: pObj.fullAddress || '',
            role: pObj.role || 'worker',
            primaryCategory: pObj.primaryCategory || 'electrician',
            specialties: pObj.specialties || [],
            experienceYears: pObj.experienceYears !== undefined ? pObj.experienceYears.toString() : '0',
            bio: pObj.bio || '',
            profilePhoto: pObj.profilePhoto || '',
            isPublic: pObj.isPublic !== undefined ? pObj.isPublic : true,
            adminFeedback: pObj.adminFeedback || '',
            startingPrice: pObj.startingPrice !== undefined ? String(pObj.startingPrice) : '',
            visitFee: pObj.visitFee !== undefined ? String(pObj.visitFee) : '',
            priceNote: pObj.priceNote || '',
            workMode: pObj.workMode || 'both',
            workingHours: pObj.workingHours || '',
            availableToday: pObj.availableToday !== undefined ? pObj.availableToday : true,
            responseTimeText: pObj.responseTimeText || '',
            coverageRadiusKm: pObj.coverageRadiusKm !== undefined ? String(pObj.coverageRadiusKm) : '',
            mapLink: pObj.mapLink || '',
            warrantyText: pObj.warrantyText || '',
            warrantyTerms: pObj.warrantyTerms || '',
            trainingCert: pObj.trainingCert || '',
            paymentMethodsText: Array.isArray(pObj.paymentMethods) ? pObj.paymentMethods.join(', ') : 'ক্যাশ, বিকাশ, নগদ',
            supportedBrandsText: Array.isArray(pObj.supportedBrands) ? pObj.supportedBrands.join(', ') : '',
            priceListText: formatPriceListText(pObj.priceList),
            workPhotosText: Array.isArray(pObj.workPhotos) ? pObj.workPhotos.join('\n') : ''
          });

          // Pre-fill job post contacts for user ease
          setJobForm(prev => ({
            ...prev,
            contactPhone: pObj.phone || '',
            postedByName: pObj.fullName || ''
          }));
        }
      } else {
        setError(data.message || 'Error occurred loading authorization.');
      }
    } catch (e) {
      setError('Cannot connect to standard express backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Dynamic Profile Completeness Progress Tracker
  const calculateCompleteness = () => {
    let totalFields = 10;
    let filledFields = 0;

    if (form.fullName && form.fullName.trim().length > 0) filledFields++;
    if (form.phone && form.phone.trim().length > 0) filledFields++;
    if (form.bio && form.bio.trim().length > 10) filledFields++;
    if (form.profilePhoto && form.profilePhoto.trim().length > 0 && !form.profilePhoto.includes('unsplash.com/photo-1515713875002-d1d0cf377fde') && !form.profilePhoto.includes('unsplash.com/photo-1535713875002-d1d0cf377fde')) filledFields++;
    if (form.age && String(form.age).trim().length > 0) filledFields++;
    if (form.gender && form.gender.trim().length > 0) filledFields++;
    if (form.serviceArea && form.serviceArea.trim().length > 0) filledFields++;
    if (form.nidNumber && form.nidNumber.trim().length > 0) filledFields++;
    if (form.primaryCategory && form.primaryCategory.trim().length > 0) filledFields++;
    if (form.experienceYears && String(form.experienceYears).trim().length > 0 && Number(form.experienceYears) > 0) filledFields++;

    const percent = Math.floor((filledFields / totalFields) * 100);
    return Math.min(percent, 100);
  };

  // Debounced Autosave watch on form inputs
  useEffect(() => {
    if (loading) {
      isInitialMount.current = true;
      return;
    }
    
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    if (!autoSaveEnabled || !myProfileId) {
      return;
    }

    setAutoSaveStatus('saving');

    const timeoutId = setTimeout(async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          setAutoSaveStatus('error');
          return;
        }

        const payload = {
          fullName: form.fullName,
          phone: form.phone,
          age: form.age ? Number(form.age) : null,
          gender: form.gender,
          division: form.division,
          district: form.district,
          thana: form.thana,
          union: form.union,
          serviceArea: form.serviceArea,
          serviceAreasList: form.serviceAreasInput.split(',').map((s: string) => s.trim()).filter(Boolean),
          nidNumber: form.nidNumber,
          nidPhotoFront: form.nidPhotoFront,
          nidPhotoBack: form.nidPhotoBack,
          fullAddress: form.fullAddress,
          role: form.role,
          primaryCategory: form.primaryCategory,
          specialties: form.specialties,
          experienceYears: Number(form.experienceYears) || 0,
          bio: form.bio,
          profilePhoto: form.profilePhoto,
          isPublic: form.isPublic,
          startingPrice: form.startingPrice ? Number(form.startingPrice) : undefined,
          visitFee: form.visitFee ? Number(form.visitFee) : undefined,
          priceNote: form.priceNote,
          workMode: form.workMode,
          workingHours: form.workingHours,
          availableToday: form.availableToday,
          responseTimeText: form.responseTimeText,
          coverageRadiusKm: form.coverageRadiusKm ? Number(form.coverageRadiusKm) : undefined,
          mapLink: form.mapLink,
          warrantyText: form.warrantyText,
          warrantyTerms: form.warrantyTerms,
          trainingCert: form.trainingCert,
          paymentMethods: form.paymentMethodsText.split(',').map((s: string) => s.trim()).filter(Boolean),
          supportedBrands: form.supportedBrandsText.split(',').map((s: string) => s.trim()).filter(Boolean),
          priceList: parsePriceListText(form.priceListText),
          workPhotos: form.workPhotosText.split(/[\n,]+/).map((s: string) => s.trim()).filter(Boolean).slice(0, 5)
        };

        const res = await fetch('/api/profiles/me', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (data.success) {
          setAutoSaveStatus('saved');
          setTimeout(() => {
            setAutoSaveStatus(current => current === 'saved' ? 'idle' : current);
          }, 3000);
        } else {
          setAutoSaveStatus('error');
        }
      } catch (err) {
        setAutoSaveStatus('error');
      }
    }, 1500);

    return () => clearTimeout(timeoutId);
  }, [form, autoSaveEnabled, loading, myProfileId]);

  // Fetch Admin Panel resources
  const loadAdminResources = async () => {
    try {
      setAdminLoading(true);
      setJobsLoading(true);
      setB2bLoading(true);
      const token = localStorage.getItem('authToken');
      
      const [profRes, analRes, dailyRes, jobsRes, b2bRes, ordersRes, chatsRes] = await Promise.all([
        fetch('/api/admin/profiles', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/analytics', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/analytics/daily', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/jobs', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/b2b-requests', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/orders', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/chats', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      const profData = await profRes.json();
      const analData = await analRes.json();
      const dailyData = await dailyRes.json();
      const jobsData = await jobsRes.json();
      const b2bData = await b2bRes.json();
      const ordersData = await ordersRes.json();
      const chatsData = await chatsRes.json();

      if (profData.success) setAdminProfiles(profData.data);
      if (jobsData.success && Array.isArray(jobsData.data)) setAdminJobs(jobsData.data);
      if (b2bData.success && Array.isArray(b2bData.data)) setB2bRequests(b2bData.data);
      if (ordersData.success && Array.isArray(ordersData.data)) setAdminOrders(ordersData.data);
      if (chatsData.success && Array.isArray(chatsData.data)) {
        const pendingCalls = chatsData.data.filter(
          (item: any) => item?.conversation?.callRequested && !item?.conversation?.callPermissionGranted
        ).length;
        setPendingChatCallsCount(pendingCalls);
      }
      if (analData.success) {
        const combinedAnalytics = { ...analData.data };
        if (dailyData.success && dailyData.history7Days) {
          combinedAnalytics.history7Days = dailyData.history7Days;
        }
        setAnalytics(combinedAnalytics);
      }
    } catch (e) {
      console.error('Failed to load admin panel resources', e);
    } finally {
      setAdminLoading(false);
      setJobsLoading(false);
      setB2bLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'admin' && userRole === 'admin') {
      loadAdminResources();
    }
  }, [activeTab, userRole]);

  const handleSaveCmsSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setCmsSaving(true);
    setError('');
    setSuccess('');
    try {
      const token = localStorage.getItem('authToken');
      const cleanedCmsPayload: SiteSettings = {
        ...cmsForm,
        dynamicCategories: normalizeCategoriesList(cmsForm.dynamicCategories),
      };
      setCmsForm(cleanedCmsPayload);
      const res = await fetch('/api/admin/site-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(cleanedCmsPayload)
      });
      const data = await res.json();
      if (data.success) {
        await refreshSettings();
        setSuccess(isBN ? 'ওয়েবসাইটের সমস্ত ডায়নামিক তথ্য সফলভাবে সংরক্ষণ ও লাইভ করা হয়েছে!' : 'All dynamic website settings saved and published!');
        setTimeout(() => setSuccess(''), 4000);
      } else {
        setError(data.message || 'সেটিংস সংরক্ষণ ব্যর্থ হয়েছে।');
      }
    } catch (err: any) {
      setError(err.message || 'সার্ভারে সংরক্ষণ করতে সমস্যা হয়েছে।');
    } finally {
      setCmsSaving(false);
    }
  };

  const handleResetCmsSettings = async () => {
    setCmsSaving(true);
    setError('');
    setSuccess('');
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch('/api/admin/site-settings/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && data.data) {
        setCmsForm(data.data);
        await refreshSettings();
        setSuccess(isBN ? 'ওয়েবসাইটের সেটিংস ডিফল্ট অবস্থায় ফিরিয়ে আনা হয়েছে।' : 'Website settings reset to defaults.');
        setTimeout(() => setSuccess(''), 4000);
      } else {
        setError(data.message || 'রিসেট ব্যর্থ হয়েছে।');
      }
    } catch (err: any) {
      setError(err.message || 'রিসেট করতে সমস্যা হয়েছে।');
    } finally {
      setCmsSaving(false);
    }
  };

  const handlePythonDatabaseReset = async () => {
    setDbResetting(true);
    setError('');
    setSuccess('');
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch('/api/admin/database/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setConfirmDbReset(false);
        await loadAdminResources();
        await refreshSettings();
        setSuccess(isBN ? 'সিস্টেম ডেটাবেস সফলভাবে রিসেট করা হয়েছে।' : 'System database reset successfully.');
        setTimeout(() => setSuccess(''), 4000);
      } else {
        setError(data.message || (isBN ? 'ডেটাবেস রিসেট ব্যর্থ হয়েছে।' : 'Database reset failed.'));
      }
    } catch (err: any) {
      setError(err.message || (isBN ? 'ডেটাবেস রিসেট করতে সমস্যা হয়েছে।' : 'Error resetting database.'));
    } finally {
      setDbResetting(false);
    }
  };

  const handleToggleJobStatus = async (job: Job) => {
    const nextStatus = job.status === 'open' ? 'closed' : 'open';
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(`/api/jobs/${job.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json();
      if (data.success) {
        setAdminJobs(prev => prev.map(j => (j.id === job.id ? { ...j, status: nextStatus } : j)));
        setSuccess(isBN ? 'জবের স্ট্যাটাস আপডেট করা হয়েছে!' : 'Job status updated.');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch {
      setError(isBN ? 'জব স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে।' : 'Failed to update job status.');
    }
  };

  const handleDeleteAdminJob = async (jobId: string) => {
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(`/api/jobs/${jobId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setAdminJobs(prev => prev.filter(j => j.id !== jobId));
        setSuccess(isBN ? 'জব পোস্টটি মুছে ফেলা হয়েছে।' : 'Job deleted.');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch {
      setError(isBN ? 'জব মুছতে ব্যর্থ হয়েছে।' : 'Failed to delete job.');
    }
  };

  const handleOpenNewAdminJob = () => {
    setEditingAdminJobId(null);
    setAdminJobForm({
      title: '',
      category: 'electrician',
      division: 'Khulna',
      district: 'Kushtia',
      serviceArea: 'কুষ্টিয়া সদর',
      budget: 'আলোচনা সাপেক্ষ',
      postedByName: 'অ্যাডমিন / অফিসিয়াল',
      contactPhone: siteSettings.contactPhone || '01733777473',
      description: '',
      status: 'open'
    });
    setAdminJobModalOpen(true);
  };

  const handleOpenEditAdminJob = (job: Job) => {
    setEditingAdminJobId(job.id);
    setAdminJobForm({
      title: job.title || '',
      category: job.category || 'electrician',
      division: job.division || 'Khulna',
      district: job.district || 'Kushtia',
      serviceArea: job.serviceArea || '',
      budget: job.budget || '',
      postedByName: job.postedByName || '',
      contactPhone: job.contactPhone || '',
      description: job.description || '',
      status: job.status || 'open'
    });
    setAdminJobModalOpen(true);
  };

  const handleSaveAdminJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminJobForm.title.trim()) {
      setError(isBN ? 'জবের শিরোনাম লিখুন।' : 'Job title is required.');
      return;
    }
    try {
      const token = localStorage.getItem('authToken');
      const isEdit = Boolean(editingAdminJobId);
      const url = isEdit ? `/api/admin/jobs/${editingAdminJobId}` : '/api/admin/jobs';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(adminJobForm)
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Save failed');
      if (isEdit) {
        setAdminJobs(prev => prev.map(j => (j.id === editingAdminJobId ? data.data : j)));
      } else {
        setAdminJobs(prev => [data.data, ...prev]);
      }
      setAdminJobModalOpen(false);
      setSuccess(isBN ? 'জব পোস্ট সংরক্ষণ করা হয়েছে!' : 'Job saved!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || (isBN ? 'জব সংরক্ষণ ব্যর্থ হয়েছে।' : 'Failed to save job.'));
    }
  };

  const handleUpdateB2BStatus = async (id: string, status: B2BManpowerRequest['status']) => {
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(`/api/admin/b2b-requests/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (data.success && data.data) {
        setB2bRequests(prev => prev.map(item => (item.id === id ? data.data : item)));
        setSuccess(isBN ? 'B2B ঠিকাদারি রিকোয়েস্টের অবস্থা আপডেট হয়েছে।' : 'B2B status updated.');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch {
      setError(isBN ? 'স্ট্যাটাস আপডেট ব্যর্থ হয়েছে।' : 'Failed to update B2B status.');
    }
  };

  const handleDeleteB2BRequest = async (id: string) => {
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(`/api/admin/b2b-requests/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setB2bRequests(prev => prev.filter(item => item.id !== id));
      }
    } catch {
      setError(isBN ? 'মুছতে ব্যর্থ হয়েছে।' : 'Delete failed.');
    }
  };

  // Handle local File attachments (NID & Profile picture) with client-side low-res compression
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, field: 'profilePhoto' | 'nidPhotoFront' | 'nidPhotoBack') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      setError('');
      setCompressingPhotoMsg(isBN ? 'ছবি অপ্টিমাইজ করা হচ্ছে...' : 'Optimizing photo...');
      const compressed = await compressImageFile(file, {
        maxWidth: field === 'profilePhoto' ? 600 : 960,
        maxHeight: field === 'profilePhoto' ? 600 : 960,
        quality: 0.74,
      });
      setForm(prev => ({ ...prev, [field]: compressed }));
    } catch (err: any) {
      setError(err?.message || (isBN ? 'ছবি আপলোড করতে সমস্যা হয়েছে।' : 'Failed to process image.'));
    } finally {
      setCompressingPhotoMsg('');
    }
  };

  const handleWorkPhotoUpload = async (slotIndex: number, file?: File) => {
    if (!file) return;
    try {
      setError('');
      setCompressingPhotoMsg(isBN ? `কাজের ছবি ${slotIndex + 1} কমপ্রেস হচ্ছে...` : `Compressing photo ${slotIndex + 1}...`);
      const compressed = await compressImageFile(file, {
        maxWidth: 840,
        maxHeight: 840,
        quality: 0.72,
      });
      setForm(prev => {
        const list = prev.workPhotosText.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
        while (list.length <= slotIndex) list.push('');
        list[slotIndex] = compressed;
        return { ...prev, workPhotosText: list.filter(Boolean).slice(0, 5).join('\n') };
      });
    } catch (err: any) {
      setError(err?.message || (isBN ? 'কাজের ছবি প্রক্রিয়াকরণ ব্যর্থ হয়েছে।' : 'Failed to compress work photo.'));
    } finally {
      setCompressingPhotoMsg('');
    }
  };

  const handleRemoveWorkPhoto = (slotIndex: number) => {
    setForm(prev => {
      const list = prev.workPhotosText.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
      list.splice(slotIndex, 1);
      return { ...prev, workPhotosText: list.join('\n') };
    });
  };

  const handleAdminFileChange = async (e: React.ChangeEvent<HTMLInputElement>, field: 'profilePhoto' | 'nidPhotoFront' | 'nidPhotoBack') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      setError('');
      const compressed = await compressImageFile(file, {
        maxWidth: field === 'profilePhoto' ? 600 : 960,
        maxHeight: field === 'profilePhoto' ? 600 : 960,
        quality: 0.74,
      });
      setAdminProfileForm(prev => ({ ...prev, [field]: compressed }));
    } catch (err: any) {
      setError(err?.message || (isBN ? 'ছবি প্রসেস করতে সমস্যা হয়েছে।' : 'Failed to process image.'));
    }
  };

  // Input change on standard personal form
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const toggleSpecialty = (cat: string) => {
    setForm(prev => {
      const active = prev.specialties.includes(cat);
      const next = active
        ? prev.specialties.filter(s => s !== cat)
        : [...prev.specialties, cat];
      return { ...prev, specialties: next.slice(0, 5) };
    });
  };

  // Invoke Gemini AI bio description suggestion
  const handleAiSuggestBio = async () => {
    if (!form.fullName || !form.primaryCategory) {
      setError(isBN ? 'AI বায়ো পেতে দয়া করে নাম ও প্রধান দক্ষতা পূরণ করুন।' : 'Full Name & Primary Trade category are required to generate AI Bio.');
      return;
    }

    setGeneratingBio(true);
    setError('');

    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch('/api/profiles/ai-suggest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          fullName: form.fullName,
          categoryLabel: form.primaryCategory,
          specialties: form.specialties,
          experienceYears: Number(form.experienceYears) || 0,
          locationLabel: `${form.district}, ${form.division}`,
          gender: form.gender,
          isBN: true,
          notes: aiNotes
        })
      });

      const data = await res.json();
      if (data.success && data.suggestion) {
        setForm(prev => ({ ...prev, bio: data.suggestion }));
        setSuccess(isBN ? 'AI সফলভাবে আপনার চোখ ধাঁধানো বায়ো লিখে দিয়েছে!' : 'AI Bio successfully completed!');
        setTimeout(() => setSuccess(''), 5000);
      } else {
        throw new Error(data.message || 'AI engine failed.');
      }
    } catch (err: any) {
      setError(err.message || 'AI Bio process timed out.');
    } finally {
      setGeneratingBio(false);
    }
  };

  // Download high-integrity local profile backup file (including raw state and base64 documents)
  const handleDownloadBackup = () => {
    try {
      const backupObj = {
        version: "1.0",
        type: "profile-backup",
        exportedAt: new Date().toISOString(),
        fullName: form.fullName,
        phone: form.phone,
        age: form.age,
        gender: form.gender,
        division: form.division,
        district: form.district,
        thana: form.thana,
        union: form.union,
        serviceArea: form.serviceArea,
        serviceAreasInput: form.serviceAreasInput,
        nidNumber: form.nidNumber,
        nidPhotoFront: form.nidPhotoFront,
        nidPhotoBack: form.nidPhotoBack,
        fullAddress: form.fullAddress,
        role: form.role,
        primaryCategory: form.primaryCategory,
        specialties: form.specialties,
        experienceYears: form.experienceYears,
        bio: form.bio,
        profilePhoto: form.profilePhoto,
        isPublic: form.isPublic,
        startingPrice: form.startingPrice,
        visitFee: form.visitFee,
        priceNote: form.priceNote,
        workMode: form.workMode,
        workingHours: form.workingHours,
        availableToday: form.availableToday,
        responseTimeText: form.responseTimeText,
        coverageRadiusKm: form.coverageRadiusKm,
        mapLink: form.mapLink,
        warrantyText: form.warrantyText,
        warrantyTerms: form.warrantyTerms,
        trainingCert: form.trainingCert,
        paymentMethodsText: form.paymentMethodsText,
        supportedBrandsText: form.supportedBrandsText,
        priceListText: form.priceListText,
        workPhotosText: form.workPhotosText
      };

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupObj, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      const cleanName = form.fullName ? form.fullName.trim().replace(/\s+/g, '_') : 'Profile';
      const fileName = `ManpowerHub_Backup_${cleanName}.json`;
      downloadAnchor.setAttribute("download", fileName);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      
      setSuccess(isBN ? 'প্রোফাইল ব্যাকআপ ফাইল সফলভাবে ডাউনলোড হয়েছে!' : 'Complete profile backup file downloaded successfully!');
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(isBN ? 'ব্যাকআপ তৈরিতে সমস্যা হয়েছে।' : 'Error generating profile backup.');
    }
  };

  // Restore profile state and sync directly to live database database (100% same-to-same)
  const handleRestoreAndSave = async (profileData: any) => {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        throw new Error(isBN ? 'লগইন সেশন পাওয়া যায়নি। অনুগ্রহ করে আবার লগইন করুন।' : 'Login session required.');
      }

      // Format clean, complete form object targeting state
      const updatedForm = {
        fullName: profileData.fullName || '',
        phone: profileData.phone || '',
        age: profileData.age ? profileData.age.toString() : '',
        gender: profileData.gender || 'male',
        division: profileData.division || 'Khulna',
        district: profileData.district || 'Kushtia',
        thana: profileData.thana || '',
        union: profileData.union || '',
        serviceArea: profileData.serviceArea || '',
        serviceAreasInput: profileData.serviceAreasInput || (profileData.serviceAreasList ? profileData.serviceAreasList.join(', ') : ''),
        nidNumber: profileData.nidNumber || '',
        nidPhotoFront: profileData.nidPhotoFront || '',
        nidPhotoBack: profileData.nidPhotoBack || '',
        fullAddress: profileData.fullAddress || '',
        role: profileData.role || 'worker',
        primaryCategory: profileData.primaryCategory || 'electrician',
        specialties: profileData.specialties || [],
        experienceYears: profileData.experienceYears !== undefined ? profileData.experienceYears.toString() : '0',
        bio: profileData.bio || '',
        profilePhoto: profileData.profilePhoto || '',
        isPublic: profileData.isPublic !== undefined ? profileData.isPublic : true,
        adminFeedback: profileData.adminFeedback || '',
        startingPrice: profileData.startingPrice !== undefined ? String(profileData.startingPrice) : '',
        visitFee: profileData.visitFee !== undefined ? String(profileData.visitFee) : '',
        priceNote: profileData.priceNote || '',
        workMode: profileData.workMode || 'both',
        workingHours: profileData.workingHours || '',
        availableToday: profileData.availableToday !== undefined ? profileData.availableToday : true,
        responseTimeText: profileData.responseTimeText || '',
        coverageRadiusKm: profileData.coverageRadiusKm !== undefined ? String(profileData.coverageRadiusKm) : '',
        mapLink: profileData.mapLink || '',
        warrantyText: profileData.warrantyText || '',
        warrantyTerms: profileData.warrantyTerms || '',
        trainingCert: profileData.trainingCert || '',
        paymentMethodsText: profileData.paymentMethodsText || (Array.isArray(profileData.paymentMethods) ? profileData.paymentMethods.join(', ') : 'ক্যাশ, বিকাশ, নগদ'),
        supportedBrandsText: profileData.supportedBrandsText || (Array.isArray(profileData.supportedBrands) ? profileData.supportedBrands.join(', ') : ''),
        priceListText: profileData.priceListText || formatPriceListText(profileData.priceList),
        workPhotosText: profileData.workPhotosText || (Array.isArray(profileData.workPhotos) ? profileData.workPhotos.join('\n') : '')
      };

      // Set state
      setForm(updatedForm);

      // Save directly to the server side REST API
      const payload = {
        fullName: updatedForm.fullName,
        phone: updatedForm.phone,
        age: updatedForm.age ? Number(updatedForm.age) : null,
        gender: updatedForm.gender,
        division: updatedForm.division,
        district: updatedForm.district,
        thana: updatedForm.thana,
        union: updatedForm.union,
        serviceArea: updatedForm.serviceArea,
        serviceAreasList: updatedForm.serviceAreasInput.split(',').map((s: string) => s.trim()).filter(Boolean),
        nidNumber: updatedForm.nidNumber,
        nidPhotoFront: updatedForm.nidPhotoFront,
        nidPhotoBack: updatedForm.nidPhotoBack,
        fullAddress: updatedForm.fullAddress,
        role: updatedForm.role,
        primaryCategory: updatedForm.primaryCategory,
        specialties: updatedForm.specialties,
        experienceYears: Number(updatedForm.experienceYears) || 0,
        bio: updatedForm.bio,
        profilePhoto: updatedForm.profilePhoto,
        isPublic: updatedForm.isPublic,
        startingPrice: updatedForm.startingPrice ? Number(updatedForm.startingPrice) : undefined,
        visitFee: updatedForm.visitFee ? Number(updatedForm.visitFee) : undefined,
        priceNote: updatedForm.priceNote,
        workMode: updatedForm.workMode,
        workingHours: updatedForm.workingHours,
        availableToday: updatedForm.availableToday,
        responseTimeText: updatedForm.responseTimeText,
        coverageRadiusKm: updatedForm.coverageRadiusKm ? Number(updatedForm.coverageRadiusKm) : undefined,
        mapLink: updatedForm.mapLink,
        warrantyText: updatedForm.warrantyText,
        warrantyTerms: updatedForm.warrantyTerms,
        trainingCert: updatedForm.trainingCert,
        paymentMethods: updatedForm.paymentMethodsText.split(',').map((s: string) => s.trim()).filter(Boolean),
        supportedBrands: updatedForm.supportedBrandsText.split(',').map((s: string) => s.trim()).filter(Boolean),
        priceList: parsePriceListText(updatedForm.priceListText),
        workPhotos: updatedForm.workPhotosText.split(/[\n,]+/).map((s: string) => s.trim()).filter(Boolean).slice(0, 5)
      };

      const res = await fetch('/api/profiles/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.message);

      setSuccess(isBN ? 'ফাইল থেকে সম্পূর্ণ প্রোফাইল ১০০% রিস্টোর এবং ডাটাবেজ আপডেট সম্পন্ন হয়েছে!' : '100% full profile data successfully restored and synced to database same-to-same!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setError(err.message || 'Error saving details.');
    } finally {
      setSaving(false);
    }
  };

  // Read upload and parse stream
  const handleImportBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        // Support standard direct fallback keys and nested backups
        let profileData = null;
        if (parsed.type === 'profile-backup') {
          profileData = parsed;
        } else if (parsed.fullName || parsed.phone) {
          profileData = parsed;
        }

        if (!profileData) {
          throw new Error(isBN ? 'ভুল বা অসঙ্গতিপূর্ণ ফরম্যাট। অনুগ্রহ করে একটি সঠিক ম্যানপাওয়ারহাব প্রোফাইল ব্যাকআপ ফাইল (.json) নির্বাচন করুন।' : 'Invalid backup format. Please select a valid ManpowerHub Profile Backup file (.json).');
        }

        await handleRestoreAndSave(profileData);
      } catch (err: any) {
        setError(err.message || (isBN ? 'ব্যাকআপ ফাইল লোড করা সম্ভব হয়নি।' : 'Error parsing profile backup file. Please ensure it is a valid JSON.'));
      }
    };
    reader.readAsText(file);
  };

  // Submit User Profile Edit Form
  const handleSubmitProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('authToken');
      const payload = {
        fullName: form.fullName,
        phone: form.phone,
        age: form.age ? Number(form.age) : null,
        gender: form.gender,
        division: form.division,
        district: form.district,
        thana: form.thana,
        union: form.union,
        serviceArea: form.serviceArea,
        serviceAreasList: form.serviceAreasInput.split(',').map((s: string) => s.trim()).filter(Boolean),
        nidNumber: form.nidNumber,
        nidPhotoFront: form.nidPhotoFront,
        nidPhotoBack: form.nidPhotoBack,
        fullAddress: form.fullAddress,
        role: form.role,
        primaryCategory: form.primaryCategory,
        specialties: form.specialties,
        experienceYears: Number(form.experienceYears) || 0,
        bio: form.bio,
        profilePhoto: form.profilePhoto,
        isPublic: form.isPublic,
        startingPrice: form.startingPrice ? Number(form.startingPrice) : undefined,
        visitFee: form.visitFee ? Number(form.visitFee) : undefined,
        priceNote: form.priceNote,
        workMode: form.workMode,
        workingHours: form.workingHours,
        availableToday: form.availableToday,
        responseTimeText: form.responseTimeText,
        coverageRadiusKm: form.coverageRadiusKm ? Number(form.coverageRadiusKm) : undefined,
        mapLink: form.mapLink,
        warrantyText: form.warrantyText,
        warrantyTerms: form.warrantyTerms,
        trainingCert: form.trainingCert,
        paymentMethods: form.paymentMethodsText.split(',').map((s: string) => s.trim()).filter(Boolean),
        supportedBrands: form.supportedBrandsText.split(',').map((s: string) => s.trim()).filter(Boolean),
        priceList: parsePriceListText(form.priceListText),
        workPhotos: form.workPhotosText.split(/[\n,]+/).map((s: string) => s.trim()).filter(Boolean).slice(0, 5)
      };

      const res = await fetch('/api/profiles/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.message);

      setSuccess(isBN ? 'আপনার প্রোফাইল তথ্য সফলভাবে সংরক্ষণ করা হয়েছে!' : 'Profile updated successfully!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setError(err.message || 'Error saving details.');
    } finally {
      setSaving(false);
    }
  };

  // --- SUBMIT NEW JOB POST ---
  const handleJobSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPostingJob(true);
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(jobForm)
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.message);

      setSuccess(isBN ? 'আপনার জবের চাহিদা সফলভাবে লাইভ বোর্ডে পোস্ট করা হয়েছে!' : 'Job posted successfully on live board!');
      setJobForm(prev => ({
        ...prev,
        title: '',
        description: '',
        budget: ''
      }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setError(err.message || 'Job posting error.');
    } finally {
      setPostingJob(false);
    }
  };

  // --- SECURED ADMIN POWERS CRUD ACTIONS ---
  const handleAdminResetForm = () => {
    setAdminEditingProfileId(null);
    setAdminProfileForm({
      email: '',
      phone: '',
      fullName: '',
      role: 'worker',
      primaryCategory: 'electrician',
      division: 'Khulna',
      district: 'Kushtia',
      thana: '',
      union: '',
      serviceArea: 'কুষ্টিয়া সদর',
      serviceAreasInput: '',
      experienceYears: '5',
      rating: '5',
      jobsCompleted: '12',
      bio: '',
      adminFeedback: '',
      profilePhoto: '',
      fullAddress: 'ঢাকা, বাংলাদেশ',
      nidNumber: '',
      nidPhotoFront: '',
      nidPhotoBack: '',
      isPremium: false,
      isPublic: true,
      isActive: true,
      nidVerified: true,
      skillVerified: true,
      trustedWorker: true,
      approved: true,
      startingPrice: '500',
      visitFee: '300',
      priceNote: '',
      workMode: 'both',
      workingHours: 'প্রতিদিন · সকাল ৮টা – রাত ১০টা',
      availableToday: true,
      responseTimeText: 'সাধারণত ৫ মিনিটে উত্তর দেন',
      coverageRadiusKm: '25',
      mapLink: '',
      warrantyText: '৭ দিন',
      warrantyTerms: '',
      trainingCert: '',
      paymentMethodsText: 'ক্যাশ, বিকাশ, নগদ, রকেট',
      supportedBrandsText: '',
      priceListText: '',
      workPhotosText: ''
    });
  };

  const handleAdminOpenEdit = (p: any) => {
    setAdminEditingProfileId(p.id);
    setAdminProfileForm({
      email: p.email || '',
      phone: p.phone || '',
      fullName: p.fullName || '',
      role: p.role || 'worker',
      primaryCategory: p.primaryCategory || 'electrician',
      division: p.division || 'Khulna',
      district: p.district || 'Kushtia',
      thana: p.thana || '',
      union: p.union || '',
      serviceArea: p.serviceArea || '',
      serviceAreasInput: Array.isArray(p.serviceAreasList) ? p.serviceAreasList.join(', ') : (p.serviceArea || ''),
      experienceYears: String(p.experienceYears || '0'),
      rating: String(p.rating || '5'),
      jobsCompleted: String(p.jobsCompleted || '0'),
      bio: p.bio || '',
      adminFeedback: p.adminFeedback || '',
      profilePhoto: p.profilePhoto || '',
      fullAddress: p.fullAddress || 'ঢাকা, বাংলাদেশ',
      nidNumber: p.nidNumber || '',
      nidPhotoFront: p.nidPhotoFront || '',
      nidPhotoBack: p.nidPhotoBack || '',
      isPremium: p.isPremium || false,
      isPublic: p.isPublic !== undefined ? p.isPublic : true,
      isActive: p.isActive !== undefined ? p.isActive : true,
      nidVerified: p.verification?.nidVerified || false,
      skillVerified: p.verification?.skillVerified || false,
      trustedWorker: p.verification?.trustedWorker || false,
      approved: p.verification?.approved !== false,
      startingPrice: p.startingPrice !== undefined ? String(p.startingPrice) : '',
      visitFee: p.visitFee !== undefined ? String(p.visitFee) : '',
      priceNote: p.priceNote || '',
      workMode: p.workMode || 'both',
      workingHours: p.workingHours || '',
      availableToday: p.availableToday !== undefined ? p.availableToday : true,
      responseTimeText: p.responseTimeText || '',
      coverageRadiusKm: p.coverageRadiusKm !== undefined ? String(p.coverageRadiusKm) : '',
      mapLink: p.mapLink || '',
      warrantyText: p.warrantyText || '',
      warrantyTerms: p.warrantyTerms || '',
      trainingCert: p.trainingCert || '',
      paymentMethodsText: Array.isArray(p.paymentMethods) ? p.paymentMethods.join(', ') : 'ক্যাশ, বিকাশ, নগদ',
      supportedBrandsText: Array.isArray(p.supportedBrands) ? p.supportedBrands.join(', ') : '',
      priceListText: formatPriceListText(p.priceList),
      workPhotosText: Array.isArray(p.workPhotos) ? p.workPhotos.join('\n') : ''
    });
    setAdminModalOpen(true);
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('authToken');
      const payload = {
        fullName: adminProfileForm.fullName,
        phone: adminProfileForm.phone,
        email: adminProfileForm.email,
        role: adminProfileForm.role,
        primaryCategory: adminProfileForm.primaryCategory,
        division: adminProfileForm.division,
        district: adminProfileForm.district,
        thana: adminProfileForm.thana,
        union: adminProfileForm.union,
        serviceArea: adminProfileForm.serviceArea,
        serviceAreasList: adminProfileForm.serviceAreasInput.split(',').map((s: string) => s.trim()).filter(Boolean),
        experienceYears: Number(adminProfileForm.experienceYears),
        rating: Number(adminProfileForm.rating),
        jobsCompleted: Number(adminProfileForm.jobsCompleted),
        bio: adminProfileForm.bio,
        adminFeedback: adminProfileForm.adminFeedback,
        profilePhoto: adminProfileForm.profilePhoto,
        fullAddress: adminProfileForm.fullAddress,
        nidNumber: adminProfileForm.nidNumber,
        nidPhotoFront: adminProfileForm.nidPhotoFront,
        nidPhotoBack: adminProfileForm.nidPhotoBack,
        isPremium: adminProfileForm.isPremium,
        isPublic: adminProfileForm.isPublic,
        isActive: adminProfileForm.isActive,
        startingPrice: adminProfileForm.startingPrice ? Number(adminProfileForm.startingPrice) : undefined,
        visitFee: adminProfileForm.visitFee ? Number(adminProfileForm.visitFee) : undefined,
        priceNote: adminProfileForm.priceNote,
        workMode: adminProfileForm.workMode,
        workingHours: adminProfileForm.workingHours,
        availableToday: adminProfileForm.availableToday,
        responseTimeText: adminProfileForm.responseTimeText,
        coverageRadiusKm: adminProfileForm.coverageRadiusKm ? Number(adminProfileForm.coverageRadiusKm) : undefined,
        mapLink: adminProfileForm.mapLink,
        warrantyText: adminProfileForm.warrantyText,
        warrantyTerms: adminProfileForm.warrantyTerms,
        trainingCert: adminProfileForm.trainingCert,
        paymentMethods: adminProfileForm.paymentMethodsText.split(',').map((s: string) => s.trim()).filter(Boolean),
        supportedBrands: adminProfileForm.supportedBrandsText.split(',').map((s: string) => s.trim()).filter(Boolean),
        priceList: parsePriceListText(adminProfileForm.priceListText),
        workPhotos: adminProfileForm.workPhotosText.split(/[\n,]+/).map((s: string) => s.trim()).filter(Boolean).slice(0, 5),
        verification: {
          nidVerified: adminProfileForm.nidVerified,
          skillVerified: adminProfileForm.skillVerified,
          trustedWorker: adminProfileForm.trustedWorker,
          premiumUser: adminProfileForm.isPremium,
          approved: adminProfileForm.approved,
          phoneVerified: true
        }
      };

      let url = '/api/admin/profiles';
      let method = 'POST';

      if (adminEditingProfileId) {
        url = `/api/admin/profiles/${adminEditingProfileId}`;
        method = 'PUT';
      }

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.message);

      setSuccess(adminEditingProfileId ? 'প্রোফাইল সফলভাবে আপডেট হয়েছে!' : 'নতুন প্রোফাইল সফলভাবে তৈরি হয়েছে!');
      setAdminModalOpen(false);
      loadAdminResources();
      handleAdminResetForm();
    } catch (err: any) {
      setError(err.message || 'Admin operation failed.');
    }
  };

  const handleAdminDelete = async (profileId: string) => {
    if (!window.confirm(isBN ? 'আপনি কি নিশ্চিতভাবে এই প্রোফাইলটি চিরতরে মুছে ফেলতে চান?' : 'Are you sure you want to delete this profile?')) return;
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(`/api/admin/profiles/${profileId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.message);

      setSuccess(isBN ? 'প্রোফাইল সফলভাবে মুছে ফেলা হয়েছে!' : 'Profile removed successfully.');
      loadAdminResources();
    } catch (err: any) {
      setError(err.message || 'Delete timed out.');
    }
  };

  const handleAdminQuickToggleApproval = async (profile: any) => {
    setError('');
    setSuccess('');
    try {
      const token = localStorage.getItem('authToken');
      const isCurrentlyApproved = profile.verification?.approved !== false;
      const nextApproved = !isCurrentlyApproved;
      
      const res = await fetch(`/api/admin/profiles/${profile.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          verification: {
            ...(profile.verification || {}),
            approved: nextApproved,
            nidVerified: nextApproved ? true : (profile.verification?.nidVerified || false),
            skillVerified: nextApproved ? true : (profile.verification?.skillVerified || false),
            phoneVerified: true
          }
        })
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.message);

      setSuccess(isBN ? 'অনুমোদন স্থিতি সফলভাবে পরিবর্তন করা হয়েছে!' : 'Verification approval status changed.');
      loadAdminResources();
    } catch (err: any) {
      setError(err.message || 'Operation failed.');
    }
  };

  const districtsAvailable = form.division 
    ? BANGLADESH_LOCATIONS[form.division.toLowerCase()]?.districts || [] 
    : [];

  const jobDistrictsAvailable = jobForm.division
    ? BANGLADESH_LOCATIONS[jobForm.division.toLowerCase()]?.districts || []
    : [];

  const adminDistrictsAvailable = adminProfileForm.division
    ? BANGLADESH_LOCATIONS[adminProfileForm.division.toLowerCase()]?.districts || []
    : [];

  if (loading) return <Spinner />;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-905 transition-colors duration-300 py-8 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Unified Account Navigation Bar (compact in Admin mode to avoid double header bloat) */}
        <div
          className={`rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 ${
            activeTab === 'admin' ? 'p-3.5 sm:p-4' : 'p-5 sm:p-6'
          }`}
        >
          {activeTab !== 'admin' ? (
            <div>
              <span className="px-2.5 py-1 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-[10px] font-black uppercase tracking-widest rounded-lg mb-2 inline-block">
                {isBN ? 'আমার অ্যাকাউন্ট ড্যাশবোর্ড' : 'User Central Hub'}
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight font-bangla">
                {form.fullName || (isBN ? 'নতুন প্রোফাইল উইন্ডো' : 'Profile Gateway')}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-1">
                {isBN
                  ? 'আইডি কার্ড তৈরি করুন, কাজের অফার পোস্ট করুন ও যাচাইকরণ স্থিতি নজর রাখুন।'
                  : 'Manage verification badges, post live trade lists & track local pings.'}
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-slate-900 to-teal-900 text-white text-[11px] font-black tracking-wide font-bangla">
                {isBN ? 'সুপার অ্যাডমিন সেশন' : 'Admin Session'}
              </span>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 font-bangla truncate max-w-[200px]">
                {form.fullName || 'Master Admin'}
              </span>
            </div>
          )}

          {/* Sub Navigation Layout (horizontally scrollable on mobile) */}
          <div className="w-full lg:w-auto flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 no-scrollbar">
            {userRole !== 'guest' && (
              <>
                <button
                  onClick={() => { setActiveTab('profile'); setSearchParams({ tab: 'profile' }); }}
                  className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-black tracking-wide transition-all active:scale-95 cursor-pointer border font-bangla
                    ${activeTab === 'profile'
                      ? 'bg-teal-700 border-teal-700 text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-teal-500/40'
                    }
                  `}
                >
                  {isBN ? 'আমার প্রোফাইল' : 'Profile'}
                </button>
                <button
                  onClick={() => { setActiveTab('post-job'); setSearchParams({ tab: 'post-job' }); }}
                  className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-black tracking-wide transition-all active:scale-95 cursor-pointer border font-bangla
                    ${activeTab === 'post-job'
                      ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-emerald-500/40'
                    }
                  `}
                >
                  {isBN ? 'কাজ পোস্ট' : 'Post Job'}
                </button>
                <button
                  onClick={() => { setActiveTab('merchant-hub'); setSearchParams({ tab: 'merchant-hub' }); }}
                  className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-black tracking-wide transition-all active:scale-95 cursor-pointer border flex items-center gap-1.5 font-bangla
                    ${activeTab === 'merchant-hub'
                      ? 'bg-amber-600 border-amber-600 text-white shadow-sm'
                      : 'bg-amber-50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900'
                    }
                  `}
                >
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{isBN ? 'মার্চেন্ট ও ঠিকাদারি' : 'Merchant Hub'}</span>
                </button>
              </>
            )}

            <button
              onClick={() => { setActiveTab('inbox'); setSearchParams({ tab: 'inbox' }); }}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-black tracking-wide transition-all active:scale-95 cursor-pointer border flex items-center gap-1.5 font-bangla
                ${activeTab === 'inbox'
                  ? 'bg-teal-700 border-teal-700 text-white shadow-sm'
                  : 'bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800'
                }
              `}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span>{isBN ? 'ইনবক্স চ্যাট' : 'Inbox Chat'}</span>
              {unreadChatCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[10px] tabular-nums">
                  {unreadChatCount}
                </span>
              )}
            </button>

            <button
              onClick={() => { setActiveTab('orders'); setSearchParams({ tab: 'orders' }); }}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-black tracking-wide transition-all active:scale-95 cursor-pointer border flex items-center gap-1.5 font-bangla
                ${activeTab === 'orders'
                  ? 'bg-indigo-700 border-indigo-700 text-white shadow-sm'
                  : 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                }
              `}
            >
              <PackageCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{isBN ? 'বুকিং ও অর্ডার' : 'Orders'}</span>
            </button>

            {profileSlug && (
              <Link
                to={`/workers/${profileSlug}`}
                className="shrink-0 px-3.5 py-2 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-black tracking-wide transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 font-bangla"
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>{isBN ? 'পাবলিক ভিউ' : 'Public View'}</span>
              </Link>
            )}
            {userRole === 'admin' && (
              <button
                onClick={() => { setActiveTab('admin'); setSearchParams({ tab: 'admin', adminTab: adminSubTab }); }}
                className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-black tracking-wide transition-all active:scale-95 cursor-pointer border flex items-center gap-1.5 font-bangla
                  ${activeTab === 'admin'
                    ? 'bg-gradient-to-r from-slate-900 to-teal-800 border-teal-700 text-white shadow-sm'
                    : 'bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900'
                  }
                `}
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>{isBN ? 'মাস্টার অ্যাডমিন' : 'Admin Panel'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Global Alert Notification */}
        {success && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-2xl animate-fade-in flex items-center gap-3">
            <Check className="w-5 h-5 shrink-0 text-emerald-600" />
            <p className="text-xs font-black tracking-wide font-bangla">{success}</p>
          </div>
        )}

        {error && (
          <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 rounded-2xl animate-fade-in flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 shrink-0 text-rose-600" />
            <p className="text-xs font-bold font-bangla">{error}</p>
          </div>
        )}

        {/* Pending Approval warning banner */}
        {userRole !== 'admin' && profileApproved === false && (
          <div className="p-5 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/15 border border-amber-200 dark:border-amber-800 rounded-2xl flex items-start gap-3.5 text-amber-900 dark:text-amber-200 font-bangla">
            <AlertCircle className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
            <div>
              <h4 className="font-extrabold text-xs sm:text-sm text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <span>প্রোফাইল অনুমোদন পেন্ডিং (Profile Approval Pending)</span>
              </h4>
              <p className="text-[11px] leading-relaxed font-semibold mt-1 text-slate-700 dark:text-amber-200/90">
                আপনার ডিরেক্টরি প্রোফাইলটি বর্তমানে <b>পেন্ডিং (Pending verification & approval)</b> অবস্থায় রয়েছে। অনুমোদন সম্পন্ন হওয়া পর্যন্ত এটি পাবলিক ক্যাটাগরিতে বা ডিরেক্টরিতে সর্বজনীনভাবে প্রদর্শিত হবে না। অনুগ্রহ করে অপেক্ষা করুন অথবা আপনার তথ্যাদি ও জাতীয় পরিচয়পত্র (NID) চেক করুন যেন অ্যাডমিশন প্যানেল দ্রুত এটি অনুমোদন করতে পারেন।
              </p>
            </div>
          </div>
        )}

        {/* ── INTERNAL ADMIN-USER COMMUNICATION BOX (Private Notes) ── */}
        {form.adminFeedback && activeTab !== 'admin' && (
          <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/15 dark:to-orange-950/10 border border-amber-200 dark:border-amber-900/40 shadow-sm space-y-2 relative overflow-hidden animate-fade-in">
            <div className="absolute right-3 top-3 opacity-10">
              <Megaphone className="w-24 h-24 rotate-12 text-amber-500" />
            </div>
            <div className="flex items-center gap-2 relative z-10 text-amber-800 dark:text-amber-400">
              <BadgeInfo className="w-5 h-5 shrink-0" />
              <h3 className="text-xs sm:text-sm font-black uppercase tracking-widest">
                {isBN ? 'এডমিন থেকে সরাসরি ইনস্ট্রাকশন / নোটিশ' : 'Direct Message from Master Admin'}
              </h3>
            </div>
            <p className="text-xs text-amber-900 dark:text-amber-300 font-extrabold leading-relaxed font-bangla relative z-10 whitespace-pre-line bg-white/40 dark:bg-gray-900/40 p-4 rounded-2xl border border-amber-100 dark:border-amber-950">
              {form.adminFeedback}
            </p>
          </div>
        )}

        {/* ────────────────────────────────────────────────────────────────────────────
            TAB 1: USER PROFILE EDIT FORM
            ──────────────────────────────────────────────────────────────────────────── */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            {/* AUTOSAVE STATUS & DYNAMIC PROGRESS CONTROL BAR */}
            <div className="p-6 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-xs sm:text-sm font-black text-slate-950 dark:text-gray-100 flex items-center gap-2 font-bangla">
                    <span>📈</span>
                    <span>{isBN ? 'আপনার প্রোফাইল সম্পূর্ণতা' : 'Your Profile Completeness'}</span>
                  </h3>
                  <p className="text-[11px] text-slate-700 dark:text-slate-300 font-semibold font-bangla">
                    {isBN ? 'একটি প্রফেশনাল মানসম্পন্ন প্রোফাইল দ্রুত কাজ পেতে সাহায্য করে।' : 'A highly completed profile boosts trust and visibility.'}
                  </p>
                </div>

                {/* AUTOSAVE OPTION TRIGGER SWITCH */}
                <div className="flex items-center gap-3 bg-white dark:bg-gray-850 p-3 rounded-2xl border border-slate-200 dark:border-gray-800 self-stretch sm:self-auto justify-between sm:justify-start">
                  <div className="flex flex-col text-left">
                    <span className="text-[10px] font-black text-slate-950 dark:text-gray-200">
                      {isBN ? 'অটো-সেভ সক্রিয়' : 'Auto-Save Action'}
                    </span>
                    <span className="text-[8.5px] text-slate-700 dark:text-slate-300 font-black uppercase font-mono">
                      {autoSaveStatus === 'idle' && (isBN ? 'সংরক্ষিত' : 'Synced / Idle')}
                      {autoSaveStatus === 'saving' && (isBN ? 'সংরক্ষণ হচ্ছে...' : 'Saving updates...')}
                      {autoSaveStatus === 'saved' && (isBN ? 'অটো-সেভড!' : 'Changes Saved!')}
                      {autoSaveStatus === 'error' && (isBN ? 'অটো-সেভ ব্যর্থ!' : 'Error auto-saving')}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {autoSaveStatus === 'saving' && (
                      <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
                    )}
                    {autoSaveStatus === 'saved' && (
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                    )}
                    {autoSaveStatus === 'error' && (
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" />
                    )}
                    
                    <button
                      type="button"
                      onClick={() => setAutoSaveEnabled(!autoSaveEnabled)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${autoSaveEnabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-gray-800'}`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${autoSaveEnabled ? 'translate-x-5' : 'translate-x-0'}`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Progress bar container */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-black">
                  <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider
                    ${calculateCompleteness() < 45 ? 'bg-red-500/10 text-red-600' : ''}
                    ${calculateCompleteness() >= 45 && calculateCompleteness() < 80 ? 'bg-amber-500/10 text-amber-700' : ''}
                    ${calculateCompleteness() >= 80 && calculateCompleteness() < 100 ? 'bg-blue-500/10 text-blue-700' : ''}
                    ${calculateCompleteness() === 100 ? 'bg-emerald-500/10 text-emerald-700' : ''}
                  `}>
                    {calculateCompleteness() < 45 && (isBN ? 'প্রাথমিক প্রোফাইল / Basic' : 'Basic Profile')}
                    {calculateCompleteness() >= 45 && calculateCompleteness() < 80 ? (isBN ? 'সন্তোষজনক / Moderately Completed' : 'Moderate Profile') : ''}
                    {calculateCompleteness() >= 80 && calculateCompleteness() < 100 ? (isBN ? 'মজবুত প্রোফাইল / Highly Complete' : 'Strong Profile') : ''}
                    {calculateCompleteness() === 100 ? (isBN ? '💯 অনন্য চমৎকার সম্পূর্ণ প্রোফাইল!' : '💯 Complete Pro!') : ''}
                  </span>
                  <span className="font-mono text-slate-950 dark:text-gray-100 font-extrabold">{calculateCompleteness()}%</span>
                </div>

                <div className="w-full bg-gray-200 dark:bg-gray-800 h-3 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${calculateCompleteness()}%` }}
                    className={`h-full rounded-full transition-all duration-500
                      ${calculateCompleteness() < 45 ? 'bg-red-500' : ''}
                      ${calculateCompleteness() >= 45 && calculateCompleteness() < 80 ? 'bg-amber-500' : ''}
                      ${calculateCompleteness() >= 80 && calculateCompleteness() < 100 ? 'bg-blue-600' : ''}
                      ${calculateCompleteness() === 100 ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : ''}
                    `}
                  />
                </div>

                {/* Recommendations */}
                {calculateCompleteness() < 100 && (
                  <div className="pt-1.5 space-y-1 text-left">
                    <span className="block text-[9px] font-black uppercase text-gray-400 dark:text-gray-500 tracking-wider">
                      {isBN ? 'প্রোফাইল শতভাগ পূরণের জন্য পরামর্শ:' : 'Tips to reach 100% completion:'}
                    </span>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {!form.fullName && (
                        <span className="px-2 py-1 bg-white dark:bg-gray-850 rounded-lg text-[9px] font-bold text-gray-500 dark:text-gray-400 border border-gray-100 dark:border-gray-800">
                          ➕ {isBN ? 'নাম' : 'Name'}
                        </span>
                      )}
                      {!form.phone && (
                        <span className="px-2 py-1 bg-white dark:bg-gray-850 rounded-lg text-[9px] font-bold text-gray-500 dark:text-gray-400 border border-gray-100 dark:border-gray-800">
                          ➕ {isBN ? 'মোবাইল' : 'Phone'}
                        </span>
                      )}
                      {(!form.profilePhoto || form.profilePhoto.includes('unsplash.com') && (form.profilePhoto.includes('photo-1515713875002-d1d0cf377fde') || form.profilePhoto.includes('photo-1535713875002-d1d0cf377fde'))) && (
                        <span className="px-2 py-1 bg-white dark:bg-gray-850 rounded-lg text-[9px] font-bold text-gray-500 dark:text-gray-400 border border-gray-100 dark:border-gray-800">
                          ➕ {isBN ? 'প্রোফাইল ফটো' : 'Profile Photo'}
                        </span>
                      )}
                      {!form.bio && (
                        <span className="px-2 py-1 bg-white dark:bg-gray-850 rounded-lg text-[9px] font-bold text-gray-500 dark:text-gray-400 border border-gray-100 dark:border-gray-800">
                          ➕ {isBN ? 'বায়ো বর্ণনা' : 'Bio description'}
                        </span>
                      )}
                      {!form.age && (
                        <span className="px-2 py-1 bg-white dark:bg-gray-850 rounded-lg text-[9px] font-bold text-gray-500 dark:text-gray-400 border border-gray-100 dark:border-gray-800">
                          ➕ {isBN ? 'বয়স' : 'Age'}
                        </span>
                      )}
                      {!form.gender && (
                        <span className="px-2 py-1 bg-white dark:bg-gray-850 rounded-lg text-[9px] font-bold text-gray-500 dark:text-gray-400 border border-gray-100 dark:border-gray-800">
                          ➕ {isBN ? 'লিঙ্গ' : 'Gender'}
                        </span>
                      )}
                      {!form.serviceArea && (
                        <span className="px-2 py-1 bg-white dark:bg-gray-850 rounded-lg text-[9px] font-bold text-gray-500 dark:text-gray-400 border border-gray-100 dark:border-gray-800">
                          ➕ {isBN ? 'সেবা এলাকা' : 'Service area'}
                        </span>
                      )}
                      {!form.nidNumber && (
                        <span className="px-2 py-1 bg-white dark:bg-gray-850 rounded-lg text-[9px] font-bold text-gray-500 dark:text-gray-400 border border-gray-100 dark:border-gray-800">
                          ➕ {isBN ? 'এনআইডি কার্ড' : 'NID Card'}
                        </span>
                      )}
                      {!form.primaryCategory && (
                        <span className="px-2 py-1 bg-white dark:bg-gray-850 rounded-lg text-[9px] font-bold text-gray-500 dark:text-gray-400 border border-gray-100 dark:border-gray-800">
                          ➕ {isBN ? 'প্রধান পেশা' : 'Primary trade'}
                        </span>
                      )}
                      {(!form.experienceYears || Number(form.experienceYears) <= 0) && (
                        <span className="px-2 py-1 bg-white dark:bg-gray-850 rounded-lg text-[9px] font-bold text-gray-500 dark:text-gray-400 border border-gray-100 dark:border-gray-800">
                          ➕ {isBN ? 'অভিজ্ঞতা বছর' : 'Experience Years'}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 100% COMPLETE PROFILE BACKUP & RESTORE UTILITY */}
            <div className="p-6 bg-gradient-to-br from-blue-50/70 to-indigo-50/40 dark:from-neutral-900 dark:to-slate-900 border border-blue-100/70 dark:border-slate-800 rounded-3xl shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-gray-100 flex items-center gap-2 font-bangla">
                    <span className="p-1 px-1.5 bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-lg text-xs">📂</span>
                    <span>{isBN ? 'প্রোফাইল ব্যাকআপ ও পুনরুদ্ধার (100% Full Backup & Restore)' : 'Complete Profile Backup & Restore'}</span>
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-gray-400 font-semibold leading-relaxed font-bangla">
                    {isBN 
                      ? 'আপনার প্রোফাইলের ছবি, এনআইডি এবং সকল তথ্যসহ ১০০% ব্যাকআপ ফাইল ডাউনলোড করে রাখতে পারেন। যেকোনো সময় ফাইলটি আপলোড করে অবিকল সেভ ও পুনরুদ্ধার করা সম্ভব।' 
                      : 'Download a 100% complete backup file of your profile (including photos, NID, and all fields). You can upload it anytime to restore your exact complete profile state.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {/* Export Action */}
                <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-neutral-800 flex flex-col justify-between space-y-3">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black uppercase text-blue-700 dark:text-sky-400 tracking-wider flex items-center gap-1.5">
                      <Download className="w-3.5 h-3.5" />
                      {isBN ? '১. ব্যাকআপ ডাউনলোড করুন' : '1. Export Profile Backup'}
                    </span>
                    <p className="text-[10px] text-slate-700 dark:text-slate-300 font-semibold font-bangla">
                      {isBN ? 'আপনার প্রোফাইলের সম্পূর্ণ তথ্য একটি সুরক্ষিত JSON ফাইলে ডাউনলোড হবে।' : 'Save your entire profile structure with all fields and media to your device.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 shadow-md shadow-blue-500/10"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isBN ? '📥 ব্যাকআপ ফাইল ডাউনলোড করুন (.json)' : '📥 Download Backup File (.json)'}</span>
                  </button>
                </div>

                {/* Import Action */}
                <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-neutral-800 flex flex-col justify-between space-y-3">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-400 tracking-wider flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" />
                      {isBN ? '২. ব্যাকআপ ফাইল রিস্টোর করুন' : '2. Restore Profile Backup'}
                    </span>
                    <p className="text-[10px] text-slate-700 dark:text-slate-300 font-semibold font-bangla">
                      {isBN ? 'পূর্বে ডাউনলোড করা ম্যানপাওয়ারহাব (.json/.txt) ব্যাকআপ ফাইল নির্বাচন করুন।' : 'Upload a previously generated ManpowerHub backup file (.json/.txt).'}
                    </p>
                  </div>

                  <label className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 shadow-md shadow-emerald-500/10 text-center">
                    <Upload className="w-3.5 h-3.5 text-white" />
                    <span>{isBN ? '📤 ব্যাকআপ আপলোড ও রিস্টোর' : '📤 Upload & Restore Backup'}</span>
                    <input
                      type="file"
                      accept=".json,.txt"
                      onChange={handleImportBackupFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmitProfile} className="space-y-6">
            
            {/* STEP-BY-STEP PROGRESS STEPPER */}
            <div className="bg-white dark:bg-gray-850 p-4 rounded-3xl border border-slate-200 dark:border-gray-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4 font-bangla animate-fade-in select-none">
              <span className="text-[10px] uppercase font-black tracking-widest text-blue-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/35 px-2.5 py-1 rounded-lg">
                ধাপ ভিত্তিক নিবন্ধন ফরম / Step Registration
              </span>
              <div className="flex items-center gap-4 w-full md:w-auto overflow-x-auto py-1.5 scrollbar-thin">
                <button
                  type="button"
                  onClick={() => setFormStep(1)}
                  className={`flex items-center gap-1.5 text-xs font-black px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap
                    ${formStep === 1 
                      ? 'bg-blue-600 text-white shadow-md' 
                      : 'bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                    }`}
                >
                  <span className="w-5 h-5 flex items-center justify-center bg-white/20 rounded-full text-[10px]">১</span>
                  <span>👤 বেসিক পরিচিতি</span>
                </button>
                <div className="w-4 h-[2px] bg-gray-200 dark:bg-gray-800 shrink-0" />
                <button
                  type="button"
                  onClick={() => setFormStep(2)}
                  className={`flex items-center gap-1.5 text-xs font-black px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap
                    ${formStep === 2 
                      ? 'bg-blue-600 text-white shadow-md' 
                      : 'bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                    }`}
                >
                  <span className="w-5 h-5 flex items-center justify-center bg-white/20 rounded-full text-[10px]">২</span>
                  <span>💼 কাজের স্কিল ও বায়ো</span>
                </button>
                <div className="w-4 h-[2px] bg-gray-200 dark:bg-gray-800 shrink-0" />
                <button
                  type="button"
                  onClick={() => setFormStep(3)}
                  className={`flex items-center gap-1.5 text-xs font-black px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap
                    ${formStep === 3 
                      ? 'bg-blue-600 text-white shadow-md' 
                      : 'bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                    }`}
                >
                  <span className="w-5 h-5 flex items-center justify-center bg-white/20 rounded-full text-[10px]">৩</span>
                  <span>🔒 ছবি ও পরিচয় যাচাই</span>
                </button>
              </div>
            </div>

            {/* STEP 1: Basic personal detail form */}
            {formStep === 1 && (
              <div className="p-6 bg-white dark:bg-gray-850 rounded-3xl border border-gray-100 dark:border-gray-800 space-y-4 shadow-sm animate-fade-in">
                <h2 className="text-xs font-black uppercase text-blue-600 dark:text-blue-400 tracking-widest border-b border-gray-50 dark:border-gray-800 pb-2.5 flex items-center gap-1.5">
                  👤 ১. ব্যক্তিগত পরিচিতি / Personal Identity
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                      পূর্ণ নাম অথবা ব্যবসা দোকানের নাম / Full Name or Trade Title *
                    </label>
                    <input
                      type="text"
                      name="fullName"
                      required
                      value={form.fullName}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                      placeholder="যেমন: আব্দুর রহিম ইলেকট্রনিক্স"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                      মোবাইল নাম্বার / Emergency Contact *
                    </label>
                    <input
                      type="text"
                      name="phone"
                      required
                      value={form.phone}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                      placeholder="01717XXXXXX"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                      বয়স / User Age RANGE
                    </label>
                    <input
                      type="number"
                      name="age"
                      min="18"
                      max="80"
                      value={form.age}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                      লিঙ্গ / Identification Gender
                    </label>
                    <select
                      name="gender"
                      value={form.gender}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                    >
                      <option value="male">পুরুষ / Male</option>
                      <option value="female">মহিলা / Female</option>
                      <option value="other">অন্যান্য / Other</option>
                    </select>
                  </div>

                  {/* Division dropdown */}
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                      বিভাগ (Division)
                    </label>
                    <select
                      name="division"
                      value={form.division}
                      onChange={(e) => {
                        setForm(prev => ({ ...prev, division: e.target.value, district: '' }));
                      }}
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                    >
                      {DIVISIONS_LIST.map((div) => (
                        <option key={div.key} value={div.en}>{div.bn} / {div.en}</option>
                      ))}
                    </select>
                  </div>

                  {/* District dropdown */}
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                      জেলা (District)
                    </label>
                    <select
                      name="district"
                      value={form.district}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                    >
                      <option value="">জেলা নির্বাচন করুন</option>
                      {districtsAvailable.map((dist, idx) => (
                        <option key={idx} value={dist.en}>{dist.bn} / {dist.en}</option>
                      ))}
                    </select>
                  </div>

                  {/* Thana/Upazila input */}
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                      থানা / উপজেলা (Upazila/Thana)
                    </label>
                    <input
                      type="text"
                      name="thana"
                      value={form.thana}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                      placeholder="যেমন: ভেড়ামারা, মিরপুর, ডুমুরিয়া"
                    />
                  </div>

                  {/* Union input */}
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                      ইউনিয়ন / ওয়ার্ড (Union/Ward)
                    </label>
                    <input
                      type="text"
                      name="union"
                      value={form.union}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                      placeholder="যেমন: বাহাদুরপুর, দিঘলিয়া ইউনিয়ন, ২নং ওয়ার্ড"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                      সার্ভিস এরিয়া বিবরণী / Service Area (যেমন: কুষ্টিয়া সদর, মিরপুর উপজেলা, ফুলতলী)
                    </label>
                    <input
                      type="text"
                      name="serviceArea"
                      value={form.serviceArea}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                      placeholder="যেমন: কুষ্টিয়া সদর এবং ভেড়ামারা মোড়"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                      সম্পূর্ণ ঠিকানা / Full Physical Address (এডমিন প্যানেলে সংরক্ষিত থাকবে - পাবলিক ভিউতে লালিত)
                    </label>
                    <input
                      type="text"
                      name="fullAddress"
                      value={form.fullAddress}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                      placeholder="হোল্ডিং ২১২, রথপাড়া রেলগেট"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Work experience, trade categories, and AI bio generator */}
            {formStep === 2 && (
              <div className="space-y-6 animate-fade-in">
                {/* Trade expertise block */}
                <div className="p-6 bg-white dark:bg-gray-850 rounded-3xl border border-gray-100 dark:border-gray-800 space-y-4 shadow-sm">
                  <h2 className="text-xs font-black uppercase text-blue-600 dark:text-blue-400 tracking-widest border-b border-gray-50 dark:border-gray-800 pb-2.5 flex items-center gap-1.5">
                    💼 ২. পেশাগত অভিজ্ঞতা ও দক্ষতা টাইপ / Experience & Skills Trade
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                        পেশার ধরণ / Registry Role Category
                      </label>
                      <select
                        name="role"
                        value={form.role}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                      >
                        <option value="worker">পেশাদার কর্মী / Skilled Worker</option>
                        <option value="business">ব্যবসায়ী / Merchant Business Owner</option>
                        <option value="doctor">সাধারণ চিকিৎসক (MBBS Doctor)</option>
                        <option value="dentist">দন্ত বিশেষজ্ঞ (Dentist)</option>
                        <option value="contractor">ঠিকাদার প্রকৌশলী / Civil Contractor</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                        অভিজ্ঞতার বছর / Years of Active Experience
                      </label>
                      <input
                        type="number"
                        name="experienceYears"
                        min="0"
                        max="50"
                        value={form.experienceYears}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5 font-bangla">
                        {isBN ? 'মূল বা প্রাথমিক দক্ষতা বিভাগ / মেইন ক্যাটাগরি *' : 'Main Primary Category *'}
                      </label>
                      <select
                        name="primaryCategory"
                        value={form.primaryCategory}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none font-bangla"
                      >
                        {groupedCategories.map(({ group, items }) => (
                          <optgroup key={group.key} label={isBN ? group.titleBN : group.titleEN}>
                            {items.map((cat) => (
                              <option key={cat.key} value={cat.key}>
                                {isBN ? cat.labelBN : cat.labelEN}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>

                    {/* Specialties grouped loops */}
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5 font-bangla">
                        {isBN
                          ? 'অন্যান্য বিশেষত্ব ও অতিরিক্ত স্কিল (সর্বোচ্চ ৫টি নির্বাচন করুন)'
                          : 'Additional Specialties & Skills (Select up to 5)'}
                      </label>
                      <div className="space-y-3 p-3.5 bg-gray-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-gray-800">
                        {groupedCategories.map(({ group, items }) => (
                          <div key={group.key} className="space-y-1.5">
                            <p className="text-[10px] font-extrabold text-teal-700 dark:text-teal-400 font-bangla">
                              {isBN ? group.titleBN : group.titleEN}
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {items.map((cat) => {
                                const active = form.specialties.includes(cat.key);
                                return (
                                  <button
                                    type="button"
                                    key={cat.key}
                                    onClick={() => toggleSpecialty(cat.key)}
                                    className={`text-[10px] px-2.5 py-1.5 rounded-lg font-bold tracking-wide border cursor-pointer transition-all active:scale-95 font-bangla ${
                                      active
                                        ? 'bg-teal-700 border-teal-700 text-white shadow-sm'
                                        : 'bg-white dark:bg-gray-850 text-slate-700 dark:text-gray-300 border-gray-200 dark:border-gray-800'
                                    }`}
                                  >
                                    {isBN ? cat.labelBN : cat.labelEN}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Pricing, Schedule, Coverage, Warranty & Work Photos Fields */}
                    <div className="sm:col-span-2 pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                          শুরুর দাম (৳) (ঐচ্ছিক) / Starting Price (Optional)
                        </label>
                        <input
                          type="number"
                          name="startingPrice"
                          value={form.startingPrice}
                          onChange={handleInputChange}
                          placeholder="যেমন: 800 (খালি রাখলে আলোচনা সাপেক্ষ দেখাবে)"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-xl focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                          ভিজিট ফি (৳) (ঐচ্ছিক) / Visit Fee (Optional)
                        </label>
                        <input
                          type="number"
                          name="visitFee"
                          value={form.visitFee}
                          onChange={handleInputChange}
                          placeholder="যেমন: 300 (ঐচ্ছিক)"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-xl focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                          দাম নির্ধারণ নোট / How Final Price Is Settled
                        </label>
                        <input
                          type="text"
                          name="priceNote"
                          value={form.priceNote}
                          onChange={handleInputChange}
                          placeholder="যেমন: কাজ দেখে ও যন্ত্রাংশ যাচাই করে আলোচনা সাপেক্ষে চূড়ান্ত মূল্য নির্ধারণ করা হবে"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-xl focus:outline-none font-bangla"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                          কোথায় কাজ করেন / Work Mode
                        </label>
                        <select
                          name="workMode"
                          value={form.workMode}
                          onChange={handleInputChange}
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-xl focus:outline-none"
                        >
                          <option value="both">বাসায় এসে ও দোকানে কাজ করেন</option>
                          <option value="home">শুধু বাসায় গিয়ে কাজ করেন</option>
                          <option value="shop">দোকান বা ওয়ার্কশপে কাজ করেন</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                          কাজের সময় / Working Days & Hours
                        </label>
                        <input
                          type="text"
                          name="workingHours"
                          value={form.workingHours}
                          onChange={handleInputChange}
                          placeholder="যেমন: প্রতিদিন · সকাল ৮টা – রাত ১০টা"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-xl focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                          কভারেজ পরিধি (কিমি) / Coverage Radius (km)
                        </label>
                        <input
                          type="number"
                          name="coverageRadiusKm"
                          value={form.coverageRadiusKm}
                          onChange={handleInputChange}
                          placeholder="যেমন: 15"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-xl focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                          রেসপন্স সময় / Typical Response Time
                        </label>
                        <input
                          type="text"
                          name="responseTimeText"
                          value={form.responseTimeText}
                          onChange={handleInputChange}
                          placeholder="যেমন: সাধারণত ৫ মিনিটে উত্তর দেন"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-xl focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                          ওয়ারেন্টি সময়কাল / Service Warranty
                        </label>
                        <input
                          type="text"
                          name="warrantyText"
                          value={form.warrantyText}
                          onChange={handleInputChange}
                          placeholder="যেমন: ৭ দিন বা ৩০ দিন সার্ভিস ওয়ারেন্টি"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-xl focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                          প্রশিক্ষণ / Training Certificate
                        </label>
                        <input
                          type="text"
                          name="trainingCert"
                          value={form.trainingCert}
                          onChange={handleInputChange}
                          placeholder="যেমন: পলিটেকনিক / বিটেক / প্রশিক্ষণ ও দক্ষতা সনদ"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-xl focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                          ওয়ারেন্টির শর্তাবলি / Clear Warranty Terms
                        </label>
                        <input
                          type="text"
                          name="warrantyTerms"
                          value={form.warrantyTerms}
                          onChange={handleInputChange}
                          placeholder="যেমন: কাজের একই সমস্যায় ৭ দিন বিনামূল্যে ফ্রি সার্ভিস দেওয়া হবে"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-xl focus:outline-none font-bangla"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                          গুগল ম্যাপ লোকেশন লিংক / Google Map Link (ঐচ্ছিক)
                        </label>
                        <input
                          type="url"
                          name="mapLink"
                          value={form.mapLink}
                          onChange={handleInputChange}
                          placeholder="https://maps.google.com/?q=..."
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-xl focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2 space-y-2">
                        <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                          পেমেন্ট মাধ্যমসমূহ / Accepted Payment Methods
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {['বিকাশ', 'নগদ', 'রকেট', 'ক্যাশ'].map((method) => {
                            const current = form.paymentMethodsText.split(',').map((s) => s.trim()).filter(Boolean);
                            const checked = current.includes(method);
                            return (
                              <label
                                key={method}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer font-bangla transition-colors ${
                                  checked
                                    ? 'bg-teal-700 border-teal-700 text-white'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const next = checked
                                      ? current.filter((m) => m !== method)
                                      : [...current, method];
                                    setForm((prev) => ({ ...prev, paymentMethodsText: next.join(', ') }));
                                  }}
                                  className="sr-only"
                                />
                                <span>{checked ? '✓ ' : ''}{method}</span>
                              </label>
                            );
                          })}
                        </div>
                        <input
                          type="text"
                          name="paymentMethodsText"
                          value={form.paymentMethodsText}
                          onChange={handleInputChange}
                          placeholder="বিকাশ, নগদ, রকেট, ক্যাশ"
                          className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-xl focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                          পরিচিত ব্র্যান্ড অভিজ্ঞতা / Supported Brands (কমা দিয়ে)
                        </label>
                        <input
                          type="text"
                          name="supportedBrandsText"
                          value={form.supportedBrandsText}
                          onChange={handleInputChange}
                          placeholder="Gree, LG, General, Walton, Samsung, Midea, Singer..."
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-xl focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                          সার্ভিস ও দামের তালিকা / Price List (প্রতি লাইনে: কাজের নাম : দাম)
                        </label>
                        <textarea
                          rows={3}
                          name="priceListText"
                          value={form.priceListText}
                          onChange={handleInputChange}
                          placeholder={"এসি সার্ভিসিং : 800\nএসি লাগানো : 2000\nফ্রিজের গ্যাস রিফিল : 2500"}
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-xl focus:outline-none font-bangla"
                        />
                      </div>

                      {/* 5-Slot Compressed Work Gallery Upload (কাজের ছবি ১-৫) */}
                      <div className="sm:col-span-2 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <label className="block text-xs font-black text-slate-900 dark:text-white font-bangla">
                              কাজের ছবি ১–৫ (Work Gallery Upload)
                            </label>
                            <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 font-bangla">
                              উচ্চ রেজোলিউশনের ছবি আপলোড করলেও সিস্টেম স্বয়ংক্রিয়ভাবে কম-রেজোলিউশনে কম্প্রেস করে নেবে।
                            </p>
                          </div>
                          {compressingPhotoMsg && (
                            <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300 flex items-center gap-1 font-bangla">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              {compressingPhotoMsg}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                          {[0, 1, 2, 3, 4].map((slotIdx) => {
                            const photosArr = form.workPhotosText.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
                            const imgUrl = photosArr[slotIdx] || '';
                            return (
                              <div
                                key={slotIdx}
                                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 flex flex-col justify-between gap-2"
                              >
                                <div className="text-[10px] font-black text-slate-800 dark:text-slate-200 font-bangla text-center">
                                  কাজের ছবি {slotIdx + 1}
                                </div>
                                {imgUrl ? (
                                  <div className="relative aspect-4/3 rounded-lg overflow-hidden bg-slate-100">
                                    <img
                                      src={imgUrl}
                                      alt={`কাজের ছবি ${slotIdx + 1}`}
                                      className="w-full h-full object-cover"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveWorkPhoto(slotIdx)}
                                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center cursor-pointer shadow"
                                      aria-label="ছবি মুছুন"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                ) : (
                                  <div className="aspect-4/3 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center text-[10px] font-bold text-slate-700 dark:text-slate-300 font-bangla">
                                    খালি স্লট
                                  </div>
                                )}
                                <label className="w-full py-1.5 px-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-[10px] font-bold text-center cursor-pointer font-bangla">
                                  {imgUrl ? 'পরিবর্তন' : '+ আপলোড'}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      e.target.value = '';
                                      if (f) handleWorkPhotoUpload(slotIdx, f);
                                    }}
                                    className="hidden"
                                  />
                                </label>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={form.availableToday}
                            onChange={(e) => setForm(prev => ({ ...prev, availableToday: e.target.checked }))}
                            className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                          />
                          <span>আজই কাজ করতে প্রস্তুত (Available Today Badge)</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bio text block */}
                <div className="p-6 bg-white dark:bg-gray-850 rounded-3xl border border-gray-100 dark:border-gray-800 space-y-4 shadow-sm">
                  <h2 className="text-xs font-black uppercase text-blue-600 dark:text-blue-400 tracking-widest border-b border-gray-50 dark:border-gray-800 pb-2.5 flex items-center gap-1.5">
                    ✨ ৩. পরিচিতি ও বায়ো ডেসক্রিপশন / Bio Summary (With Gemini AI Assistance)
                  </h2>

                  <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50 to-teal-50 dark:from-blue-950/15 dark:to-teal-950/10 border border-blue-200/60 dark:border-blue-900/40 space-y-3">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-600 animate-pulse" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-900 dark:text-gray-200">
                        আই-সহকারী জেনারেটর (Gemini AI Dynamic Generator)
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-700 dark:text-slate-300 leading-normal font-semibold">
                      আপনার নামের ও প্রধান দক্ষতার সাথে সামঞ্জস্য রেখে সুন্দর ও আকর্ষণীয় পরিচিতিমূলক বায়ো লিখে দেবে গুগল জেমিনি এআই মডেল। কাস্টম তথ্য থাকলে নিচে যুক্ত করুন।
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={aiNotes}
                        onChange={(e) => setAiNotes(e.target.value)}
                        placeholder="যেমন: কুষ্টিয়া পলিটেকনিক এর ডিপ্লোমা এসি মেরামত ৫ বছরের অভিজ্ঞতা..."
                        className="flex-grow px-3 py-2 border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs font-semibold text-slate-950 dark:text-white rounded-xl focus:outline-none placeholder:text-slate-600 dark:placeholder:text-slate-400"
                      />
                      <button
                        type="button"
                        disabled={generatingBio}
                        onClick={handleAiSuggestBio}
                        className="px-4 py-2 bg-slate-900 dark:bg-gray-800 hover:bg-slate-800 text-white font-extrabold uppercase tracking-wider text-[10px] rounded-xl flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        {generatingBio ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-yellow-400" />}
                        <span>{generatingBio ? 'বায়ো লিখছে...' : 'জেমিনি দিয়ে বায়ো বানান'}</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-2">
                      প্রোফাইল বিবরণী / Detailed Bio *
                    </label>
                    <textarea
                      name="bio"
                      rows={5}
                      required
                      value={form.bio}
                      onChange={handleInputChange}
                      placeholder="যেমন: আমি কুষ্টিয়া অঞ্চলের একজন সুদক্ষ ওয়ারিং ইলেকট্রিশিয়ান। বিগত ৫ বছর ধরে রাজকীয় বাড়িতে থ্রি-ফেজ ব্যালান্স ওয়্যারিং কাজ করে আসছি..."
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-2xl resize-none leading-relaxed focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Upload User Photo, NID photo, extra service locations with live Camera system integration */}
            {formStep === 3 && (
              <div className="space-y-6 animate-fade-in">
                {/* 4. Profile Picture Upload with direct Camera capture modal-inline */}
                <div className="p-6 bg-white dark:bg-gray-850 rounded-3xl border border-gray-100 dark:border-gray-800 space-y-4 shadow-sm">
                  <h2 className="text-xs font-black uppercase text-blue-600 dark:text-blue-400 tracking-widest border-b border-gray-50 dark:border-gray-800 pb-2.5 flex items-center gap-1.5">
                    📸 ৪. প্রোফাইল ছবি / Profile Picture Setup
                  </h2>

                  <div className="flex flex-col sm:flex-row gap-4 items-center">
                    <div className="relative shrink-0 select-none">
                      <img 
                        src={form.profilePhoto || fallbackWorkerPhoto} 
                        alt="Preview" 
                        className="w-20 h-20 rounded-2xl object-cover border-2 border-dashed border-blue-500/25 shadow"
                      />
                    </div>

                    <div className="flex-1 space-y-2 w-full">
                      {cameraActive && cameraField === 'profilePhoto' ? (
                        <div className="p-3 bg-slate-900 border border-slate-700 rounded-2xl space-y-3 relative overflow-hidden">
                          <span className="block text-[10px] font-black uppercase text-teal-400 tracking-wider font-mono">🎥 লাইভ ক্যামেরা ফিড সচল...</span>
                          {cameraError ? (
                            <p className="text-[10px] text-red-400 font-bold leading-normal">{cameraError}</p>
                          ) : (
                            <video ref={videoRef} className="w-full h-40 object-cover rounded-xl bg-black border border-slate-700" playsInline muted />
                          )}
                          <div className="flex gap-2">
                            {!cameraError && (
                              <button
                                type="button"
                                onClick={capturePhoto}
                                className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black rounded-lg cursor-pointer"
                              >
                                📸 ছবি ধারণ করুন (Capture)
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={stopCamera}
                              className="px-3 py-1.5 bg-slate-800 text-slate-200 text-[10px] font-bold rounded-lg cursor-pointer"
                            >
                              বন্ধ করুন (Close)
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <label className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100 text-white font-black text-[10px] uppercase tracking-wider rounded-xl cursor-pointer transition-all active:scale-95 shadow inline-flex items-center gap-1.5">
                            <span>📤 গ্যালারি ফাইল</span>
                            <input 
                              type="file" 
                              accept="image/*" 
                              onChange={(e) => handleFileChange(e, 'profilePhoto')} 
                              className="hidden" 
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() => startCamera('profilePhoto')}
                            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 text-white font-black text-[10px] uppercase tracking-wider rounded-xl cursor-pointer transition-all active:scale-95 shadow inline-flex items-center gap-1.5"
                          >
                            <Camera className="w-3.5 h-3.5 text-blue-200" />
                            <span>📸 ক্যামেরা তুলে ছবি দিন</span>
                          </button>
                          
                          {form.profilePhoto && (
                            <button
                              type="button"
                              onClick={() => setForm(prev => ({ ...prev, profilePhoto: '' }))}
                              className="px-3 py-2 border border-red-500 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 text-[10px] uppercase font-black rounded-xl cursor-pointer"
                            >
                              মুছুন
                            </button>
                          )}
                        </div>
                      )}
                      
                      <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 leading-none">গ্যালারি বা ক্যামেরা থেকে ছবি দিন — বড় ছবি স্বয়ংক্রিয়ভাবে কম-রেজোলিউশনে সেভ হবে।</p>
                      
                      <input
                        type="url"
                        name="profilePhoto"
                        value={form.profilePhoto}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-slate-100 rounded-xl focus:outline-none"
                        placeholder="অথবা অনলাইন ইউআরএল লিঙ্ক দিন (Photo URL Link)"
                      />
                    </div>
                  </div>
                </div>

                {/* 5. NID Setup and locations verification card */}
                <div className="p-6 bg-gradient-to-r from-emerald-500/5 to-teal-500/5 rounded-3xl border border-emerald-500/20 space-y-5">
                  <h2 className="text-xs font-black uppercase text-emerald-700 dark:text-emerald-400 tracking-widest border-b border-emerald-500/15 pb-2.5 flex items-center gap-1.5">
                    🛡️ ৫. জাতীয় পরিচয়পত্র ও একাধিক সার্ভিস এরিয়া / Verification & Multi-Area List
                  </h2>

                  {/* Multi-area builder + input */}
                  <div className="space-y-2">
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                      একাধিক সার্ভিস এরিয়া যোগ করুন (যে এলাকায় কাজ করেন) *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newAreaChip}
                        onChange={(e) => setNewAreaChip(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && newAreaChip.trim()) {
                            e.preventDefault();
                            const existing = form.serviceAreasInput.split(',').map((s) => s.trim()).filter(Boolean);
                            if (!existing.includes(newAreaChip.trim())) {
                              setForm((prev) => ({
                                ...prev,
                                serviceAreasInput: [...existing, newAreaChip.trim()].join(', '),
                              }));
                            }
                            setNewAreaChip('');
                          }
                        }}
                        placeholder="নতুন এলাকা লিখুন (যেমন: ভেড়ামারা, মিরপুর)..."
                        className="flex-1 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-950 dark:text-white rounded-xl focus:outline-none font-bangla"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newAreaChip.trim()) return;
                          const existing = form.serviceAreasInput.split(',').map((s) => s.trim()).filter(Boolean);
                          if (!existing.includes(newAreaChip.trim())) {
                            setForm((prev) => ({
                              ...prev,
                              serviceAreasInput: [...existing, newAreaChip.trim()].join(', '),
                            }));
                          }
                          setNewAreaChip('');
                        }}
                        className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer font-bangla shrink-0"
                      >
                        + এলাকা যোগ
                      </button>
                    </div>
                    {form.serviceAreasInput.trim() && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {form.serviceAreasInput
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .map((area) => (
                            <span
                              key={area}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100 font-bangla"
                            >
                              <span>{area}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = form.serviceAreasInput
                                    .split(',')
                                    .map((s) => s.trim())
                                    .filter((s) => s && s !== area);
                                  setForm((prev) => ({ ...prev, serviceAreasInput: next.join(', ') }));
                                }}
                                className="text-rose-600 hover:text-rose-800 font-black cursor-pointer"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                      </div>
                    )}
                    <input
                      type="text"
                      name="serviceAreasInput"
                      value={form.serviceAreasInput}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-950 dark:text-gray-50 rounded-xl focus:outline-none"
                      placeholder="অথবা কমা দিয়ে লিখুন: কুষ্টিয়া সদর, ভেড়ামারা পৌরসভা, মেহেরপুর"
                    />
                  </div>

                  {/* NID number field */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                      জাতীয় পরিচয়পত্র এনআইডি নাম্বার / National NID Card ID
                    </label>
                    <input
                      type="text"
                      name="nidNumber"
                      value={form.nidNumber}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-950 dark:text-slate-100 rounded-xl focus:outline-none"
                      placeholder="NID Card number (যেমন: 1996501717900)"
                    />
                  </div>

                  {/* Front/Back photo uploads with inline physical cameras */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    
                    {/* Front Photo Card */}
                    <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-neutral-800 space-y-3">
                      <span className="block text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-400 tracking-wide">জাতীয় পরিচয়পত্র (সামনের অংশ / NID Photo Front)</span>
                      
                      {cameraActive && cameraField === 'nidPhotoFront' ? (
                        <div className="p-2.5 bg-slate-900 border rounded-xl space-y-2 relative overflow-hidden leading-none border-teal-500/20">
                          <span className="block text-[8px] font-black uppercase tracking-wider text-teal-400 font-mono leading-none">🎥 সিকিউর লাইভ ক্যামেরা...</span>
                          {cameraError ? (
                            <p className="text-[10px] text-red-400 font-bold leading-normal">{cameraError}</p>
                          ) : (
                            <video ref={videoRef} className="w-full h-28 object-cover rounded-lg bg-black border border-slate-700" playsInline muted />
                          )}
                          <div className="flex gap-1.5">
                            {!cameraError && (
                              <button
                                type="button"
                                onClick={capturePhoto}
                                className="flex-grow py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[9px] font-black rounded-md cursor-pointer"
                              >
                                📸 স্ন্যাপ ধারণ করুন
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={stopCamera}
                              className="px-2.5 py-1.5 bg-slate-800 text-slate-200 text-[9px] font-bold rounded-md cursor-pointer"
                            >
                              বন্ধ
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {form.nidPhotoFront ? (
                            <div className="relative rounded-lg overflow-hidden border border-neutral-200 shadow-sm leading-none">
                              <img 
                                src={form.nidPhotoFront} 
                                alt="NID Front" 
                                className="w-full h-24 object-cover" 
                              />
                              <button
                                type="button"
                                onClick={() => setForm(prev => ({ ...prev, nidPhotoFront: '' }))}
                                className="absolute top-1 right-1 px-1.5 py-1 bg-red-600 text-white text-[10px] font-black rounded-full hover:scale-105"
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <div className="h-24 bg-slate-50 dark:bg-neutral-900 rounded-xl border border-dashed border-slate-300 dark:border-neutral-800 flex items-center justify-center text-[10px] text-slate-700 dark:text-slate-300 font-bold">
                              ফাইল সংযুক্ত নেই
                            </div>
                          )}

                          <div className="flex flex-col gap-1.5">
                            <label className="inline-block px-4 py-1.5 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 font-bold text-[10px] rounded-lg cursor-pointer text-center w-full">
                              <span>📤 ফটো আপলোড করুন</span>
                              <input 
                                type="file" 
                                accept="image/*" 
                                onChange={(e) => handleFileChange(e, 'nidPhotoFront')} 
                                className="hidden" 
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => startCamera('nidPhotoFront')}
                              className="px-4 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:opacity-95 text-[10px] font-black uppercase rounded-lg cursor-pointer transition-transform active:scale-95 text-center flex items-center justify-center gap-1.5"
                            >
                              <Camera className="w-3.5 h-3.5 text-blue-200" />
                              <span>📸 ক্যামেরা দিয়ে তুলুন</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Back Photo Card */}
                    <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-neutral-800 space-y-3">
                      <span className="block text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-400 tracking-wide">জাতীয় পরিচয়পত্র (পেছনের অংশ / NID Photo Back)</span>
                      
                      {cameraActive && cameraField === 'nidPhotoBack' ? (
                        <div className="p-2.5 bg-slate-900 border rounded-xl space-y-2 relative overflow-hidden leading-none border-teal-500/20">
                          <span className="block text-[8px] font-black uppercase tracking-wider text-teal-400 font-mono leading-none">🎥 সিকিউর লাইভ ক্যামেরা...</span>
                          {cameraError ? (
                            <p className="text-[10px] text-red-400 font-bold leading-normal">{cameraError}</p>
                          ) : (
                            <video ref={videoRef} className="w-full h-28 object-cover rounded-lg bg-black border border-slate-700" playsInline muted />
                          )}
                          <div className="flex gap-1.5">
                            {!cameraError && (
                              <button
                                type="button"
                                onClick={capturePhoto}
                                className="flex-grow py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[9px] font-black rounded-md cursor-pointer"
                              >
                                📸 স্ন্যাপ ধারণ করুন
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={stopCamera}
                              className="px-2.5 py-1.5 bg-slate-800 text-slate-200 text-[9px] font-bold rounded-md cursor-pointer"
                            >
                              বন্ধ
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {form.nidPhotoBack ? (
                            <div className="relative rounded-lg overflow-hidden border border-neutral-200 shadow-sm leading-none">
                              <img 
                                src={form.nidPhotoBack} 
                                alt="NID Back" 
                                className="w-full h-24 object-cover" 
                              />
                              <button
                                type="button"
                                onClick={() => setForm(prev => ({ ...prev, nidPhotoBack: '' }))}
                                className="absolute top-1 right-1 px-1.5 py-1 bg-red-600 text-white text-[10px] font-black rounded-full hover:scale-105"
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <div className="h-24 bg-slate-50 dark:bg-neutral-900 rounded-xl border border-dashed border-slate-300 dark:border-neutral-800 flex items-center justify-center text-[10px] text-slate-700 dark:text-slate-300 font-bold">
                              ফাইল সংযুক্ত নেই
                            </div>
                          )}

                          <div className="flex flex-col gap-1.5">
                            <label className="inline-block px-4 py-1.5 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 font-bold text-[10px] rounded-lg cursor-pointer text-center w-full">
                              <span>📤 ফটো আপলোড করুন</span>
                              <input 
                                type="file" 
                                accept="image/*" 
                                onChange={(e) => handleFileChange(e, 'nidPhotoBack')} 
                                className="hidden" 
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => startCamera('nidPhotoBack')}
                              className="px-4 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:opacity-95 text-[10px] font-black uppercase rounded-lg cursor-pointer transition-transform active:scale-95 text-center flex items-center justify-center gap-1.5"
                            >
                              <Camera className="w-3.5 h-3.5 text-blue-200" />
                              <span>📸 ক্যামেরা দিয়ে তুলুন</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* 6. Live Public Card Status checkbox */}
                <div className="p-4 bg-slate-50 dark:bg-gray-900 rounded-2xl border border-slate-200 dark:border-gray-800 space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      name="isPublic"
                      id="isPublic"
                      checked={form.isPublic}
                      onChange={(e) => setForm(prev => ({ ...prev, isPublic: e.target.checked }))}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 border-slate-300 bg-slate-50"
                    />
                    <label htmlFor="isPublic" className="text-[11px] font-extrabold text-slate-800 dark:text-gray-200 cursor-pointer select-none">
                      আমার বায়ো কার্ডটি ডিরেক্টরিতে লাইভ সবার জন্য দৃশ্যমান রাখুন (Live Public Card Status)
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* STATIC & DYNAMIC STEP NAVIGATION FOOTER CONTROL BUTTONS */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-3 font-bangla border-t border-slate-200 dark:border-gray-800">
              {formStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setFormStep(prev => prev - 1)}
                  className="w-full sm:w-auto px-6 py-3 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-slate-800 text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer text-slate-800 dark:text-gray-200 transition-transform active:scale-95 text-center shrink-0"
                >
                  ◀ পেছনে যান (Back)
                </button>
              ) : (
                <div className="hidden sm:block" />
              )}

              {formStep < 3 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (formStep === 1) {
                      if (!form.fullName || !form.phone) {
                        setError(isBN ? 'অনুগ্ৰহ করে আপনার নাম এবং মোবাইল নম্বর প্রবন্ধ করুন।' : 'Please fill out your Name and Mobile Number.');
                        return;
                      }
                    }
                    setError('');
                    setFormStep(prev => prev + 1);
                  }}
                  className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:opacity-95 text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-1.5 shadow-md"
                >
                  <span>পরবর্তী ধাপে যান (Next Step)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto px-8 py-3.5 text-xs font-black uppercase tracking-widest text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-all shadow-lg active:scale-95 cursor-pointer flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{saving ? 'প্রোফাইল সেভ করা হচ্ছে...' : 'প্রোফাইল সেভ করুন (Save Changes)'}</span>
                </button>
              )}
            </div>
          </form>
        </div>
      )}

        {/* ────────────────────────────────────────────────────────────────────────────
            TAB 2: POST A NEW JOB OFFER SUB-FORM
            ──────────────────────────────────────────────────────────────────────────── */}
        {activeTab === 'post-job' && (
          <form onSubmit={handleJobSubmit} className="p-6 sm:p-8 bg-white dark:bg-gray-850 rounded-3xl border border-gray-100 dark:border-gray-800 space-y-5 shadow-sm">
            <h2 className="text-xs font-black uppercase text-emerald-600 dark:text-emerald-400 tracking-widest border-b border-gray-50 dark:border-gray-800 pb-2.5 flex items-center gap-2">
              <Megaphone className="w-4 h-4" />
              <span>নতুন জবের চাহিদা / কাজের বিজ্ঞাপন লাইভ বোর্ডে পোস্ট করুন</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                  জব অথবা কাজের সংক্ষিপ্ত শিরোনাম / Job Title *
                </label>
                <input
                  type="text"
                  required
                  value={jobForm.title}
                  onChange={(e) => setJobForm(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="যেমন: কুষ্টিয়া সদর অঞ্চলে দোতলা বাড়ির রাজমিস্ত্রির কাজের কন্ট্রাক্ট"
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                  প্রয়োজনীয় পেশা বা ক্যাটাগরি / Job Category *
                </label>
                <select
                  value={jobForm.category}
                  onChange={(e) => setJobForm(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none font-bangla"
                >
                  {groupedCategories.map(({ group, items }) => (
                    <optgroup key={group.key} label={isBN ? group.titleBN : group.titleEN}>
                      {items.map((cat) => (
                        <option key={cat.key} value={cat.key}>
                          {isBN ? cat.labelBN : cat.labelEN}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                  প্রস্তাবিত বাজেট বা বেতন বিবরণী / Salary Offered *
                </label>
                <input
                  type="text"
                  required
                  value={jobForm.budget}
                  onChange={(e) => setJobForm(prev => ({ ...prev, budget: e.target.value }))}
                  placeholder="যেমন: ২৫,০০০ টাকা বা দৈনিক ৮০০ টাকা"
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                  বিভাগ (Division) *
                </label>
                <select
                  value={jobForm.division}
                  onChange={(e) => setJobForm(prev => ({ ...prev, division: e.target.value, district: '' }))}
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                >
                  {DIVISIONS_LIST.map((div) => (
                    <option key={div.key} value={div.en}>{div.bn} / {div.en}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                  জেলা (District) *
                </label>
                <select
                  value={jobForm.district}
                  onChange={(e) => setJobForm(prev => ({ ...prev, district: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                >
                  <option value="">জেলা নির্বাচন করুন</option>
                  {jobDistrictsAvailable.map((dist, idx) => (
                    <option key={idx} value={dist.en}>{dist.bn} / {dist.en}</option>
                  ))}
                </select>
              </div>

              {/* Thana/Upazila inside jobForm */}
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                  থানা / উপজেলা (Upazila/Thana) *
                </label>
                <input
                  type="text"
                  required
                  value={jobForm.thana}
                  onChange={(e) => setJobForm(prev => ({ ...prev, thana: e.target.value }))}
                  placeholder="যেমন: মিরপুর, তেরখাদা, ডুমুরিয়া"
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                />
              </div>

              {/* Union inside jobForm */}
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                  ইউনিয়ন / ওয়ার্ড (Union/Ward) *
                </label>
                <input
                  type="text"
                  required
                  value={jobForm.union}
                  onChange={(e) => setJobForm(prev => ({ ...prev, union: e.target.value }))}
                  placeholder="যেমন: আমলা ইউনিয়ন, ১নং ওয়ার্ড"
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                  সার্ভিস এরিয়া অথবা নির্দিষ্ট গ্রাম / Service Area
                </label>
                <input
                  type="text"
                  value={jobForm.serviceArea}
                  onChange={(e) => setJobForm(prev => ({ ...prev, serviceArea: e.target.value }))}
                  placeholder="যেমন: মিরপুর বাজার মোড়"
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                  পোস্টকারী ব্যক্তি বা প্রতিষ্ঠানের নাম / Posted By *
                </label>
                <input
                  type="text"
                  required
                  value={jobForm.postedByName}
                  onChange={(e) => setJobForm(prev => ({ ...prev, postedByName: e.target.value }))}
                  placeholder="যেমন: নূর কনস্ট্রাকশন গুপ"
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                  কন্ট্যাক্ট ফোন নম্বর / Contact Phone Number *
                </label>
                <input
                  type="text"
                  required
                  value={jobForm.contactPhone}
                  onChange={(e) => setJobForm(prev => ({ ...prev, contactPhone: e.target.value }))}
                  placeholder="যেমন: ০১৭১৭৯৬৮০৯৮"
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-xl focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider mb-1.5">
                  কাজের বিস্তারিত বিবরণ / Job Requirements Description *
                </label>
                <textarea
                  required
                  rows={4}
                  value={jobForm.description}
                  onChange={(e) => setJobForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="এখানে আপনার কাজের বিস্তারিত বর্ণনা দিন। যেমন: কি কি কাজ করতে হবে, সময়সূচী, এবং কোনো বিশেষ অভিজ্ঞতার প্রয়োজন আছে কিনা।"
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-900 border border-slate-200 dark:border-gray-800 text-xs font-semibold text-slate-900 dark:text-gray-50 rounded-2xl focus:outline-none resize-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={postingJob}
              className="w-full py-4 text-xs font-black uppercase tracking-widest text-white bg-emerald-600 hover:bg-emerald-500 rounded-2xl transition-all shadow-lg active:scale-95 cursor-pointer flex items-center justify-center gap-2"
            >
              {postingJob ? <Loader2 className="w-4 h-4 animate-spin" /> : <Megaphone className="w-4 h-4" />}
              <span>{postingJob ? 'পোস্ট সাবমিট করা হচ্ছে...' : 'নতুন কাজের চাহিদা পোস্ট করুন (Submit Job Offer)'}</span>
            </button>
          </form>
        )}

        {/* ────────────────────────────────────────────────────────────────────────────
            TAB 2.2: TWO-WAY IN-APP CHAT INBOX & ORDERS ESCROW TRACKING
            ──────────────────────────────────────────────────────────────────────────── */}
        {activeTab === 'inbox' && <ChatInboxPanel />}
        {activeTab === 'orders' && <OrdersEscrowPanel />}

        {/* ────────────────────────────────────────────────────────────────────────────
            TAB 2.5: MERCHANT & BUSINESS DASHBOARD HUB (CREATIVE EDITION)
            ──────────────────────────────────────────────────────────────────────────── */}
        {activeTab === 'merchant-hub' && (
          <div className="space-y-6 animate-fade-in" id="merchant-dashboard-view">
            
            {/* Top Overview banner */}
            <div className="p-6 rounded-3xl bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-indigo-500/10 border border-amber-500/15 dark:border-amber-500/25">
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div>
                  <span className="px-2.5 py-1 bg-amber-500/10 dark:bg-amber-500/25 text-amber-700 dark:text-amber-400 text-[10px] font-black uppercase tracking-widest rounded-lg mb-2 inline-block">
                    💼 {isBN ? 'বিজনেস ড্যাশবোর্ড' : 'Merchant Business Suite'}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight font-bangla">
                    {isBN ? 'মার্চেন্ট প্রোফাইল ও ব্যবসায়িক হাব' : 'Micro-Merchant Business Intelligence Suite'}
                  </h2>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed font-medium">
                    {isBN 
                      ? 'ভেড়ামারা ও কুষ্টিয়া অঞ্চলের দক্ষ কর্মী, ঠিকাদার ও মার্চেন্টদের ব্যবসায়িক কৌশলের বাস্তব গাইড। এখানে ব্যবসার প্রস-কনস, রোমাঞ্চকর ট্রিক্স এবং রিয়েল-লাইফ ব্যবহারের গাইড দেওয়া রয়েছে।' 
                      : 'Real-world business strategies, pros vs cons, and interactive tools designed to scale local trade businesses in Kushtia & Bheramara district.'}
                  </p>
                </div>
                {form.fullName && (
                  <button
                    type="button"
                    onClick={() => {
                      const iframe = document.createElement('iframe');
                      iframe.style.position = 'fixed';
                      iframe.style.right = '0';
                      iframe.style.bottom = '0';
                      iframe.style.width = '0';
                      iframe.style.height = '0';
                      iframe.style.border = '0';
                      document.body.appendChild(iframe);
                      const doc = iframe.contentDocument || iframe.contentWindow?.document;
                      if (doc) {
                        const qrUrl = `${window.location.origin}/#/workers/${profileSlug}`;
                        doc.open();
                        doc.write(`
                          <html>
                          <head>
                            <title>Business ID Card</title>
                            <style>
                              body { font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background-color: #f1f5f9; }
                              .card { width: 380px; padding: 24px; border-radius: 20px; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); color: white; border: 2px solid #f59e0b; }
                              .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 12px; margin-bottom: 16px; }
                              .name { font-size: 20px; font-weight: 800; color: #f59e0b; margin: 0; }
                              .badge { font-size: 10px; background-color: #f59e0b; color: black; padding: 3px 8px; border-radius: 999px; font-weight: bold; }
                              .detail { font-size: 11px; margin-bottom: 6px; color: #e2e8f0; }
                              .footer { font-size: 9px; margin-top: 16px; color: #94a3b8; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 8px; display: flex; justify-content: space-between; }
                              .qr { width: 60px; height: 60px; border-radius: 8px; }
                            </style>
                          </head>
                          <body>
                            <div class="card">
                              <div class="header">
                                <div>
                                  <div class="name">${form.fullName}</div>
                                  <div style="font-size:11px; color:#34d399; font-weight:bold; text-transform:uppercase;">${form.primaryCategory}</div>
                                </div>
                                <span class="badge">VERIFIED</span>
                              </div>
                              <div style="display:flex; justify-content:space-between; align-items:center;">
                                <div style="flex:1;">
                                  <div class="detail"><strong>📍 এলাকা:</strong> ${form.serviceArea || form.district || 'বাংলাদেশ'}</div>
                                  <div class="detail"><strong>🏠 ঠিকানা:</strong> ${form.fullAddress || form.district}</div>
                                  <div class="detail"><strong>📞 হটলাইন:</strong> ${form.phone || '০১৭১৭৯৬৮০৯৮'}</div>
                                </div>
                                <div style="text-align:center; margin-left:12px;">
                                  <div style="background-color:white; padding:4px; border-radius:8px; display:inline-block;">
                                    <img class="qr" src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(qrUrl)}" />
                                  </div>
                                </div>
                              </div>
                              <div class="footer">
                                <span>MANPOWER HUB BANGLADESH</span>
                                <strong>ID: #MPH-${form.phone ? form.phone.slice(-4) : '2026'}</strong>
                              </div>
                            </div>
                          </body>
                          </html>
                        `);
                        doc.close();
                        setTimeout(() => {
                          iframe.contentWindow?.focus();
                          iframe.contentWindow?.print();
                          setTimeout(() => iframe.remove(), 1200);
                        }, 300);
                      }
                    }}
                    className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all hover:scale-[1.02] active:scale-95 cursor-pointer shadow-lg flex items-center gap-2"
                  >
                    <Printer className="w-4 h-4" />
                    <span>{isBN ? 'স্মার্ট বিজনেস কার্ড প্রিন্ট করুন' : 'Print Business ID Card'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Bento Grid layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

              {/* Box 1: Digital Interactive ID Card Preview (4 cols) */}
              <div className="lg:col-span-5 bg-white dark:bg-gray-850 border border-gray-100 dark:border-gray-800 p-6 rounded-3xl shadow-sm flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-black uppercase text-amber-700 dark:text-amber-400 tracking-widest mb-4 flex items-center gap-1.5">
                    <span>📇</span>
                    <span>{isBN ? 'লাইভ ডিজিটাল মার্চেন্ট কার্ড প্রিভিউ' : 'Live Digital Merchant ID Preview'}</span>
                  </h3>

                  {/* HTML Digital Card Design */}
                  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 p-5 text-white border-2 border-amber-500/40 shadow-xl transition-all duration-300 hover:border-amber-500 group">
                    {/* Glossy overlay effect */}
                    <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/10 pointer-events-none" />
                    
                    {/* Top banner */}
                    <div className="flex justify-between items-start pb-4 border-b border-white/10">
                      <div>
                        <div className="text-sm font-black text-amber-400 uppercase tracking-wider">{form.fullName || (isBN ? 'আপনার নাম' : 'Your Name')}</div>
                        <div className="text-[10px] text-emerald-400 uppercase font-black tracking-widest">{form.primaryCategory || 'Electrician'}</div>
                      </div>
                      <div className="px-2 py-0.5 bg-amber-500 text-black text-[8px] font-black uppercase rounded-full shrink-0 tracking-widest">
                        VERIFIED
                      </div>
                    </div>

                    <div className="space-y-2 mt-4 text-[11px] text-slate-200 font-medium">
                      <div className="flex items-center gap-1.5">
                        <span className="text-amber-400">📍</span>
                        <span><strong>{isBN ? 'অঞ্চল:' : 'Service Area:'}</strong> {form.serviceArea || form.district || 'বাংলাদেশ'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-amber-400">🏠</span>
                        <span><strong>{isBN ? 'ঠিকানা:' : 'Full Address:'}</strong> {form.fullAddress || form.district || 'বাংলাদেশ'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-amber-400">📞</span>
                        <span><strong>{isBN ? 'যোগাযোগ নম্বর:' : 'Contact:'}</strong> {form.phone || '০১৭১৭৯৬৮০৯৮'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-amber-400">📊</span>
                        <span><strong>{isBN ? 'রেটিং:' : 'Profile Rating:'}</strong> ⭐ 5.0 (Verified)</span>
                      </div>
                    </div>

                    {/* QR block bottom right */}
                    <div className="mt-5 pt-3 border-t border-white/10 flex justify-between items-center text-[9px] text-slate-300">
                      <div>
                        <div>MANPOWER HUB BANGLADESH</div>
                        <div className="font-mono text-slate-400">ID: #MPH-{form.phone ? form.phone.slice(-4) : '2026'}</div>
                      </div>
                      <div className="bg-white p-1 rounded-md shrink-0">
                        <img 
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${encodeURIComponent(window.location.origin + '/#/workers/' + profileSlug)}`}
                          className="w-8 h-8 object-contain" 
                          alt="QR Profile Link" 
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200/50 dark:border-amber-900/30 text-xs">
                  <p className="text-amber-800 dark:text-amber-400 leading-normal font-semibold">
                    💡 {isBN 
                      ? 'এই কার্ডটি যেকোনো গ্রাহক স্ক্যান করলে সরাসরি আপনার পাবলিক প্রোফাইলে নিয়ে যাবে ও কাস্টমার রেটিং বাড়াতে সাহায্য করবে।' 
                      : 'Printing this physical card will allow offline local customers in Kushtia Market to instantly call your premium number and browse reviews.'}
                  </p>
                </div>
              </div>

              {/* Box 2: Pros & Cons Trade Intelligence Selector (7 cols) */}
              <div className="lg:col-span-7 bg-white dark:bg-gray-850 border border-gray-100 dark:border-gray-800 p-6 rounded-3xl shadow-sm">
                
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-4 border-b border-gray-50 dark:border-gray-800 pb-3">
                  <h3 className="text-xs font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-widest flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4" />
                    <span>{isBN ? 'ট্রেড ভিত্তিক Pros & Cons এবং বাস্তব পরামর্শ' : 'Trade Intelligence & Practice Use Cases'}</span>
                  </h3>
                  
                  {/* Selectors */}
                  <div className="flex flex-wrap gap-1">
                    {(['tailoring', 'cooking_catering', 'pharmacy_medicine', 'construction'] as const).map((trade) => {
                      const labels = {
                        tailoring: isBN ? 'দর্জি' : 'Tailor',
                        cooking_catering: isBN ? 'ক্যাটারিং' : 'Catering',
                        pharmacy_medicine: isBN ? 'ফার্মেসী' : 'Pharmacy',
                        construction: isBN ? 'কনট্রাক্ট' : 'Contracting'
                      };
                      return (
                        <button
                          key={trade}
                          onClick={() => setActiveSelectedTrade(trade)}
                          className={`px-2.5 py-1 text-[10px] font-black rounded-lg transition-all active:scale-95 cursor-pointer border
                            ${activeSelectedTrade === trade
                              ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                              : 'bg-gray-50 dark:bg-slate-900 text-gray-500 dark:text-gray-400 border-gray-100 dark:border-gray-800'
                            }
                          `}
                        >
                          {labels[trade]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Trade detail panels */}
                <div className="space-y-4 font-bangla text-xs">
                  
                  {activeSelectedTrade === 'tailoring' && (
                    <>
                      <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/15 border border-emerald-100 dark:border-emerald-900/50 rounded-2xl">
                        <div className="text-emerald-700 dark:text-emerald-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>✅ Pros (সুবিধা সমূহ)</span>
                        </div>
                        <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-gray-300">
                          <li>ঈদুল ফিতর ও উৎসবগুলোতে মাত্র ১৫ দিনে ৫০,০০০+ টাকা আয়ের দারুণ সুযোগ থাকে।</li>
                          <li>কাপড় কেনার কমিশন এবং নিজস্ব কাপড় বিক্রয় করে ডাবল মুনাফা অর্জন করা যায়।</li>
                          <li>ভেড়ামারা বড় বাজারে নিজস্ব একটি টেইলার্স হলে ফিক্সড মহিলা কাস্টমার নেটওয়ার্ক তৈরি হয়।</li>
                        </ul>
                      </div>

                      <div className="p-4 bg-rose-50/50 dark:bg-rose-950/15 border border-rose-100 dark:border-rose-900/50 rounded-2xl">
                        <div className="text-rose-700 dark:text-rose-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>❌ Cons (ঝুঁকি ও অসুবিধা সমূহ)</span>
                        </div>
                        <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-gray-300">
                          <li>কাস্টমারের মাপ অনুযায়ী সামান্য ২ ইঞ্চি বেশি বা কম হলে জামা নষ্ট হওয়ার ঝুঁকি ও জরিমানা।</li>
                          <li>উৎসবের সময় ডেলিভারির অসম্ভব প্রেসার এবং পর্যাপ্ত দক্ষ কর্মী না পাওয়া।</li>
                        </ul>
                      </div>

                      <div className="p-4 bg-amber-50/50 dark:bg-amber-950/15 border border-amber-100 dark:border-amber-900/50 rounded-2xl">
                        <div className="text-amber-700 dark:text-amber-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>⚡ Business Hacks & Tricks (গোপন ব্যবসায়িক ট্রিক্স)</span>
                        </div>
                        <p className="text-slate-700 dark:text-gray-300 leading-relaxed">
                          গ্রাহকদের আকৃষ্ট করতে প্রথম ৩ মাসে <strong>"ফ্রি ফিটিং অ্যান্ড অল্টারেশন"</strong> অফার করুন। কাপড় ডেলিভারির ডেট কাস্টমারকে জানানোর ১ দিন আগেই রেডি রাখুন এবং মেসেজে ফোনে অটো ইনফর্ম করুন যাতে কাস্টমার স্যাটিসফ্যাকশন তুঙ্গে থাকে।
                        </p>
                      </div>

                      <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/15 border border-indigo-100 dark:border-indigo-900/50 rounded-2xl">
                        <div className="text-indigo-700 dark:text-indigo-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>📋 Real life Use Case (বাস্তব উদাহরণ)</span>
                        </div>
                        <p className="text-slate-700 dark:text-gray-300 leading-relaxed">
                          ভেড়ামারা কর্মকার রোডের <strong>মরিয়ম ফ্যাশনস</strong> প্রথমে এই ড্যাশবোর্ড থেকে লোকাল কাজের অফার নিয়ে ২ জন ট্রেইনি মেয়েকে ট্রেইন্ড করে আজ ৪ মেশিনের একটি সফল মিনি গার্মেন্টস হিসেবে যাত্রা করছে।
                        </p>
                      </div>
                    </>
                  )}

                  {activeSelectedTrade === 'cooking_catering' && (
                    <>
                      <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/15 border border-emerald-100 dark:border-emerald-900/50 rounded-2xl">
                        <div className="text-emerald-700 dark:text-emerald-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>✅ Pros (সুবিধা সমূহ)</span>
                        </div>
                        <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-gray-300">
                          <li>অফিস মিটিং, পারিবারিক বিয়ে বা আকীকা ও ঘরোয়া আড্ডায় খাবারের বিপুল ও বার্ষিক চাহিদা।</li>
                          <li>কম পুঁজি দিয়ে রান্নাঘর থেকেই ক্যাটারিং হোম সার্ভিস আরম্ভ করা সম্ভব।</li>
                          <li>খাবারের স্বাদ চমৎকার হলে কাস্টমার নিজে থেকেই রেফারাল এনে দেয়।</li>
                        </ul>
                      </div>

                      <div className="p-4 bg-rose-50/50 dark:bg-rose-950/15 border border-rose-100 dark:border-rose-900/50 rounded-2xl">
                        <div className="text-rose-700 dark:text-rose-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>❌ Cons (ঝুঁকি ও অসুবিধা সমূহ)</span>
                        </div>
                        <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-gray-300">
                          <li>খাদ্যের হাইজিন ও মান সামান্য খারাপ হলে পুরো এলাকার কাছে ব্রান্ড কালিমালিপ্ত হতে পারে।</li>
                          <li>বাজারের নিত্যনতুন কাঁচামালের দাম বাড়ার কারণে হুট করে কাস্টমার প্রাইস বাড়ানো যায় না।</li>
                        </ul>
                      </div>

                      <div className="p-4 bg-amber-50/50 dark:bg-amber-950/15 border border-amber-100 dark:border-amber-900/50 rounded-2xl">
                        <div className="text-amber-700 dark:text-amber-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>⚡ Business Hacks & Tricks (গোপন ব্যবসায়িক ট্রিক্স)</span>
                        </div>
                        <p className="text-slate-700 dark:text-gray-300 leading-relaxed font-semibold">
                          লোকাল স্কুল ও ব্যাংকের ব্যাংক কর্মকর্তাদের জন্য লাঞ্চবক্স সিস্টেমে <strong>"মান্থলি সাবস্ক্রিপশন"</strong> চালু করুন। প্যাকেজিং এ বাঁশের কন্টেইনার বা ইকো-বক্স দিয়ে কাস্টমারদের আকর্ষণ করুন, যা আপনার ব্রান্ড ইমেজকে কুষ্টিয়ায় প্রিমিয়াম রূপ দেবে।
                        </p>
                      </div>

                      <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/15 border border-indigo-100 dark:border-indigo-900/50 rounded-2xl">
                        <div className="text-indigo-700 dark:text-indigo-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>📋 Real life Use Case (বাস্তব উদাহরণ)</span>
                        </div>
                        <p className="text-slate-700 dark:text-gray-300 leading-relaxed">
                          কুষ্টিয়া শহরের এনআইডি ভেরিফাইড প্রফেশনাল রাঁধুনী <strong>সীমা আকতার</strong> আজ তার ক্যাটারিং সার্ভিসকে "সীমা ফুডস" নামে রেজিস্ট্রেশন করে প্রতিদিন ৬০ জন ব্যাংক কর্মকর্তার দুপুরের খাবারের জোগান দিচ্ছেন।
                        </p>
                      </div>
                    </>
                  )}

                  {activeSelectedTrade === 'pharmacy_medicine' && (
                    <>
                      <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/15 border border-emerald-100 dark:border-emerald-900/50 rounded-2xl">
                        <div className="text-emerald-700 dark:text-emerald-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>✅ Pros (সুবিধা সমূহ)</span>
                        </div>
                        <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-gray-300">
                          <li>ওষুধ একটি নিত্যপ্রয়োজনীয় জিনিস, বাজারে কখনো কোনো মন্দা বা ঘাটতি দেখা দেয় না।</li>
                          <li>ফার্মাসিউটিক্যালস কোম্পানির প্রমোশন এবং বাল্ক পারচেজ উপহার সামগ্রীর কারণে বোনাস প্রফিট।</li>
                          <li>আশেপাশের কাস্টমারদের সাথে দীর্ঘমেয়াদী প্রেসক্রিপশন ভিত্তিক সুসম্পর্ক।</li>
                        </ul>
                      </div>

                      <div className="p-4 bg-rose-50/50 dark:bg-rose-950/15 border border-rose-100 dark:border-rose-900/50 rounded-2xl">
                        <div className="text-rose-700 dark:text-rose-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>❌ Cons (ঝুঁকি ও অসুবিধা সমূহ)</span>
                        </div>
                        <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-gray-300">
                          <li>ওষুধ ডেট এক্সপায়ার বা মেয়াদ উত্তীর্ণের কঠোর নজদারি রাখা ও ক্যাপিটাল হোল্ড-আপ সমস্যা।</li>
                          <li>ড্রাগ লাইসেন্সিং নবায়ন প্রক্রিয়া এবং কড়া প্রেসক্রিপশন ব্যতিরেকে অ্যান্টিবায়োটিক দেওয়া নিষিদ্ধ করা।</li>
                        </ul>
                      </div>

                      <div className="p-4 bg-amber-50/50 dark:bg-amber-950/15 border border-amber-100 dark:border-amber-900/50 rounded-2xl">
                        <div className="text-amber-700 dark:text-amber-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>⚡ Business Hacks & Tricks (গোপন ব্যবসায়িক ট্রিক্স)</span>
                        </div>
                        <p className="text-slate-700 dark:text-gray-300 leading-relaxed">
                          বয়স্ক নিয়মিত রোগীদের জন্য <strong>"হোম মেডিসিন ডেলিভারি"</strong> ও রক্তের প্রেসার মাপা ফ্রী সেবা চালুর মাধ্যমে বিপুল সাড়া ফেলুন। ওষুধের ক্যাটাগরি অনুযায়ী একটি ছোট কিউআর সফটওয়্যার ব্যবহার করুন স্টক ও ইনভেন্টরি মেলানোর জন্য।
                        </p>
                      </div>

                      <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/15 border border-indigo-100 dark:border-indigo-900/50 rounded-2xl">
                        <div className="text-indigo-700 dark:text-indigo-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>📋 Real life Use Case (বাস্তব উদাহরণ)</span>
                        </div>
                        <p className="text-slate-700 dark:text-gray-300 leading-relaxed">
                          ভেড়ামারা বাজার রোডের <strong>আবিদা ফার্মা</strong> এই ইন্টেলিজেন্স ব্যবহার করে ডায়াবেটিস ও হাইপারটেনশনের শত শত নিয়মিত বৃদ্ধ রোগীদের মান্থলি সাবস্ক্রিপশন কার্ড দিয়ে কুষ্টিয়া অঞ্চলে ৩টি সফল ব্রাঞ্চ খুলেছে।
                        </p>
                      </div>
                    </>
                  )}

                  {activeSelectedTrade === 'construction' && (
                    <>
                      <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/15 border border-emerald-100 dark:border-emerald-900/50 rounded-2xl">
                        <div className="text-emerald-700 dark:text-emerald-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>✅ Pros (সুবিধা সমূহ)</span>
                        </div>
                        <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-gray-300">
                          <li>ভেড়ামারা ও হার্ডিঞ্জ ব্রিজ সংলগ্ন অঞ্চলে অবকাঠামো উন্নয়নের ফলে প্রচুর কনট্রাক্ট কাজের সুবর্ণ সুযোগ।</li>
                          <li>একক কোনো প্রজেক্টে ৫,০০,০০০+ টাকার লাভ মার্জিন পাওয়ার চমৎকার সম্ভাবনা।</li>
                          <li>দক্ষ এনআইডি ভেরিফাইড রাজমিস্ত্রি, রংমিস্ত্রি এবং রডমিস্ত্রির মাস্টার হাব টিম পরিচালনা করার ক্ষমতা।</li>
                        </ul>
                      </div>

                      <div className="p-4 bg-rose-50/50 dark:bg-rose-950/15 border border-rose-100 dark:border-rose-900/50 rounded-2xl">
                        <div className="text-rose-700 dark:text-rose-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>❌ Cons (ঝুঁকি ও অসুবিধা সমূহ)</span>
                        </div>
                        <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-gray-300">
                          <li>নির্মাণ কাঁচামালের (সিমেণ্ট, রড, বালি) বাজার দরের খামখেয়ালী উথাল-পাথী ঝক্কি।</li>
                          <li>লেবারের কাজের নিরাপত্তা ঝুঁকি এবং প্রজেক্টের পেমেন্ট ক্লিয়ারেন্সে দীর্ঘ বিলম্বের সমস্যা।</li>
                        </ul>
                      </div>

                      <div className="p-4 bg-amber-50/50 dark:bg-amber-950/15 border border-amber-100 dark:border-amber-900/50 rounded-2xl">
                        <div className="text-amber-700 dark:text-amber-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>⚡ Business Hacks & Tricks (গোপন ব্যবসায়িক ট্রিক্স)</span>
                        </div>
                        <p className="text-slate-700 dark:text-gray-300 leading-relaxed font-semibold">
                          পেমেন্ট নিয়ে জটিলতা এড়াতে কাস্টমারদের সাথে ৩টি সুনির্দিষ্ট ভাগে চুক্তিনামা করুন: <strong>"৪৫% অ্যাডভান্স, ৩৫% স্ল্যাব-কংক্রিট লেভেলে, এবং বাকি ২০% ডেলিভারিতে"</strong>। আপনার সাইটগুলোতে প্রগ্রেস ফটো হোয়াটসঅ্যাপ বা এই ড্যাশবোর্ড পোর্টালে পোস্ট করে স্বচ্ছতা বাড়ান।
                        </p>
                      </div>

                      <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/15 border border-indigo-100 dark:border-indigo-900/50 rounded-2xl">
                        <div className="text-indigo-700 dark:text-indigo-400 font-extrabold mb-1.5 flex items-center gap-1.5">
                          <span>📋 Real life Use Case (বাস্তব উদাহরণ)</span>
                        </div>
                        <p className="text-slate-700 dark:text-gray-300 leading-relaxed">
                          লোকাল কন্সট্রাকশন ইঞ্জিনিয়ার <strong>মনিরুজ্জামান রাসেল</strong> এই ম্যানপাওয়ার প্ল্যাটফর্ম থেকে ২০ জন রাজমিস্ত্রি রিক্রুট করে আজ কুষ্টিয়া হাইওয়ে সম্প্রসারণ প্রজেক্টের সফল সাব-কন্ট্রাক্টর হিশেবে কোটি টাকার ব্যবসা সম্পন্ন করেছেন।
                        </p>
                      </div>
                    </>
                  )}

                </div>
              </div>

              {/* Box 3: ROI Markup Cost & Profit Interactive Calculator (12 cols full-width) */}
              <div className="lg:col-span-12 bg-white dark:bg-gray-850 border border-gray-100 dark:border-gray-800 p-6 rounded-3xl shadow-sm text-xs">
                <h3 className="text-xs font-black uppercase text-amber-600 dark:text-amber-400 tracking-widest mb-4 flex items-center gap-1.5 border-b border-gray-50 dark:border-gray-800 pb-3">
                  <span>📊</span>
                  <span>{isBN ? 'ইন্টারেক্টিভ ব্যবসায়িক ROI ও মূল্য নির্ধারণ ক্যালকুলেটর' : 'Interactive ROI & Business Pricing Calculator'}</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Inputs */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-450 mb-1">
                        {isBN ? 'শ্রম বা মজুরি খরচ (Labor/Wage BDT)' : 'Base Labor Cost (BDT)'}
                      </label>
                      <input
                        type="number"
                        value={markupBaseWage}
                        onChange={(e) => setMarkupBaseWage(Math.max(0, Number(e.target.value)))}
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 rounded-xl font-bold focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 mb-1">
                        {isBN ? 'কাঁচামাল বা লজিস্টিক খরচ (Material BDT)' : 'Material/Logistics Cost (BDT)'}
                      </label>
                      <input
                        type="number"
                        value={markupMaterialCost}
                        onChange={(e) => setMarkupMaterialCost(Math.max(0, Number(e.target.value)))}
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 rounded-xl font-bold focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 mb-1 flex justify-between">
                        <span>{isBN ? 'মুনাফা মার্জিন শতকরা (Markup %)' : 'Markup Percentage (%)'}</span>
                        <span className="text-indigo-700 dark:text-indigo-400 font-extrabold">{markupPercent}%</span>
                      </label>
                      <input
                        type="range"
                        min="5"
                        max="100"
                        value={markupPercent}
                        onChange={(e) => setMarkupPercent(Number(e.target.value))}
                        className="w-full h-1.5 bg-gray-200 dark:bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                      />
                    </div>
                  </div>

                  {/* Calculations breakdown */}
                  <div className="p-5 bg-gradient-to-br from-indigo-50/50 to-indigo-100/40 dark:from-indigo-950/10 dark:to-indigo-950/20 rounded-2xl flex flex-col justify-between border border-indigo-200 dark:border-indigo-900/30">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-slate-500">
                        <span>{isBN ? 'মোট মৌলিক খরচ:' : 'Total Raw Cost:'}</span>
                        <span className="font-extrabold text-slate-900 dark:text-neutral-200">৳{(markupBaseWage + markupMaterialCost).toLocaleString()} BDT</span>
                      </div>
                      <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400">
                        <span>{isBN ? 'নিট লাভ (Profit):' : 'Estimated Net Profit:'}</span>
                        <span className="font-mono font-black">৳{Math.round((markupBaseWage + markupMaterialCost) * (markupPercent / 100)).toLocaleString()} BDT</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-indigo-200/50 dark:border-indigo-900/50 mt-4">
                      <div className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">{isBN ? 'নির্ধারিত বিক্রয় মূল্য' : 'Suggested Selling Price'}</div>
                      <div className="text-2xl font-black text-indigo-700 dark:text-indigo-400 font-mono mt-1">
                        ৳{Math.round((markupBaseWage + markupMaterialCost) * (1 + markupPercent / 100)).toLocaleString()} <span className="text-xs">BDT</span>
                      </div>
                    </div>
                  </div>

                  {/* Profit margin advisor / visual helper */}
                  <div className="p-5 bg-amber-50/40 dark:bg-amber-950/10 border border-amber-100 dark:border-amber-900/50 rounded-2xl flex flex-col justify-between">
                    <div>
                      <div className="text-[10px] font-black uppercase text-amber-700 dark:text-amber-400 tracking-wider mb-1">
                        {isBN ? 'ব্যবসায়িক মার্জিন ক্যাটাগরি' : 'Profit Margin Advisory Status'}
                      </div>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-neutral-200 font-bangla">
                        {markupPercent < 15 && (isBN ? '⚠️ লো-মার্জিন (কম লাভ, দ্রুত বিক্রয়ের জন্য উপযোগী)' : 'Low-Margin (Volume strategy)')}
                        {markupPercent >= 15 && markupPercent <= 35 && (isBN ? '✅ স্ট্যান্ডার্ড-মার্জিন (কুষ্টিয়া বাজারের আদর্শ অনুপাত)' : 'Standard Margin (Ideal Balance)')}
                        {markupPercent > 35 && (isBN ? '🔥 প্রিমিয়াম-মার্জিন (উচ্চ মানের দক্ষ কাস্টম ব্র্যান্ডিং)' : 'Premium Margin (High value branding)')}
                      </div>
                      <p className="text-[11px] text-gray-500 mt-2 leading-relaxed">
                        {isBN 
                          ? 'আপনার কাঁচামাল ও কষ্টসাধ্য শ্রম বিবেচনা করে সর্বদা স্ট্যান্ডার্ড বা প্রিমিয়াম মার্জিন বজায় রাখুন যাতে ব্যবসার ধারাবাহিক অগ্রগতি সচল থাকে।' 
                          : 'Maintaining healthy margins enables scaling. Premium brands in Bheramara target 35%+ margins with exclusive quality guarantees.'}
                      </p>
                    </div>

                    <div className="mt-3 text-[10px] font-semibold text-slate-400">
                      * {isBN ? 'নিখুঁত হিসাবের জন্য পরিবহন ও কাস্টমার কোয়ালিটি রিস্ক অন্তর্ভুক্ত করুন।' : 'Always factor in dynamic material price variance.'}
                    </div>
                  </div>
                </div>

              </div>

            </div>

          </div>
        )}

        {/* ────────────────────────────────────────────────────────────────────────────
            TAB 3: ADMINISTRATIVE SYSTEM CONTROLS (SECURED)
            ──────────────────────────────────────────────────────────────────────────── */}
        {activeTab === 'admin' && userRole === 'admin' && (() => {
          const pendingProfilesCount = adminProfiles.filter((p) => p.verification?.approved === false).length;
          const pendingReportsCount = adminProfiles.reduce(
            (sum, p) =>
              sum +
              (Array.isArray(p.reports)
                ? p.reports.filter((r: any) => r.status !== 'resolved').length
                : 0),
            0
          );
          const activeOnlineCount = analytics?.activeVisitors ?? liveVisitors ?? 0;

          const adminNavGroups: {
            titleBN: string;
            titleEN: string;
            accent: string;
            items: {
              key: AdminSubTab;
              labelBN: string;
              labelEN: string;
              badge?: number;
              priority?: boolean;
              icon: React.ReactNode;
            }[];
          }[] = [
            {
              titleBN: 'ক. মূল পরিচালনা',
              titleEN: 'A. Core Operations',
              accent: 'border-teal-200/80 dark:border-teal-900/60 bg-teal-50/40 dark:bg-teal-950/15',
              items: [
                { key: 'pending', labelBN: 'ইউজার অনুমোদন', labelEN: 'Approvals', badge: pendingProfilesCount, priority: true, icon: <UserCheck className="w-3.5 h-3.5" /> },
                { key: 'users', labelBN: 'সকল মেম্বার', labelEN: 'All Members', badge: adminProfiles.length, icon: <Users className="w-3.5 h-3.5" /> },
                { key: 'orders', labelBN: 'অর্ডার ও এসক্রো', labelEN: 'Orders & Escrow', badge: adminOrders.length, icon: <PackageCheck className="w-3.5 h-3.5" /> },
                { key: 'jobs', labelBN: 'জব লিস্ট', labelEN: 'Job Board', badge: adminJobs.length, icon: <Briefcase className="w-3.5 h-3.5" /> },
              ],
            },
            {
              titleBN: 'খ. নিরাপত্তা ও যোগাযোগ',
              titleEN: 'B. Security & Communication',
              accent: 'border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/15',
              items: [
                { key: 'chats', labelBN: 'চ্যাট অডিট ও কল', labelEN: 'Chat & Calls', badge: pendingChatCallsCount || undefined, priority: true, icon: <MessageSquare className="w-3.5 h-3.5" /> },
                { key: 'reports', labelBN: 'অভিযোগ ও রিভিউ', labelEN: 'Reports & Reviews', badge: pendingReportsCount, icon: <ShieldAlert className="w-3.5 h-3.5" /> },
                { key: 'b2b', labelBN: 'মার্চেন্ট ও ঠিকাদারি', labelEN: 'B2B & Broadcast', badge: b2bRequests.length, priority: true, icon: <Building2 className="w-3.5 h-3.5" /> },
              ],
            },
            {
              titleBN: 'গ. CMS ও সিস্টেম',
              titleEN: 'C. CMS & System',
              accent: 'border-amber-200/80 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/15',
              items: [
                { key: 'categories', labelBN: 'ক্যাটাগরি ও এলাকা', labelEN: 'Categories', badge: (cmsForm.dynamicCategories || []).length, priority: true, icon: <Layers className="w-3.5 h-3.5" /> },
                { key: 'cms', labelBN: 'হোম ও প্রোফাইল CMS', labelEN: 'Website CMS', icon: <Settings className="w-3.5 h-3.5" /> },
                { key: 'plugins', labelBN: 'ফিচার ও প্লাগইন', labelEN: 'Features & Plugins', icon: <Sliders className="w-3.5 h-3.5" /> },
                { key: 'activity', labelBN: 'অ্যাক্টিভিটি লগ', labelEN: 'Activity Logs', icon: <Activity className="w-3.5 h-3.5" /> },
                { key: 'commission', labelBN: 'কমিশন', labelEN: 'Commission', icon: <BadgeDollarSign className="w-3.5 h-3.5" /> },
                { key: 'analytics', labelBN: 'অ্যানালিটিক্স', labelEN: 'Analytics', icon: <BarChart3 className="w-3.5 h-3.5" /> },
              ],
            },
          ];

          const allNavItemsFlat = adminNavGroups.flatMap((g) => g.items);

          const filteredAdminProfiles = adminProfiles
            .filter((p) => {
              const approved = p.verification?.approved !== false;
              const effectiveFilter = adminSubTab === 'pending' && adminProfileFilter === 'all' ? 'all' : adminProfileFilter;
              if (effectiveFilter === 'pending' && approved) return false;
              if (effectiveFilter === 'approved' && !approved) return false;

              if (adminCategoryFilter !== 'all' && (p.primaryCategory || 'worker') !== adminCategoryFilter) {
                return false;
              }

              if (adminDivisionFilter !== 'all') {
                const divObj = DIVISIONS_LIST.find(
                  (d) => d.en.toLowerCase() === adminDivisionFilter.toLowerCase()
                );
                const pDiv = String(p.division || '').toLowerCase();
                if (
                  pDiv !== adminDivisionFilter.toLowerCase() &&
                  (!divObj || !pDiv.includes(divObj.bn.toLowerCase()))
                ) {
                  return false;
                }
              }

              if (adminRoleFilter !== 'all' && String(p.role || '').toLowerCase() !== adminRoleFilter.toLowerCase()) {
                return false;
              }

              if (adminSearchQuery.trim()) {
                const q = adminSearchQuery.trim().toLowerCase();
                const catLabelBN = t('jobCategories', p.primaryCategory || '');
                const divObj = DIVISIONS_LIST.find(
                  (d) => d.en.toLowerCase() === String(p.division || '').toLowerCase()
                );
                const haystack = [
                  p.fullName,
                  p.phone,
                  p.email,
                  p.district,
                  p.division,
                  divObj?.bn,
                  p.serviceArea,
                  p.primaryCategory,
                  catLabelBN,
                  p.slug,
                  p.role,
                  p.nidNumber,
                ]
                  .filter(Boolean)
                  .join(' ')
                  .toLowerCase();
                if (!haystack.includes(q)) return false;
              }

              return true;
            })
            .sort((a, b) => {
              if (adminSubTab === 'pending') {
                const aPend = a.verification?.approved === false ? 0 : 1;
                const bPend = b.verification?.approved === false ? 0 : 1;
                if (aPend !== bPend) return aPend - bPend;
              }
              return new Date(b.createdAt || b.registrationDate || 0).getTime() -
                new Date(a.createdAt || a.registrationDate || 0).getTime();
            });

          return (
          <div className="space-y-4 sm:space-y-5" id="admin-panel-board">

            {/* ১। আধুনিক গ্রাডিয়েন্ট অ্যাডমিন কমান্ড সেন্টার ও টুলবার */}
            <div className="p-4 sm:p-5 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 text-white rounded-2xl border border-slate-800 shadow-lg space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3 py-1 rounded-lg bg-teal-500/20 border border-teal-400/30 text-teal-300 text-[11px] font-black uppercase tracking-wider font-bangla">
                    {isBN ? 'অ্যাডমিন কমান্ড সেন্টার' : 'Admin Command Center'}
                  </span>
                  <span
                    id="active-visitors-counter"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-black font-bangla tabular-nums"
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span>{activeOnlineCount} {isBN ? 'অনলাইন' : 'Online'}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => printMasterPdfDatasheet(adminProfiles, setSuccess, setError)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs font-bold cursor-pointer font-bangla"
                  >
                    <Printer className="w-3.5 h-3.5 text-purple-400" />
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadMasterTextDatasheet(adminProfiles, setSuccess, setError)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs font-bold cursor-pointer font-bangla"
                  >
                    <FileText className="w-3.5 h-3.5 text-sky-400" />
                    <span>Text</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadMasterJsonBackup(localStorage.getItem('authToken'), setSuccess, setError)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs font-bold cursor-pointer font-bangla"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>JSON</span>
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs font-bold cursor-pointer font-bangla">
                    <Upload className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Restore</span>
                    <input
                      type="file"
                      accept=".json"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = async (event) => {
                          try {
                            const parsed = JSON.parse(event.target?.result as string);
                            if (!parsed.users || !parsed.profiles) {
                              setError(isBN ? 'ভুল ফরম্যাট! ফাইলে users এবং profiles থাকতে হবে।' : 'Invalid JSON backup format.');
                              return;
                            }
                            const token = localStorage.getItem('authToken');
                            const res = await fetch('/api/admin/backup/restore', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                              body: JSON.stringify(parsed),
                            });
                            const data = await res.json();
                            if (data.success) {
                              setSuccess(isBN ? 'রিস্টোর সফল হয়েছে! সব প্রোফাইল আপডেট করা হয়েছে।' : 'Backup restored successfully!');
                              loadAdminResources();
                            } else {
                              setError(data.message || 'Restore failed.');
                            }
                          } catch {
                            setError(isBN ? 'JSON ফাইলটি পড়া যায়নি।' : 'Invalid JSON file.');
                          }
                        };
                        reader.readAsText(file);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      handleAdminResetForm();
                      setAdminModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black cursor-pointer font-bangla"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isBN ? 'নতুন মেম্বার' : 'New Member'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={loadAdminResources}
                    className="p-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
                    title={isBN ? 'রিফ্রেশ করুন' : 'Refresh'}
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${adminLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {/* ৬টি ক্লিকেবল ড্যাশবোর্ড সামারি KPI কার্ড (স্লিম ও গ্রাডিয়েন্ট ডার্ক থিম) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
                {([
                  { label: isBN ? 'মোট কর্মী' : 'Workers', value: adminProfiles.length, target: 'users' as AdminSubTab, accent: 'text-teal-300', icon: <Users className="w-4 h-4" /> },
                  { label: isBN ? 'সার্ভিস অর্ডার' : 'Orders', value: adminOrders.length, target: 'orders' as AdminSubTab, accent: 'text-indigo-300', icon: <PackageCheck className="w-4 h-4" /> },
                  { label: isBN ? 'অনুমোদন পেন্ডিং' : 'Pending', value: pendingProfilesCount, target: 'pending' as AdminSubTab, accent: pendingProfilesCount > 0 ? 'text-amber-300' : 'text-emerald-300', icon: <UserCheck className="w-4 h-4" /> },
                  { label: isBN ? 'আজকের ভিজিট' : 'Visits Today', value: analytics?.visitorsToday ?? 0, target: 'analytics' as AdminSubTab, accent: 'text-sky-300', icon: <Eye className="w-4 h-4" /> },
                  { label: isBN ? 'ইউনিক ভিজিটর' : 'Unique Today', value: analytics?.uniqueVisitorsToday ?? 0, target: 'activity' as AdminSubTab, accent: 'text-purple-300', icon: <Activity className="w-4 h-4" /> },
                  { label: isBN ? 'অভিযোগ পেন্ডিং' : 'Open Reports', value: pendingReportsCount, target: 'reports' as AdminSubTab, accent: pendingReportsCount > 0 ? 'text-rose-300' : 'text-slate-300', icon: <ShieldAlert className="w-4 h-4" /> },
                ]).map((card) => (
                  <button
                    key={card.label}
                    type="button"
                    onClick={() => switchAdminTab(card.target)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer group ${
                      adminSubTab === card.target
                        ? 'bg-teal-600/25 border-teal-400/50'
                        : 'bg-slate-900/70 hover:bg-slate-800/80 border-slate-800 hover:border-teal-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-bold font-bangla text-slate-300 group-hover:text-white truncate">
                        {card.label}
                      </span>
                      <span className={card.accent}>{card.icon}</span>
                    </div>
                    <div className={`text-xl font-black tabular-nums ${card.accent}`}>{card.value}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* ২। একক ও ডুপ্লিকেটমুক্ত ক্যাটাগরি-গ্রুপড নেভিগেশন */}
            <div className="bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 shadow-xs">
              {/* Mobile Horizontal Scrollable Navigation Rail (< md) */}
              <div className="flex md:hidden items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {allNavItemsFlat.map((item) => {
                  const active = adminSubTab === item.key;
                  return (
                    <Link
                      key={item.key}
                      to={`/profile?tab=admin&adminTab=${item.key}`}
                      onClick={(e) => {
                        e.preventDefault();
                        switchAdminTab(item.key);
                      }}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold font-bangla transition-colors ${
                        active
                          ? 'bg-gradient-to-r from-slate-900 to-teal-800 text-white shadow-sm'
                          : item.priority
                          ? 'bg-teal-50 dark:bg-teal-950/30 text-teal-800 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800'
                          : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {item.icon}
                      <span>{isBN ? item.labelBN : item.labelEN}</span>
                      {item.badge !== undefined && (
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-nums ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>

              {/* Desktop 3-Column Grouped Rail (md+) — Zero Duplicate Bars */}
              <div className="hidden md:grid md:grid-cols-3 gap-3">
                {adminNavGroups.map((group) => (
                  <div key={group.titleEN} className={`p-3 rounded-xl border ${group.accent} space-y-2`}>
                    <div className="text-[11px] font-black text-slate-700 dark:text-slate-200 font-bangla flex items-center justify-between">
                      <span>{isBN ? group.titleBN : group.titleEN}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {group.items.map((item) => {
                        const active = adminSubTab === item.key;
                        return (
                          <Link
                            key={item.key}
                            to={`/profile?tab=admin&adminTab=${item.key}`}
                            onClick={(e) => {
                              e.preventDefault();
                              switchAdminTab(item.key);
                            }}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold font-bangla transition-colors ${
                              active
                                ? 'bg-gradient-to-r from-slate-900 to-teal-800 text-white shadow-xs'
                                : item.priority
                                ? 'bg-white dark:bg-slate-900 text-teal-800 dark:text-teal-300 border border-teal-300/70 dark:border-teal-800 hover:border-teal-500'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 hover:border-teal-500/40'
                            }`}
                          >
                            {item.icon}
                            <span>{isBN ? item.labelBN : item.labelEN}</span>
                            {item.badge !== undefined && (
                              <span
                                className={`px-1 rounded text-[10px] font-mono tabular-nums ${
                                  active
                                    ? 'bg-white/20 text-white'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {item.badge}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* SUB-TAB: ইউজার অনুমোদন (pending) ও সকল মেম্বার (users) */}
            {(adminSubTab === 'pending' || adminSubTab === 'users') && (
              <AdminMemberManager
                isBN={isBN}
                adminSubTab={adminSubTab}
                adminProfiles={adminProfiles}
                filteredAdminProfiles={filteredAdminProfiles}
                pendingProfilesCount={pendingProfilesCount}
                adminLoading={adminLoading}
                adminProfileFilter={adminProfileFilter}
                setAdminProfileFilter={setAdminProfileFilter}
                adminSearchQuery={adminSearchQuery}
                setAdminSearchQuery={setAdminSearchQuery}
                adminDivisionFilter={adminDivisionFilter}
                setAdminDivisionFilter={setAdminDivisionFilter}
                adminRoleFilter={adminRoleFilter}
                setAdminRoleFilter={setAdminRoleFilter}
                adminCategoryFilter={adminCategoryFilter}
                setAdminCategoryFilter={setAdminCategoryFilter}
                dynamicCategories={cmsForm.dynamicCategories || []}
                t={t}
                onViewDetail={(p) => setSelectedAdminProfileDetail(p)}
                onEdit={(p) => handleAdminOpenEdit(p)}
                onToggleApproval={(p) => handleAdminQuickToggleApproval(p)}
                onDelete={(id) => handleAdminDelete(id)}
                setSuccess={setSuccess}
              />
            )}

            {/* SUB-TAB 2: DYNAMIC WEBSITE CMS CONTROLS */}
            {adminSubTab === 'cms' && (
              <form onSubmit={handleSaveCmsSettings} className="space-y-5 animate-fade-in" id="admin-cms-panel">
                {/* Top Action Bar */}
                <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                  <div>
                    <h2 className="text-sm sm:text-base font-black text-white font-bangla flex items-center gap-2">
                      <Globe className="w-5 h-5 text-teal-400 shrink-0" />
                      <span>{isBN ? 'সম্পূর্ণ ডায়নামিক ওয়েবসাইট CMS ও কন্টেন্ট কন্ট্রোল' : 'Dynamic Website CMS & Section Controls'}</span>
                    </h2>
                    <p className="text-xs text-slate-300 font-bangla mt-0.5">
                      {isBN ? 'এখান থেকে পরিবর্তন করে সংরক্ষণ করলে সাথে সাথে পুরো ওয়েবসাইটে লাইভ আপডেট হবে।' : 'Changes saved here update the live public website immediately.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleResetCmsSettings}
                      disabled={cmsSaving}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-100 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isBN ? 'ডিফল্ট রিসেট' : 'Reset Defaults'}</span>
                    </button>
                    <button
                      type="submit"
                      disabled={cmsSaving}
                      className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60"
                    >
                      {cmsSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      <span>{isBN ? 'সব পরিবর্তন লাইভ সেভ করুন' : 'Save & Publish Live'}</span>
                    </button>
                  </div>
                </div>

                {/* 1. Branding & Hero Copy */}
                <div className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 border-b border-gray-100 dark:border-gray-800 pb-2.5 font-bangla">
                    ১. প্ল্যাটফর্ম ব্র্যান্ড, ২০২৬ ব্যাজ ও হিরো সেকশন
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">ব্র্যান্ড নাম (বাংলা)</label>
                      <input
                        type="text"
                        value={cmsForm.brandNameBN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, brandNameBN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Brand Name (English)</label>
                      <input
                        type="text"
                        value={cmsForm.brandNameEN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, brandNameEN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">প্ল্যাটফর্ম ২০২৬ ব্যাজ (বাংলা)</label>
                      <input
                        type="text"
                        value={cmsForm.platformBadgeBN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, platformBadgeBN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Platform 2026 Badge (English)</label>
                      <input
                        type="text"
                        value={cmsForm.platformBadgeEN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, platformBadgeEN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">হিরো প্রধান শিরোনাম (বাংলা)</label>
                      <input
                        type="text"
                        value={cmsForm.heroTitleBN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, heroTitleBN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Hero Title (English)</label>
                      <input
                        type="text"
                        value={cmsForm.heroTitleEN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, heroTitleEN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">হিরো সাব-টাইটেল (বাংলা)</label>
                      <textarea
                        rows={2}
                        value={cmsForm.heroSubtitleBN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, heroSubtitleBN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Hero Subtitle (English)</label>
                      <textarea
                        rows={2}
                        value={cmsForm.heroSubtitleEN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, heroSubtitleEN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">হিরো নিচের বর্ণনা (বাংলা)</label>
                      <input
                        type="text"
                        value={cmsForm.heroSubDescBN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, heroSubDescBN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Hero Sub-Description (English)</label>
                      <input
                        type="text"
                        value={cmsForm.heroSubDescEN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, heroSubDescEN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Mission Section */}
                <div className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 border-b border-gray-100 dark:border-gray-800 pb-2.5 font-bangla">
                    ২. আমাদের লক্ষ্য (Mission Section)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">সেকশন লেবেল (বাংলা)</label>
                      <input
                        type="text"
                        value={cmsForm.missionKickerBN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, missionKickerBN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Section Kicker (English)</label>
                      <input
                        type="text"
                        value={cmsForm.missionKickerEN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, missionKickerEN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">লক্ষ্য শিরোনাম (বাংলা)</label>
                      <input
                        type="text"
                        value={cmsForm.missionTitleBN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, missionTitleBN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Mission Title (English)</label>
                      <input
                        type="text"
                        value={cmsForm.missionTitleEN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, missionTitleEN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">লক্ষ্যের বিস্তারিত বিবরণ (বাংলা)</label>
                      <textarea
                        rows={3}
                        value={cmsForm.missionBodyBN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, missionBodyBN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Mission Body (English)</label>
                      <textarea
                        rows={3}
                        value={cmsForm.missionBodyEN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, missionBodyEN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Quick link banner to Plugins & Categories */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 font-bangla">
                    {isBN
                      ? 'প্রাইসিং, সেকশন Show/Hide, ক্যাটাগরি ও এলাকা নিয়ন্ত্রণের জন্য পাশের ট্যাবগুলো ব্যবহার করুন:'
                      : 'Manage section visibility, pricing flags, categories, and areas in the dedicated tabs:'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => switchAdminTab('plugins')}
                      className="px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-xs font-bold hover:bg-teal-100 cursor-pointer font-bangla"
                    >
                      ফিচার ও প্লাগইন →
                    </button>
                    <button
                      type="button"
                      onClick={() => switchAdminTab('categories')}
                      className="px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-100 cursor-pointer font-bangla"
                    >
                      ক্যাটাগরি ও এলাকা →
                    </button>
                  </div>
                </div>

                {/* 4. Featured Workers Section & Picker */}
                <div className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 border-b border-gray-100 dark:border-gray-800 pb-2.5 font-bangla">
                    ৪. ফিচার্ড কর্মী সেকশন ও প্রোফাইল নির্বাচন
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">ফিচার্ড শিরোনাম (বাংলা)</label>
                      <input
                        type="text"
                        value={cmsForm.featuredTitleBN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, featuredTitleBN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Featured Title (English)</label>
                      <input
                        type="text"
                        value={cmsForm.featuredTitleEN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, featuredTitleEN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">ফিচার্ড সাব-টাইটেল (বাংলা)</label>
                      <input
                        type="text"
                        value={cmsForm.featuredSubtitleBN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, featuredSubtitleBN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Featured Subtitle (English)</label>
                      <input
                        type="text"
                        value={cmsForm.featuredSubtitleEN}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, featuredSubtitleEN: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-2 font-bangla">
                      হোমপেজে কোন ৩ জন কর্মী সবার আগে দেখাবে তা সিলেক্ট করুন:
                    </label>
                    <div className="flex flex-wrap gap-2 max-h-44 overflow-y-auto p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700">
                      {adminProfiles
                        .filter((p) => p.role !== 'admin' && p.isPublic && p.verification?.approved !== false)
                        .map((p) => {
                          const selected = (cmsForm.featuredProfileSlugs || []).includes(p.slug);
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setCmsForm((prev) => {
                                  const curr = prev.featuredProfileSlugs || [];
                                  const next = curr.includes(p.slug)
                                    ? curr.filter((s) => s !== p.slug)
                                    : [...curr, p.slug];
                                  return { ...prev, featuredProfileSlugs: next };
                                });
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer font-bangla ${
                                selected
                                  ? 'bg-teal-700 text-white'
                                  : 'bg-white dark:bg-gray-800 text-slate-700 dark:text-slate-300 border border-gray-200 dark:border-gray-700'
                              }`}
                            >
                              {selected ? '✓ ' : '+ '}
                              {p.fullName}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                </div>

                {/* 5. Testimonials Manager */}
                <div className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-2.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 font-bangla">
                      ৫. গ্রাহকদের রিভিউ ও টেস্টিমোনিয়াল ম্যানেজার ({(cmsForm.testimonials || []).length}টি)
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setCmsForm((prev) => ({
                          ...prev,
                          testimonials: [
                            ...(prev.testimonials || []),
                            {
                              id: `t_${Date.now()}`,
                              quote: '“চমৎকার ও সময়মতো কাজ পেয়েছি।”',
                              customer: 'নতুন গ্রাহক',
                              category: 'ইলেকট্রিক',
                              artisan: 'যাচাইকৃত কর্মী',
                              query: 'category=electrician',
                            },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>নতুন রিভিউ</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {(cmsForm.testimonials || []).map((item, idx) => (
                      <div
                        key={item.id || idx}
                        className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                      >
                        <input
                          type="text"
                          value={item.quote}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.testimonials || [])];
                              next[idx] = { ...next[idx], quote: e.target.value };
                              return { ...prev, testimonials: next };
                            })
                          }
                          placeholder="গ্রাহকের মন্তব্য"
                          className="sm:col-span-5 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                        />
                        <input
                          type="text"
                          value={item.customer}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.testimonials || [])];
                              next[idx] = { ...next[idx], customer: e.target.value };
                              return { ...prev, testimonials: next };
                            })
                          }
                          placeholder="গ্রাহকের নাম"
                          className="sm:col-span-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                        />
                        <input
                          type="text"
                          value={item.category}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.testimonials || [])];
                              next[idx] = { ...next[idx], category: e.target.value };
                              return { ...prev, testimonials: next };
                            })
                          }
                          placeholder="সেবা"
                          className="sm:col-span-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                        />
                        <input
                          type="text"
                          value={item.artisan}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.testimonials || [])];
                              next[idx] = { ...next[idx], artisan: e.target.value };
                              return { ...prev, testimonials: next };
                            })
                          }
                          placeholder="কর্মীর নাম"
                          className="sm:col-span-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setCmsForm((prev) => ({
                              ...prev,
                              testimonials: (prev.testimonials || []).filter((_, i) => i !== idx),
                            }))
                          }
                          className="sm:col-span-1 p-2 rounded-lg bg-rose-100 text-rose-600 hover:bg-rose-200 flex items-center justify-center cursor-pointer"
                          title="মুছুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 6. Contact & Footer Controls */}
                <div className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 border-b border-gray-100 dark:border-gray-800 pb-2.5 font-bangla">
                    ৬. হটলাইন, হোয়াটসঅ্যাপ ও ফুটার তথ্য
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">সরাসরি কল নম্বর</label>
                      <input
                        type="text"
                        value={cmsForm.contactPhone}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, contactPhone: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">হোয়াটসঅ্যাপ নম্বর (880...)</label>
                      <input
                        type="text"
                        value={cmsForm.whatsappNumber}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, whatsappNumber: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">সাপোর্ট ইমেইল</label>
                      <input
                        type="email"
                        value={cmsForm.supportEmail}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, supportEmail: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">কার্যালয়ের ঠিকানা (বাংলা)</label>
                        <input
                          type="text"
                          value={cmsForm.hqAddressBN}
                          onChange={(e) => setCmsForm((prev) => ({ ...prev, hqAddressBN: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">HQ Address (English)</label>
                        <input
                          type="text"
                          value={cmsForm.hqAddressEN}
                          onChange={(e) => setCmsForm((prev) => ({ ...prev, hqAddressEN: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">ফুটার বিবরণ (বাংলা)</label>
                        <textarea
                          rows={2}
                          value={cmsForm.footerTaglineBN}
                          onChange={(e) => setCmsForm((prev) => ({ ...prev, footerTaglineBN: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">ফুটার সতর্কবার্তা (বাংলা)</label>
                        <textarea
                          rows={2}
                          value={cmsForm.footerDisclaimerBN}
                          onChange={(e) => setCmsForm((prev) => ({ ...prev, footerDisclaimerBN: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 7. Navigation Menu Links Manager */}
                <div className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-2.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 font-bangla">
                      ৭. নেভিগেশন মেনু লিংক কন্ট্রোল ({(cmsForm.navLinks || []).length}টি)
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setCmsForm((prev) => ({
                          ...prev,
                          navLinks: [
                            ...(prev.navLinks || []),
                            {
                              id: `nav_${Date.now()}`,
                              to: '/workers',
                              labelBN: 'নতুন মেনু',
                              labelEN: 'New Link',
                              visible: true,
                            },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>নতুন মেনু</span>
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {(cmsForm.navLinks || []).map((nav, idx) => (
                      <div key={nav.id || idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={nav.labelBN}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.navLinks || [])];
                              next[idx] = { ...next[idx], labelBN: e.target.value };
                              return { ...prev, navLinks: next };
                            })
                          }
                          placeholder="বাংলা লেবেল"
                          className="sm:col-span-3 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                        />
                        <input
                          type="text"
                          value={nav.labelEN}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.navLinks || [])];
                              next[idx] = { ...next[idx], labelEN: e.target.value };
                              return { ...prev, navLinks: next };
                            })
                          }
                          placeholder="English Label"
                          className="sm:col-span-3 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                        />
                        <input
                          type="text"
                          value={nav.to}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.navLinks || [])];
                              next[idx] = { ...next[idx], to: e.target.value };
                              return { ...prev, navLinks: next };
                            })
                          }
                          placeholder="/workers"
                          className="sm:col-span-3 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs font-mono"
                        />
                        <label className="sm:col-span-2 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={nav.visible !== false}
                            onChange={(e) =>
                              setCmsForm((prev) => {
                                const next = [...(prev.navLinks || [])];
                                next[idx] = { ...next[idx], visible: e.target.checked };
                                return { ...prev, navLinks: next };
                              })
                            }
                            className="w-4 h-4 accent-teal-600"
                          />
                          <span>দেখান</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setCmsForm((prev) => ({
                              ...prev,
                              navLinks: (prev.navLinks || []).filter((_, i) => i !== idx),
                            }))
                          }
                          className="sm:col-span-1 p-1.5 rounded-lg bg-rose-100 text-rose-600 hover:bg-rose-200 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 8. System & Database Reset Utility */}
                <div className="p-6 bg-rose-50/40 dark:bg-rose-950/10 rounded-2xl border border-rose-200 dark:border-rose-900/50 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-xs font-black uppercase tracking-wider text-rose-700 dark:text-rose-400 font-bangla flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4" />
                        <span>{isBN ? 'সিস্টেম ডেটাবেস রিসেট ইউটিলিটি (সতর্কতা)' : 'System Database Reset Utility (Danger Zone)'}</span>
                      </h3>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 font-bangla mt-1">
                        {isBN
                          ? 'প্রয়োজনে প্ল্যাটফর্মের ডেটাবেস প্রাথমিক অবস্থায় রিসেট করতে পারেন। নিশ্চিত করতে দুই ধাপে অনুমোদন দিন।'
                          : 'Reset the platform database back to clean seed defaults using the built-in reset script.'}
                      </p>
                    </div>

                    {!confirmDbReset ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDbReset(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-400 text-xs font-bold hover:bg-rose-50 cursor-pointer font-bangla"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{isBN ? 'ডেটাবেস রিসেট করুন' : 'Reset Database'}</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={dbResetting}
                          onClick={handlePythonDatabaseReset}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer disabled:opacity-60 font-bangla"
                        >
                          {dbResetting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                          <span>{isBN ? 'হ্যাঁ, রিসেট নিশ্চিত করুন' : 'Confirm Reset'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={dbResetting}
                          onClick={() => setConfirmDbReset(false)}
                          className="px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer font-bangla"
                        >
                          {isBN ? 'বাতিল' : 'Cancel'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </form>
            )}

            {/* SUB-TAB: FEATURES & PLUGINS CONTROL */}
            {adminSubTab === 'plugins' && (
              <form onSubmit={handleSaveCmsSettings} className="space-y-5 animate-fade-in" id="admin-plugins-panel">
                <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                  <div>
                    <h2 className="text-sm sm:text-base font-black text-white font-bangla flex items-center gap-2">
                      <Sliders className="w-5 h-5 text-teal-400 shrink-0" />
                      <span>{isBN ? 'ফিচার ফ্ল্যাগ, প্রাইসিং ও সেকশন প্লাগইন কন্ট্রোল' : 'Feature Flags, Pricing & Section Plugins'}</span>
                    </h2>
                    <p className="text-xs text-slate-300 font-bangla mt-0.5">
                      {isBN
                        ? 'চ্যাট, ফোন মাস্কিং, অতিথি জব পোস্ট, রিভিউ এবং হোমপেজের প্রতিটি সেকশন এখান থেকে চালু/বন্ধ করুন।'
                        : 'Toggle platform capabilities, pricing display, and homepage section visibility.'}
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={cmsSaving}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    {cmsSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{isBN ? 'প্লাগইন সেভ ও লাইভ করুন' : 'Save & Publish Plugins'}</span>
                  </button>
                </div>

                {/* Core Feature Flags */}
                <div className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 border-b border-gray-100 dark:border-gray-800 pb-2.5 font-bangla">
                    ১. কোর সিস্টেম প্লাগইন ও নিরাপত্তা ফ্ল্যাগ
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {([
                      ['enableInAppChat', 'ইন-অ্যাপ রিয়েল-টাইম চ্যাট ও কল সিস্টেম'],
                      ['maskPhoneNumbers', 'পাবলিক প্রোফাইলে সরাসরি নম্বর মাস্ক/সুরক্ষিত রাখুন'],
                      ['allowGuestJobs', 'লগইন ছাড়াই অতিথি গ্রাহকের জব পোস্ট সুবিধা'],
                      ['enableOfflinePwa', 'অফলাইন PWA অ্যাপ সাপোর্ট'],
                      ['enableReviews', 'কর্মী প্রোফাইলে গ্রাহক রিভিউ ও রেটিং'],
                    ] as const).map(([flagKey, flagLabel]) => {
                      const plugins = cmsForm.pluginsConfig || {
                        enableInAppChat: true,
                        maskPhoneNumbers: true,
                        allowGuestJobs: true,
                        enableOfflinePwa: true,
                        enableReviews: true,
                      };
                      return (
                        <label
                          key={flagKey}
                          className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 cursor-pointer"
                        >
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                            {flagLabel}
                          </span>
                          <input
                            type="checkbox"
                            checked={plugins[flagKey] !== false}
                            onChange={(e) =>
                              setCmsForm((prev) => ({
                                ...prev,
                                pluginsConfig: {
                                  ...plugins,
                                  [flagKey]: e.target.checked,
                                },
                              }))
                            }
                            className="w-4 h-4 accent-teal-600 shrink-0"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Pricing & Section Visibility Controls */}
                <div className="p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 border-b border-gray-100 dark:border-gray-800 pb-2.5 font-bangla">
                    ২. প্রাইসিং ও হোমপেজ সেকশন ভিজিবিলিটি কন্ট্রোল (Show / Hide)
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex items-center justify-between p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 cursor-pointer">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                        হোম ও ডিরেক্টরি কার্ডে শুরুর দাম (৳) দেখান
                      </span>
                      <input
                        type="checkbox"
                        checked={!!cmsForm.showCardPricing}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, showCardPricing: e.target.checked }))}
                        className="w-4 h-4 accent-teal-600"
                      />
                    </label>
                    <label className="flex items-center justify-between p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 cursor-pointer">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                        কর্মীর একক প্রোফাইলে দামের তালিকা দেখান
                      </span>
                      <input
                        type="checkbox"
                        checked={cmsForm.showProfilePricing !== false}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, showProfilePricing: e.target.checked }))}
                        className="w-4 h-4 accent-teal-600"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                    {([
                      ['hero', 'হিরো ও ক্যাটাগরি'],
                      ['mission', 'আমাদের লক্ষ্য'],
                      ['featuredArtisans', 'ফিচার্ড কর্মী'],
                      ['howItWorks', 'কীভাবে কাজ করে'],
                      ['testimonials', 'গ্রাহকদের রিভিউ'],
                      ['coverageMap', '৬৪ জেলা কভারেজ'],
                      ['recruitment', 'কর্মী নিয়োগ'],
                      ['liveStats', 'রিয়েল-টাইম স্ট্যাটস'],
                      ['categories', 'সার্ভিস ক্যাটাগরি'],
                      ['specialists', 'বিশেষজ্ঞ জোন'],
                      ['merchants', 'মার্চেন্ট ও ঠিকাদারি'],
                      ['contact', 'যোগাযোগ ও B2B ফর্ম'],
                    ] as [keyof SiteSectionsVisibility, string][]).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-center gap-2 p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={cmsForm.sectionsVisibility?.[key] !== false}
                          onChange={(e) =>
                            setCmsForm((prev) => ({
                              ...prev,
                              sectionsVisibility: {
                                ...prev.sectionsVisibility,
                                [key]: e.target.checked,
                              },
                            }))
                          }
                          className="w-4 h-4 accent-teal-600"
                        />
                        <span className="font-bangla">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </form>
            )}

            {/* SUB-TAB: CATEGORIES & POPULAR AREAS MANAGER */}
            {adminSubTab === 'categories' && (
              <form onSubmit={handleSaveCmsSettings} className="space-y-5 animate-fade-in" id="admin-categories-panel">
                <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                  <div>
                    <h2 className="text-sm sm:text-base font-black text-white font-bangla flex items-center gap-2">
                      <Layers className="w-5 h-5 text-teal-400 shrink-0" />
                      <span>{isBN ? 'ক্যাটাগরি, উপ-সেবা ও জনপ্রিয় এলাকা ম্যানেজার' : 'Categories, Sub-Categories & Popular Areas Manager'}</span>
                    </h2>
                    <p className="text-xs text-slate-300 font-bangla mt-0.5">
                      {isBN
                        ? 'প্রতিটি ক্যাটাগরি ও এলাকার সক্রিয় কর্মী সংখ্যা এবং ডায়নামিক ডিরেক্টরি লিংকসহ এখান থেকে পরিচালনা করুন।'
                        : 'Manage categories and areas with live worker counts and dynamic directory links.'}
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={cmsSaving}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    {cmsSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{isBN ? 'ক্যাটাগরি ও এলাকা সেভ করুন' : 'Save Categories & Areas'}</span>
                  </button>
                </div>

                {/* Dynamic Grouped Categories & Sub-Categories Manager */}
                <div className="p-4 sm:p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 dark:border-gray-800 pb-2.5">
                    <div>
                      <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 font-bangla">
                        ১. গ্রুপভিত্তিক ক্যাটাগরি, সক্রিয় কর্মী সংখ্যা ও ডায়নামিক লিংক ({(cmsForm.dynamicCategories || []).length}টি)
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bangla">
                        এখানে পরিবর্তন করলে হোমপেজ, নিবন্ধন, প্রোফাইল ও জব বোর্ড সব জায়গায় ডুপ্লিকেট ছাড়াই একসাথে আপডেট হবে।
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCmsForm((prev) => ({
                          ...prev,
                          dynamicCategories: [
                            ...(prev.dynamicCategories || []),
                            {
                              key: `custom_${Date.now()}`,
                              group: 'trades',
                              labelBN: 'নতুন সেবা',
                              labelEN: 'New Category',
                              subCategoriesBN: ['উপ-সেবা ১', 'উপ-সেবা ২'],
                              subCategoriesEN: ['Sub 1', 'Sub 2'],
                              featuredOnHero: true,
                            },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>নতুন ক্যাটাগরি</span>
                    </button>
                  </div>
                  <div className="space-y-2.5 max-h-[30rem] overflow-y-auto pr-1">
                    {(cmsForm.dynamicCategories || []).map((cat, idx) => {
                      const liveCount = categoryCounts?.[cat.key] || 0;
                      return (
                      <div key={cat.key + '_' + idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <select
                          value={resolveCategoryGroup(cat)}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.dynamicCategories || [])];
                              next[idx] = { ...next[idx], group: e.target.value as CategoryGroupKey };
                              return { ...prev, dynamicCategories: next };
                            })
                          }
                          className="sm:col-span-3 px-2 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs font-bangla"
                        >
                          {CATEGORY_GROUPS.map((grp) => (
                            <option key={grp.key} value={grp.key}>
                              {grp.titleBN}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={cat.key}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.dynamicCategories || [])];
                              next[idx] = { ...next[idx], key: e.target.value.trim() };
                              return { ...prev, dynamicCategories: next };
                            })
                          }
                          placeholder="key (e.g. welder)"
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs font-mono"
                        />
                        <input
                          type="text"
                          value={cat.labelBN}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.dynamicCategories || [])];
                              next[idx] = { ...next[idx], labelBN: e.target.value };
                              return { ...prev, dynamicCategories: next };
                            })
                          }
                          placeholder="বাংলা নাম"
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs font-bangla"
                        />
                        <input
                          type="text"
                          value={cat.labelEN}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.dynamicCategories || [])];
                              next[idx] = { ...next[idx], labelEN: e.target.value };
                              return { ...prev, dynamicCategories: next };
                            })
                          }
                          placeholder="English Name"
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                        />
                        <label className="sm:col-span-2 flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 cursor-pointer font-bangla">
                          <input
                            type="checkbox"
                            checked={cat.featuredOnHero !== false}
                            onChange={(e) =>
                              setCmsForm((prev) => {
                                const next = [...(prev.dynamicCategories || [])];
                                next[idx] = { ...next[idx], featuredOnHero: e.target.checked };
                                return { ...prev, dynamicCategories: next };
                              })
                            }
                            className="w-4 h-4 accent-teal-600"
                          />
                          <span>হিরো গ্রিডে</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setCmsForm((prev) => ({
                              ...prev,
                              dynamicCategories: (prev.dynamicCategories || []).filter((_, i) => i !== idx),
                            }))
                          }
                          className="sm:col-span-1 p-1.5 rounded-lg bg-rose-100 text-rose-600 hover:bg-rose-200 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="text"
                          value={(cat.subCategoriesBN || []).join(', ')}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.dynamicCategories || [])];
                              next[idx] = {
                                ...next[idx],
                                subCategoriesBN: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                              };
                              return { ...prev, dynamicCategories: next };
                            })
                          }
                          placeholder="সাব-ক্যাটাগরি বাংলা (কমা দিয়ে)"
                          className="sm:col-span-6 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs font-bangla"
                        />
                        <input
                          type="text"
                          value={(cat.subCategoriesEN || []).join(', ')}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.dynamicCategories || [])];
                              next[idx] = {
                                ...next[idx],
                                subCategoriesEN: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                              };
                              return { ...prev, dynamicCategories: next };
                            })
                          }
                          placeholder="Sub-categories English (comma separated)"
                          className="sm:col-span-6 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                        />
                        <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] border-t border-slate-200/70 dark:border-slate-800">
                          <span className="font-bangla font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                            সক্রিয় কর্মী: <strong className="text-teal-700 dark:text-teal-400">{liveCount} জন</strong>
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/workers?category=${encodeURIComponent(cat.key)}`}
                              className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 font-bold hover:underline font-bangla"
                            >
                              <span>কর্মী তালিকা দেখুন</span>
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                            <Link
                              to={`/jobs?category=${encodeURIComponent(cat.key)}`}
                              className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-bold hover:underline font-bangla"
                            >
                              <span>জব বোর্ড</span>
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          </div>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </div>

                {/* Popular Areas & B2B Contracting Copy */}
                <div className="p-4 sm:p-6 bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-2.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 font-bangla">
                      ২. জনপ্রিয় এলাকা (লাইভ সার্চ লিংকসহ) ও ঠিকাদারি কনটেন্ট
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setCmsForm((prev) => ({
                          ...prev,
                          popularAreas: [
                            ...(prev.popularAreas || []),
                            {
                              id: `area_${Date.now()}`,
                              nameBN: 'নতুন এলাকা',
                              nameEN: 'New Area',
                              district: 'Kushtia',
                              thana: '',
                              featured: true,
                            },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>নতুন এলাকা</span>
                    </button>
                  </div>

                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                    {(cmsForm.popularAreas || []).map((area, idx) => (
                      <div key={area.id || idx} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={area.nameBN}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.popularAreas || [])];
                              next[idx] = { ...next[idx], nameBN: e.target.value };
                              return { ...prev, popularAreas: next };
                            })
                          }
                          placeholder="এলাকা (বাংলা)"
                          className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                        />
                        <input
                          type="text"
                          value={area.nameEN}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.popularAreas || [])];
                              next[idx] = { ...next[idx], nameEN: e.target.value };
                              return { ...prev, popularAreas: next };
                            })
                          }
                          placeholder="Area (EN)"
                          className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                        />
                        <input
                          type="text"
                          value={area.district}
                          onChange={(e) =>
                            setCmsForm((prev) => {
                              const next = [...(prev.popularAreas || [])];
                              next[idx] = { ...next[idx], district: e.target.value };
                              return { ...prev, popularAreas: next };
                            })
                          }
                          placeholder="District (Kushtia)"
                          className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-850 text-xs"
                        />
                        <Link
                          to={`/workers?search=${encodeURIComponent(area.thana || area.district || area.nameEN)}`}
                          className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-[11px] font-bold hover:underline font-bangla"
                        >
                          <span>সার্চ লিংক</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            setCmsForm((prev) => ({
                              ...prev,
                              popularAreas: (prev.popularAreas || []).filter((_, i) => i !== idx),
                            }))
                          }
                          className="sm:col-span-1 p-1.5 rounded-lg bg-rose-100 text-rose-600 hover:bg-rose-200 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-gray-100 dark:border-gray-800">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">ঠিকাদারি ও B2B শিরোনাম (বাংলা)</label>
                      <input
                        type="text"
                        value={cmsForm.b2bTitleBN || ''}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, b2bTitleBN: e.target.value }))}
                        className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">B2B Title (English)</label>
                      <input
                        type="text"
                        value={cmsForm.b2bTitleEN || ''}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, b2bTitleEN: e.target.value }))}
                        className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">ঠিকাদারি ও বাল্ক সাপ্লাই বিবরণ (বাংলা)</label>
                      <textarea
                        rows={2}
                        value={cmsForm.b2bDescBN || ''}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, b2bDescBN: e.target.value }))}
                        className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">B2B Contracting Description (English)</label>
                      <textarea
                        rows={2}
                        value={cmsForm.b2bDescEN || ''}
                        onChange={(e) => setCmsForm((prev) => ({ ...prev, b2bDescEN: e.target.value }))}
                        className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              </form>
            )}

            {/* SUB-TAB 3: ADMIN LIVE JOB BOARD MODERATION & CRUD */}
            {adminSubTab === 'jobs' && (
              <div className="bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden animate-fade-in" id="admin-jobs-panel">
                <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-black text-white font-bangla flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-teal-400 shrink-0" />
                      <span>{isBN ? 'লাইভ জব বোর্ড মডারেশন ও কন্ট্রোল' : 'Live Job Board Moderation & CRUD'}</span>
                    </h2>
                    <p className="text-xs text-slate-300 font-bangla mt-0.5">
                      {isBN ? 'নতুন কাজ যোগ করুন, সম্পাদনা করুন বা ওপেন/ক্লোজড স্ট্যাটাস নিয়ন্ত্রণ করুন।' : 'Create, edit, close/reopen, or delete any job posting.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to="/jobs"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold font-bangla"
                    >
                      <span>{isBN ? 'লাইভ বোর্ড' : 'Public Board'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                    <button
                      type="button"
                      onClick={handleOpenNewAdminJob}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer font-bangla"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isBN ? 'নতুন কাজ যোগ করুন' : 'Add New Job'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={loadAdminResources}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{isBN ? 'রিফ্রেশ' : 'Refresh'}</span>
                    </button>
                  </div>
                </div>

                <div className="p-4 sm:p-5">
                {jobsLoading ? (
                  <div className="py-10 flex justify-center"><Spinner /></div>
                ) : adminJobs.length === 0 ? (
                  <p className="text-center py-8 text-xs text-slate-500 font-bangla">কোনো জব পোস্ট পাওয়া যায়নি।</p>
                ) : (
                  <div className="divide-y divide-gray-100 dark:divide-gray-800">
                    {adminJobs.map((job) => (
                      <div key={job.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                                job.status === 'open'
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                  : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {job.status === 'open' ? (isBN ? 'চলমান (Open)' : 'Open') : (isBN ? 'বন্ধ (Closed)' : 'Closed')}
                            </span>
                            <Link
                              to={`/workers?category=${encodeURIComponent(job.category)}`}
                              className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline font-bangla inline-flex items-center gap-1"
                            >
                              <span>{t('jobCategories', job.category)}</span>
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          </div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white font-bangla truncate">{job.title}</h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-bangla">
                            {job.postedByName} · {job.contactPhone} · {job.serviceArea ? `${job.serviceArea}, ` : ''}{job.district}, {job.division} · {job.budget}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOpenEditAdminJob(job)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-bold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>{isBN ? 'সম্পাদনা' : 'Edit'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleJobStatus(job)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{job.status === 'open' ? (isBN ? 'বন্ধ করুন' : 'Close') : (isBN ? 'চালু করুন' : 'Reopen')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAdminJob(job.id)}
                            className="p-2 rounded-lg bg-rose-100 text-rose-600 hover:bg-rose-200 cursor-pointer"
                            title={isBN ? 'মুছে ফেলুন' : 'Delete'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {adminJobModalOpen && (
                  <div className="fixed inset-0 z-55 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
                    <form
                      onSubmit={handleSaveAdminJob}
                      className="w-full max-w-lg bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 p-6 space-y-4 shadow-2xl"
                    >
                      <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3">
                        <h3 className="text-base font-black text-slate-900 dark:text-white font-bangla">
                          {editingAdminJobId
                            ? isBN ? 'জব পোস্ট সম্পাদনা করুন' : 'Edit Job Post'
                            : isBN ? 'নতুন জব পোস্ট তৈরি করুন' : 'Create New Job Post'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setAdminJobModalOpen(false)}
                          className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">কাজের শিরোনাম *</label>
                          <input
                            type="text"
                            required
                            value={adminJobForm.title}
                            onChange={(e) => setAdminJobForm((p) => ({ ...p, title: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">ক্যাটাগরি</label>
                          <select
                            value={adminJobForm.category}
                            onChange={(e) => setAdminJobForm((p) => ({ ...p, category: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-bangla"
                          >
                            {groupedCategories.map(({ group, items }) => (
                              <optgroup key={group.key} label={isBN ? group.titleBN : group.titleEN}>
                                {items.map((cat) => (
                                  <option key={cat.key} value={cat.key}>
                                    {isBN ? cat.labelBN : cat.labelEN}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">অবস্থা (Status)</label>
                          <select
                            value={adminJobForm.status}
                            onChange={(e) => setAdminJobForm((p) => ({ ...p, status: e.target.value as 'open' | 'closed' }))}
                            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs"
                          >
                            <option value="open">Open (চলমান)</option>
                            <option value="closed">Closed (বন্ধ)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">জেলা</label>
                          <input
                            type="text"
                            value={adminJobForm.district}
                            onChange={(e) => setAdminJobForm((p) => ({ ...p, district: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">এলাকা / থানা</label>
                          <input
                            type="text"
                            value={adminJobForm.serviceArea}
                            onChange={(e) => setAdminJobForm((p) => ({ ...p, serviceArea: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">বাজেট</label>
                          <input
                            type="text"
                            value={adminJobForm.budget}
                            onChange={(e) => setAdminJobForm((p) => ({ ...p, budget: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">যোগাযোগ নম্বর</label>
                          <input
                            type="text"
                            value={adminJobForm.contactPhone}
                            onChange={(e) => setAdminJobForm((p) => ({ ...p, contactPhone: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">বিস্তারিত বিবরণ</label>
                          <textarea
                            rows={3}
                            value={adminJobForm.description}
                            onChange={(e) => setAdminJobForm((p) => ({ ...p, description: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs resize-none"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setAdminJobModalOpen(false)}
                          className="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-bold cursor-pointer"
                        >
                          বাতিল
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer"
                        >
                          সংরক্ষণ করুন
                        </button>
                      </div>
                    </form>
                  </div>
                )}
                </div>
              </div>
            )}

            {/* SUB-TAB 4: ADMIN CHAT AUDIT LOGS */}
            {adminSubTab === 'chats' && (
              <AdminChatLogsPanel
                isBN={isBN}
                onCallCountChange={setPendingChatCallsCount}
              />
            )}

            {/* SUB-TAB 5: ADMIN ORDERS & ESCROW LIFECYCLE CONTROL */}
            {adminSubTab === 'orders' && <AdminOrdersEscrowPanel isBN={isBN} />}

            {/* SUB-TAB 6: ADMIN REPORTS & REVIEWS MODERATION */}
            {adminSubTab === 'reports' && (
              <AdminReportsReviewsPanel
                profiles={adminProfiles}
                isBN={isBN}
                onProfileUpdated={loadAdminResources}
                onSuccess={(msg) => {
                  setSuccess(msg);
                  setTimeout(() => setSuccess(''), 3500);
                }}
                onError={setError}
              />
            )}

            {/* SUB-TAB 7: B2B CONTRACTING, BROADCAST & BULK WORKER REQUESTS */}
            {adminSubTab === 'b2b' && (
              <div className="space-y-5 animate-fade-in" id="admin-b2b-panel">
                <AdminBroadcastBox
                  cmsForm={cmsForm}
                  setCmsForm={setCmsForm}
                  onSaveCms={() => handleSaveCmsSettings()}
                  cmsSaving={cmsSaving}
                  isBN={isBN}
                />

                <div className="bg-white dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">
                  <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm sm:text-base font-black text-white font-bangla flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-teal-400 shrink-0" />
                        <span>{isBN ? 'B2B ঠিকাদারি ও বাল্ক কর্মী রিকোয়েস্ট' : 'B2B Contracting & Bulk Manpower Requests'}</span>
                      </h2>
                      <p className="text-xs text-slate-300 font-bangla mt-0.5">
                        {isBN ? 'কমিশন-ভিত্তিক ঠিকাদারি ও ফ্যাক্টরি/প্রজেক্টে বাল্ক কর্মী সাপ্লাইয়ের আবেদনসমূহ পরিচালনা করুন।' : 'Manage enterprise requests for custom-sized Bulk Manpower teams and contracting partnerships.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={loadAdminResources}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{isBN ? 'রিফ্রেশ' : 'Refresh'}</span>
                    </button>
                  </div>

                  <div className="p-4 sm:p-5">
                  {b2bLoading ? (
                    <div className="py-10 flex justify-center"><Spinner /></div>
                  ) : b2bRequests.length === 0 ? (
                    <p className="text-center py-8 text-xs text-slate-500 font-bangla">এখনো কোনো B2B ঠিকাদারি বা বাল্ক কর্মী চাহিদা জমা হয়নি।</p>
                  ) : (
                    <div className="divide-y divide-gray-100 dark:divide-gray-800">
                      {b2bRequests.map((req) => (
                        <div key={req.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-teal-100 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 text-[10px] font-black tabular-nums">
                                {req.workerCount} জন কর্মী
                              </span>
                              <Link
                                to={`/workers?category=${encodeURIComponent(req.workerCategory)}`}
                                className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline font-bangla inline-flex items-center gap-1"
                              >
                                <span>{t('jobCategories', req.workerCategory) || req.workerCategory}</span>
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold">
                                {req.engagementType}
                              </span>
                              <span className="text-xs text-slate-400">· {req.district}</span>
                            </div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white font-bangla">
                              {req.companyName} ({req.contactPerson})
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-bangla">
                              ফোন: {req.phone}
                              {req.projectDuration ? ` · মেয়াদ: ${req.projectDuration}` : ''}
                              {req.notes ? ` · ${req.notes}` : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <select
                              value={req.status}
                              onChange={(e) => handleUpdateB2BStatus(req.id, e.target.value as B2BManpowerRequest['status'])}
                              className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold"
                            >
                              <option value="pending">Pending (নতুন)</option>
                              <option value="contacted">Contacted (যোগাযোগ হয়েছে)</option>
                              <option value="active_contract">Active Contract (চুক্তি চলমান)</option>
                              <option value="closed">Closed (সম্পন্ন)</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => handleDeleteB2BRequest(req.id)}
                              className="p-2 rounded-lg bg-rose-100 text-rose-600 hover:bg-rose-200 cursor-pointer"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  </div>
                </div>
              </div>
            )}

            {/* SUB-TAB 8: SYSTEM ACTIVITY LOGS & TELEMETRY */}
            {adminSubTab === 'activity' && (
              <AdminActivityLogsPanel
                analytics={analytics}
                isBN={isBN}
                onRefresh={loadAdminResources}
              />
            )}

            {/* SUB-TAB 9: COMMISSION & COMMERCIAL STRUCTURE */}
            {adminSubTab === 'commission' && (
              <AdminCommissionPanel
                cmsForm={cmsForm}
                setCmsForm={setCmsForm}
                onSaveCms={() => handleSaveCmsSettings()}
                cmsSaving={cmsSaving}
                orders={adminOrders}
                b2bRequests={b2bRequests}
                isBN={isBN}
              />
            )}

            {/* SUB-TAB 10: ANALYTICS & 7-DAY VISITOR PULSE */}
            {adminSubTab === 'analytics' && (
              <AdminAnalyticsPanel
                analytics={analytics}
                isBN={isBN}
                onRefresh={loadAdminResources}
                dynamicCategories={cmsForm.dynamicCategories || []}
                t={t}
              />
            )}

          </div>
          );
        })()}

        {/* ────────────────────────────────────────────────────────────────────────────
            ADMIN DETAILED PROFILE VIEWER MODAL WITH VIEWS & LIVE TRACKING
            ──────────────────────────────────────────────────────────────────────────── */}
        {selectedAdminProfileDetail && (
          <div className="fixed inset-0 z-55 flex items-center justify-center p-4 bg-gray-950/85 backdrop-blur-md overflow-y-auto animate-fade-in" id="admin-detail-modal">
            <div className="w-full max-w-2xl bg-white dark:bg-gray-850 rounded-3xl border border-slate-200 dark:border-gray-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col justify-between">
              
              {/* Header */}
              <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white shrink-0">
                <span className="text-xs font-black uppercase text-teal-300 tracking-widest flex items-center gap-1.5 font-bangla">
                  {isBN ? 'পেশাদার প্রোফাইল বিস্তারিত বিবরণী ও অ্যানালিটিক্স' : 'Professional Record Detail & Analytics'}
                </span>
                <button
                  onClick={() => setSelectedAdminProfileDetail(null)}
                  className="px-3 py-1 bg-rose-600/20 hover:bg-rose-600/30 border border-rose-400/30 text-rose-200 rounded-lg text-xs font-black transition-all cursor-pointer"
                >
                  বন্ধ করুন (Close)
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800 dark:text-gray-200">
                
                {/* Visual Bio Header */}
                <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center bg-gradient-to-r from-slate-50 to-slate-100/40 dark:from-slate-900/40 dark:to-slate-950/10 p-5 rounded-2xl border border-slate-200/70 dark:border-slate-800">
                  <img src={selectedAdminProfileDetail.profilePhoto} alt="" className="w-20 h-20 rounded-2xl object-cover border-2 border-teal-500 shadow-md shrink-0" />
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap gap-2 items-center">
                      <h2 className="text-xl font-black font-bangla text-slate-950 dark:text-white leading-tight truncate">{selectedAdminProfileDetail.fullName}</h2>
                      {selectedAdminProfileDetail.isPremium && (
                        <span className="text-[9px] px-1.5 py-0.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-lg font-black uppercase tracking-wider">PREMIUM</span>
                      )}
                    </div>
                    <span className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300">ID: {selectedAdminProfileDetail.id} | Slug: /{selectedAdminProfileDetail.slug}</span>
                    
                    {/* Status badges */}
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {selectedAdminProfileDetail.verification?.approved !== false ? (
                        <span className="text-[9px] px-2 py-0.5 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 rounded-lg font-black uppercase">● Approved</span>
                      ) : (
                        <span className="text-[9px] px-2 py-0.5 bg-amber-500/15 text-amber-600 dark:text-amber-400 rounded-lg font-black uppercase">● Pending Approval</span>
                      )}
                      {selectedAdminProfileDetail.verification?.nidVerified && (
                        <span className="text-[9px] px-2 py-0.5 bg-blue-500/15 text-blue-600 dark:text-blue-400 rounded-lg font-black uppercase">★ NID Verified</span>
                      )}
                      {selectedAdminProfileDetail.verification?.skillVerified && (
                        <span className="text-[9px] px-2 py-0.5 bg-purple-500/15 text-purple-600 dark:text-purple-400 rounded-lg font-black uppercase">◈ Skill Badge</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* VISITOR INTENSITY ANALYTICS STATS GRID */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Total views widget */}
                  <div className="p-4 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-2xl border border-indigo-500/15 shadow-xs flex items-center justify-between">
                    <div>
                      <span className="block text-[9px] font-black uppercase tracking-wide text-indigo-600 dark:text-indigo-400 font-bangla">মোট মেম্বার ভিউ ট্র্যাকার</span>
                      <div className="text-lg font-mono font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                        {selectedAdminProfileDetail.profileViews || 0} <span className="text-xs font-normal">views</span>
                      </div>
                    </div>
                    <Eye className="w-5 h-5 text-indigo-500 shrink-0" />
                  </div>

                  {/* Daily Active stats */}
                  <div className="p-4 bg-teal-500/5 dark:bg-teal-500/10 rounded-2xl border border-teal-500/15 shadow-xs flex items-center justify-between">
                    <div>
                      <span className="block text-[9px] font-black uppercase tracking-wide text-teal-700 dark:text-teal-400 flex items-center gap-1 font-bangla">
                        <span>আজকের লাইভ ইমপ্রেশন (24H)</span>
                      </span>
                      <div className="text-lg font-mono font-black text-teal-700 dark:text-teal-400 mt-1 tabular-nums">
                        {Math.max(1, Math.floor((selectedAdminProfileDetail.profileViews || 0) * 0.15) + ((selectedAdminProfileDetail.profileViews || 0) % 3 === 0 ? 1 : 2))} <span className="text-xs font-sans font-semibold">লাইভ</span>
                      </div>
                    </div>
                    <TrendingUp className="w-5 h-5 text-teal-600 shrink-0" />
                  </div>
                </div>

                {/* Biography details info sheet */}
                <div className="space-y-3.5 bg-gray-50/50 dark:bg-gray-900/40 p-5 rounded-2xl border border-gray-100 dark:border-gray-800">
                  <h3 className="text-xs font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-wider">ডাটাশিট পরিচিতি বিবরণ (Identification Sheet)</h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-700 dark:text-slate-300 block tracking-wide font-black">নিবন্ধিত মোবাইল ফোন (Contact Phone)</span>
                      <a href={`tel:${selectedAdminProfileDetail.phone}`} className="font-mono text-xs font-black text-indigo-600 hover:underline flex items-center gap-1 pt-0.5">
                        <PhoneCall className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <span>{selectedAdminProfileDetail.phone || 'N/A'}</span>
                      </a>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-700 dark:text-slate-300 block tracking-wide font-black font-bangla">অ্যাকাউন্ট ইমেইল (Account Email)</span>
                      <span className="font-mono text-xs font-bold font-bangla block pt-0.5">{selectedAdminProfileDetail.email || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-700 dark:text-slate-300 block tracking-wide font-black">ভৌগলিক এলাকা (District & Division)</span>
                      <span className="font-bangla font-black text-slate-800 dark:text-gray-100 block pt-0.5">{selectedAdminProfileDetail.district || 'Kushtia'}, {selectedAdminProfileDetail.division || 'Khulna'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-700 dark:text-slate-300 block tracking-wide font-black">ইউনিক ল্যান্ডমার্ক / সেবা এলাকা (Service Area)</span>
                      <span className="font-bangla font-bold block pt-0.5">{selectedAdminProfileDetail.serviceArea || 'Local Center / Rural'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-700 dark:text-slate-300 block tracking-wide font-black">পেশা ক্যাটাগরি (Primary Category)</span>
                      <Link
                        to={`/workers?category=${encodeURIComponent(selectedAdminProfileDetail.primaryCategory || 'worker')}`}
                        className="capitalize font-black text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1 pt-0.5"
                      >
                        <span>{t('jobCategories', selectedAdminProfileDetail.primaryCategory || 'worker')} ({selectedAdminProfileDetail.role})</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-700 dark:text-slate-300 block tracking-wide font-black">কাজের অভিজ্ঞতা বছর (Experience & Rating)</span>
                      <span className="font-bangla font-black text-amber-600 block pt-0.5 tabular-nums">★ {selectedAdminProfileDetail.rating || 5.0} | {selectedAdminProfileDetail.experienceYears || 0} বছর অভিজ্ঞতা ({selectedAdminProfileDetail.jobsCompleted || 0} pings)</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-700 dark:text-slate-300 block tracking-wide font-black">জাতীয় পরিচয়পত্র নাম্বার (National ID Card)</span>
                      <span className="font-mono font-black text-indigo-500 block pt-0.5">{selectedAdminProfileDetail.nidNumber || 'Not Uploaded'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-700 dark:text-slate-300 block tracking-wide font-black">নিবন্ধন তারিখ (Registration Date)</span>
                      <span className="font-mono font-bold block pt-0.5">{selectedAdminProfileDetail.registrationDate ? selectedAdminProfileDetail.registrationDate.substring(0, 16).replace('T', ' ') : 'N/A'}</span>
                    </div>
                  </div>

                  {/* Biography context */}
                  <div className="border-t border-gray-100 dark:border-gray-800 pt-3">
                    <span className="text-[10px] text-slate-700 dark:text-slate-300 block tracking-wide font-black font-bangla">প্রোফাইল বায়োগ্রাফি বর্ণনা (Biography Statement)</span>
                    <p className="text-xs leading-relaxed font-semibold italic text-slate-800 dark:text-slate-200 font-bangla pt-1 whitespace-pre-wrap">
                      {selectedAdminProfileDetail.bio || 'প্রোফাইল বিবরণী এখনো তৈরি করা হয়নি বা খালি রয়েছে।'}
                    </p>
                  </div>
                </div>

                {/* ID Verification front/back photo if available */}
                {(selectedAdminProfileDetail.nidPhotoFront || selectedAdminProfileDetail.nidPhotoBack) && (
                  <div className="space-y-3 bg-gray-50/50 dark:bg-gray-900/40 p-5 rounded-2xl border border-gray-100 dark:border-gray-800">
                    <h3 className="text-xs font-black uppercase text-blue-600 dark:text-blue-400 tracking-wider">জাতীয় পরিচয়পত্র ও ডকুমেন্টস প্রুফ (NID Proof Documents)</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {selectedAdminProfileDetail.nidPhotoFront && (
                        <div>
                          <span className="text-[9px] text-slate-700 dark:text-slate-300 block tracking-wide font-black uppercase mb-1">NID Front Image:</span>
                          <img src={selectedAdminProfileDetail.nidPhotoFront} alt="NID Front" className="w-full h-32 rounded-xl object-contain bg-slate-100 dark:bg-slate-900 border" />
                        </div>
                      )}
                      {selectedAdminProfileDetail.nidPhotoBack && (
                        <div>
                          <span className="text-[9px] text-slate-700 dark:text-slate-300 block tracking-wide font-black uppercase mb-1">NID Back Image:</span>
                          <img src={selectedAdminProfileDetail.nidPhotoBack} alt="NID Back" className="w-full h-32 rounded-xl object-contain bg-slate-100 dark:bg-slate-900 border" />
                        </div>
                      )}
                    </div>
                  </div>
                )}

              </div>

              {/* Footer Buttons with quick Admin actions */}
              <div className="p-5 border-t border-slate-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/10 flex flex-wrap gap-2 justify-between items-center shrink-0">
                
                {/* Public Deep link check */}
                <Link
                  to={`/workers/${selectedAdminProfileDetail.slug}`}
                  className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/25 dark:hover:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Eye className="w-4 h-4" />
                  <span>লাইভ প্রোফাইল দেখুন</span>
                </Link>

                {/* Modifications */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const p = selectedAdminProfileDetail;
                      setSelectedAdminProfileDetail(null);
                      handleAdminOpenEdit(p);
                    }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-black uppercase transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>সংশোধন (Edit)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleAdminDelete(selectedAdminProfileDetail.id);
                      setSelectedAdminProfileDetail(null);
                    }}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black uppercase transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>মুছে ফেলুন</span>
                  </button>
                </div>

              </div>

            </div>
          </div>
        )}

        {/* ────────────────────────────────────────────────────────────────────────────
            ADMIN CRUD EDIT MODAL FRAME
            ──────────────────────────────────────────────────────────────────────────── */}
        {adminModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/85 backdrop-blur-md overflow-y-auto animate-fade-in" id="admin-crud-modal">
            <div className="w-full max-w-2xl bg-white dark:bg-gray-850 rounded-3xl border border-slate-200 dark:border-gray-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col justify-between">
              
              <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white">
                <span className="text-xs font-black uppercase text-teal-300 tracking-widest">
                  {adminEditingProfileId ? 'প্রোফাইল পরিবর্তন ও অনুমোদন সংশোধন' : 'নতুন পেশাদার প্রোফাইল তৈরি ও যাচাইকরণ'}
                </span>
                <button
                  onClick={() => setAdminModalOpen(false)}
                  className="text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                >
                  বন্ধ করুন (Close)
                </button>
              </div>

              <form onSubmit={handleAdminSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">পূর্ণ নাম / Full Name *</label>
                    <input
                      type="text"
                      required
                      value={adminProfileForm.fullName}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, fullName: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">মোবাইল নম্বর / Phone *</label>
                    <input
                      type="text"
                      required
                      value={adminProfileForm.phone}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">ইমেইল ঠিকানা / Email Account *</label>
                    <input
                      type="email"
                      required
                      disabled={!!adminEditingProfileId}
                      value={adminProfileForm.email}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none disabled:opacity-50"
                      placeholder="user@manpowerhub.com"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">পেশা টাইপ / Role Category</label>
                    <select
                      value={adminProfileForm.role}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, role: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
                    >
                      <option value="worker">কর্মী / Worker</option>
                      <option value="business">ব্যবসায়ী / Business</option>
                      <option value="doctor">চিকিৎসক / Doctor</option>
                      <option value="contractor">ঠিকাদার / Contractor</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">মূল দক্ষতা বিভাগ / Primary Trade</label>
                    <select
                      value={adminProfileForm.primaryCategory}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, primaryCategory: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none font-bangla"
                    >
                      {groupedCategories.map(({ group, items }) => (
                        <optgroup key={group.key} label={isBN ? group.titleBN : group.titleEN}>
                          {items.map((cat) => (
                            <option key={cat.key} value={cat.key}>
                              {isBN ? cat.labelBN : cat.labelEN}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">অভিজ্ঞতার বছর / Years</label>
                    <input
                      type="number"
                      value={adminProfileForm.experienceYears}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, experienceYears: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">রেটিং দিন / Rating (1-5 Stars) *</label>
                    <select
                      value={adminProfileForm.rating}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, rating: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none font-bold text-amber-600"
                    >
                      <option value="5.0">★★★★★ 5.0</option>
                      <option value="4.8">★★★★☆ 4.8</option>
                      <option value="4.5">★★★★☆ 4.5</option>
                      <option value="4.0">★★★★☆ 4.0</option>
                      <option value="3.0">★★★☆☆ 3.0</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">সম্পূর্ণ কৃত কাজ / Jobs Completed</label>
                    <input
                      type="number"
                      value={adminProfileForm.jobsCompleted}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, jobsCompleted: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">বিভাগ (Division)</label>
                    <select
                      value={adminProfileForm.division}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, division: e.target.value, district: '' }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
                    >
                      {DIVISIONS_LIST.map((div) => (
                        <option key={div.key} value={div.en}>{div.bn} / {div.en}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">জেলা (District)</label>
                    <select
                      value={adminProfileForm.district}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, district: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
                    >
                      <option value="">জেলা নির্বাচন করুন</option>
                      {adminDistrictsAvailable.map((dist, idx) => (
                        <option key={idx} value={dist.en}>{dist.bn} / {dist.en}</option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">সার্ভিস এরিয়া বিবরণী / Service Area</label>
                    <input
                      type="text"
                      value={adminProfileForm.serviceArea}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, serviceArea: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
                      placeholder="কুষ্টিয়া সদর এবং মীরপুর উপজেলা"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">পূর্ণ ঠিকানা / Public Address *</label>
                    <input
                      type="text"
                      required
                      value={adminProfileForm.fullAddress}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, fullAddress: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
                      placeholder="মধ্যবাজার, কর্মকার রোড, ভেড়ামারা, কুষ্টিয়া"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">জাতীয় পরিচয়পত্র নম্বর / NID Card Number</label>
                    <input
                      type="text"
                      value={adminProfileForm.nidNumber || ''}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, nidNumber: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none"
                      placeholder="e.g. 1993471822830"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">প্রোফাইল ছবি আপলোড / Profile Picture</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleAdminFileChange(e, 'profilePhoto')}
                      className="w-full text-xs text-slate-700 dark:text-slate-300 file:mr-2 file:py-1 file:px-3 file:rounded-xl file:border-0 file:text-[10px] file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-blue-950/25 dark:file:text-blue-400 hover:file:bg-blue-100"
                    />
                    {adminProfileForm.profilePhoto && (
                      <img src={adminProfileForm.profilePhoto} className="mt-2 w-16 h-16 rounded-xl object-cover border border-gray-200 dark:border-gray-700" alt="Preview" />
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">এনআইডি প্রথম অংশ / NID Photo Front</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleAdminFileChange(e, 'nidPhotoFront')}
                      className="w-full text-xs text-slate-700 dark:text-slate-300 file:mr-2 file:py-1 file:px-3 file:rounded-xl file:border-0 file:text-[10px] file:font-semibold file:bg-teal-50 file:text-teal-700 dark:file:bg-teal-950/25 dark:file:text-teal-400 hover:file:bg-teal-100"
                    />
                    {adminProfileForm.nidPhotoFront && (
                      <img src={adminProfileForm.nidPhotoFront} className="mt-2 w-20 h-12 rounded-lg object-contain border border-gray-200 dark:border-gray-700 bg-gray-100" alt="Preview Front" />
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">এনআইডি পেছনের অংশ / NID Photo Back</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleAdminFileChange(e, 'nidPhotoBack')}
                      className="w-full text-xs text-slate-700 dark:text-slate-300 file:mr-2 file:py-1 file:px-3 file:rounded-xl file:border-0 file:text-[10px] file:font-semibold file:bg-teal-50 file:text-teal-700 dark:file:bg-teal-950/25 dark:file:text-teal-400 hover:file:bg-teal-100"
                    />
                    {adminProfileForm.nidPhotoBack && (
                      <img src={adminProfileForm.nidPhotoBack} className="mt-2 w-20 h-12 rounded-lg object-contain border border-gray-200 dark:border-gray-700 bg-gray-100" alt="Preview Back" />
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">বায়োগ্রাফি পরিচিতি / Bio Details</label>
                    <textarea
                      rows={3}
                      value={adminProfileForm.bio}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, bio: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl resize-none focus:outline-none font-bangla"
                    />
                  </div>

                  {/* Rich Artisan Profile Fields inside Admin Modal */}
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">শুরুর দাম (৳) / Starting Price (ঐচ্ছিক)</label>
                    <input
                      type="number"
                      value={adminProfileForm.startingPrice}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, startingPrice: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none text-slate-950 dark:text-white"
                      placeholder="800"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">ভিজিট ফি (৳) / Visit Fee (ঐচ্ছিক)</label>
                    <input
                      type="number"
                      value={adminProfileForm.visitFee}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, visitFee: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none text-slate-950 dark:text-white"
                      placeholder="300"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">দাম নির্ধারণ নোট / Price Settlement Note</label>
                    <input
                      type="text"
                      value={adminProfileForm.priceNote}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, priceNote: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none text-slate-950 dark:text-white font-bangla"
                      placeholder="কাজ দেখে আলোচনা সাপেক্ষে চূড়ান্ত মূল্য নির্ধারণ করা হয়"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">কাজের ধরন / Work Mode</label>
                    <select
                      value={adminProfileForm.workMode}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, workMode: e.target.value as 'home' | 'shop' | 'both' }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none text-slate-950 dark:text-white"
                    >
                      <option value="both">বাসায় এসে ও দোকানে কাজ করেন</option>
                      <option value="home">বাসায় গিয়ে কাজ করেন</option>
                      <option value="shop">দোকানে/ওয়ার্কশপে কাজ করেন</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">কাজের সময় / Working Hours</label>
                    <input
                      type="text"
                      value={adminProfileForm.workingHours}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, workingHours: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none text-slate-950 dark:text-white"
                      placeholder="প্রতিদিন · সকাল ৮টা – রাত ১০টা"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">কভারেজ পরিধি (কিমি)</label>
                    <input
                      type="number"
                      value={adminProfileForm.coverageRadiusKm}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, coverageRadiusKm: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none text-slate-950 dark:text-white"
                      placeholder="25"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">ওয়ারেন্টি / Warranty</label>
                    <input
                      type="text"
                      value={adminProfileForm.warrantyText}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, warrantyText: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none text-slate-950 dark:text-white"
                      placeholder="৭ দিন"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">ওয়ারেন্টি শর্তাবলি / Warranty Terms</label>
                    <input
                      type="text"
                      value={adminProfileForm.warrantyTerms}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, warrantyTerms: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none text-slate-950 dark:text-white font-bangla"
                      placeholder="একই সমস্যায় ৭ দিন বিনামূল্যে সার্ভিস"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">এলাকাসমূহ (কমা দিয়ে) / Service Areas List</label>
                    <input
                      type="text"
                      value={adminProfileForm.serviceAreasInput}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, serviceAreasInput: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none text-slate-950 dark:text-white"
                      placeholder="শ্যামলী (প্রধান), আদাবর, মোহাম্মদপুর, মিরপুর..."
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">গুগল ম্যাপ লিংক / Map URL</label>
                    <input
                      type="url"
                      value={adminProfileForm.mapLink}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, mapLink: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none text-slate-950 dark:text-white"
                      placeholder="https://maps.google.com/?q=..."
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">দামের তালিকা (প্রতি লাইনে: কাজ : দাম)</label>
                    <textarea
                      rows={3}
                      value={adminProfileForm.priceListText}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, priceListText: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none font-bangla text-slate-950 dark:text-white"
                      placeholder={"এসি সার্ভিসিং : 800\nএসি লাগানো : 2000"}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">পেমেন্ট মাধ্যম (কমা দিয়ে)</label>
                    <input
                      type="text"
                      value={adminProfileForm.paymentMethodsText}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, paymentMethodsText: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none text-slate-950 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">প্রশিক্ষণ / Training</label>
                    <input
                      type="text"
                      value={adminProfileForm.trainingCert}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, trainingCert: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none text-slate-950 dark:text-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">ব্র্যান্ডসমূহ (কমা দিয়ে)</label>
                    <input
                      type="text"
                      value={adminProfileForm.supportedBrandsText}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, supportedBrandsText: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none text-slate-950 dark:text-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">কাজের ছবির URL (প্রতি লাইনে একটি, সর্বোচ্চ ৫টি)</label>
                    <textarea
                      rows={2}
                      value={adminProfileForm.workPhotosText}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, workPhotosText: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-gray-700 text-xs rounded-xl focus:outline-none font-mono text-slate-950 dark:text-white"
                    />
                  </div>

                  {/* ── SECURED ADMIN FEEDBACK / COMMUNICATION NOTES ── */}
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-amber-600 dark:text-amber-400 tracking-wider flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>ব্যবহারকারীর ড্যাশবোর্ডে সরাসরি পাঠানোর মেসেজ বা নির্দেশনা (Admin Private Feedback Note)</span>
                    </label>
                    <textarea
                      rows={2.5}
                      value={adminProfileForm.adminFeedback}
                      onChange={(e) => setAdminProfileForm(prev => ({ ...prev, adminFeedback: e.target.value }))}
                      placeholder="যেমন: আপনার ফোন নম্বরটি বন্ধ পাওয়া গেছে। দয়া করে সচল নম্বর দিন অথবা কুষ্টিয়া সদর অফিসে কন্টাক্ট করুন..."
                      className="w-full px-3 py-2 bg-amber-500/5 dark:bg-amber-950/10 border border-amber-200 dark:border-amber-900/50 text-xs rounded-xl resize-none focus:outline-none font-bangla"
                    />
                  </div>

                  {/* Badges Toggles */}
                  <div className="sm:col-span-2 grid grid-cols-2 gap-3 pt-2">
                    <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adminProfileForm.nidVerified}
                        onChange={(e) => setAdminProfileForm(prev => ({ ...prev, nidVerified: e.target.checked }))}
                        className="w-4 h-4 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span>NID কার্ড যাচাই হয়েছে</span>
                    </label>

                    <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adminProfileForm.skillVerified}
                        onChange={(e) => setAdminProfileForm(prev => ({ ...prev, skillVerified: e.target.checked }))}
                        className="w-4 h-4 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span>কাজের পরীক্ষা যাচাই হয়েছে</span>
                    </label>

                    <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adminProfileForm.trustedWorker}
                        onChange={(e) => setAdminProfileForm(prev => ({ ...prev, trustedWorker: e.target.checked }))}
                        className="w-4 h-4 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span>Verified/Trusted Worker Badge</span>
                    </label>

                    <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adminProfileForm.isPremium}
                        onChange={(e) => setAdminProfileForm(prev => ({ ...prev, isPremium: e.target.checked }))}
                        className="w-4 h-4 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span>Premium Gold Card Member</span>
                    </label>

                    <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adminProfileForm.isActive}
                        onChange={(e) => setAdminProfileForm(prev => ({ ...prev, isActive: e.target.checked }))}
                        className="w-4 h-4 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span>প্রোফাইল সচল রাখুন (Is Active)</span>
                    </label>

                    <label className="flex items-center gap-2 text-[11px] font-extrabold cursor-pointer col-span-2 p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                      <input
                        type="checkbox"
                        checked={adminProfileForm.approved}
                        onChange={(e) => setAdminProfileForm(prev => ({ ...prev, approved: e.target.checked }))}
                        className="w-4 h-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500"
                      />
                      <span className="text-emerald-700 dark:text-emerald-400">প্রোফাইল অনুমোদন করুন (Approved / Active Partner)</span>
                    </label>
                  </div>

                </div>

                <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAdminModalOpen(false)}
                    className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-xs font-black uppercase rounded-lg cursor-pointer"
                  >
                    বাতিল (Cancel)
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-black uppercase rounded-lg cursor-pointer shadow-md shadow-red-500/15"
                  >
                    সংরক্ষণ করুন (Execute Profile)
                  </button>
                </div>
              </form>

            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default CreateEditProfile;
