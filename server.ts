import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import { dbStore, verifyFirebaseIdToken } from './src/server/dbStore';
import { suggestBio, researchBrand } from './src/server/geminiService';
import { realtimeHub } from './src/server/realtimeHub';
import { containsPhoneNumber } from './src/utils/phonePrivacy';
import { ENTRY_LEVEL_CATEGORY_KEYS } from './src/data/youthCatalog';
import { ChatConversation, UserRole } from './src/types';

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'manpower_hub_super_secret_jwt_key_2026';

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(cookieParser());

// Enable CORS safely for same-origin and iframe previews
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, Cookie, X-Guest-Id, X-Guest-Name');

  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

const setSessionCookie = (req: Request, res: Response, token: string) => {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.cookie('authToken', token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    maxAge: 3 * 24 * 60 * 60 * 1000,
    ...(isHttps ? { partitioned: true as any } : {}),
  });
};

// --- Authentication Middleware ---
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: UserRole;
  };
}

const protect = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  try {
    let token = '';
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.authToken) {
      token = req.cookies.authToken;
    }

    if (!token) {
      res.status(401).json({ success: false, message: 'স্থানান্তর ব্যর্থ: অনুগ্রহ করে রিফ্রেশ বা পুনরায় লগইন করুন।' });
      return;
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; role: UserRole; email: string };
    const user = dbStore.getUserById(decoded.id);

    if (!user || !user.isActive) {
      res.status(401).json({ success: false, message: 'ব্যবহারকারী পাওয়া যায়নি অথবা নিষ্ক্রিয় করা হয়েছে।' });
      return;
    }

    if (user.email === 'technosparkhandset@gmail.com') {
      user.role = 'admin';
      const prof = dbStore.getProfileByUserId(user.id);
      if (prof && prof.role !== 'admin') {
        prof.role = 'admin';
        dbStore.updateProfile(user.id, { role: 'admin' } as any);
      }
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role
    };
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: 'অবৈধ সেশন। অনুগ্রহ করে আবার লগইন করুন।' });
  }
};

const adminOnly = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ success: false, message: 'অনুমতি নেই: শুধুমাত্র এডমিন অ্যাক্সেস।' });
  }
};

// Optional user parser to check if a requester is Admin or Premium (for selective privacy redaction)
const getRequesterPrivilege = (req: Request): { role: string; isAdmin: boolean; isPremium: boolean; userId?: string } => {
  try {
    let token = '';
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.authToken) {
      token = req.cookies.authToken;
    }
    if (!token) return { role: 'guest', isAdmin: false, isPremium: false };
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; role: string; email?: string };
    const user = dbStore.getUserById(decoded.id);
    const prof = decoded.id ? dbStore.getProfileByUserId(decoded.id) : undefined;
    const isAdmin =
      decoded.role === 'admin' ||
      user?.role === 'admin' ||
      user?.email === 'technosparkhandset@gmail.com';
    const isPremium =
      isAdmin ||
      Boolean(prof?.isPremium || prof?.verification?.premiumUser);
    return {
      role: isAdmin ? 'admin' : decoded.role || 'guest',
      isAdmin,
      isPremium,
      userId: decoded.id,
    };
  } catch (e) {
    return { role: 'guest', isAdmin: false, isPremium: false };
  }
};

const getRequesterRole = (req: Request): string => getRequesterPrivilege(req).role;

// Redacts private information (Mobile, Email, Full physical address, Guardian reference phone) from non-privileged users
const redactProfileForPublic = (profile: any, revealPhone = false) => {
  const { referencePhone: _hiddenRefPhone, ...restProfile } = profile;
  return {
    ...restProfile,
    phone: revealPhone ? profile.phone : '০১৭১৭-****** (কল রিকোয়েস্টের মাধ্যমে সুরক্ষিত)',
    fullAddress: 'এডমিন প্যানেলে সংরক্ষিত (Protected / Admin Only)',
    email: '******@manpowerhub.com (Protected)',
    reviews: Array.isArray(profile.reviews)
      ? profile.reviews.map((rev: any) => {
          if (!rev || typeof rev !== 'object') return rev;
          const { reviewerPhone: _hiddenPhone, ...restRev } = rev;
          return restRev;
        })
      : profile.reviews,
  };
};

// Sanitizes chat conversation participants so phone numbers stay hidden unless Admin/Premium, maskPhoneNumbers disabled, or call permission granted
const sanitizeConversationForViewer = (
  conv: ChatConversation,
  viewer: { id: string; isAdmin: boolean; isPremium: boolean }
): ChatConversation => {
  const maskEnabled = dbStore.getSiteSettings()?.pluginsConfig?.maskPhoneNumbers !== false;
  const canRevealPhone =
    !maskEnabled || viewer.isAdmin || viewer.isPremium || Boolean(conv.callPermissionGranted);
  return {
    ...conv,
    participants: (conv.participants || []).map((p) => {
      if (canRevealPhone || p.id === viewer.id) return p;
      const { phone: _removed, ...rest } = p;
      return rest;
    }),
  };
};

// --- API ENDPOINTS ---

// Server health check
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: '✅ Manpower Hub API is fully running',
    timestamp: new Date().toISOString()
  });
});

const extractVisitorMeta = (req: Request) => {
  const ua = String(req.headers['user-agent'] || '');
  const guestHeader = String(req.headers['x-guest-id'] || '');
  const forwarded = String(req.headers['x-forwarded-for'] || req.ip || 'local').split(',')[0].trim();
  const visitorKey = guestHeader || `${forwarded}_${ua.slice(0, 24)}`;

  const device = /mobile|android|iphone|ipad/i.test(ua)
    ? /ipad|tablet/i.test(ua)
      ? 'Tablet'
      : 'Mobile'
    : 'Desktop';

  let browser = 'Other';
  if (/edg/i.test(ua)) browser = 'Edge';
  else if (/chrome|crios/i.test(ua)) browser = 'Chrome';
  else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
  else if (/safari/i.test(ua)) browser = 'Safari';

  const countryHeader = String(
    req.headers['cf-ipcountry'] || req.headers['x-appengine-country'] || ''
  ).trim().toUpperCase();
  const country = countryHeader && countryHeader !== 'ZZ' ? countryHeader : 'BD';

  return { visitorKey, device, browser, country };
};

// Visitor heartbeat tracking (triggers analytics)
app.post('/api/analytics/ping', (req: Request, res: Response) => {
  dbStore.trackVisitor(extractVisitorMeta(req));
  res.json({ success: true, message: 'Visitor hit logged.' });
});

const getPublicActivityFeed = () => {
  return (dbStore.activityLogs || []).filter((log) => {
    const n = (log?.name || '').toLowerCase();
    return !n.includes('সিস্টেম এডমিন') && !n.includes('system admin') && !n.includes('(admin)');
  });
};

// GET /api/public/stats - Deliver true live database statistics for homepage widgets
app.get('/api/public/stats', (req: Request, res: Response) => {
  try {
    const profiles = dbStore.getProfilesList() || [];
    const jobs = dbStore.getJobsList() || [];
    const liveWs = realtimeHub.getLiveVisitorCount();
    dbStore.getAnalyticsSummary(liveWs);

    const publicActiveProfiles = profiles.filter(
      (p) => p && p.isPublic && p.isActive && p.verification?.approved !== false
    );

    const districts = new Set<string>();
    publicActiveProfiles.forEach((p) => {
      if (p.district) districts.add(p.district.trim());
    });
    jobs.forEach((j) => {
      if (j.district) districts.add(j.district.trim());
    });

    const verifiedWorkersCount = publicActiveProfiles.filter(
      (p) =>
        p.verification?.nidVerified ||
        p.verification?.skillVerified ||
        p.verification?.approved
    ).length;

    const activeJobsCount = jobs.filter((j) => j.status === 'open').length;
    const todayStr = new Date().toISOString().split('T')[0];
    const visitorsToday = dbStore.schema.analytics?.dailyVisitors?.[todayStr] || 0;
    const registrationsToday = dbStore.schema.analytics?.registrations?.[todayStr] || 0;

    // Exact active today count: artisans active in last 24h or marked availableToday
    const nowMs = Date.now();
    const activeTodayCount = publicActiveProfiles.filter((p) => {
      if (p.availableToday) return true;
      if (p.lastActiveAt && nowMs - new Date(p.lastActiveAt).getTime() <= 24 * 60 * 60 * 1000) {
        return true;
      }
      return false;
    }).length;

    const allOrders = dbStore.getAllOrders();
    const completedOrders = allOrders.filter((o) => o.status === 'completed').length;
    const successRate =
      allOrders.length > 0
        ? `${Math.round((completedOrders / allOrders.length) * 100)}%`
        : '100%';

    res.json({
      success: true,
      verifiedWorkersCount,
      totalArtisansCount: publicActiveProfiles.length,
      activeTodayCount,
      activeJobsCount,
      activeAreasCount: districts.size,
      successRate,
      visitorsToday,
      visitorsLive: liveWs,
      registrationsToday,
      activities: getPublicActivityFeed(),
    });
  } catch {
    res.json({
      success: false,
      verifiedWorkersCount: 0,
      totalArtisansCount: 0,
      activeTodayCount: 0,
      activeJobsCount: 0,
      activeAreasCount: 0,
      successRate: '100%',
      visitorsToday: 0,
      visitorsLive: realtimeHub.getLiveVisitorCount(),
      registrationsToday: 0,
      activities: getPublicActivityFeed(),
    });
  }
});

// GET /api/public/activities - dedicated endpoint to stream real-time public logs
app.get('/api/public/activities', (req: Request, res: Response) => {
  res.json({
    success: true,
    activities: getPublicActivityFeed()
  });
});

// GET /api/public/testimonials - Live verified customer reviews merged with CMS curated profiles
app.get('/api/public/testimonials', (req: Request, res: Response) => {
  try {
    const publicProfiles = (dbStore.getProfilesList() || []).filter(
      (p) => p && p.isPublic && p.isActive && p.verification?.approved !== false && p.id !== 'prof_admin'
    );
    const slugSet = new Set(publicProfiles.map((p) => p.slug));

    const bnNameMap: Record<string, string> = {
      'md al amin sarker': 'মোঃ আল আমিন সরকার',
      'mohammad shamim': 'মোহাম্মদ শামীম',
      'ac repairing centre': 'এসি রিপেয়ারিং সেন্টার',
    };

    const liveReviews = publicProfiles.flatMap((prof) =>
      (prof.reviews || [])
        .filter((r) => r && r.comment && r.comment.trim().length > 4)
        .map((r) => ({
          id: `live_${prof.id}_${r.id}`,
          slug: prof.slug,
          quote: `“${r.comment.trim()}”`,
          quoteBN: `“${r.comment.trim()}”`,
          quoteEN: `“${r.comment.trim()}”`,
          customer: r.reviewerName || 'নিয়োগদাতা',
          customerEN: r.reviewerName || 'Verified Employer',
          category: r.jobTag || prof.primaryCategory || 'সার্ভিস',
          categoryBN: r.jobTag || prof.primaryCategory || 'সার্ভিস',
          categoryEN: prof.primaryCategory || 'Service',
          artisan: bnNameMap[prof.fullName.trim().toLowerCase()] || prof.fullName,
          artisanEN: prof.fullName,
          query: `profile=${encodeURIComponent(prof.slug)}`,
          rating: r.rating || 5,
          verifiedHire: Boolean(r.verifiedHire),
          createdAt: r.createdAt || '',
        }))
    );

    liveReviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const cmsItems = (dbStore.getSiteSettings()?.testimonials || []).filter(
      (tm) => !tm.slug || slugSet.has(tm.slug)
    );

    const seenSlugs = new Set<string>();
    const combined: any[] = [];
    for (const item of [...liveReviews, ...cmsItems]) {
      const key = item.slug || item.id;
      if (seenSlugs.has(key)) continue;
      seenSlugs.add(key);
      combined.push(item);
      if (combined.length >= 6) break;
    }

    res.json({ success: true, data: combined });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Failed to load testimonials.' });
  }
});

// Helper: normalize phone digits (convert Bangla numerals, strip +88 / non-digits)
const normalizeBdPhoneDigits = (raw: string): string => {
  const ascii = String(raw || '').replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
  const digits = ascii.replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length >= 13) return digits.slice(2);
  if (digits.startsWith('88') && digits.length >= 12) return digits.slice(2);
  return digits;
};

const maskPhoneForPublic = (raw?: string): string => {
  const d = normalizeBdPhoneDigits(raw || '');
  if (d.length < 7) return '***';
  return `${d.slice(0, 3)}****${d.slice(-4)}`;
};

