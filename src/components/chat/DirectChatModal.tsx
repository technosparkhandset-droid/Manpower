import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Send,
  PhoneCall,
  Loader2,
  MessageSquare,
  UserCheck,
  ShieldCheck,
  ExternalLink,
  AlertTriangle,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import {
  ensureGuestIdentity,
  getActorHeaders,
  setStoredGuestName,
  useRealtime,
} from '../../context/RealtimeContext';
import { ChatConversation, ChatMessage } from '../../types';
import { containsPhoneNumber } from '../../utils/phonePrivacy';

interface DirectChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetProfileId?: string;
  targetUserId?: string;
  targetName: string;
  targetSlug?: string;
  targetPhone?: string;
  jobId?: string;
  initialMessage?: string;
  focusCallRequest?: boolean;
}

const DirectChatModal: React.FC<DirectChatModalProps> = ({
  isOpen,
  onClose,
  targetProfileId,
  targetUserId,
  targetName,
  targetSlug,
  targetPhone,
  jobId,
  initialMessage = '',
  focusCallRequest = false,
}) => {
  const { isBN } = useLanguage();
  const { settings } = useSiteSettings();
  const { subscribeChatMessages, subscribeChatPermission, refreshChats } = useRealtime();

  const [conversation, setConversation] = useState<ChatConversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [actorId, setActorId] = useState<string>('');
  const [isPremiumViewer, setIsPremiumViewer] = useState(false);
  const [isAdminViewer, setIsAdminViewer] = useState(false);
  const [text, setText] = useState(initialMessage);
  const [guestName, setGuestName] = useState(() => ensureGuestIdentity().guestName || '');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [requestingCall, setRequestingCall] = useState(false);
  const [grantingCall, setGrantingCall] = useState(false);
  const [initError, setInitError] = useState('');
  const [sendWarning, setSendWarning] = useState('');
  const [callNotice, setCallNotice] = useState('');

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const isLoggedIn = Boolean(localStorage.getItem('authToken'));

  useEffect(() => {
    if (!isOpen) return;
    setInitError('');
    setSendWarning('');
    setCallNotice(
      focusCallRequest
        ? isBN
          ? 'কথা বলতে চাইলে উপরের "কল রিকোয়েস্ট" দিন — কর্মী বা অ্যাডমিন অনুমতি দিলেই নম্বর দেখতে পাবেন।'
          : 'Click "Call Request" above — phone access unlocks as soon as the worker or Admin approves.'
        : ''
    );
    if (initialMessage) setText(initialMessage);

    const startOrLoad = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/chats/start', {
          method: 'POST',
          headers: getActorHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            targetProfileId,
            targetUserId,
            targetName,
            targetSlug,
            jobId,
            guestName: guestName.trim() || undefined,
          }),
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.message || 'Chat init failed');
        setConversation(data.data.conversation);
        setMessages(data.data.messages || []);
        setActorId(data.data.actorId || ensureGuestIdentity().guestId);
        setIsPremiumViewer(Boolean(data.data.isPremium));
        setIsAdminViewer(Boolean(data.data.isAdmin));
        refreshChats();
      } catch (err: any) {
        setInitError(err.message || (isBN ? 'চ্যাট চালু করা যায়নি।' : 'Could not open chat.'));
      } finally {
        setLoading(false);
      }
    };

    startOrLoad();
  }, [isOpen, targetProfileId, targetUserId, targetName, targetSlug, jobId]);

  useEffect(() => {
    if (!isOpen || !conversation?.id) return;
    const unsubMsg = subscribeChatMessages((msg, updatedConv) => {
      if (msg.conversationId === conversation.id) {
        setMessages((prev) =>
          prev.some((m) => m.id === msg.id)
            ? prev
            : [...prev, msg].sort(
                (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
              )
        );
      }
      if (updatedConv && updatedConv.id === conversation.id) {
        setConversation(updatedConv);
      }
    });
    const unsubPerm = subscribeChatPermission((updatedConv) => {
      if (updatedConv && updatedConv.id === conversation.id) {
        setConversation(updatedConv);
        if (updatedConv.callPermissionGranted) {
          setCallNotice(
            isBN
              ? 'অ্যাডমিন আপনার কল রিকোয়েস্ট অনুমোদন করেছেন! এখন সরাসরি কল নম্বর দেখতে পাবেন।'
              : 'Admin approved your call request! Phone number is now unlocked.'
          );
        }
      }
    });
    const poll = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/chats/${encodeURIComponent(conversation.id)}/messages`, {
          headers: getActorHeaders(),
        });
        const data = await res.json();
        if (data.success && data.data) {
          if (Array.isArray(data.data.messages)) setMessages(data.data.messages);
          if (data.data.conversation) setConversation(data.data.conversation);
          if (typeof data.data.isPremium === 'boolean') setIsPremiumViewer(data.data.isPremium);
          if (typeof data.data.isAdmin === 'boolean') setIsAdminViewer(data.data.isAdmin);
        }
      } catch {
        // ignore poll error
      }
    }, 5000);
    return () => {
      unsubMsg();
      unsubPerm();
      window.clearInterval(poll);
    };
  }, [isOpen, conversation?.id, subscribeChatMessages, subscribeChatPermission, isBN]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isOpen]);

  if (!isOpen) return null;

  const hasTypedPhone = containsPhoneNumber(text);
  const otherParticipant = conversation?.participants?.find((p) => p.id !== actorId);
  const maskEnabled = settings.pluginsConfig?.maskPhoneNumbers !== false;
  const canViewPhone =
    !maskEnabled || isAdminViewer || isPremiumViewer || Boolean(conversation?.callPermissionGranted);
  const resolvedPhone = canViewPhone
    ? otherParticipant?.phone || (targetPhone && !targetPhone.includes('সুরক্ষিত') ? targetPhone : '')
    : '';

  const sendMessage = async (customText?: string, messageType: 'text' | 'call_request' = 'text') => {
    const content = (customText ?? text).trim();
    if (!content || !conversation?.id) return;

    if (messageType !== 'call_request' && containsPhoneNumber(content)) {
      setSendWarning(
        isBN
          ? 'নিরাপত্তার স্বার্থে চ্যাটে মোবাইল নম্বর দেওয়া নিষেধ। কথা বলতে চাইলে উপরের "কল রিকোয়েস্ট" বাটনে ক্লিক করুন — অ্যাডমিন অনুমতি দিলে নম্বর দেখতে পাবেন।'
          : 'Sharing phone numbers in chat is disabled for privacy. Click "Call Request" above to request number access from Admin.'
      );
      return;
    }

    if (!isLoggedIn && guestName.trim()) {
      setStoredGuestName(guestName.trim());
    }

    setSending(true);
    setSendWarning('');
    try {
      const res = await fetch(`/api/chats/${encodeURIComponent(conversation.id)}/messages`, {
        method: 'POST',
        headers: getActorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          text: content,
          messageType,
          senderNameOverride: !isLoggedIn && guestName.trim() ? guestName.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setSendWarning(data.message || (isBN ? 'মেসেজ পাঠানো যায়নি।' : 'Could not send message.'));
        return;
      }
      if (data.data) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.data.id) ? prev : [...prev, data.data]
        );
      }
      if (data.conversation) {
        setConversation(data.conversation);
      }
      if (!customText) setText('');
      refreshChats();
    } catch {
      setSendWarning(isBN ? 'নেটওয়ার্ক সমস্যার কারণে মেসেজ পাঠানো ব্যর্থ।' : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleCallRequest = async () => {
    if (!conversation?.id || requestingCall) return;
    setRequestingCall(true);
    setSendWarning('');
    try {
      const res = await fetch(`/api/chats/${encodeURIComponent(conversation.id)}/call-request`, {
        method: 'POST',
        headers: getActorHeaders({ 'Content-Type': 'application/json' }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.data?.conversation) setConversation(data.data.conversation);
        else if (data.conversation) setConversation(data.conversation);
        if (data.data?.message) {
          setMessages((prev) =>
            prev.some((m) => m.id === data.data.message.id) ? prev : [...prev, data.data.message]
          );
        }
        setCallNotice(
          data.message ||
            (isBN
              ? 'কল রিকোয়েস্ট পাঠানো হয়েছে! কর্মী বা অ্যাডমিন অনুমতি দিলেই সরাসরি কল নম্বর দেখতে পাবেন।'
              : 'Call request sent! Phone number unlocks once the worker or Admin approves.')
        );
        refreshChats();
      } else {
        setSendWarning(data.message || 'Call request failed.');
      }
    } catch {
      setSendWarning(isBN ? 'কল রিকোয়েস্ট পাঠানো ব্যর্থ।' : 'Call request failed.');
    } finally {
      setRequestingCall(false);
    }
  };

  const handleGrantCall = async () => {
    if (!conversation?.id || grantingCall) return;
    setGrantingCall(true);
    try {
      const res = await fetch(`/api/chats/${encodeURIComponent(conversation.id)}/grant-call`, {
        method: 'POST',
        headers: getActorHeaders({ 'Content-Type': 'application/json' }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.data?.conversation) setConversation(data.data.conversation);
        if (data.data?.message) {
          setMessages((prev) =>
            prev.some((m) => m.id === data.data.message.id) ? prev : [...prev, data.data.message]
          );
        }
        setCallNotice(isBN ? 'সরাসরি কল নম্বর আনলক করা হয়েছে!' : 'Direct phone call unlocked!');
        refreshChats();
      }
    } catch {
      // ignore error
    } finally {
      setGrantingCall(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-teal-600 shrink-0" />
              <h3 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white truncate font-bangla">
                {targetName}
              </h3>
            </div>
            <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bangla flex items-center gap-1 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isBN
                  ? 'সুরক্ষিত টু-ওয়ে ইনবক্স চ্যাট (ফোন নম্বর সুরক্ষিত)'
                  : 'Protected Two-Way In-App Chat'}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {canViewPhone && resolvedPhone ? (
              <a
                href={`tel:${resolvedPhone}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold font-bangla"
                title={resolvedPhone}
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>{resolvedPhone}</span>
              </a>
            ) : !isPremiumViewer && !isAdminViewer ? (
              isLoggedIn && conversation?.callRequested && conversation?.callRequestedBy !== actorId ? (
                <button
                  type="button"
                  onClick={handleGrantCall}
                  disabled={grantingCall}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50 font-bangla"
                >
                  {grantingCall ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PhoneCall className="w-3.5 h-3.5" />}
                  <span>{isBN ? 'নম্বর শেয়ার করুন' : 'Unlock Call'}</span>
                </button>
              ) : conversation?.callRequested ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[11px] font-bold font-bangla">
                  <Lock className="w-3 h-3" />
                  <span>{isBN ? 'অনুমতি অপেক্ষমাণ' : 'Awaiting Unlock'}</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleCallRequest}
                  disabled={requestingCall || !conversation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50 font-bangla"
                  title={isBN ? 'সরাসরি কথা বলার জন্য কল রিকোয়েস্ট পাঠান' : 'Send Call Request to unlock phone number'}
                >
                  {requestingCall ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <PhoneCall className="w-3.5 h-3.5" />
                  )}
                  <span>{isBN ? 'কল রিকোয়েস্ট' : 'Call Request'}</span>
                </button>
              )
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Permission Status Strip */}
        <div className="px-5 py-2 bg-slate-100/80 dark:bg-slate-900/80 border-b border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bangla">
          {canViewPhone ? (
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              {isPremiumViewer
                ? isBN
                  ? 'প্রিমিয়াম মেম্বার হিসেবে কল নম্বর আনলক রয়েছে।'
                  : 'Phone unlocked for Premium member.'
                : isBN
                ? 'সরাসরি কল নম্বর আনলক করা হয়েছে।'
                : 'Direct phone number unlocked.'}
            </span>
          ) : (
            <span className="text-slate-800 dark:text-slate-200 font-medium flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-amber-700 dark:text-amber-400 shrink-0" />
              <span>
                {isBN
                  ? `এখনই চ্যাটে কথা বলুন · জরুরি কলে হটলাইন: ${settings.contactPhone || '০১৭৩৩-৭৭৭৪৭৩'}`
                  : `Chat directly now · Urgent Hotline: ${settings.contactPhone || '01733-777473'}`}
              </span>
            </span>
          )}
          <Link
            to="/profile?tab=inbox"
            onClick={onClose}
            className="text-[11px] font-bold text-teal-800 dark:text-teal-300 hover:underline inline-flex items-center gap-1 shrink-0"
          >
            <span>{isBN ? 'ইনবক্স' : 'Inbox'}</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>

        {/* Guest Name Prompt if not logged in */}
        {!isLoggedIn && (
          <div className="px-5 py-2 bg-teal-50/80 dark:bg-teal-950/20 border-b border-teal-200 dark:border-teal-900/30 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-teal-800 dark:text-teal-400 shrink-0" />
            <input
              type="text"
              value={guestName}
              onChange={(e) => {
                setGuestName(e.target.value);
                setStoredGuestName(e.target.value);
              }}
              placeholder={isBN ? 'আপনার নাম লিখুন (যেমন: করিম)...' : 'Enter your name (optional)...'}
              className="flex-1 bg-transparent text-xs font-bold text-slate-900 dark:text-slate-100 placeholder:text-slate-600 dark:placeholder:text-slate-400 focus:outline-none font-bangla"
            />
          </div>
        )}

        {/* Messages Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50 dark:bg-slate-950/40 min-h-[250px]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-700 dark:text-slate-300 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-teal-700" />
              <span className="text-xs font-semibold font-bangla">
                {isBN ? 'চ্যাট লোড হচ্ছে...' : 'Loading chat...'}
              </span>
            </div>
          ) : initError ? (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-xs text-red-800 dark:text-red-300 font-bangla">
              {initError}
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-10 space-y-2">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
                {isBN
                  ? `${targetName}-কে সরাসরি মেসেজ পাঠিয়ে কথা শুরু করুন।`
                  : `Send a direct message to start chatting with ${targetName}.`}
              </p>
              <div className="flex flex-wrap justify-center gap-1.5 pt-2">
                {[
                  isBN ? 'কাজের রেট ও সময় জানতে চাই' : 'Need rate & availability',
                  isBN ? 'আজকে কি আসা যাবে?' : 'Are you available today?',
                ].map((quick) => (
                  <button
                    key={quick}
                    type="button"
                    onClick={() => sendMessage(quick)}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer font-bangla"
                  >
                    {quick}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => {
              const isMine = m.senderId === actorId;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-bangla leading-relaxed shadow-xs ${
                      m.messageType === 'call_request'
                        ? 'bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                        : isMine
                        ? 'bg-teal-700 text-white rounded-br-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-sm'
                    }`}
                  >
                    {!isMine && (
                      <span className="block text-[10px] font-bold text-teal-600 dark:text-teal-400 mb-0.5">
                        {m.senderName}
                      </span>
                    )}
                    <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  </div>
                  <span className="text-[10px] font-medium text-slate-700 dark:text-slate-300 mt-1 px-1 tabular-nums">
                    {new Date(m.createdAt).toLocaleTimeString(isBN ? 'bn-BD' : 'en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Inline Non-Breaking Warnings / Call Notice */}
        {(hasTypedPhone || sendWarning) && (
          <div className="px-4 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-t border-amber-200 dark:border-amber-900/40 flex items-start justify-between gap-2 text-xs text-amber-800 dark:text-amber-200 font-bangla">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                {sendWarning ||
                  (isBN
                    ? 'চ্যাটে মোবাইল নম্বর লেখা বা শেয়ার করা অনুমোদিত নয়। অনুগ্রহ করে নম্বর মুছে মেসেজ পাঠান অথবা উপরের "কল রিকোয়েস্ট" বাটন ব্যবহার করুন।'
                    : 'Phone numbers cannot be shared in chat. Please remove the number or click "Call Request" above.')}
              </span>
            </div>
            {sendWarning && (
              <button
                type="button"
                onClick={() => setSendWarning('')}
                className="p-0.5 text-amber-700 hover:text-amber-900 shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {callNotice && (
          <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/30 border-t border-emerald-200 dark:border-emerald-900/40 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 font-bangla flex items-center justify-between gap-2">
            <span>{callNotice}</span>
            <button type="button" onClick={() => setCallNotice('')} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 sm:p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-gray-850 flex items-center gap-2"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (sendWarning) setSendWarning('');
            }}
            placeholder={isBN ? 'আপনার মেসেজ লিখুন (ফোন নম্বর ছাড়া)...' : 'Type your message (without phone numbers)...'}
            className={`flex-1 px-3.5 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 font-bangla ${
              hasTypedPhone
                ? 'border-amber-400 focus:ring-amber-500'
                : 'border-slate-200 dark:border-slate-700 focus:ring-teal-600'
            }`}
          />
          <button
            type="submit"
            disabled={sending || !text.trim() || !conversation || hasTypedPhone}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer shrink-0 font-bangla"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>{isBN ? 'পাঠান' : 'Send'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default DirectChatModal;
