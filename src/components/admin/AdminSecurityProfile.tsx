import React, { useState } from 'react';
import {
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  Lock,
  UserCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface AdminSecurityProfileProps {
  isBN: boolean;
  fullName: string;
  email: string;
  phone: string;
  onGoToCommandCenter: () => void;
  onTogglePublicBioEditor?: () => void;
  showPublicBioEditor?: boolean;
}

const AdminSecurityProfile: React.FC<AdminSecurityProfileProps> = ({
  isBN,
  fullName,
  email,
  phone,
  onGoToCommandCenter,
  onTogglePublicBioEditor,
  showPublicBioEditor = false,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!currentPassword) {
      setErrorMsg(isBN ? 'বর্তমান পাসওয়ার্ড লিখুন।' : 'Current password is required.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg(
        isBN
          ? 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
          : 'New password must be at least 6 characters.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg(
        isBN
          ? 'নতুন পাসওয়ার্ড ও কনফার্ম পাসওয়ার্ড মেলেনি।'
          : 'New password and confirmation do not match.'
      );
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.message || 'Password update failed');
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMsg(
        data.message ||
          (isBN
            ? 'অ্যাডমিন পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে!'
            : 'Admin password updated successfully.')
      );
    } catch (err: any) {
      setErrorMsg(
        err?.message || (isBN ? 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে।' : 'Failed to update password.')
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Compact Super Admin Identity Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-teal-300">
            <ShieldCheck className="w-4 h-4" />
            <span>{isBN ? 'অ্যাডমিন অ্যাকাউন্ট ও নিরাপত্তা' : 'Admin Account & Security'}</span>
          </span>
          <h2 className="text-xl font-black text-white font-bangla">
            {fullName || 'Master Admin'}
          </h2>
          <p className="text-xs text-slate-300 font-mono">
            {email || 'admin@manpowerhub.com'} · {phone || 'Verified Hotline'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onGoToCommandCenter}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black cursor-pointer font-bangla"
          >
            <span>{isBN ? 'কমান্ড সেন্টারে ফিরুন' : 'Open Command Center'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          {onTogglePublicBioEditor && (
            <button
              type="button"
              onClick={onTogglePublicBioEditor}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer font-bangla"
            >
              <span>{isBN ? 'পাবলিক প্রোফাইল ফর্ম' : 'Worker Bio Form'}</span>
              {showPublicBioEditor ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Self-Service Password Change */}
        <form
          onSubmit={handlePasswordChange}
          className="lg:col-span-7 p-5 sm:p-6 bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white font-bangla">
                {isBN ? 'অ্যাডমিন পাসওয়ার্ড পরিবর্তন' : 'Change Admin Password'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bangla">
                {isBN
                  ? 'নিরাপত্তার জন্য নিয়মিত শক্তিশালী পাসওয়ার্ড ব্যবহার করুন। সকল পাসওয়ার্ড এনক্রিপ্টেড রাখা হয়।'
                  : 'Update your login password securely. Passwords are stored exclusively as salted bcrypt hashes.'}
              </p>
            </div>
          </div>

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2 font-bangla">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2 font-bangla">
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
                {isBN ? 'বর্তমান পাসওয়ার্ড *' : 'Current Password *'}
              </label>
              <div className="relative">
                <input
                  type={showCurrent ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
                  {isBN ? 'নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *' : 'New Password (min 6 chars) *'}
                </label>
                <div className="relative">
                  <input
                    type={showNew ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 font-bangla">
                  {isBN ? 'নতুন পাসওয়ার্ড নিশ্চিত করুন *' : 'Confirm New Password *'}
                </label>
                <input
                  type={showNew ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-black cursor-pointer font-bangla disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
              <span>{isBN ? 'পাসওয়ার্ড আপডেট করুন' : 'Update Password'}</span>
            </button>
          </div>
        </form>

        {/* Security Status & Quick Operational Checklist */}
        <div className="lg:col-span-5 p-5 sm:p-6 bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white font-bangla">
                {isBN ? 'অ্যাক্সেস ও নিরাপত্তা নীতিমালা' : 'Security & Access Posture'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bangla">
                {isBN ? 'অ্যাডমিন সেশন এবং ডেটা সুরক্ষা অবস্থা' : 'Admin session & credential hygiene'}
              </p>
            </div>
          </div>

          <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300 font-bangla">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                {isBN
                  ? 'সদস্যদের তালিকা ও API থেকে কোনো প্লেইনটেক্সট পাসওয়ার্ড প্রদর্শিত হয় না; রিসেট করলে ১-বার দেখানো অস্থায়ী পাসওয়ার্ড তৈরি হয়।'
                  : 'Member APIs never expose plaintext passwords; resets issue one-time temporary hashes.'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                {isBN
                  ? 'বাল্ক বা ১-ক্লিক অনুমোদনে NID/দক্ষতা ব্যাজ স্বয়ংক্রিয়ভাবে যুক্ত হয় না—ডকুমেন্ট দেখে পৃথকভাবে যাচাই করতে হয়।'
                  : 'Bulk/quick approval only publishes listings without granting unverified NID/Skill badges.'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                {isBN
                  ? 'যেকোনো মুছে ফেলা বা সিস্টেম রিসেটের আগে সুরক্ষা কনফার্মেশন মডাল কার্যকর রয়েছে।'
                  : 'Destructive operations require explicit in-app confirmation.'}
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AdminSecurityProfile;