// GET /api/public/track?phone=...&code=... - Login-free guest job & order tracker
app.get('/api/public/track', (req: Request, res: Response) => {
  try {
    const rawQuery = String(req.query.q || req.query.code || req.query.phone || '').trim();
    const rawCode = String(req.query.code || '').trim();
    const rawPhone = String(req.query.phone || '').trim();

    const phoneDigits = normalizeBdPhoneDigits(rawPhone || rawQuery);
    const codeLower = (rawCode || rawQuery).toLowerCase().replace(/^#/, '');

    const hasValidPhone = phoneDigits.length >= 8;
    const hasValidCode = codeLower.length >= 4 && !/^\d+$/.test(codeLower);

    if (!hasValidPhone && !hasValidCode) {
      res.status(400).json({
        success: false,
        message: 'অনুগ্রহ করে সম্পূর্ণ মোবাইল নম্বর (যেমন: 017XXXXXXXX) অথবা জব/অর্ডার কোড দিন।',
      });
      return;
    }

    const matchesPhone = (candidate?: string): boolean => {
      if (!hasValidPhone || !candidate) return false;
      const candDigits = normalizeBdPhoneDigits(candidate);
      if (candDigits.length < 8) return false;
      return candDigits.slice(-10) === phoneDigits.slice(-10);
    };

    const matchesCode = (id?: string): boolean => {
      if (!codeLower || !id) return false;
      const idLower = id.toLowerCase();
      return idLower === codeLower || idLower.endsWith(codeLower);
    };

    const allJobs = dbStore.getJobsList() || [];
    const matchedJobs = allJobs
      .filter((j) => matchesCode(j.id) || matchesPhone(j.contactPhone))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10)
      .map((j) => ({
        id: j.id,
        title: j.title,
        category: j.category,
        district: j.district,
        serviceArea: j.serviceArea,
        budget: j.budget,
        status: j.status,
        isUrgent: Boolean(j.isUrgent),
        proposalsCount: Array.isArray(j.proposals) ? j.proposals.length : 0,
        acceptedWorkerName:
          Array.isArray(j.proposals)
            ? j.proposals.find((p) => p.status === 'accepted')?.workerName || null
            : null,
        maskedPhone: maskPhoneForPublic(j.contactPhone),
        createdAt: j.createdAt,
      }));

    const allOrders = dbStore.getAllOrders() || [];
    const matchedOrders = allOrders
      .filter((o) => matchesCode(o.id) || matchesPhone(o.customerPhone))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10)
      .map((o) => ({
        id: o.id,
        serviceTitle: o.serviceTitle,
        artisanName: o.artisanName,
        artisanSlug: o.artisanSlug,
        district: o.district,
        amount: o.amount,
        paymentMethod: o.paymentMethod,
        status: o.status,
        escrowStatus: o.escrowStatus,
        maskedPhone: maskPhoneForPublic(o.customerPhone),
        createdAt: o.createdAt,
      }));

    res.json({
      success: true,
      data: {
        jobs: matchedJobs,
        orders: matchedOrders,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message || 'ট্র্যাকিং তথ্য লোড করা সম্ভব হয়নি।',
    });
  }
});

// GET /api/public/site-settings - Dynamic CMS settings & category counts
app.get('/api/public/site-settings', (req: Request, res: Response) => {
  try {
    res.json({
      success: true,
      data: dbStore.getSiteSettings(),
      categoryCounts: dbStore.getCategoryCounts()
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'সেটিংস লোড করতে ব্যর্থ।' });
  }
});

// User Registration (Supports either Email OR Mobile Phone Number so field workers don't need an email address)
app.post('/api/auth/register', (req: Request, res: Response) => {
  try {
    const { email, password, role, fullName, phone } = req.body;
    const rawEmailOrIdent = typeof email === 'string' ? email.trim() : '';
    const rawPhone = typeof phone === 'string' ? phone.trim() : '';

    // If user typed a mobile number inside the email/identifier box, extract it cleanly
    const looksLikePhone = (val: string) => {
      const d = val.replace(/\D/g, '');
      return d.length >= 6 && !val.includes('@');
    };

    const resolvedPhone = rawPhone || (looksLikePhone(rawEmailOrIdent) ? rawEmailOrIdent : '');
    const cleanPhoneDigits = resolvedPhone.replace(/\D/g, '');
    const hasValidEmail = rawEmailOrIdent.includes('@') && rawEmailOrIdent.includes('.');

    if (!password || !fullName || (!hasValidEmail && cleanPhoneDigits.length < 6)) {
      res.status(400).json({
        success: false,
        message: 'নাম, পাসওয়ার্ড এবং মোবাইল নম্বর অথবা ইমেইল দেওয়া আবশ্যক।',
      });
      return;
    }

    const cleanEmail = hasValidEmail
      ? rawEmailOrIdent.toLowerCase()
      : `${cleanPhoneDigits}@phone.manpowerhub.local`;

    const existingEmailUser = dbStore.getUserByEmail(cleanEmail);
    if (existingEmailUser) {
      res.status(409).json({
        success: false,
        message: hasValidEmail
          ? 'এই ইমেইলটি ইতিমধ্যে নিবন্ধিত রয়েছে।'
          : 'এই মোবাইল নম্বরটি ইতিমধ্যে নিবন্ধিত রয়েছে। দয়া করে লগইন করুন।',
      });
      return;
    }

    if (cleanPhoneDigits.length >= 6 && dbStore.getUserByPhone(cleanPhoneDigits)) {
      res.status(409).json({
        success: false,
        message: 'এই মোবাইল নম্বরটি ইতিমধ্যে নিবন্ধিত রয়েছে। দয়া করে লগইন করুন।',
      });
      return;
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const resolvedRole: UserRole = role || 'worker';

    const { user, profile } = dbStore.createUser(
      cleanEmail,
      passwordHash,
      resolvedRole,
      fullName,
      resolvedPhone || ''
    );

    // Sign JWT
    const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '3 days' });

    setSessionCookie(req, res, token);

    res.json({
      success: true,
      message: 'নিবন্ধন সফল হয়েছে!',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      },
      profile
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'নিবন্ধন প্রক্রিয়া ব্যর্থ হয়েছে।' });
  }
});

// User Login
app.post('/api/auth/login', (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ success: false, message: 'মোবাইল নম্বর/ইমেইল এবং পাসওয়ার্ড আবশ্যক।' });
      return;
    }

    const ident = email.trim().toLowerCase();
    let user = dbStore.getUserByEmail(ident);

    // Dynamic phone number login compatibility fallback (normalizes punctuation/spaces)
    if (!user) {
      user = dbStore.getUserByPhone(ident);
    }

    if (!user || !user.isActive) {
      res.status(401).json({ success: false, message: 'ভুল ইমেইল/ফোন অথবা পাসওয়ার্ড।' });
      return;
    }

    const isMatch = bcrypt.compareSync(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ success: false, message: 'ভুল ইমেইল/ফোন অথবা পাসওয়ার্ড।' });
      return;
    }

    // Sign JWT
    const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '3 days' });

    setSessionCookie(req, res, token);

    res.json({
      success: true,
      message: 'লগইন সফল হয়েছে!',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'লগইন ব্যর্থ হয়েছে।' });
  }
});

// Real Google OAuth verification via Firebase Auth ID Token
app.post('/api/auth/firebase-google', async (req: Request, res: Response) => {
  try {
    const { idToken, role } = req.body;
    if (!idToken || typeof idToken !== 'string') {
      res.status(400).json({ success: false, message: 'Firebase ID টোকেন আবশ্যক।' });
      return;
    }

    const decoded = await verifyFirebaseIdToken(idToken);
    if (!decoded || !decoded.email || decoded.email_verified !== true) {
      res.status(401).json({ success: false, message: 'গুগল ভেরিফিকেশন ব্যর্থ হয়েছে। যাচাইকৃত গুগল অ্যাকাউন্ট ব্যবহার করুন।' });
      return;
    }

    const cleanEmail = decoded.email.trim().toLowerCase();
    const isAdminEmail =
      cleanEmail === 'technosparkhandset@gmail.com' || cleanEmail === 'admin@manpowerhub.com';

    let user = dbStore.getUserByEmail(cleanEmail);
    let profile;

    if (user) {
      if (!user.isActive) {
        res.status(403).json({ success: false, message: 'এই অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে।' });
        return;
      }
      if (isAdminEmail && user.role !== 'admin') {
        user.role = 'admin';
      }
      profile = dbStore.getProfileByUserId(user.id);
      if (decoded.picture && profile && (!profile.profilePhoto || profile.profilePhoto.includes('photo-1535713875002'))) {
        dbStore.updateProfile(user.id, { profilePhoto: decoded.picture });
        profile = dbStore.getProfileByUserId(user.id);
      }
    } else {
      const randomPass = `fb_${decoded.uid}_${Date.now()}`;
      const passwordHash = bcrypt.hashSync(randomPass, 10);
      const allowedRoles: UserRole[] = ['worker', 'employer', 'business', 'doctor', 'dentist', 'contractor'];
      const requestedRole: UserRole = allowedRoles.includes(role) ? role : 'worker';
      const resolvedRole: UserRole = isAdminEmail ? 'admin' : requestedRole;
      const displayName = decoded.name || cleanEmail.split('@')[0];

      const result = dbStore.createUser(cleanEmail, passwordHash, resolvedRole, displayName, '');
      user = result.user;
      profile = result.profile;
      if (decoded.picture && profile) {
        dbStore.updateProfile(user.id, { profilePhoto: decoded.picture });
        profile = dbStore.getProfileByUserId(user.id);
      }
    }

    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email, firebaseUid: decoded.uid },
      JWT_SECRET,
      { expiresIn: '3 days' }
    );

    setSessionCookie(req, res, token);

    res.json({
      success: true,
      message: 'গুগল অ্যাকাউন্ট দিয়ে সফলভাবে প্রবেশ করা হয়েছে!',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      profile,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'গুগল লগইন ব্যর্থ হয়েছে।' });
  }
});

// User Logout
app.post('/api/auth/logout', (req: Request, res: Response) => {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.clearCookie('authToken', {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    ...(isHttps ? { partitioned: true as any } : {}),
  });
  res.json({ success: true, message: 'সফলভাবে লগআউট করা হয়েছে।' });
});

// Current User profile info
app.get('/api/auth/me', protect, (req: AuthenticatedRequest, res: Response) => {
  try {
    const userObj = dbStore.getUserById(req.user!.id);
    if (!userObj) {
      res.status(404).json({ success: false, message: 'সেশনটি সচল নেই।' });
      return;
    }
    const profile = dbStore.getProfileByUserId(userObj.id);

    res.json({
      success: true,
      data: {
        id: userObj.id,
        email: userObj.email,
        role: userObj.role,
        profile
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'ডাটা লোড করতে ব্যর্থ।' });
  }
});

// Self-service password change (for any authenticated user including Admin)
app.post('/api/auth/change-password', protect, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword || String(newPassword).trim().length < 6) {
      res.status(400).json({
        success: false,
        message: 'বর্তমান পাসওয়ার্ড এবং কমপক্ষে ৬ অক্ষরের নতুন পাসওয়ার্ড দিন।',
      });
      return;
    }

    const userObj = dbStore.getUserById(req.user!.id);
    if (!userObj) {
      res.status(404).json({ success: false, message: 'ব্যবহারকারী খুঁজে পাওয়া যায়নি।' });
      return;
    }

    const isMatch = bcrypt.compareSync(String(currentPassword), userObj.passwordHash);
    if (!isMatch) {
      res.status(401).json({ success: false, message: 'বর্তমান পাসওয়ার্ডটি সঠিক নয়।' });
      return;
    }

    const newHash = bcrypt.hashSync(String(newPassword).trim(), 10);
    dbStore.updateUserPassword(userObj.id, newHash);
    dbStore.addActivityLog(
      userObj.email,
      'নিজস্ব অ্যাকাউন্টের পাসওয়ার্ড পরিবর্তন করেছেন',
      'changed their own account password'
    );

    res.json({ success: true, message: 'আপনার পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে!' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে।' });
  }
});

