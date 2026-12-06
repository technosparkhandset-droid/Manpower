import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  Send,
  PhoneCall,
  Loader2,
  RefreshCw,
  ArrowLeft,
  AlertTriangle,
  Lock,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getActorHeaders, useRealtime } from '../../context/RealtimeContext';
import { ChatConversation, ChatMessage } from '../../types';
import { containsPhoneNumber } from '../../utils/phonePrivacy';

const ChatInboxPanel: React.FC = () => {
  const { isBN } = useLanguage();
  const { subscribeChatMessages, subscribeChatPermission, refreshChats } = useRealtime();

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [actorId, setActorId] = useState<string>('');
  const [isPremiumViewer, setIsPremiumViewer] = useState(false);
  const [isAdminViewer, setIsAdminViewer] = useState(false);
  const [activeConv, setActiveConv] = useState<ChatConversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [requestingCall, setRequestingCall] = useState(false);
  const [grantingCall, setGrantingCall] = useState(false);
  const [warningMsg, setWarningMsg] = useState('');
  const [callStatusMsg, setCallStatusMsg] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = async () => {
    setLoadingList(true);
    try {
      const res = await fetch('/api/chats', { headers: getActorHeaders() });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setConversations(data.data);
        setActorId(data.actorId || '');
        if (!activeConv && data.data.length > 0) {
          selectConversation(data.data[0]);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoadingList(false);
    }
  };

  const selectConversation = async (conv: ChatConversation) => {
    setActiveConv(conv);
    setWarningMsg('');
    setCallStatusMsg('');
    setLoadingMsgs(true);
    try {
      const res = await fetch(`/api/chats/${encodeURIComponent(conv.id)}/messages`, {
        headers: getActorHeaders(),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setMessages(data.data.messages || []);
        if (data.data.conversation) setActiveConv(data.data.conversation);
        setActorId(data.data.actorId || actorId);
        setIsPremiumViewer(Boolean(data.data.isPremium));
        setIsAdminViewer(Boolean(data.data.isAdmin));
        refreshChats();
      }
    } catch {
      // ignore
    } finally {
      setLoadingMsgs(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    const unsubMsg = subscribeChatMessages((msg, conv) => {
      if (conv) {
        setConversations((prev) => {
          const filtered = prev.filter((c) => c.id !== conv.id);
          return [conv, ...filtered];
        });
        if (activeConv && conv.id === activeConv.id) {
          setActiveConv(conv);
        }
      }
      if (activeConv && msg.conversationId === activeConv.id) {
        setMessages((prev) =>
          prev.some((m) => m.id === msg.id)
            ? prev
            : [...prev, msg].sort(
                (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
              )
        );
      }
    });

    const unsubPerm = subscribeChatPermission((updatedConv) => {
      if (updatedConv) {
        setConversations((prev) =>
          prev.map((c) => (c.id === updatedConv.id ? updatedConv : c))
        );
        if (activeConv && updatedConv.id === activeConv.id) {
          setActiveConv(updatedConv);
          if (updatedConv.callPermissionGranted) {
            setCallStatusMsg(
              isBN
                ? 'অ্যাডমিন আপনার কল রিকোয়েস্ট অনুমোদন করেছেন! এখন সরাসরি নম্বর দেখা যাচ্ছে।'
                : 'Admin approved your call request! Phone number is now unlocked.'
            );
          }
        }
      }
    });

    return () => {
      unsubMsg();
      unsubPerm();
    };
  }, [activeConv, subscribeChatMessages, subscribeChatPermission, isBN]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (customText?: string, messageType: 'text' | 'call_request' = 'text') => {
    const content = (customText ?? text).trim();
    if (!content || !activeConv) return;

    if (messageType !== 'call_request' && containsPhoneNumber(content)) {
      setWarningMsg(
        isBN
          ? 'স্প্যাম সুরক্ষার জন্য চ্যাটে মোবাইল নম্বর দেওয়া নিষেধ। প্রথমে চ্যাটে কথা বলুন — সম্মত হলে উপরের "কল রিকোয়েস্ট" বাটনে ক্লিক করুন।'
          : 'Direct phone sharing in chat is blocked for anti-spam protection. Chat first, then use "Call Request" above.'
      );
      return;
    }

    setSending(true);
    setWarningMsg('');
    try {
      const res = await fetch(`/api/chats/${encodeURIComponent(activeConv.id)}/messages`, {
        method: 'POST',
        headers: getActorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ text: content, messageType }),
      });
      const data = await res.json();
      if (!data.success) {
        setWarningMsg(data.message || (isBN ? 'মেসেজ পাঠানো ব্যর্থ।' : 'Failed to send.'));
        return;
      }
      if (data.data) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.data.id) ? prev : [...prev, data.data]
        );
      }
      if (data.conversation) {
        setActiveConv(data.conversation);
        setConversations((prev) => [
          data.conversation,
          ...prev.filter((c) => c.id !== data.conversation.id),
        ]);
      }
      if (!customText) setText('');
      refreshChats();
    } catch {
      setWarningMsg(isBN ? 'নেটওয়ার্ক ত্রুটির কারণে মেসেজ যায়নি।' : 'Network error.');
    } finally {
      setSending(false);
    }
  };

  const handleCallRequest = async () => {
    if (!activeConv || requestingCall) return;
    setRequestingCall(true);
    setWarningMsg('');
    try {
      const res = await fetch(`/api/chats/${encodeURIComponent(activeConv.id)}/call-request`, {
        method: 'POST',
        headers: getActorHeaders({ 'Content-Type': 'application/json' }),
      });
      const data = await res.json();
      if (data.success) {
        const nextConv = data.data?.conversation || data.conversation;
        if (nextConv) {
          setActiveConv(nextConv);
          setConversations((prev) =>
            prev.map((c) => (c.id === nextConv.id ? nextConv : c))
          );
        }
        if (data.data?.message) {
          setMessages((prev) =>
            prev.some((m) => m.id === data.data.message.id) ? prev : [...prev, data.data.message]
          );
        }
        setCallStatusMsg(
          data.message ||
            (isBN
              ? 'কল রিকোয়েস্ট পাঠানো হয়েছে! অ্যাডমিন অনুমতি দিলে নম্বর দেখতে পাবেন।'
              : 'Call request sent! Wait for Admin approval.')
        );
        refreshChats();
      } else {
        setWarningMsg(data.message || 'Call request failed.');
      }
    } catch {
      setWarningMsg(isBN ? 'কল রিকোয়েস্ট পাঠানো ব্যর্থ।' : 'Call request failed.');
    } finally {
      setRequestingCall(false);
    }
  };

  const handleGrantCall = async () => {
    if (!activeConv || grantingCall) return;
    setGrantingCall(true);
    setWarningMsg('');
    try {
      const res = await fetch(`/api/chats/${encodeURIComponent(activeConv.id)}/grant-call`, {
        method: 'POST',
        headers: getActorHeaders({ 'Content-Type': 'application/json' }),
      });
      const data = await res.json();
      if (data.success) {
        const nextConv = data.data?.conversation || data.conversation;
        if (nextConv) {
          setActiveConv(nextConv);
          setConversations((prev) =>
            prev.map((c) => (c.id === nextConv.id ? nextConv : c))
          );
        }
        if (data.data?.message) {
          setMessages((prev) =>
            prev.some((m) => m.id === data.data.message.id) ? prev : [...prev, data.data.message]
          );
        }
        setCallStatusMsg(
          isBN
            ? 'সরাসরি কল নম্বর শেয়ার করা হয়েছে! গ্রাহক এখন ফোন করতে পারবেন।'
            : 'Phone number shared! The customer can now call you directly.'
        );
        refreshChats();
      } else {
        setWarningMsg(data.message || (isBN ? 'কল অনুমতি দেওয়া যায়নি।' : 'Failed to unlock call.'));
      }
    } catch {
      setWarningMsg(isBN ? 'কল অনুমতি দেওয়া যায়নি।' : 'Failed to unlock call.');
    } finally {
      setGrantingCall(false);
    }
  };

  const getOtherParticipant = (conv: ChatConversation) =>
    conv.participants.find((p) => p.id !== actorId) || conv.participants[0];

  const hasTypedPhone = containsPhoneNumber(text);
  const canViewActivePhone = Boolean(
    activeConv && (isAdminViewer || isPremiumViewer || activeConv.callPermissionGranted)
  );
  const otherPhone = activeConv ? getOtherParticipant(activeConv)?.phone : undefined;

  return (
    <div className="bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white font-bangla flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-teal-600" />
            <span>{isBN ? 'ইন-অ্যাপ টু-ওয়ে ইনবক্স চ্যাট' : 'Two-Way In-App Inbox'}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-bangla">
            {isBN
              ? 'প্রথমে ইন-অ্যাপ চ্যাটে কথা বলুন — সম্মত হলেই কল নম্বর শেয়ার পাবেন (স্প্যাম সুরক্ষার জন্য)।'
              : 'Chat inside the app first — unlock phone numbers once mutually agreed (anti-spam).'}
          </p>
        </div>
        <button
          type="button"
          onClick={loadConversations}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
          <span>{isBN ? 'রিফ্রেশ' : 'Refresh'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 min-h-[460px]">
        {/* Conversation List */}
        <div
          className={`md:col-span-4 border-r border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 max-h-[540px] overflow-y-auto ${
            activeConv ? 'hidden md:block' : 'block'
          }`}
        >
          {loadingList ? (
            <div className="p-8 text-center text-xs text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-teal-600" />
              {isBN ? 'লোড হচ্ছে...' : 'Loading...'}
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400 font-bangla">
              {isBN
                ? 'এখনো কোনো কথোপকথন নেই। যেকোনো কর্মীর প্রোফাইলে গিয়ে "মেসেজ" বাটনে ক্লিক করুন।'
                : 'No conversations yet. Click "Message" on any worker profile to start chatting.'}
            </div>
          ) : (
            conversations.map((conv) => {
              const other = getOtherParticipant(conv);
              const unread = conv.unreadCount?.[actorId] || 0;
              const isActive = activeConv?.id === conv.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => selectConversation(conv)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-teal-50/80 dark:bg-teal-950/30 ring-1 ring-inset ring-teal-500/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-bold text-slate-900 dark:text-white truncate font-bangla">
                      {other?.name || conv.artisanName || 'User'}
                    </span>
                    {unread > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-bold tabular-nums">
                        {unread}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-bangla">
                    {conv.lastMessage || (isBN ? 'নতুন চ্যাট' : 'New chat')}
                  </p>
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    {new Date(conv.lastMessageAt).toLocaleString(isBN ? 'bn-BD' : 'en-US')}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Active Thread */}
        <div
          className={`md:col-span-8 flex flex-col bg-slate-50/40 dark:bg-slate-950/30 ${
            activeConv ? 'flex' : 'hidden md:flex'
          }`}
        >
          {activeConv ? (
            <>
              <div className="px-4 py-3 bg-white dark:bg-gray-850 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setActiveConv(null)}
                    className="md:hidden p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-950 dark:text-white truncate font-bangla">
                      {getOtherParticipant(activeConv)?.name}
                    </p>
                    <p className="text-[10px] text-slate-400 uppercase font-semibold">
                      {getOtherParticipant(activeConv)?.role}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {canViewActivePhone && otherPhone ? (
                    <a
                      href={`tel:${otherPhone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>{otherPhone}</span>
                    </a>
                  ) : !isPremiumViewer && !isAdminViewer ? (
                    Boolean(localStorage.getItem('authToken')) &&
                    activeConv.callRequested &&
                    activeConv.callRequestedBy !== actorId ? (
                      <button
                        type="button"
                        onClick={handleGrantCall}
                        disabled={grantingCall}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50 font-bangla whitespace-nowrap"
                      >
                        {grantingCall ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <PhoneCall className="w-3.5 h-3.5" />
                        )}
                        <span>{isBN ? 'নম্বর শেয়ার করুন' : 'Share Number'}</span>
                      </button>
                    ) : activeConv.callRequested ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-bold font-bangla whitespace-nowrap">
                        <Lock className="w-3.5 h-3.5" />
                        <span>{isBN ? 'কল অনুমোদন পেন্ডিং' : 'Approval Pending'}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleCallRequest}
                        disabled={requestingCall}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer font-bangla disabled:opacity-50 whitespace-nowrap"
                      >
                        {requestingCall ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <PhoneCall className="w-3.5 h-3.5" />
                        )}
                        <span>{isBN ? 'কল রিকোয়েস্ট' : 'Call Request'}</span>
                      </button>
                    )
                  ) : null}
                </div>
              </div>

              {/* Privacy banner */}
              <div className="px-4 py-1.5 bg-slate-100/80 dark:bg-slate-900/70 border-b border-slate-200/70 dark:border-slate-800 text-[11px] font-bangla flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                {canViewActivePhone ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      {isBN ? 'যোগাযোগ নম্বর আনলক রয়েছে।' : 'Phone number is unlocked.'}
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                    <span>
                      {isBN
                        ? 'প্রথমে ইন-অ্যাপ চ্যাটে কথা বলুন — সম্মত হলেই কল নম্বর শেয়ার পাবেন (স্প্যাম সুরক্ষার জন্য)।'
                        : 'Chat in-app first — unlock phone numbers once mutually agreed (anti-spam protection).'}
                    </span>
                  </>
                )}
              </div>

              <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[360px]">
                {loadingMsgs ? (
                  <div className="py-12 text-center">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-teal-600" />
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMine = m.senderId === actorId;
                    return (
                      <div key={m.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-bangla ${
                            m.messageType === 'call_request'
                              ? 'bg-amber-50 dark:bg-amber-950/40 border border-amber-300 text-amber-900 dark:text-amber-200'
                              : isMine
                              ? 'bg-teal-700 text-white rounded-br-sm'
                              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                          }`}
                        >
                          {!isMine && (
                            <span className="block text-[10px] font-bold text-teal-600 dark:text-teal-400 mb-0.5">
                              {m.senderName}
                            </span>
                          )}
                          <p className="whitespace-pre-wrap break-words">{m.text}</p>
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 tabular-nums">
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

              {(hasTypedPhone || warningMsg) && (
                <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/40 border-t border-amber-200 dark:border-amber-900/40 text-xs text-amber-800 dark:text-amber-200 font-bangla flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      {warningMsg ||
                        (isBN
                          ? 'চ্যাটে মোবাইল নম্বর দেওয়া নিষেধ। নম্বর মুছে মেসেজ পাঠান অথবা উপরের "কল রিকোয়েস্ট" ব্যবহার করুন।'
                          : 'Phone numbers are not allowed in chat.')}
                    </span>
                  </div>
                  {warningMsg && (
                    <button type="button" onClick={() => setWarningMsg('')} className="cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {callStatusMsg && (
                <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/30 border-t border-emerald-200 dark:border-emerald-900/40 text-xs font-semibold text-emerald-700 dark:text-emerald-300 font-bangla flex items-center justify-between gap-2">
                  <span>{callStatusMsg}</span>
                  <button type="button" onClick={() => setCallStatusMsg('')} className="cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="p-3 bg-white dark:bg-gray-850 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    if (warningMsg) setWarningMsg('');
                  }}
                  placeholder={isBN ? 'উত্তর লিখুন (মোবাইল নম্বর ছাড়া)...' : 'Write a reply (no phone numbers)...'}
                  className={`flex-1 px-3.5 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 font-bangla ${
                    hasTypedPhone
                      ? 'border-amber-400 focus:ring-amber-500'
                      : 'border-slate-200 dark:border-slate-700 focus:ring-teal-600'
                  }`}
                />
                <button
                  type="submit"
                  disabled={sending || !text.trim() || hasTypedPhone}
                  className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer font-bangla"
                >
                  <Send className="w-4 h-4" />
                  <span>{isBN ? 'পাঠান' : 'Send'}</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-xs text-slate-400 font-bangla">
              {isBN ? 'বাম দিক থেকে একটি কথোপকথন নির্বাচন করুন' : 'Select a conversation to view messages'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatInboxPanel;
