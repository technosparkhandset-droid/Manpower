import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { signInWithPopup } from 'firebase/auth';
import { firebaseAuth, googleProvider } from '../lib/firebaseClient';
import { useLanguage } from '../context/LanguageContext';
import {
  Loader2,
  AlertCircle,
  Lock,
  Mail,
  User,
  Phone,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';

const LoginRegister: React.FC = () => {
  const { t, isBN } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [role, setRole] = useState<'worker' | 'employer'>('worker');
  const [entryLevelMode, setEntryLevelMode] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'register' || paramMode === 'login') {
      setMode(paramMode);
    }
  }, [searchParams]);

  const finishAuth = (token: string) => {
    if (mode === 'register' && role === 'worker' && entryLevelMode) {
      localStorage.setItem('mh_entry_level_onboarding', '1');
    }
    localStorage.setItem('authToken', token);
    window.dispatchEvent(new Event('auth-changed'));
    navigate('/profile');
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const result = await signInWithPopup(firebaseAuth, googleProvider);
      const idToken = await result.user.getIdToken();
      const res = await fetch('/api/auth/firebase-google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, role }),
      });
      const data = await res.json();
      if (!data.success || !data.token) {
        throw new Error(data.message || 'Google sign-in failed');
      }
      finishAuth(data.token);
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user') {
        setError(
          isBN
            ? 'গুগল সাইন-ইন পপআপ বন্ধ করা হয়েছে।'
            : 'Google sign-in popup was closed.'
        );
      } else {
        setError(
          err?.message ||
            (isBN
              ? 'গুগল লগইন ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
              : 'Google login failed. Please try again.')
        );
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'login') {
      if (!email.trim() || !password) {
        setError(
          isBN
            ? 'মোবাইল নম্বর/ইমেইল এবং পাসওয়ার্ড দিন।'
            : 'Please enter your mobile number/email and password.'
        );
        return;
      }
    } else {
      if (!fullName.trim()) {
        setError(isBN ? 'আপনার পূর্ণ নাম দিন।' : 'Please enter your full name.');
        return;
      }
      const cleanPhone = phone.replace(/\D/g, '');
      const hasEmail = email.trim().includes('@');
      if (cleanPhone.length < 6 && !hasEmail) {
        setError(
          isBN
            ? 'আপনার সঠিক মোবাইল নম্বর দিন (ইমেইল না থাকলে সমস্যা নেই)।'
            : 'Please enter a valid mobile number (email is optional).'
        );
        return;
      }
      if (!password) {
        setError(isBN ? 'একটি পাসওয়ার্ড দিন।' : 'Please enter a password.');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { email: email.trim(), password }
          : {
              email: email.trim(),
              password,
              role,
              fullName: fullName.trim(),
              phone: phone.trim(),
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.success || !data.token) {
        throw new Error(data.message || 'Authentication failed');
      }
      finishAuth(data.token);
    } catch (err: any) {
      setError(
        err?.message ||
          (isBN ? 'প্রবেশ করতে সমস্যা হয়েছে।' : 'Authentication failed.')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-slate-50 dark:bg-gray-900 transition-colors duration-300 flex items-center justify-center py-10 px-4"
      id="login-register-page"
    >
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-700 font-bangla"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isBN ? 'হোমপেজে ফিরুন' : 'Back to Home'}</span>
          </Link>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-400 font-bangla">
            <ShieldCheck className="w-4 h-4" />
            <span>{isBN ? 'নিরাপদ প্রবেশ' : 'Verified Auth'}</span>
          </span>
        </div>

        {/* Brand Header */}
        <div className="text-center space-y-1">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-teal-700 rounded-2xl shadow-md mb-1">
            <span className="text-white font-bold text-base">MH</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-950 dark:text-white font-bangla tracking-tight">
            {t('nav.siteName')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-bangla">
            {isBN
              ? 'যাচাইকৃত স্থানীয় কর্মী, বিশেষজ্ঞ ও গ্রাহকদের নিরাপদ ডিজিটাল সংযোগ প্ল্যাটফর্ম'
              : 'Verified Local Workers & Employers Platform'}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-850 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl p-6 sm:p-8 space-y-5">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer font-bangla ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {isBN ? 'লগইন করুন' : 'Log In'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer font-bangla ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {isBN ? 'নতুন অ্যাকাউন্ট' : 'Create Account'}
            </button>
          </div>

          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 rounded-xl flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <p className="text-xs font-semibold text-red-700 dark:text-red-300 font-bangla">
                {error}
              </p>
            </div>
          )}

          {/* Role Selection (Only shown when creating a new account) */}
          {mode === 'register' && (
            <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
              <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 font-bangla">
                {isBN ? 'আপনি কী হিসেবে অ্যাকাউন্ট খুলতে চান?' : 'Select your account role:'}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRole('worker');
                    setEntryLevelMode(false);
                  }}
                  className={`py-2 px-2 text-xs font-bold rounded-xl transition-all cursor-pointer font-bangla ${
                    role === 'worker' && !entryLevelMode
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {isBN ? 'দক্ষ কর্মী / টেকনিশিয়ান' : 'Skilled Worker'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRole('worker');
                    setEntryLevelMode(true);
                  }}
                  className={`py-2 px-2 text-xs font-bold rounded-xl transition-all cursor-pointer font-bangla ${
                    role === 'worker' && entryLevelMode
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {isBN ? 'পার্ট-টাইম / শিক্ষার্থী ও নতুন' : 'Student / Part-Time'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRole('employer');
                    setEntryLevelMode(false);
                  }}
                  className={`py-2 px-2 text-xs font-bold rounded-xl transition-all cursor-pointer font-bangla ${
                    role === 'employer'
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {isBN ? 'গ্রাহক / নিয়োগকারী' : 'Customer / Employer'}
                </button>
              </div>
              {role === 'worker' && entryLevelMode && (
                <p className="text-[11px] font-semibold text-teal-800 dark:text-teal-300 font-bangla">
                  {isBN
                    ? 'পূর্ব অভিজ্ঞতা ছাড়াই পার্ট-টাইম, ডেলিভারি, ইভেন্ট সাপোর্ট বা শিক্ষানবিশ (হেল্পার) হিসেবে কাজ শুরু করতে পারবেন।'
                    : 'Start part-time, delivery, event support, or apprentice helper roles with zero prior experience.'}
                </p>
              )}
            </div>
          )}

          {/* Real Google OAuth Button (Firebase Auth) */}
          <button
            type="button"
            disabled={googleLoading || loading}
            onClick={handleGoogleSignIn}
            className="w-full py-3 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-white text-sm font-bold flex items-center justify-center gap-2.5 shadow-xs transition-all cursor-pointer disabled:opacity-50 font-bangla"
          >
            {googleLoading ? (
              <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
            ) : (
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            )}
            <span>
              {isBN ? 'গুগল (Google) দিয়ে চালিয়ে যান' : 'Continue with Google'}
            </span>
          </button>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
            <span className="px-3 bg-white dark:bg-gray-850 text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase whitespace-nowrap">
              {isBN ? 'অথবা ইমেইল / ফোন' : 'OR EMAIL / PHONE'}
            </span>
            <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
          </div>

          {/* Standard Credentials Form */}
          <form onSubmit={handleCredentialsSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-600 dark:text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={isBN ? 'আপনার পূর্ণ নাম *' : 'Full Name *'}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-600 dark:text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={isBN ? 'মোবাইল নম্বর * (017XXXXXXXX)' : 'Mobile Number * (017XXXXXXXX)'}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </>
            )}

            <div className="relative">
              <Mail className="w-4 h-4 text-slate-600 dark:text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  mode === 'login'
                    ? isBN
                      ? 'মোবাইল নম্বর অথবা ইমেইল *'
                      : 'Mobile Number or Email *'
                    : isBN
                    ? 'ইমেইল ঠিকানা (ঐচ্ছিক — না থাকলে খালি রাখুন)'
                    : 'Email Address (Optional)'
                }
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 text-slate-600 dark:text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isBN ? 'পাসওয়ার্ড *' : 'Password *'}
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-300 hover:text-slate-600 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 font-bangla"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {mode === 'login'
                  ? isBN
                    ? 'লগইন করুন'
                    : 'Sign In'
                  : isBN
                  ? 'অ্যাকাউন্ট তৈরি করুন'
                  : 'Create Account'}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginRegister;