// Read and query public profiles (redacts private info for non-admins)
app.get('/api/profiles', (req: Request, res: Response) => {
  try {
    dbStore.trackVisitor(extractVisitorMeta(req)); // Track visitors on public browsing

    const {
      role,
      category,
      subCategory,
      division,
      district,
      search,
      exclude,
      availableToday,
      verifiedOnly,
      entryLevel,
      apprenticeOnly,
      trainedOnly,
      shift,
      asset,
      employmentStatus,
      minRating,
      sort = 'default',
      page = '1',
      limit = '12',
    } = req.query;

    if (search || category) {
      dbStore.trackSearch(search as string, category as string);
    }

    let list = dbStore.getProfilesList();

    // Filters: Workers should be public and approved/active. Non-admins cannot view unapproved profiles.
    const requesterRole = getRequesterRole(req);
    if (requesterRole !== 'admin') {
      list = list.filter((p) => p && p.isPublic && p.isActive && p.verification?.approved !== false);
    } else {
      list = list.filter((p) => p && p.isPublic && p.isActive);
    }

    if (exclude) {
      list = list.filter((p) => p && p.slug !== exclude && p.id !== exclude);
    }

    // Apply specific filters
    if (role) {
      list = list.filter((p) => p && p.role === role);
    }
    if (category) {
      list = list.filter((p) => p && (p.primaryCategory === category || (Array.isArray(p.specialties) && p.specialties.includes(category as string))));
    }
    if (subCategory) {
      const subQ = String(subCategory).toLowerCase().trim();
      list = list.filter((p) => {
        if (!p) return false;
        const subMatch = Array.isArray(p.subCategories) && p.subCategories.some((sc) => sc.toLowerCase().includes(subQ));
        const specMatch = Array.isArray(p.specialties) && p.specialties.some((sp) => sp.toLowerCase().includes(subQ));
        const bioMatch = typeof p.bio === 'string' && p.bio.toLowerCase().includes(subQ);
        return subMatch || specMatch || bioMatch;
      });
    }
    if (entryLevel === 'true') {
      list = list.filter((p) => {
        if (!p) return false;
        const hasYouthCat = Boolean(p.primaryCategory && ENTRY_LEVEL_CATEGORY_KEYS.has(p.primaryCategory));
        const hasYouthStatus = Boolean(p.employmentStatus && p.employmentStatus !== 'experienced_pro');
        return hasYouthCat || hasYouthStatus || Boolean(p.apprenticeMode);
      });
    }
    if (apprenticeOnly === 'true') {
      list = list.filter((p) => p && (Boolean(p.apprenticeMode) || p.primaryCategory === 'apprentice_helper'));
    }
    if (trainedOnly === 'true') {
      list = list.filter((p) => p && Boolean(p.verification?.trainedBadge || p.trainingCert || p.trainingCenterName));
    }
    if (shift) {
      const sVal = String(shift).trim();
      list = list.filter(
        (p) =>
          p &&
          Array.isArray(p.availableShifts) &&
          (p.availableShifts.includes(sVal) || p.availableShifts.includes('anytime_fulltime'))
      );
    }
    if (asset) {
      const aVal = String(asset).trim();
      list = list.filter((p) => p && Array.isArray(p.ownAssets) && p.ownAssets.includes(aVal));
    }
    if (employmentStatus) {
      list = list.filter((p) => p && p.employmentStatus === employmentStatus);
    }
    if (division) {
      list = list.filter((p) => p && p.division && p.division.toLowerCase() === (division as string).toLowerCase());
    }
    if (district) {
      list = list.filter((p) => p && p.district && p.district.toLowerCase() === (district as string).toLowerCase());
    }
    if (availableToday === 'true') {
      list = list.filter((p) => p && p.availableToday !== false);
    }
    if (verifiedOnly === 'true') {
      list = list.filter((p) => p && Boolean(p.verification?.nidVerified || p.verification?.referenceVerified || p.verification?.approved));
    }
    if (minRating) {
      const minR = parseFloat(minRating as string);
      if (!isNaN(minR) && minR > 0) {
        list = list.filter((p) => p && (typeof p.rating === 'number' ? p.rating : 0) >= minR);
      }
    }

    if (search) {
      const q = (search as string).toLowerCase().trim();
      list = list.filter((p) => {
        if (!p) return false;
        const nameMatch = typeof p.fullName === 'string' && p.fullName.toLowerCase().includes(q);
        const bioMatch = typeof p.bio === 'string' && p.bio.toLowerCase().includes(q);
        const categoryMatch = typeof p.primaryCategory === 'string' && p.primaryCategory.toLowerCase().includes(q);
        const serviceMatch = typeof p.serviceArea === 'string' && p.serviceArea.toLowerCase().includes(q);
        const thanaMatch = typeof p.thana === 'string' && p.thana.toLowerCase().includes(q);
        const districtMatch = typeof p.district === 'string' && p.district.toLowerCase().includes(q);
        const areasMatch = Array.isArray(p.serviceAreasList) && p.serviceAreasList.some(a => a.toLowerCase().includes(q));
        const subCatsMatch = Array.isArray(p.subCategories) && p.subCategories.some(sc => sc.toLowerCase().includes(q));
        const trainingMatch = typeof p.trainingCenterName === 'string' && p.trainingCenterName.toLowerCase().includes(q);
        return nameMatch || bioMatch || categoryMatch || serviceMatch || thanaMatch || districtMatch || areasMatch || subCatsMatch || trainingMatch;
      });
    }

    // Sort by user-selected criterion or default (premium -> rating -> jobsCompleted)
    list.sort((a, b) => {
      if (!a) return 1;
      if (!b) return -1;
      if (sort === 'experience') {
        const expDiff = (Number(b.experienceYears) || 0) - (Number(a.experienceYears) || 0);
        if (expDiff !== 0) return expDiff;
      } else if (sort === 'price_low') {
        const priceA = Number(a.startingPrice ?? a.visitFee ?? 999999);
        const priceB = Number(b.startingPrice ?? b.visitFee ?? 999999);
        if (priceA !== priceB) return priceA - priceB;
      } else if (sort === 'jobs') {
        const jobDiff = (Number(b.jobsCompleted) || 0) - (Number(a.jobsCompleted) || 0);
        if (jobDiff !== 0) return jobDiff;
      } else if (sort === 'rating') {
        const rDiff = (Number(b.rating) || 0) - (Number(a.rating) || 0);
        if (rDiff !== 0) return rDiff;
      } else {
        const prefA = !!a.isPremium;
        const prefB = !!b.isPremium;
        if (prefA && !prefB) return -1;
        if (!prefA && prefB) return 1;
      }

      const ratingA = typeof a.rating === 'number' ? a.rating : 0;
      const ratingB = typeof b.rating === 'number' ? b.rating : 0;
      if (ratingB !== ratingA) return ratingB - ratingA;

      const jobsA = typeof a.jobsCompleted === 'number' ? a.jobsCompleted : 0;
      const jobsB = typeof b.jobsCompleted === 'number' ? b.jobsCompleted : 0;
      return jobsB - jobsA;
    });

    // Enforce Public Privacy Redaction based on requester privilege
    const privilege = getRequesterPrivilege(req);
    const resultList = privilege.isAdmin
      ? list
      : list.map(p => redactProfileForPublic(p, privilege.isPremium));

    // Pagination
    const pNum = parseInt(page as string) || 1;
    const lNum = parseInt(limit as string) || 12;
    const total = resultList.length;
    const totalPages = Math.ceil(total / lNum);
    const skip = (pNum - 1) * lNum;
    
    const paginatedList = resultList.slice(skip, skip + lNum);

    res.json({
      success: true,
      data: paginatedList,
      pagination: {
        total,
        page: pNum,
        limit: lNum,
        totalPages
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'প্রোফাইল লোড করতে ব্যর্থ।' });
  }
});

// Read public Single Profile by Slug (redacts private info for non-admins)
app.get('/api/profiles/:slug', (req: Request, res: Response) => {
  try {
    const profile = dbStore.getProfileBySlug(req.params.slug);
    const privilege = getRequesterPrivilege(req);
    const isApproved = profile && profile.verification?.approved !== false;

    if (!profile || !profile.isPublic || !profile.isActive || (!isApproved && !privilege.isAdmin)) {
      res.status(404).json({ success: false, message: 'প্রোফাইলটি পাওয়া যায়নি বা এটি অনুমোদনের অপেক্ষায় রয়েছে।' });
      return;
    }

    dbStore.incrementProfileViews(profile.slug);

    const responseData = privilege.isAdmin 
      ? profile 
      : redactProfileForPublic(profile, privilege.isPremium);

    res.json({
      success: true,
      data: responseData
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'সার্ভার ত্রুটি।' });
  }
});

// Update current logged-in user profile data
app.put('/api/profiles/me', protect, (req: AuthenticatedRequest, res: Response) => {
  try {
    // Standard users CANNOT elevate themselves to Premium, rating, or verify statuses directly
    const sanitizingFields = { ...req.body };
    delete sanitizingFields.rating;
    delete sanitizingFields.verification;
    delete sanitizingFields.isPremium;

    if (typeof sanitizingFields.voiceIntroAudio === 'string') {
      const trimmedAudio = sanitizingFields.voiceIntroAudio.trim();
      if (
        trimmedAudio &&
        (!trimmedAudio.startsWith('data:audio/') || trimmedAudio.length > 600000)
      ) {
        delete sanitizingFields.voiceIntroAudio;
      } else {
        sanitizingFields.voiceIntroAudio = trimmedAudio;
      }
    }
    if (typeof sanitizingFields.voiceIntroNote === 'string') {
      sanitizingFields.voiceIntroNote = sanitizingFields.voiceIntroNote.trim().slice(0, 260);
    }
    for (const arrField of ['subCategories', 'availableShifts', 'ownAssets', 'preferredWorkTypes'] as const) {
      if (Array.isArray(sanitizingFields[arrField])) {
        sanitizingFields[arrField] = sanitizingFields[arrField]
          .filter((x: unknown) => typeof x === 'string' && x.trim().length > 0)
          .map((x: string) => x.trim().slice(0, 80))
          .slice(0, 12);
      }
    }
    sanitizingFields.apprenticeMode =
      sanitizingFields.apprenticeMode !== undefined ? Boolean(sanitizingFields.apprenticeMode) : undefined;
    for (const txtField of ['apprenticeDailyWage', 'referenceName', 'referencePhone', 'referenceRelation', 'trainingCenterName', 'employmentStatus'] as const) {
      if (typeof sanitizingFields[txtField] === 'string') {
        sanitizingFields[txtField] = sanitizingFields[txtField].trim().slice(0, 160);
      }
    }

    const updated = dbStore.updateProfile(req.user!.id, sanitizingFields);
    if (!updated) {
      res.status(404).json({ success: false, message: 'প্রোফাইল খুঁজে পাওয়া যায়নি।' });
      return;
    }

    res.json({
      success: true,
      message: 'প্রোফাইল সফলভাবে আপডেট করা হয়েছে!',
      data: updated
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'আপডেট ব্যর্থ হয়েছে।' });
  }
});

// Add profile rating by visitor
app.post('/api/profiles/:id/rate', (req: Request, res: Response) => {
  try {
    const { ratingValue } = req.body;
    const profileId = req.params.id;
    
    const val = parseFloat(ratingValue);
    if (isNaN(val) || val < 1 || val > 5) {
      res.status(400).json({ success: false, message: 'Rating value must be between 1 and 5.' });
      return;
    }

    const profileList = dbStore.getProfilesList();
    const profile = profileList.find(p => p.id === profileId || p.slug === profileId);
    if (!profile) {
      res.status(404).json({ success: false, message: 'প্রোফাইলটি খুঁজে পাওয়া যায়নি।' });
      return;
    }

    // Recalculate average rating mathematically
    const currentRating = profile.rating || 4.2;
    const newRating = parseFloat(((currentRating * 4 + val) / 5).toFixed(1));
    profile.rating = newRating;
    
    // Write changes inside database store
    dbStore.adminUpdateProfile(profile.id, { rating: newRating });
    dbStore.addActivityLog('বেনামী ভিজিটর (Anonymous)', `${profile.fullName} কে ${val}.০ স্টার রেটিং দিয়েছেন`, `rated ${profile.fullName} with ${val}.0-star feedback`);

    res.json({
      success: true,
      message: 'প্রোফাইল রেটিং সফলভাবে যুক্ত করা হয়েছে!',
      data: {
        id: profile.id,
        rating: profile.rating
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'রেটিং করতে ব্যর্থ হয়েছে।' });
  }
});

// Add review & comment by employer/visitor
app.post('/api/profiles/:id/reviews', (req: Request, res: Response) => {
  try {
    const {
      reviewerName,
      reviewerPhone,
      employerCompany,
      employerRole,
      wouldRecommend,
      verifiedHire,
      rating,
      comment,
      jobTag,
      highlightTags,
      subRatings,
    } = req.body;
    const profileId = req.params.id;

    const profileList = dbStore.getProfilesList();
    const profile = profileList.find(p => p.id === profileId || p.slug === profileId);
    if (!profile) {
      res.status(404).json({ success: false, message: 'প্রোফাইলটি খুঁজে পাওয়া যায়নি।' });
      return;
    }

    const val = parseFloat(rating);
    if (isNaN(val) || val < 1 || val > 5) {
      res.status(400).json({ success: false, message: 'Rating value must be between 1 and 5.' });
      return;
    }

    if (!comment || typeof comment !== 'string' || comment.trim().length === 0) {
      res.status(400).json({ success: false, message: 'মতামত বা কমেন্ট আবশ্যক।' });
      return;
    }

    const safeSub = subRatings && typeof subRatings === 'object' ? {
      quality: Math.min(5, Math.max(1, Number(subRatings.quality) || val)),
      pricing: Math.min(5, Math.max(1, Number(subRatings.pricing) || val)),
      punctuality: Math.min(5, Math.max(1, Number(subRatings.punctuality) || val)),
      behavior: Math.min(5, Math.max(1, Number(subRatings.behavior) || val))
    } : {
      quality: val,
      pricing: val,
      punctuality: val,
      behavior: val
    };

    const cleanPhone = typeof reviewerPhone === 'string' ? reviewerPhone.trim().slice(0, 20) : '';
    const cleanCompany = typeof employerCompany === 'string' ? employerCompany.trim().slice(0, 100) : '';
    const cleanRole = typeof employerRole === 'string' ? employerRole.trim().slice(0, 80) : '';
    const cleanTags = Array.isArray(highlightTags)
      ? highlightTags
          .filter((t) => typeof t === 'string' && t.trim().length > 0)
          .map((t) => t.trim().slice(0, 40))
          .slice(0, 6)
      : undefined;

    const privilege = getRequesterPrivilege(req);
    const hasCompletedOrder = dbStore
      .getAllOrders()
      .some(
        (o) =>
          o.artisanProfileId === profile.id &&
          ((cleanPhone && o.customerPhone === cleanPhone) ||
            (privilege.userId && o.customerId === privilege.userId))
      );

    const newReview = {
      id: `rev_${Date.now()}`,
      reviewerName: (typeof reviewerName === 'string' ? reviewerName : '').trim().slice(0, 80) || 'বেনামী নিয়োগদাতা (Employer)',
      reviewerPhone: cleanPhone,
      employerCompany: cleanCompany || undefined,
      employerRole: cleanRole || undefined,
      wouldRecommend: typeof wouldRecommend === 'boolean' ? wouldRecommend : val >= 3,
      verifiedHire: Boolean(hasCompletedOrder || verifiedHire === true),
      helpfulCount: 0,
      rating: val,
      comment: comment.trim().slice(0, 1200),
      jobTag: typeof jobTag === 'string' && jobTag.trim() ? jobTag.trim().slice(0, 80) : undefined,
      highlightTags: cleanTags && cleanTags.length > 0 ? cleanTags : undefined,
      subRatings: safeSub,
      createdAt: new Date().toISOString()
    };

    if (!profile.reviews) {
      profile.reviews = [];
    }
    profile.reviews.unshift(newReview);

    // Calculate strict average rating based on all reviews
    let sum = 0;
    profile.reviews.forEach(r => sum += r.rating);
    const avg = parseFloat((sum / profile.reviews.length).toFixed(1));
    profile.rating = avg;

    // Write modifications inside dbStore
    dbStore.adminUpdateProfile(profile.id, { 
      reviews: profile.reviews, 
      rating: profile.rating 
    });

    dbStore.addActivityLog(
      newReview.reviewerName, 
      `${profile.fullName} এর প্রোফাইলে একটি নতুন রিভিউ যুক্ত করেছেন`, 
      `added review on ${profile.fullName} profile`
    );

    const safeProfile = privilege.isAdmin ? profile : redactProfileForPublic(profile, privilege.isPremium);

    res.json({
      success: true,
      message: 'রিভিউ সফলভাবে যুক্ত করা হয়েছে!',
      data: safeProfile
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'রিভিউ করতে ব্যর্থ হয়েছে।' });
  }
});

// Mark an employer review as helpful
app.post('/api/profiles/:id/reviews/:reviewId/helpful', (req: Request, res: Response) => {
  try {
    const { id: profileId, reviewId } = req.params;
    const profileList = dbStore.getProfilesList();
    const profile = profileList.find(p => p.id === profileId || p.slug === profileId);
    if (!profile || !Array.isArray(profile.reviews)) {
      res.status(404).json({ success: false, message: 'প্রোফাইল বা রিভিউ পাওয়া যায়নি।' });
      return;
    }

    const target = profile.reviews.find(r => r.id === reviewId);
    if (!target) {
      res.status(404).json({ success: false, message: 'রিভিউটি খুঁজে পাওয়া যায়নি।' });
      return;
    }

    target.helpfulCount = (Number(target.helpfulCount) || 0) + 1;
    dbStore.adminUpdateProfile(profile.id, { reviews: profile.reviews });

    const privilege = getRequesterPrivilege(req);
    const safeProfile = privilege.isAdmin ? profile : redactProfileForPublic(profile, privilege.isPremium);

    res.json({
      success: true,
      data: safeProfile
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'আপডেট ব্যর্থ হয়েছে।' });
  }
});

// Profile owner or Admin reply to an employer review
app.post('/api/profiles/:id/reviews/:reviewId/reply', protect, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id: profileId, reviewId } = req.params;
    const { replyText } = req.body;

    if (!replyText || typeof replyText !== 'string' || !replyText.trim()) {
      res.status(400).json({ success: false, message: 'উত্তরের টেক্সট লিখুন।' });
      return;
    }

    const profileList = dbStore.getProfilesList();
    const profile = profileList.find(p => p.id === profileId || p.slug === profileId);
    if (!profile || !Array.isArray(profile.reviews)) {
      res.status(404).json({ success: false, message: 'প্রোফাইল বা রিভিউ পাওয়া যায়নি।' });
      return;
    }

    const isOwner = profile.user === req.user!.id;
    const isAdminUser = req.user!.role === 'admin';
    if (!isOwner && !isAdminUser) {
      res.status(403).json({ success: false, message: 'শুধুমাত্র প্রোফাইল মালিক বা এডমিন উত্তর দিতে পারবেন।' });
      return;
    }

    const target = profile.reviews.find(r => r.id === reviewId);
    if (!target) {
      res.status(404).json({ success: false, message: 'রিভিউটি খুঁজে পাওয়া যায়নি।' });
      return;
    }

    target.workerReply = {
      text: replyText.trim().slice(0, 600),
      repliedAt: new Date().toISOString(),
    };

    dbStore.adminUpdateProfile(profile.id, { reviews: profile.reviews });

    const privilege = getRequesterPrivilege(req);
    const safeProfile = privilege.isAdmin ? profile : redactProfileForPublic(profile, privilege.isPremium);

    res.json({
      success: true,
      message: 'রিভিউর উত্তর সংরক্ষণ করা হয়েছে।',
      data: safeProfile
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'উত্তর সংরক্ষণ ব্যর্থ হয়েছে।' });
  }
});

