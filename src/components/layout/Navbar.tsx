import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Globe,
  User,
  LogOut,
  MessageSquare,
  Megaphone,
  PackageSearch,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { useRealtime } from '../../context/RealtimeContext';
import ThemeToggle from '../common/ThemeToggle';
import GuestTrackerModal from '../common/GuestTrackerModal';

const Navbar: React.FC = () => {
  const { t, lang, toggleLang, isBN } = useLanguage();
  const { settings } = useSiteSettings();
  const { unreadChatCount } = useRealtime();

  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);

  useEffect(() => {
    const syncAuth = () => {
      setIsLoggedIn(Boolean(localStorage.getItem('authToken')));
    };
    syncAuth();
    setMobileOpen(false);
    window.addEventListener('auth-changed', syncAuth);
    return () => window.removeEventListener('auth-changed', syncAuth);
  }, [location]);

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    setIsLoggedIn(false);
    window.dispatchEvent(new Event('auth-changed'));
    navigate('/');
  };

  const defaultNavLinks = [
    { id: 'nav-workers', to: '/workers', labelBN: 'কর্মী খুঁজুন', labelEN: 'Find Workers', visible: true },
    { id: 'nav-jobs', to: '/jobs', labelBN: 'কাজ ও জব বোর্ড', labelEN: 'Job Board', visible: true },
    { id: 'nav-merchant', to: '/register', labelBN: 'মার্চেন্ট ও ঠিকাদার', labelEN: 'Merchant & B2B', visible: true },
    { id: 'nav-how', to: '/#how-it-works-section', labelBN: 'কীভাবে কাজ করে', labelEN: 'How It Works', visible: true },
  ];

  const dynamicLinks =
    Array.isArray(settings.navLinks) && settings.navLinks.length > 0
      ? settings.navLinks
          .filter((l) => l.visible !== false && l.to !== '/outreach')
          .map((l) =>
            l.to === '/profile?tab=orders'
              ? {
                  ...l,
                  to: '/#how-it-works-section',
                  labelBN: 'কীভাবে কাজ করে',
                  labelEN: 'How It Works',
                }
              : l
          )
      : defaultNavLinks;

  const navLinks = dynamicLinks.map((l) => ({
    to: l.to,
    label: isBN ? l.labelBN : l.labelEN,
  }));

  const handleNavClick = (to: string, e: React.MouseEvent) => {
    if (to.startsWith('/#')) {
      e.preventDefault();
      const targetId = to.slice(2);
      setMobileOpen(false);
      if (location.pathname === '/') {
        const el = document.getElementById(targetId);
        el?.scrollIntoView({ behavior: 'smooth' });
      } else {
        navigate(`/#${targetId}`);
      }
    }
  };

  const broadcast = settings.broadcastBanner;
  const broadcastMsg = isBN ? broadcast?.messageBN : broadcast?.messageEN;
  const waDigits = (settings.whatsappNumber || '8801717968098').replace(/\D/g, '');

  return (
    <>
      <header className="sticky top-0 z-50 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors duration-200">
        {broadcast?.active && broadcastMsg && (
          <div className="bg-teal-800 text-white text-xs py-1.5 px-4 text-center font-bangla flex items-center justify-center gap-2">
            <Megaphone className="w-3.5 h-3.5 shrink-0 text-amber-300" />
            {broadcast.linkTo ? (
              broadcast.linkTo.startsWith('/') ? (
                <Link to={broadcast.linkTo} className="font-semibold hover:underline">
                  {broadcastMsg}
                </Link>
              ) : (
                <a href={broadcast.linkTo} className="font-semibold hover:underline">
                  {broadcastMsg}
                </a>
              )
            ) : (
              <span className="font-semibold">{broadcastMsg}</span>
            )}
          </div>
        )}
        <nav className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 sm:gap-6 h-16">
            {/* Brand Wordmark */}
            <Link
              to="/"
              className="flex items-center gap-2 whitespace-nowrap shrink-0"
              id="navbar-logo"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 bg-teal-700 rounded-xl flex items-center justify-center shrink-0">
                <span className="text-white font-bold text-xs tracking-wider">MH</span>
              </div>
              <span className="font-bold text-slate-950 dark:text-white text-sm sm:text-lg font-bangla tracking-tight">
                {isBN ? settings.brandNameBN : settings.brandNameEN}
              </span>
            </Link>

            {/* Desktop Navigation Links */}
            <div className="hidden lg:flex items-center gap-5">
              {navLinks.map((link) => {
                const baseRoute = link.to.split('?')[0];
                const active =
                  link.to.includes('#')
                    ? location.pathname === '/' && location.hash === link.to.replace('/', '')
                    : link.to.includes('?')
                    ? location.pathname + location.search === link.to
                    : location.pathname === baseRoute;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={(e) => handleNavClick(link.to, e)}
                    className={`text-sm font-semibold transition-colors whitespace-nowrap shrink-0 font-bangla hover:underline underline-offset-4 ${
                      active
                        ? 'text-teal-800 dark:text-teal-400'
                        : 'text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {/* 1-Click Highlighted Free Job Post Action (Amber for Post/Urgency) */}
              <Link
                to="/jobs?post=1"
                className="hidden md:inline-flex items-center px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 font-bangla shadow-xs"
              >
                {isBN ? 'বিনা খরচে দর জানুন' : 'Get Free Quotes'}
              </Link>

              {/* Login-free Guest Job & Order Tracker Trigger (Visibly accessible on mobile & desktop) */}
              <button
                type="button"
                onClick={() => setTrackerOpen(true)}
                className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-200 bg-slate-100/80 dark:bg-slate-800/80 sm:bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla"
                title={isBN ? 'কাজের আপডেট ও বুকিং দেখুন' : 'View Job & Booking Updates'}
              >
                <PackageSearch className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                <span>{isBN ? 'কাজের আপডেট' : 'Job Updates'}</span>
              </button>

              {/* Inbox Chat Shortcut */}
              <Link
                to="/profile?tab=inbox"
                className="relative p-1.5 sm:p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                title={isBN ? 'ইনবক্স মেসেজ' : 'Inbox Messages'}
                aria-label={isBN ? 'ইনবক্স মেসেজ' : 'Inbox Messages'}
              >
                <MessageSquare className="w-4 h-4" />
                {unreadChatCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadChatCount}
                  </span>
                )}
              </Link>

              <ThemeToggle compact />

              <button
                type="button"
                onClick={toggleLang}
                id="nav-lang-toggle"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{lang === 'BN' ? 'EN' : 'বাংলা'}</span>
              </button>

              {isLoggedIn ? (
                <div className="hidden sm:flex items-center gap-2 shrink-0">
                  <Link
                    to="/profile"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>{t('nav.myProfile')}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                    title={t('nav.logout')}
                    aria-label={t('nav.logout')}
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-2 shrink-0">
                  <Link
                    to="/auth?mode=login"
                    className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 font-bangla"
                  >
                    {t('nav.login')}
                  </Link>
                  <Link
                    to="/auth?mode=register"
                    className="px-4 py-2 rounded-lg text-xs font-bold border border-teal-700 text-teal-800 hover:bg-teal-50 dark:border-teal-500 dark:text-teal-300 dark:hover:bg-teal-950/40 transition-colors whitespace-nowrap shrink-0 font-bangla"
                  >
                    {isBN ? 'সাইন আপ' : 'Sign Up'}
                  </Link>
                </div>
              )}

              <button
                type="button"
                onClick={() => setMobileOpen(!mobileOpen)}
                className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Toggle navigation menu"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </nav>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 animate-slide-up space-y-3">
            <div className="flex flex-col gap-1">
              {navLinks.map((link) => {
                const active = location.pathname === link.to.split('?')[0];
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={(e) => handleNavClick(link.to, e)}
                    className={`px-3.5 py-2.5 rounded-xl text-sm font-semibold font-bangla transition-colors ${
                      active
                        ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setTrackerOpen(true);
                }}
                className="px-3.5 py-2.5 rounded-xl text-sm font-semibold font-bangla text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 text-left cursor-pointer"
              >
                <PackageSearch className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                <span>{isBN ? 'কাজের আপডেট ও বুকিং দেখুন' : 'Job & Booking Updates'}</span>
              </button>

              {isLoggedIn && (
                <Link
                  to="/profile?tab=orders"
                  className="px-3.5 py-2.5 rounded-xl text-sm font-semibold font-bangla text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {isBN ? 'আমার অর্ডার ও পেমেন্ট' : 'My Orders & Payments'}
                </Link>
              )}

              <Link
                to="/jobs?post=1"
                className="px-3.5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold font-bangla text-center"
              >
                {isBN ? 'বিনা খরচে দর জানুন (১ মিনিটে)' : 'Get Free Quotes (1 Min)'}
              </Link>

              <Link
                to="/profile?tab=inbox"
                className="px-3.5 py-2.5 rounded-xl text-sm font-semibold font-bangla text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between"
              >
                <span>{isBN ? 'ইনবক্স মেসেজ' : 'Inbox Messages'}</span>
                {unreadChatCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-xs font-bold">
                    {unreadChatCount}
                  </span>
                )}
              </Link>

              <a
                href={`https://wa.me/${waDigits}?text=Hello%20Admin%2C%20I%20need%20help.`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2.5 rounded-xl text-sm font-semibold font-bangla text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 flex items-center gap-2"
              >
                <MessageSquare className="w-4 h-4" />
                <span>{isBN ? 'WhatsApp হেল্পলাইন' : 'WhatsApp Helpline'}</span>
              </a>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex flex-col gap-2">
              {isLoggedIn ? (
                <>
                  <Link
                    to="/profile"
                    className="w-full text-center px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-xl text-sm"
                  >
                    {t('nav.myProfile')}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-center px-4 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-sm"
                  >
                    {t('nav.logout')}
                  </button>
                </>
              ) : (
                <div className="flex gap-2">
                  <Link
                    to="/auth?mode=login"
                    className="flex-1 text-center px-4 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-xs"
                  >
                    {t('nav.login')}
                  </Link>
                  <Link
                    to="/auth?mode=register"
                    className="flex-1 text-center px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-xl text-xs"
                  >
                    {isBN ? 'সাইন আপ' : 'Sign Up'}
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <GuestTrackerModal isOpen={trackerOpen} onClose={() => setTrackerOpen(false)} />
    </>
  );
};

export default Navbar;