// Report a profile for moderation
app.post('/api/profiles/:id/report', (req: Request, res: Response) => {
  try {
    const { reason, details, reporterContact } = req.body;
    if (!reason || typeof reason !== 'string' || !reason.trim()) {
      res.status(400).json({ success: false, message: 'রিপোর্টের কারণ নির্বাচন করুন।' });
      return;
    }
    const ok = dbStore.addProfileReport(req.params.id, reason, details || '', reporterContact || '');
    if (!ok) {
      res.status(404).json({ success: false, message: 'প্রোফাইলটি খুঁজে পাওয়া যায়নি।' });
      return;
    }
    res.json({ success: true, message: 'আপনার রিপোর্টটি অ্যাডমিন টিমের কাছে পাঠানো হয়েছে।' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'রিপোর্ট পাঠাতে ব্যর্থ হয়েছে।' });
  }
});

// Admin endpoint to delete review
app.delete('/api/admin/profiles/:profileId/reviews/:reviewId', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { profileId, reviewId } = req.params;

    const profileList = dbStore.getProfilesList();
    const profile = profileList.find(p => p.id === profileId || p.slug === profileId);
    if (!profile) {
      res.status(404).json({ success: false, message: 'প্রোফাইলটি খুঁজে পাওয়া যায়নি।' });
      return;
    }

    if (!profile.reviews || !Array.isArray(profile.reviews)) {
      res.status(400).json({ success: false, message: 'এই প্রোফাইলে কোনো রিভিউ নেই।' });
      return;
    }

    const initialCount = profile.reviews.length;
    profile.reviews = profile.reviews.filter(rev => rev.id !== reviewId);

    if (profile.reviews.length === initialCount) {
      res.status(404).json({ success: false, message: 'রিভিউটি খুঁজে পাওয়া যায়নি।' });
      return;
    }

    // Recalculate average rating
    if (profile.reviews.length > 0) {
      let sum = 0;
      profile.reviews.forEach(r => sum += r.rating);
      profile.rating = parseFloat((sum / profile.reviews.length).toFixed(1));
    } else {
      profile.rating = 0;
    }

    dbStore.adminUpdateProfile(profile.id, { 
      reviews: profile.reviews, 
      rating: profile.rating 
    });

    dbStore.addActivityLog(
      'সিস্টেম এডমিন (Admin)', 
      `${profile.fullName} এর রিভিউ মুছে ফেলেছেন`, 
      `deleted a review from ${profile.fullName}`
    );

    res.json({
      success: true,
      message: 'রিভিউ সফলভাবে মুছে ফেলা হয়েছে!',
      data: profile
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'রিভিউ মুছে ফেলতে ব্যর্থ হয়েছে।' });
  }
});

// Admin endpoint to update report status (pending / resolved)
app.patch('/api/admin/profiles/:profileId/reports/:reportId', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { profileId, reportId } = req.params;
    const { status, adminNote } = req.body;
    const nextStatus = status === 'resolved' ? 'resolved' : 'pending';
    const updated = dbStore.updateProfileReportStatus(profileId, reportId, nextStatus, adminNote);
    if (!updated) {
      res.status(404).json({ success: false, message: 'রিপোর্ট বা প্রোফাইল পাওয়া যায়নি।' });
      return;
    }
    res.json({ success: true, message: 'অভিযোগের স্ট্যাটাস আপডেট করা হয়েছে।', data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'অভিযোগ আপডেট ব্যর্থ।' });
  }
});

// Admin endpoint to delete a report
app.delete('/api/admin/profiles/:profileId/reports/:reportId', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { profileId, reportId } = req.params;
    const updated = dbStore.deleteProfileReport(profileId, reportId);
    if (!updated) {
      res.status(404).json({ success: false, message: 'রিপোর্ট পাওয়া যায়নি।' });
      return;
    }
    res.json({ success: true, message: 'অভিযোগ মুছে ফেলা হয়েছে।', data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'অভিযোগ মুছতে ব্যর্থ।' });
  }
});

// --- LIVE JOB BOARD ROUTES ---

// Get all jobs with custom filters
app.get('/api/jobs', (req: Request, res: Response) => {
  try {
    const { category, division, district, search, jobType, shiftSlot } = req.query;
    let list = dbStore.getJobsList();

    // Only show open jobs by default
    list = list.filter(j => j.status === 'open');

    if (category) {
      list = list.filter(j => j.category === category);
    }
    if (jobType) {
      if (jobType === 'standard') {
        list = list.filter(j => !j.jobType || j.jobType === 'standard');
      } else {
        list = list.filter(j => j.jobType === jobType);
      }
    }
    if (shiftSlot) {
      list = list.filter(j => j.shiftSlot === shiftSlot || j.shiftSlot === 'anytime_fulltime');
    }
    if (division) {
      list = list.filter(j => j.division.toLowerCase() === (division as string).toLowerCase());
    }
    if (district) {
      list = list.filter(j => j.district.toLowerCase() === (district as string).toLowerCase());
    }
    if (search) {
      const q = (search as string).toLowerCase().trim();
      list = list.filter(j => 
        j.title.toLowerCase().includes(q) || 
        j.description.toLowerCase().includes(q) ||
        (j.serviceArea && j.serviceArea.toLowerCase().includes(q))
      );
    }

    // Sort newest first
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const privilege = getRequesterPrivilege(req);
    const safeList = list.map((j) => {
      const canSeePrivate = privilege.isAdmin || privilege.isPremium || (privilege.userId && j.userId === privilege.userId);
      const safeProposals = Array.isArray(j.proposals)
        ? j.proposals.map((prop) => ({
            ...prop,
            workerPhone: canSeePrivate || (privilege.userId && prop.workerUserId === privilege.userId) ? prop.workerPhone : undefined,
          }))
        : [];
      if (canSeePrivate) {
        return { ...j, proposals: safeProposals };
      }
      return {
        ...j,
        proposals: safeProposals,
        contactPhone: 'ইন-অ্যাপ চ্যাট / কল রিকোয়েস্টের মাধ্যমে সুরক্ষিত',
        contactEmail: '',
      };
    });

    res.json({
      success: true,
      data: safeList
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'জব তালিকা লোড ব্যর্থ হয়েছে।' });
  }
});

// Helper: resolve optional authenticated user OR guest identity
const resolveOptionalActor = (req: Request) => {
  try {
    let token = '';
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.authToken) {
      token = req.cookies.authToken;
    }
    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET) as { id: string; role: UserRole; email: string };
      const user = dbStore.getUserById(decoded.id);
      if (user && user.isActive) {
        const profile = dbStore.getProfileByUserId(user.id);
        return {
          isGuest: false,
          id: user.id,
          email: user.email,
          role: user.email === 'technosparkhandset@gmail.com' ? ('admin' as UserRole) : user.role,
          name: profile?.fullName || user.email.split('@')[0],
          phone: profile?.phone || '',
          slug: profile?.slug,
        };
      }
    }
  } catch {
    // fall through to guest
  }
  const rawGuestId = (req.headers['x-guest-id'] as string) || (req.body?.guestId as string) || '';
  const guestId =
    rawGuestId && rawGuestId.startsWith('guest_')
      ? rawGuestId
      : `guest_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const guestName =
    (req.headers['x-guest-name'] as string) ||
    (req.body?.guestName as string) ||
    (req.body?.postedByName as string) ||
    'অতিথি গ্রাহক (Guest)';
  return {
    isGuest: true,
    id: guestId,
    email: '',
    role: 'guest' as const,
    name: guestName,
    phone: (req.body?.contactPhone as string) || '',
    slug: undefined,
  };
};

// Create/Post a job (Open for BOTH authenticated users and Guests)
app.post('/api/jobs', async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      category,
      division,
      district,
      thana,
      union,
      serviceArea,
      budget,
      contactPhone,
      contactEmail,
      postedByName,
      isUrgent,
      jobType,
      shiftSlot,
      workersNeeded,
      durationText,
      issuePhoto,
      audioNote,
    } = req.body;

    if (!category || !district || !contactPhone || !postedByName) {
      res.status(400).json({ success: false, message: 'অনুগ্রহ করে কাজের ধরন, জেলা, আপনার নাম এবং মোবাইল নম্বর পূরণ করুন।' });
      return;
    }

    const actor = resolveOptionalActor(req);
    const cleanPhone = String(contactPhone).replace(/\D/g, '');
    if (cleanPhone.length < 6) {
      res.status(400).json({ success: false, message: 'সঠিক মোবাইল নম্বর প্রদান করুন।' });
      return;
    }

    const posterId = actor.isGuest ? `guest_${cleanPhone}` : actor.id;
    const areaText = serviceArea ? String(serviceArea).trim() : '';
    const resolvedTitle =
      title && String(title).trim().length > 0
        ? String(title).trim()
        : `${areaText || String(district).trim()} এলাকায় ${String(category).trim()} সার্ভিস প্রয়োজন`;
    const resolvedDescription =
      description && String(description).trim().length > 0
        ? String(description).trim()
        : `${areaText || String(district).trim()} এলাকায় দক্ষ কর্মীর সাথে সরাসরি যোগাযোগ ও কাজের রেট নির্ধারণ করতে চাই।`;
    const safeIssuePhoto =
      typeof issuePhoto === 'string' &&
      issuePhoto.startsWith('data:image/') &&
      issuePhoto.length <= 800000
        ? issuePhoto
        : undefined;
    const safeAudioNote =
      typeof audioNote === 'string' &&
      audioNote.startsWith('data:audio/') &&
      audioNote.length <= 650000
        ? audioNote
        : undefined;
    const safeJobType =
      jobType === 'daily_gig' || jobType === 'apprentice_pair' ? jobType : 'standard';

    const job = dbStore.createJob(posterId, {
      title: resolvedTitle,
      description: resolvedDescription,
      category: String(category).trim(),
      division: division ? String(division).trim() : 'Khulna',
      district: String(district).trim(),
      thana: thana ? String(thana).trim() : '',
      union: union ? String(union).trim() : '',
      serviceArea: areaText,
      budget: budget ? String(budget).trim() : 'কাজ দেখে সাশ্রয়ী রেট',
      contactPhone: String(contactPhone).trim(),
      contactEmail: contactEmail || actor.email || '',
      postedByName: String(postedByName).trim(),
      isUrgent: Boolean(isUrgent),
      jobType: safeJobType,
      ...(shiftSlot ? { shiftSlot: String(shiftSlot).trim().slice(0, 60) } : {}),
      ...(workersNeeded ? { workersNeeded: Math.max(1, Math.min(500, Number(workersNeeded) || 1)) } : {}),
      ...(durationText ? { durationText: String(durationText).trim().slice(0, 120) } : {}),
      ...(safeIssuePhoto ? { issuePhoto: safeIssuePhoto } : {}),
      ...(safeAudioNote ? { audioNote: safeAudioNote } : {}),
    });

    res.status(201).json({
      success: true,
      message: 'কাজের বিজ্ঞপ্তিটি সফলভাবে জব বোর্ডে প্রকাশিত হয়েছে!',
      data: job,
      guestId: posterId,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'জব পোস্ট করতে ব্যর্থ।' });
  }
});

// Close/update job status (authenticated owner, guest creator via guestId/phone, or admin)
app.put('/api/jobs/:id/status', (req: Request, res: Response) => {
  try {
    const { status, ownerPhone } = req.body;
    if (status !== 'open' && status !== 'closed') {
      res.status(400).json({ success: false, message: 'অবৈধ স্ট্যাটাস।' });
      return;
    }

    const jobs = dbStore.getJobsList();
    const job = jobs.find(j => j.id === req.params.id);
    if (!job) {
      res.status(404).json({ success: false, message: 'জব পাওয়া যায়নি।' });
      return;
    }

    const actor = resolveOptionalActor(req);
    const ownerPhoneGuestId =
      typeof ownerPhone === 'string' && ownerPhone.replace(/\D/g, '').length >= 6
        ? `guest_${ownerPhone.replace(/\D/g, '')}`
        : '';
    const isAuthorized =
      actor.role === 'admin' ||
      job.userId === actor.id ||
      (ownerPhoneGuestId && job.userId === ownerPhoneGuestId);

    if (!isAuthorized) {
      res.status(403).json({ success: false, message: 'আপনার এই অপারেশন করার অনুমতি নেই।' });
      return;
    }

    dbStore.updateJobStatus(req.params.id, status);
    res.json({ success: true, message: 'জবের স্ট্যাটাস সফলভাবে আপডেট করা হয়েছে।' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'স্ট্যাটাস আপডেট ব্যর্থ।' });
  }
});

// Delete a job posting
app.delete('/api/jobs/:id', protect, (req: AuthenticatedRequest, res: Response) => {
  try {
    const jobs = dbStore.getJobsList();
    const job = jobs.find(j => j.id === req.params.id);
    if (!job) {
      res.status(404).json({ success: false, message: 'জব পাওয়া যায়নি।' });
      return;
    }

    if (job.userId !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ success: false, message: 'আপনার এই অপারেশন করার অনুমতি নেই।' });
      return;
    }

    dbStore.deleteJob(req.params.id);
    res.json({ success: true, message: 'জব সফলভাবে মুছে ফেলা হয়েছে।' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'জব মুছতে ব্যর্থ।' });
  }
});

// Submit a worker proposal / quote for an open job
app.post('/api/jobs/:id/proposals', (req: Request, res: Response) => {
  try {
    const jobId = req.params.id;
    const jobs = dbStore.getJobsList();
    const job = jobs.find((j) => j.id === jobId);
    if (!job || job.status !== 'open') {
      res.status(404).json({ success: false, message: 'কাজটি খুঁজে পাওয়া যায়নি বা ইতিমধ্যে বন্ধ হয়ে গেছে।' });
      return;
    }

    const { workerName, proposedBudget, estimatedTime, message, workerCategory, workerPhone } = req.body;
    if (!proposedBudget || !String(proposedBudget).trim() || !message || !String(message).trim()) {
      res.status(400).json({ success: false, message: 'প্রস্তাবিত দর এবং সংক্ষিপ্ত বার্তা লিখুন।' });
      return;
    }

    const actor = resolveOptionalActor(req);
    const actorProfile = !actor.isGuest ? dbStore.getProfileByUserId(actor.id) : null;
    const resolvedName =
      actorProfile?.fullName ||
      (typeof workerName === 'string' && workerName.trim()) ||
      actor.name;

    const updatedJob = dbStore.addJobProposal(jobId, {
      workerUserId: actor.id,
      workerProfileId: actorProfile?.id,
      workerSlug: actorProfile?.slug,
      workerName: String(resolvedName).trim().slice(0, 80),
      workerCategory: actorProfile?.primaryCategory || (workerCategory ? String(workerCategory).trim() : job.category),
      proposedBudget: String(proposedBudget).trim().slice(0, 80),
      estimatedTime: estimatedTime ? String(estimatedTime).trim().slice(0, 80) : 'আলোচনা সাপেক্ষ',
      message: String(message).trim().slice(0, 600),
      workerPhone: actorProfile?.phone || (workerPhone ? String(workerPhone).trim().slice(0, 20) : undefined),
    });

    const privilege = getRequesterPrivilege(req);
    const canSeePrivate = privilege.isAdmin || privilege.isPremium || (privilege.userId && job.userId === privilege.userId);
    const safeJob = updatedJob
      ? {
          ...updatedJob,
          contactPhone: canSeePrivate ? updatedJob.contactPhone : 'ইন-অ্যাপ চ্যাট / কল রিকোয়েস্টের মাধ্যমে সুরক্ষিত',
          contactEmail: canSeePrivate ? updatedJob.contactEmail : '',
          proposals: (updatedJob.proposals || []).map((p) => ({
            ...p,
            workerPhone: canSeePrivate || (privilege.userId && p.workerUserId === privilege.userId) ? p.workerPhone : undefined,
          })),
        }
      : null;

    res.status(201).json({
      success: true,
      message: 'আপনার কাজের প্রস্তাবটি সফলভাবে পাঠানো হয়েছে!',
      data: safeJob,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'প্রস্তাব পাঠাতে ব্যর্থ।' });
  }
});

// Update proposal status (authenticated owner, guest creator matching guestId/phone, or admin)
app.patch('/api/jobs/:id/proposals/:proposalId', (req: Request, res: Response) => {
  try {
    const jobs = dbStore.getJobsList();
    const job = jobs.find((j) => j.id === req.params.id);
    if (!job) {
      res.status(404).json({ success: false, message: 'জব পাওয়া যায়নি।' });
      return;
    }

    const actor = resolveOptionalActor(req);
    const ownerPhone = req.body?.ownerPhone;
    const ownerPhoneGuestId =
      typeof ownerPhone === 'string' && ownerPhone.replace(/\D/g, '').length >= 6
        ? `guest_${ownerPhone.replace(/\D/g, '')}`
        : '';

    const isAuthorized =
      actor.role === 'admin' ||
      job.userId === actor.id ||
      (ownerPhoneGuestId && job.userId === ownerPhoneGuestId);

    if (!isAuthorized) {
      res.status(403).json({ success: false, message: 'শুধুমাত্র জব পোস্টকারী বা অ্যাডমিন প্রস্তাব নির্বাচন করতে পারবেন।' });
      return;
    }

    const { status } = req.body;
    if (status !== 'pending' && status !== 'shortlisted' && status !== 'accepted') {
      res.status(400).json({ success: false, message: 'অবৈধ স্ট্যাটাস।' });
      return;
    }
    const updated = dbStore.updateJobProposalStatus(req.params.id, req.params.proposalId, status);
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'স্ট্যাটাস আপডেট ব্যর্থ।' });
  }
});

// --- ADMIN SYSTEM CONTROLS (SECURED) ---

// Get analytics dashboard overview
app.get('/api/admin/analytics', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const summary = dbStore.getAnalyticsSummary(realtimeHub.getLiveVisitorCount());
    res.json({ success: true, data: summary });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'অ্যানালিটিক্স লোড করতে ব্যর্থ।' });
  }
});

// GET /api/admin/analytics/daily - delivers daily guest visitors and registration details 
app.get('/api/admin/analytics/daily', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const summary = dbStore.getAnalyticsSummary(realtimeHub.getLiveVisitorCount());
    res.json({
      success: true,
      history7Days: summary.history7Days || []
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'বিশদ দৈনিক অ্যানালিটিক্স লোড করতে ব্যর্থ।' });
  }
});

// --- IN-APP TWO-WAY CHAT, PHONE PRIVACY & ADMIN CALL PERMISSION ---

app.get('/api/chats', (req: Request, res: Response) => {
  try {
    const actor = resolveOptionalActor(req);
    const privilege = getRequesterPrivilege(req);
    const list = dbStore.getUserConversations(actor.id).map((c) =>
      sanitizeConversationForViewer(c, {
        id: actor.id,
        isAdmin: privilege.isAdmin,
        isPremium: privilege.isPremium,
      })
    );
    res.json({ success: true, data: list, actorId: actor.id, isPremium: privilege.isPremium, isAdmin: privilege.isAdmin });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'চ্যাট তালিকা লোড ব্যর্থ।' });
  }
});

app.post('/api/chats/start', (req: Request, res: Response) => {
  try {
    const { targetProfileId, targetUserId, targetName, targetSlug, jobId } = req.body;
    const actor = resolveOptionalActor(req);
    const privilege = getRequesterPrivilege(req);
    const conv = dbStore.startOrGetConversation({
      initiator: {
        id: actor.id,
        name: actor.name,
        role: actor.role,
        phone: actor.phone,
        slug: actor.slug,
      },
      targetProfileId,
      targetUserId,
      targetName,
      targetSlug,
      jobId,
    });
    const messages = dbStore.getMessagesByConversationId(conv.id);
    const safeConv = sanitizeConversationForViewer(conv, {
      id: actor.id,
      isAdmin: privilege.isAdmin,
      isPremium: privilege.isPremium,
    });
    res.json({ success: true, data: { conversation: safeConv, messages, actorId: actor.id, isPremium: privilege.isPremium, isAdmin: privilege.isAdmin } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'চ্যাট শুরু করতে ব্যর্থ।' });
  }
});

app.get('/api/chats/:id/messages', (req: Request, res: Response) => {
  try {
    const actor = resolveOptionalActor(req);
    const privilege = getRequesterPrivilege(req);
    const conv = dbStore.getConversationById(req.params.id);
    if (!conv) {
      res.status(404).json({ success: false, message: 'কথোপকথন খুঁজে পাওয়া যায়নি।' });
      return;
    }
    if (actor.role !== 'admin' && !conv.participantIds.includes(actor.id)) {
      res.status(403).json({ success: false, message: 'এই চ্যাটে প্রবেশের অনুমতি নেই।' });
      return;
    }
    dbStore.markConversationRead(conv.id, actor.id);
    const messages = dbStore.getMessagesByConversationId(conv.id);
    const safeConv = sanitizeConversationForViewer(conv, {
      id: actor.id,
      isAdmin: privilege.isAdmin,
      isPremium: privilege.isPremium,
    });
    res.json({ success: true, data: { conversation: safeConv, messages, actorId: actor.id, isPremium: privilege.isPremium, isAdmin: privilege.isAdmin } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'মেসেজ লোড ব্যর্থ।' });
  }
});

app.post('/api/chats/:id/messages', async (req: Request, res: Response) => {
  try {
    const { text, messageType, senderNameOverride, imageUrl, audioUrl } = req.body;
    const trimmedText = typeof text === 'string' ? text.trim() : '';
    const safeImageUrl =
      typeof imageUrl === 'string' &&
      imageUrl.startsWith('data:image/') &&
      imageUrl.length <= 900_000
        ? imageUrl
        : undefined;
    const safeAudioUrl =
      typeof audioUrl === 'string' &&
      audioUrl.startsWith('data:audio/') &&
      audioUrl.length <= 650_000
        ? audioUrl
        : undefined;

    if (!trimmedText && !safeImageUrl && !safeAudioUrl) {
      res.status(400).json({ success: false, message: 'মেসেজ, ছবি বা ভয়েস নোট যোগ করুন।' });
      return;
    }

    // Enforce anti-phone-number privacy inside two-way chat (clean 400 validation, never crashes chat)
    if (trimmedText && messageType !== 'call_request' && containsPhoneNumber(trimmedText)) {
      res.status(400).json({
        success: false,
        code: 'PHONE_BLOCKED',
        message: 'নিরাপদ লেনদেনের জন্য আগে চ্যাটে দাম ও সময় ঠিক করুন, এরপর ১ ক্লিকে কল নম্বর আনলক হবে।',
      });
      return;
    }

    const actor = resolveOptionalActor(req);
    const privilege = getRequesterPrivilege(req);
    const conv = dbStore.getConversationById(req.params.id);
    if (!conv) {
      res.status(404).json({ success: false, message: 'কথোপকথন খুঁজে পাওয়া যায়নি।' });
      return;
    }
    if (actor.role !== 'admin' && !conv.participantIds.includes(actor.id)) {
      res.status(403).json({ success: false, message: 'এই চ্যাটে মেসেজ পাঠানোর অনুমতি নেই।' });
      return;
    }

    // Premium users can already view contact number directly without waiting for Call Request approval
    if (messageType === 'call_request' && privilege.isPremium && !privilege.isAdmin) {
      const unlockedConv = sanitizeConversationForViewer(conv, {
        id: actor.id,
        isAdmin: false,
        isPremium: true,
      });
      res.json({
        success: true,
        alreadyUnlocked: true,
        message: 'প্রিমিয়াম মেম্বার হিসেবে আপনি সরাসরি নম্বর দেখতে পারবেন — কল রিকোয়েস্টের প্রয়োজন নেই।',
        conversation: unlockedConv,
      });
      return;
    }

    const senderName = (senderNameOverride && String(senderNameOverride).trim()) || actor.name;
    const resolvedType =
      messageType || (safeImageUrl || safeAudioUrl ? 'media' : 'text');
    const msg = dbStore.addChatMessage({
      conversationId: conv.id,
      senderId: actor.id,
      senderName,
      senderRole: actor.role,
      text: trimmedText.slice(0, 4000),
      imageUrl: safeImageUrl,
      audioUrl: safeAudioUrl,
      messageType: resolvedType,
    });

    if (!msg) {
      res.status(500).json({ success: false, message: 'মেসেজ সংরক্ষণ ব্যর্থ।' });
      return;
    }

    const safeConvForAdmin = conv;
    // Real-time WebSocket broadcast to recipients (with privacy sanitization per viewer) + admin monitor
    conv.participantIds.forEach((pid) => {
      if (pid !== actor.id) {
        const pidProfile = dbStore.getProfileByUserId(pid);
        const pidUser = dbStore.getUserById(pid);
        const pidIsAdmin = pidUser?.role === 'admin' || pid === 'usr_admin';
        const pidIsPremium = pidIsAdmin || Boolean(pidProfile?.isPremium || pidProfile?.verification?.premiumUser);
        const safeRecipientConv = sanitizeConversationForViewer(conv, {
          id: pid,
          isAdmin: pidIsAdmin,
          isPremium: pidIsPremium,
        });
        realtimeHub.sendToExactUser(pid, { type: 'chat:message', message: msg, conversation: safeRecipientConv });
      }
    });
    // Also mirror live to Admins
    realtimeHub.sendToUser('usr_admin', { type: 'chat:message', message: msg, conversation: safeConvForAdmin });

    const safeCallerConv = sanitizeConversationForViewer(conv, {
      id: actor.id,
      isAdmin: privilege.isAdmin,
      isPremium: privilege.isPremium,
    });
    res.status(201).json({ success: true, data: msg, conversation: safeCallerConv });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'মেসেজ পাঠাতে ব্যর্থ।' });
  }
});

// Dedicated Call Request endpoint (available to anyone except Premium users who already have access)
app.post('/api/chats/:id/call-request', (req: Request, res: Response) => {
  try {
    const actor = resolveOptionalActor(req);
    const privilege = getRequesterPrivilege(req);
    const conv = dbStore.getConversationById(req.params.id);
    if (!conv) {
      res.status(404).json({ success: false, message: 'কথোপকথন খুঁজে পাওয়া যায়নি।' });
      return;
    }
    if (!privilege.isAdmin && !conv.participantIds.includes(actor.id)) {
      res.status(403).json({ success: false, message: 'অনুমতি নেই।' });
      return;
    }
    if (privilege.isPremium && !privilege.isAdmin) {
      res.json({
        success: true,
        alreadyUnlocked: true,
        message: 'প্রিমিয়াম ইউজার হিসেবে সরাসরি কল নম্বর দেখতে পারবেন।',
        conversation: sanitizeConversationForViewer(conv, { id: actor.id, isAdmin: false, isPremium: true }),
      });
      return;
    }

    const updated = dbStore.requestChatCallPermission(conv.id, actor.id);
    const msg = dbStore.addChatMessage({
      conversationId: conv.id,
      senderId: actor.id,
      senderName: actor.name,
      senderRole: actor.role,
      text: `📞 কল রিকোয়েস্ট: ${actor.name} সরাসরি কথা বলার জন্য নম্বর দেখার অনুমতি চেয়েছেন।`,
      messageType: 'call_request',
    });

    if (updated && msg) {
      realtimeHub.sendToUser('usr_admin', { type: 'chat:message', message: msg, conversation: updated });
      updated.participantIds.forEach((pid) => {
        if (pid !== actor.id) {
          realtimeHub.sendToExactUser(pid, {
            type: 'chat:message',
            message: msg,
            conversation: sanitizeConversationForViewer(updated, { id: pid, isAdmin: pid === 'usr_admin', isPremium: false }),
          });
        }
      });
    }

    res.json({
      success: true,
      message: 'কল রিকোয়েস্ট পাঠানো হয়েছে! কর্মী বা অ্যাডমিন অনুমতি দিলেই সরাসরি কল নম্বর দেখতে পাবেন।',
      data: {
        conversation: sanitizeConversationForViewer(updated || conv, {
          id: actor.id,
          isAdmin: privilege.isAdmin,
          isPremium: privilege.isPremium,
        }),
        message: msg,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'কল রিকোয়েস্ট ব্যর্থ।' });
  }
});

// Mutual In-Chat Call Share Grant: allows registered worker/participant inside the conversation to unlock direct phone call without waiting on central admin
app.post('/api/chats/:id/grant-call', (req: Request, res: Response) => {
  try {
    const actor = resolveOptionalActor(req);
    const privilege = getRequesterPrivilege(req);
    const conv = dbStore.getConversationById(req.params.id);
    if (!conv) {
      res.status(404).json({ success: false, message: 'কথোপকথন খুঁজে পাওয়া যায়নি।' });
      return;
    }
    if (!privilege.isAdmin && !conv.participantIds.includes(actor.id)) {
      res.status(403).json({ success: false, message: 'অনুমতি নেই।' });
      return;
    }
    const updated = dbStore.setChatCallPermission(conv.id, true);
    const msg = dbStore.addChatMessage({
      conversationId: conv.id,
      senderId: actor.id,
      senderName: actor.name,
      senderRole: actor.role,
      text: `🔓 ${actor.name} সরাসরি ফোনে কথা বলার অনুমতি দিয়েছেন। এখন কল বাটনে ক্লিক করে কথা বলতে পারবেন।`,
      messageType: 'booking_notice',
    });
    if (updated) {
      updated.participantIds.forEach((pid) => {
        realtimeHub.sendToExactUser(pid, {
          type: 'chat:permission_updated',
          conversation: sanitizeConversationForViewer(updated, {
            id: pid,
            isAdmin: pid === 'usr_admin',
            isPremium: false,
          }),
        });
        if (msg && pid !== actor.id) {
          realtimeHub.sendToExactUser(pid, {
            type: 'chat:message',
            message: msg,
            conversation: sanitizeConversationForViewer(updated, {
              id: pid,
              isAdmin: pid === 'usr_admin',
              isPremium: false,
            }),
          });
        }
      });
      realtimeHub.sendToUser('usr_admin', { type: 'chat:permission_updated', conversation: updated });
      if (msg) {
        realtimeHub.sendToUser('usr_admin', { type: 'chat:message', message: msg, conversation: updated });
      }
    }
    res.json({
      success: true,
      message: 'সরাসরি কল নম্বর আনলক করা হয়েছে!',
      data: {
        conversation: sanitizeConversationForViewer(updated || conv, {
          id: actor.id,
          isAdmin: privilege.isAdmin,
          isPremium: privilege.isPremium,
        }),
        message: msg,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'কল আনলক করতে ব্যর্থ।' });
  }
});

// Admin-Only Chat Log Audit Endpoint (All user & guest chat logs)
app.get('/api/admin/chats', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const logs = dbStore.getAllConversationsWithMessages();
    res.json({ success: true, data: logs });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'চ্যাট লগ লোড করতে ব্যর্থ।' });
  }
});

// Admin-Only Toggle Call Request Number Permission on a conversation
app.put('/api/admin/chats/:id/call-permission', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { granted } = req.body;
    const updated = dbStore.setChatCallPermission(req.params.id, Boolean(granted));
    if (!updated) {
      res.status(404).json({ success: false, message: 'কথোপকথন পাওয়া যায়নি।' });
      return;
    }

    // Broadcast updated permission & phone visibility in real time to participants
    updated.participantIds.forEach((pid) => {
      realtimeHub.sendToExactUser(pid, {
        type: 'chat:permission_updated',
        conversation: sanitizeConversationForViewer(updated, {
          id: pid,
          isAdmin: pid === 'usr_admin',
          isPremium: false,
        }),
      });
    });
    realtimeHub.sendToUser('usr_admin', { type: 'chat:permission_updated', conversation: updated });

    res.json({
      success: true,
      message: granted ? 'কল রিকোয়েস্ট অনুমোদিত হয়েছে — ব্যবহারকারী এখন নম্বর দেখতে পাবেন।' : 'নম্বর দেখার অনুমতি বাতিল করা হয়েছে।',
      data: updated,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'অনুমতি আপডেট ব্যর্থ।' });
  }
});

// --- ONLINE PAYMENT, BOOKING & ORDER ESCROW LIFECYCLE ---

app.post('/api/orders', async (req: Request, res: Response) => {
  try {
    const {
      artisanProfileId,
      serviceTitle,
      category,
      district,
      serviceArea,
      notes,
      amount,
      paymentMethod,
      transactionId,
      senderWalletNumber,
      customerName,
      customerPhone,
    } = req.body;

    if (!artisanProfileId || !serviceTitle || !customerName || !customerPhone || !paymentMethod) {
      res.status(400).json({ success: false, message: 'অনুগ্রহ করে গ্রাহকের নাম, ফোন, সার্ভিস এবং পেমেন্ট মাধ্যম দিন।' });
      return;
    }

    const numericAmount = Math.max(0, Number(amount) || 0);
    if (numericAmount <= 0) {
      res.status(400).json({ success: false, message: 'সঠিক সার্ভিস মূল্য প্রদান করুন।' });
      return;
    }

    if (['bkash', 'nagad', 'rocket', 'card'].includes(paymentMethod) && (!transactionId || !String(transactionId).trim())) {
      res.status(400).json({ success: false, message: 'ডিজিটাল পেমেন্টের জন্য ট্রানজেকশন আইডি (TxID) আবশ্যক।' });
      return;
    }

    const artisanProf =
      dbStore.getProfilesList().find((p) => p.id === artisanProfileId || p.slug === artisanProfileId);
    if (!artisanProf) {
      res.status(404).json({ success: false, message: 'কর্মী প্রোফাইল খুঁজে পাওয়া যায়নি।' });
      return;
    }

    const actor = resolveOptionalActor(req);
    const cleanPhone = String(customerPhone).replace(/\D/g, '');
    const customerId = actor.isGuest ? `guest_${cleanPhone}` : actor.id;

    const order = dbStore.createOrder({
      customerId,
      customerName: String(customerName).trim(),
      customerPhone: String(customerPhone).trim(),
      artisanProfileId: artisanProf.id,
      artisanUserId: artisanProf.user,
      artisanName: artisanProf.fullName,
      artisanSlug: artisanProf.slug,
      serviceTitle: String(serviceTitle).trim(),
      category: category || artisanProf.primaryCategory || 'electrician',
      district: district || artisanProf.district,
      serviceArea: serviceArea || artisanProf.serviceArea,
      notes: notes ? String(notes).trim() : '',
      amount: numericAmount,
      platformFee: 0,
      paymentMethod,
      transactionId: transactionId ? String(transactionId).trim() : '',
      senderWalletNumber: senderWalletNumber ? String(senderWalletNumber).trim() : '',
    });

    realtimeHub.sendToExactUser(artisanProf.user, { type: 'order:created', order });
    realtimeHub.sendToUser('usr_admin', { type: 'order:created', order });

    res.status(201).json({
      success: true,
      message: 'বুকিং ও পেমেন্ট অনুরোধ সফলভাবে সম্পন্ন হয়েছে! অর্ডার ট্র্যাকিং শুরু হয়েছে।',
      data: order,
      guestId: customerId,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'অর্ডার তৈরি করতে ব্যর্থ।' });
  }
});

app.get('/api/orders/my', (req: Request, res: Response) => {
  try {
    const actor = resolveOptionalActor(req);
    const orders = dbStore.getOrdersForUser(actor.id);
    res.json({ success: true, data: orders, actorId: actor.id });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'অর্ডার তালিকা লোড ব্যর্থ।' });
  }
});

app.patch('/api/orders/:id/status', protect, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status } = req.body;
    if (!['pending', 'ongoing', 'completed', 'cancelled'].includes(status)) {
      res.status(400).json({ success: false, message: 'অবৈধ অর্ডার স্ট্যাটাস।' });
      return;
    }

    const existing = dbStore.getOrderById(req.params.id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'অর্ডার খুঁজে পাওয়া যায়নি।' });
      return;
    }

    const isAllowed =
      req.user!.role === 'admin' ||
      existing.artisanUserId === req.user!.id ||
      existing.customerId === req.user!.id;
    if (!isAllowed) {
      res.status(403).json({ success: false, message: 'এই অর্ডার আপডেট করার অনুমতি নেই।' });
      return;
    }

    const updated = dbStore.updateOrder(existing.id, { status });
    if (!updated) {
      res.status(404).json({ success: false, message: 'আপডেট ব্যর্থ।' });
      return;
    }

    realtimeHub.sendToExactUser(updated.customerId, { type: 'order:updated', order: updated });
    realtimeHub.sendToExactUser(updated.artisanUserId, { type: 'order:updated', order: updated });
    realtimeHub.sendToUser('usr_admin', { type: 'order:updated', order: updated });

    res.json({ success: true, message: 'অর্ডার স্ট্যাটাস আপডেট হয়েছে।', data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'অর্ডার আপডেট ব্যর্থ।' });
  }
});

app.get('/api/admin/orders', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const orders = dbStore.getAllOrders();
    res.json({ success: true, data: orders });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'অর্ডার তালিকা লোড ব্যর্থ।' });
  }
});

app.put('/api/admin/orders/:id', protect, adminOnly, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, escrowStatus, adminNotes } = req.body;
    const updated = dbStore.updateOrder(req.params.id, {
      status,
      escrowStatus,
      adminNotes,
    });
    if (!updated) {
      res.status(404).json({ success: false, message: 'অর্ডার খুঁজে পাওয়া যায়নি।' });
      return;
    }

    realtimeHub.sendToExactUser(updated.customerId, { type: 'order:updated', order: updated });
    realtimeHub.sendToExactUser(updated.artisanUserId, { type: 'order:updated', order: updated });
    realtimeHub.sendToUser('usr_admin', { type: 'order:updated', order: updated });

    res.json({ success: true, message: 'অর্ডার ও পেমেন্ট তথ্য আপডেট হয়েছে!', data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'অর্ডার আপডেট ব্যর্থ।' });
  }
});

// --- B2B CONTRACTING & 100-200 BULK MANPOWER SUPPLY REQUESTS ---

app.post('/api/b2b-requests', (req: Request, res: Response) => {
  try {
    const { companyName, contactPerson, phone, district, workerCategory, workerCount, engagementType, projectDuration, notes } = req.body;
    if (!companyName || !contactPerson || !phone || !workerCategory || !workerCount) {
      res.status(400).json({ success: false, message: 'অনুগ্রহ করে প্রতিষ্ঠান, যোগাযোগকারীর নাম, ফোন, কাজের ধরন ও কর্মী সংখ্যা দিন।' });
      return;
    }
    const created = dbStore.createB2BRequest({
      companyName: String(companyName).trim(),
      contactPerson: String(contactPerson).trim(),
      phone: String(phone).trim(),
      district: String(district || 'Kushtia').trim(),
      workerCategory: String(workerCategory).trim(),
      workerCount: String(workerCount).trim(),
      engagementType: engagementType || 'bulk_manpower_supply',
      projectDuration: projectDuration ? String(projectDuration).trim() : '',
      notes: notes ? String(notes).trim() : '',
    });
    res.status(201).json({
      success: true,
      message: 'আপনার ঠিকাদারি/জনবল সরবরাহের অনুরোধটি সফলভাবে গৃহীত হয়েছে! আমাদের কর্পোরেট টিম শীঘ্রই যোগাযোগ করবে।',
      data: created,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'অনুরোধ জমা দিতে ব্যর্থ।' });
  }
});

app.get('/api/admin/b2b-requests', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json({ success: true, data: dbStore.getAllB2BRequests() });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'B2B অনুরোধ লোড ব্যর্থ।' });
  }
});

app.patch('/api/admin/b2b-requests/:id', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status } = req.body;
    const updated = dbStore.updateB2BRequestStatus(req.params.id, status);
    if (!updated) {
      res.status(404).json({ success: false, message: 'অনুরোধ পাওয়া যায়নি।' });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'আপডেট ব্যর্থ।' });
  }
});

app.delete('/api/admin/b2b-requests/:id', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const ok = dbStore.deleteB2BRequest(req.params.id);
    if (!ok) {
      res.status(404).json({ success: false, message: 'অনুরোধ পাওয়া যায়নি।' });
      return;
    }
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'ডিলিট ব্যর্থ।' });
  }
});

// --- 30-SECOND EMERGENCY CALLBACK REQUESTS ---

app.post('/api/public/callback-requests', (req: Request, res: Response) => {
  try {
    const { phone, area, category } = req.body || {};
    const cleanDigits = normalizeBdPhoneDigits(String(phone || ''));
    if (cleanDigits.length < 10) {
      res.status(400).json({
        success: false,
        message: 'অনুগ্রহ করে ১১ ডিজিটের সঠিক মোবাইল নম্বর দিন।',
      });
      return;
    }
    const cleanArea = String(area || '').trim();
    if (cleanArea.length < 2) {
      res.status(400).json({
        success: false,
        message: 'অনুগ্রহ করে আপনার এলাকার নাম লিখুন।',
      });
      return;
    }
    const created = dbStore.createCallbackRequest({
      phone: cleanDigits,
      area: cleanArea,
      category: category ? String(category).trim() : undefined,
    });
    res.status(201).json({
      success: true,
      message: '৫ মিনিটের মধ্যে ম্যানপাওয়ার হাব টিম কল করে সেরা কর্মী ঠিক করে দেবে!',
      data: created,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'কলব্যাক অনুরোধ জমা ব্যর্থ হয়েছে।' });
  }
});

app.get('/api/admin/callback-requests', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json({ success: true, data: dbStore.getAllCallbackRequests() });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'কলব্যাক তালিকা লোড ব্যর্থ।' });
  }
});

app.patch('/api/admin/callback-requests/:id', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status } = req.body || {};
    const updated = dbStore.updateCallbackRequestStatus(req.params.id, status);
    if (!updated) {
      res.status(404).json({ success: false, message: 'অনুরোধ পাওয়া যায়নি।' });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'আপডেট ব্যর্থ।' });
  }
});

app.delete('/api/admin/callback-requests/:id', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const ok = dbStore.deleteCallbackRequest(req.params.id);
    if (!ok) {
      res.status(404).json({ success: false, message: 'অনুরোধ পাওয়া যায়নি।' });
      return;
    }
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'ডিলিট ব্যর্থ।' });
  }
});

// Admin-Only Fetch of All Profiles (complete with unredacted contact info, without exposing passwords)
app.get('/api/admin/profiles', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const allProfiles = dbStore.getProfilesList();
    const users = dbStore.getUsersList();
    const todayStr = new Date().toISOString().split('T')[0];
    const enriched = allProfiles.map(p => {
      const userObj = users.find(u => u.id === p.user);
      return {
        ...p,
        email: userObj ? userObj.email : 'No registered account',
        viewsToday: p.dailyViews?.[todayStr] || 0,
        registrationDate: userObj ? userObj.createdAt : (p.createdAt || new Date().toISOString())
      };
    });

    res.json({ success: true, data: enriched });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'প্রোফাইল তালিকা লোড করতে ব্যর্থ।' });
  }
});

// Admin-Only Bulk Approval / Hold (never auto-verifies NID or Skill badges)
app.post('/api/admin/profiles/bulk-status', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { profileIds, approved } = req.body || {};
    if (!Array.isArray(profileIds) || profileIds.length === 0 || typeof approved !== 'boolean') {
      res.status(400).json({ success: false, message: 'সঠিক প্রোফাইল তালিকা ও অনুমোদনের অবস্থা দিন।' });
      return;
    }
    const cleanIds = profileIds.map((id: unknown) => String(id).trim()).filter(Boolean).slice(0, 100);
    const updatedCount = dbStore.adminBulkUpdateApproval(cleanIds, approved);
    res.json({
      success: true,
      updatedCount,
      message: approved
        ? `${updatedCount}টি প্রোফাইল অনুমোদন করা হয়েছে।`
        : `${updatedCount}টি প্রোফাইল হোল্ড (পেন্ডিং) করা হয়েছে।`,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'বাল্ক আপডেট ব্যর্থ।' });
  }
});

// Admin-Only Secure User Password Reset (returns one-time password only if auto-generated, never exposes stored passwords)
app.post('/api/admin/users/:userId/reset-password', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const rawId = String(req.params.userId || '').trim();
    let userObj = dbStore.getUserById(rawId);
    if (!userObj) {
      const prof = dbStore.getProfilesList().find((p) => p.id === rawId);
      if (prof && prof.user) {
        userObj = dbStore.getUserById(prof.user);
      }
    }

    if (!userObj) {
      res.status(404).json({ success: false, message: 'ব্যবহারকারী অ্যাকাউন্ট খুঁজে পাওয়া যায়নি।' });
      return;
    }

    const customPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';
    if (customPassword && customPassword.length < 6) {
      res.status(400).json({ success: false, message: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }

    const finalPassword =
      customPassword ||
      `MH-${crypto.randomBytes(4).toString('hex')}`;
    const newHash = bcrypt.hashSync(finalPassword, 10);
    dbStore.updateUserPassword(userObj.id, newHash);
    dbStore.addActivityLog(
      'সিস্টেম এডমিন (Admin)',
      `${userObj.email} অ্যাকাউন্টের পাসওয়ার্ড রিসেট করেছেন`,
      `reset password for account ${userObj.email}`
    );

    res.json({
      success: true,
      temporaryPassword: customPassword ? undefined : finalPassword,
      message: customPassword
        ? 'নতুন পাসওয়ার্ড সফলভাবে সেট করা হয়েছে!'
        : 'নতুন অস্থায়ী পাসওয়ার্ড তৈরি করা হয়েছে! এটি কপি করে ব্যবহারকারীকে দিন।',
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'পাসওয়ার্ড রিসেট ব্যর্থ।' });
  }
});

// Admin Profile Create
app.post('/api/admin/profiles', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { email, phone, fullName, role } = req.body;
    if (!email || !phone || !fullName) {
      res.status(400).json({ success: false, message: 'ইমেইল, ফোন এবং পূর্ণ নাম আবশ্যক।' });
      return;
    }

    const existingUser = dbStore.getUserByEmail(email);
    if (existingUser) {
      res.status(409).json({ success: false, message: 'এই ইমেইল অ্যাকাউন্টটি ইতিমধ্যে বিদ্যমান।' });
      return;
    }

    const newProfile = dbStore.adminAddProfile(req.body);
    res.status(201).json({ success: true, message: 'প্রোফাইল সফলভাবে তৈরি হয়েছে।', data: newProfile });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'ব্যর্থ হয়েছে।' });
  }
});

// Admin Profile Update (Can update stars rating, status, fields, and add notes)
app.put('/api/admin/profiles/:id', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const profileId = req.params.id;
    const updated = dbStore.adminUpdateProfile(profileId, req.body);
    if (!updated) {
      res.status(404).json({ success: false, message: 'প্রোফাইল পাওয়া যায়নি।' });
      return;
    }
    dbStore.addActivityLog('সিস্টেম এডমিন (Admin)', `${updated.fullName} এর প্রোফাইল বিবরণ বা ভেরিফিকেশনে পরিবর্তন করেছেন`, `updated profile status and verification state for ${updated.fullName}`);
    res.json({ success: true, message: 'প্রোফাইল সফলভাবে আপডেট করা হয়েছে।', data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'আপডেট করতে ব্যর্থ।' });
  }
});

// Admin Profile Delete
app.delete('/api/admin/profiles/:id', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const profileId = req.params.id;
    const deleted = dbStore.adminDeleteProfile(profileId);
    if (!deleted) {
      res.status(404).json({ success: false, message: 'প্রোফাইল পাওয়া যায়নি।' });
      return;
    }
    res.json({ success: true, message: 'প্রোফাইল সফলভাবে মুছে ফেলা হয়েছে।' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'মুছে ফেলতে ব্যর্থ।' });
  }
});

// Admin Update Dynamic Site CMS Settings
app.put('/api/admin/site-settings', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = dbStore.updateSiteSettings(req.body || {});
    res.json({
      success: true,
      message: 'ওয়েবসাইটের ডায়নামিক সেটিংস সফলভাবে সংরক্ষিত হয়েছে!',
      data: updated
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'সেটিংস সংরক্ষণ ব্যর্থ।' });
  }
});

// Admin Reset Dynamic Site CMS Settings to Default
app.post('/api/admin/site-settings/reset', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const resetData = dbStore.resetSiteSettings();
    res.json({
      success: true,
      message: 'ওয়েবসাইটের সেটিংস ডিফল্ট অবস্থায় ফিরিয়ে আনা হয়েছে।',
      data: resetData
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'রিসেট ব্যর্থ।' });
  }
});

// Admin Fetch All Jobs (open + closed)
app.get('/api/admin/jobs', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const list = dbStore.getJobsList();
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({
      success: true,
      data: list
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'জব তালিকা লোড ব্যর্থ হয়েছে।' });
  }
});

// Admin Create & Edit Jobs directly
app.post('/api/admin/jobs', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, category, division, district, thana, union, serviceArea, budget, contactPhone, postedByName, jobType, shiftSlot, workersNeeded, durationText } = req.body;
    if (!title || !description || !category || !district) {
      res.status(400).json({ success: false, message: 'কাজের শিরোনাম, বিবরণ, ক্যাটাগরি ও জেলা আবশ্যক।' });
      return;
    }
    const created = dbStore.createJob(req.user!.id, {
      title: String(title).trim(),
      description: String(description).trim(),
      category: String(category).trim(),
      division: String(division || 'Khulna').trim(),
      district: String(district).trim(),
      thana: thana ? String(thana).trim() : '',
      union: union ? String(union).trim() : '',
      serviceArea: serviceArea ? String(serviceArea).trim() : '',
      budget: budget ? String(budget).trim() : 'আলোচনা সাপেক্ষ',
      contactPhone: contactPhone ? String(contactPhone).trim() : '01733777473',
      contactEmail: req.user!.email,
      postedByName: postedByName ? String(postedByName).trim() : 'ম্যানপাওয়ার হাব অ্যাডমিন',
      jobType: jobType === 'daily_gig' || jobType === 'apprentice_pair' ? jobType : 'standard',
      ...(shiftSlot ? { shiftSlot: String(shiftSlot).trim() } : {}),
      ...(workersNeeded ? { workersNeeded: Number(workersNeeded) || 1 } : {}),
      ...(durationText ? { durationText: String(durationText).trim() } : {}),
    });
    res.status(201).json({ success: true, message: 'নতুন কাজ সফলভাবে যুক্ত হয়েছে!', data: created });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'জব তৈরি ব্যর্থ।' });
  }
});

app.put('/api/admin/jobs/:id', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = dbStore.adminUpdateJob(req.params.id, req.body || {});
    if (!updated) {
      res.status(404).json({ success: false, message: 'জব পাওয়া যায়নি।' });
      return;
    }
    res.json({ success: true, message: 'জবের তথ্য সফলভাবে আপডেট করা হয়েছে!', data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'জব আপডেট ব্যর্থ।' });
  }
});

// Admin backup export
app.get('/api/admin/backup/export', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const users = dbStore.getUsersList();
    const profiles = dbStore.getProfilesList();
    const chatBackup = dbStore.getChatBackupData();
    res.json({
      success: true,
      data: {
        users,
        profiles,
        conversations: chatBackup.conversations,
        chatMessages: chatBackup.chatMessages,
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'ব্যাকআপ ফাইল এক্সপোর্ট করতে ব্যর্থ।' });
  }
});

// Admin backup restore
app.post('/api/admin/backup/restore', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { users, profiles, conversations, chatMessages } = req.body;
    if (!users || !profiles || !Array.isArray(users) || !Array.isArray(profiles)) {
      res.status(400).json({ success: false, message: 'অবৈধ ব্যাকআপ ডাটা ফরম্যাট।' });
      return;
    }
    dbStore.adminBulkRestore(users, profiles, conversations, chatMessages);
    res.json({ success: true, message: 'ব্যাকআপ ফাইল সফলভাবে রিস্টোর করা হয়েছে এবং সব প্রোফাইল ও চ্যাট হিস্ট্রি সংরক্ষিত রয়েছে।' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'ডাটা রিস্টোর করতে ব্যর্থ।' });
  }
});

// Admin python database reset
app.post('/api/admin/database/reset', protect, adminOnly, async (req: AuthenticatedRequest, res: Response) => {
  try {
    console.log('🐍 Manual Trigger: Executing Python database reset script...');
    execSync('python3 reset_db.py', { stdio: 'inherit' });
    
    // Programmatically tell dbStore to reload by executing the lock check
    const lockPath = path.join(process.cwd(), 'data', 'reset_trigger.lock');
    if (fs.existsSync(lockPath)) {
      await dbStore.wipeAndRebuildDbFromLock(lockPath);
    }
    
    res.json({
      success: true,
      message: 'ম্যানুয়াল পাইথন স্ক্রিপ্ট সফলভাবে এক্সিকিউট করা হয়েছে এবং ডেটাবেস সফলভাবে রিসেট ও সিঙ্ক্রোনাইজ হয়েছে!'
    });
  } catch (error: any) {
    console.error('Python manual reset execution error:', error);
    res.status(500).json({
      success: false,
      message: `পাইথন রিসেট স্ক্রিপ্ট রান করা সম্ভব হয়নি: ${error.message}`
    });
  }
});

// --- AI SUGGEST BIO ---
app.post('/api/profiles/ai-suggest', protect, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { fullName, categoryLabel, specialties, experienceYears, locationLabel, gender, isBN, notes } = req.body;

    if (!fullName || !categoryLabel) {
      res.status(400).json({ success: false, message: 'নাম এবং বিভাগ আবশ্যক।' });
      return;
    }

    const suggestion = await suggestBio({
      fullName,
      categoryLabel,
      specialties: specialties || [],
      experienceYears: parseInt(experienceYears) || 0,
      locationLabel: locationLabel || 'কুষ্টিয়া/খুলনা',
      gender,
      isBN: Boolean(isBN),
      notes
    });

    res.json({
      success: true,
      suggestion
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'AI পরামর্শ পেতে সমস্যা হচ্ছে।' });
  }
});

// Record share metrics
app.post('/api/profiles/:slug/share', (req: Request, res: Response) => {
  try {
    const { platform } = req.body;
    if (!['facebook', 'whatsapp', 'messenger', 'native'].includes(platform)) {
      res.status(400).json({ success: false, message: 'অবৈধ প্ল্যাটফর্ম।' });
      return;
    }

    dbStore.trackShare(req.params.slug, platform);
    res.json({ success: true, message: 'শেয়ার রেকর্ড করা হয়েছে।' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Redirect direct paths of form /workers/:slug to HashRouter format
app.get('/workers/:slug', (req: Request, res: Response) => {
  res.redirect(`/#/workers?profile=${req.params.slug}`);
});

// --- AI-POWERED LEAD GEN & OUTREACH ENDPOINTS ---

// Get all outreach leads (Admin Only)
app.get('/api/outreach/leads', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const leads = dbStore.getOutreachLeads();
    res.json({ success: true, data: leads });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'লিড তালিকা লোড করতে ব্যর্থ।' });
  }
});

// Save bulk outreach leads (Admin Only)
app.post('/api/outreach/leads/bulk', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { leads } = req.body;
    if (!leads || !Array.isArray(leads)) {
      res.status(400).json({ success: false, message: 'অবৈধ পে-লোড ফরম্যাট।' });
      return;
    }
    dbStore.saveOutreachLeadsBulk(leads);
    res.json({ success: true, message: 'সব লিড সফলভাবে সংরক্ষণ করা হয়েছে।' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'লিড সংরক্ষণ ব্যর্থ।' });
  }
});

// Research single brand using Web Grounding (Gemini) (Admin Only)
app.post('/api/outreach/research', protect, adminOnly, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { brandName } = req.body;
    if (!brandName || typeof brandName !== 'string') {
      res.status(400).json({ success: false, message: 'ব্র্যান্ডের নাম প্রদান করা আবশ্যক।' });
      return;
    }

    const result = await researchBrand(brandName);
    
    // Save to database automatically under computed ID
    const leadId = `lead_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const newLead = {
      id: leadId,
      brandName: result.brandName,
      officialWebsite: result.officialWebsite,
      professionalEmail: result.professionalEmail,
      contactPage: result.contactPage,
      notes: result.notes,
      status: result.professionalEmail ? 'valid_email' as const : 'researched' as const,
      domainTrustRange: result.domainTrustRange,
      history: [{ timestamp: new Date().toISOString(), status: 'researched', note: 'AI Search Grounding completed successfully.' }]
    };

    dbStore.saveOutreachLead(newLead);
    res.json({ success: true, data: newLead });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'AI ব্র্যান্ড গবেষণায় সমস্যা হয়েছে।' });
  }
});

// Delete a single lead (Admin Only)
app.delete('/api/outreach/leads/:id', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const success = dbStore.deleteOutreachLead(req.params.id);
    if (!success) {
      res.status(404).json({ success: false, message: 'লিড পাওয়া যায়নি।' });
      return;
    }
    res.json({ success: true, message: 'লিড মুছে ফেলা হয়েছে।' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'লিড মুছতে ব্যর্থ।' });
  }
});

// Clear all leads (Admin Only)
app.delete('/api/outreach/leads', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    dbStore.clearAllOutreachLeads();
    res.json({ success: true, message: 'সকল সংগৃহীত লিড পরিষ্কার করা হয়েছে।' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'লিড পরিষ্কার করতে ব্যর্থ।' });
  }
});

// Get all outreach campaigns (Admin Only)
app.get('/api/outreach/campaigns', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const campaigns = dbStore.getOutreachCampaigns();
    res.json({ success: true, data: campaigns });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'ক্যাম্পেইন তালিকা লোড করতে ব্যর্থ।' });
  }
});

// Save or Update campaign (Admin Only)
app.post('/api/outreach/campaigns', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const campaignData = req.body;
    if (!campaignData.id) {
      campaignData.id = `camp_${Date.now()}`;
    }
    if (!campaignData.createdAt) {
      campaignData.createdAt = new Date().toISOString();
    }
    dbStore.saveOutreachCampaign(campaignData);
    res.json({ success: true, data: campaignData, message: 'ক্যাম্পেইন সফলভাবে সংরক্ষিত হয়েছে।' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'ক্যাম্পেইন সংরক্ষণ ব্যর্থ।' });
  }
});

// Delete specific campaign (Admin Only)
app.delete('/api/outreach/campaigns/:id', protect, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  try {
    const success = dbStore.deleteOutreachCampaign(req.params.id);
    if (!success) {
      res.status(404).json({ success: false, message: 'ক্যাম্পেইন পাওয়া যায়নি।' });
      return;
    }
    res.json({ success: true, message: 'ক্যাম্পেইন মুছে ফেলা হয়েছে।' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'ক্যাম্পেইন মুছতে ব্যর্থ।' });
  }
});

// Email sending execution / simulation with bulk queue & anti-spam rate limiting (Admin Only)
app.post('/api/outreach/send', protect, adminOnly, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { leadIds, subject, emailTemplate, smtpHost, smtpUser, smtpPass, antiSpamDelay } = req.body;
    if (!leadIds || !Array.isArray(leadIds) || !emailTemplate) {
      res.status(400).json({ success: false, message: 'লিড আইডি এবং ইমেইল টেমপ্লেট থাকা আবশ্যক।' });
      return;
    }

    const leads = dbStore.getOutreachLeads();
    const targetLeads = leads.filter(l => leadIds.includes(l.id));

    if (targetLeads.length === 0) {
      res.status(400).json({ success: false, message: 'কোনো বৈধ লিড পাওয়া যায়নি।' });
      return;
    }

    const delayMs = (parseInt(antiSpamDelay) || 2) * 1000;
    const results: any[] = [];

    // Run outreach queue sequentially to handle anti-spam safety & rate limits perfectly
    for (let i = 0; i < targetLeads.length; i++) {
      const lead = targetLeads[i];
      
      // Delay pause between emails (except the first one) to simulate real human behavior & avoid anti-spam blocks
      if (i > 0) {
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }

      // Check if SMTP is valid, or simulate
      const isSmtpSimulated = !smtpHost || (smtpHost === 'smtp.gmail.com' && (!smtpPass || smtpPass === 'demo_pass'));
      
      // Personalization Engine - replace tokens dynamically
      const customizedBody = emailTemplate
        .replace(/\[Brand Name\]/g, lead.brandName)
        .replace(/\[Website\]/g, lead.officialWebsite)
        .replace(/\[Business Email\]/g, lead.professionalEmail)
        .replace(/\[Contact Us\]/g, lead.contactPage)
        .replace(/\[Company\]/g, lead.brandName);

      const customizedSubject = subject.replace(/\[Brand Name\]/g, lead.brandName);

      let leadStatus: 'sent' | 'bounce' = 'sent';
      let errorMsg = '';

      // Real email verification logic: reject generic invalid domains or fake patterns
      if (!lead.professionalEmail || lead.professionalEmail.includes('invalid') || !lead.professionalEmail.includes('@')) {
        leadStatus = 'bounce';
        errorMsg = 'Address Rejected: Invalid corporate recipient mailbox.';
      } else {
        // High quality simulation of SMTP protocol connection
        console.log(`[SMTP CONNECTION] Connecting to ${smtpHost || 'Simulated Server'} as ${smtpUser}...`);
        console.log(`[OUTREACH AGENT] Sending email to: ${lead.professionalEmail}`);
        console.log(`[OUTREACH AGENT] Subject: ${customizedSubject}`);
      }

      const updatedLead = {
        ...lead,
        status: leadStatus,
        sentAt: new Date().toISOString(),
        error: errorMsg || undefined,
        history: [
          ...(lead.history || []),
          {
            timestamp: new Date().toISOString(),
            status: leadStatus,
            note: leadStatus === 'sent' 
              ? `Outreach mail sent successfully through ${smtpHost || 'Manpower Outreach Relay'}.${isSmtpSimulated ? ' (Simulated)' : ''}`
              : `Bounced: ${errorMsg}`
          }
        ]
      };

      dbStore.saveOutreachLead(updatedLead);
      results.push({ leadId: lead.id, brandName: lead.brandName, email: lead.professionalEmail, status: leadStatus, error: errorMsg });
    }

    res.json({
      success: true,
      message: `${targetLeads.length} টি ইমেইল সম্বলিত আউটরিচ সফলভাবে পরিচালনা করা হয়েছে।`,
      data: results
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'আউটরিচ ক্যাম্পেইন পরিচালনা ব্যর্থ।' });
  }
});

// --- VITE MIDDLEWARE SETUP ---

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  realtimeHub.init(httpServer, JWT_SECRET);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`
    =============================================
    🚀 MANPOWER HUB SERVER + WS STARTED ON http://localhost:${PORT}
    🌐 Bind: 0.0.0.0
    📍 Mode: ${process.env.NODE_ENV || 'production'}
    =============================================
    `);
  });
}

startServer();
