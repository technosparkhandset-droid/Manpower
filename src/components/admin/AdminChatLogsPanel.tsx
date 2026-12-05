import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageSquare,
  Search,
  RefreshCw,
  Loader2,
  PhoneCall,
  Users,
  ShieldCheck,
  Lock,
  CheckCircle2,
  ArrowLeft,
  ExternalLink,
  History,
  ArrowUp,
  ArrowDown,
  Send,
  Calendar,
  Phone,
} from 'lucide-react';
import { ChatConversation, ChatMessage } from '../../types';
import { getActorHeaders, useRealtime } from '../../context/RealtimeContext';

interface AdminChatLogItem {
  conversation: ChatConversation;
  messages: ChatMessage[];
}

interface AdminChatLogsPanelProps {
  onCallCountChange?: (pendingCount: number) => void;
  isBN?: boolean;
}

const sortMessagesAsc = (msgs: ChatMessage[]): ChatMessage[] =>
  [...msgs].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

const formatDayKey = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const formatDayLabel = (iso: string, isBN: boolean) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const now = new Date();
  const todayKey = formatDayKey(now.toISOString());
  const targetKey = formatDayKey(iso);
  if (todayKey === targetKey) {
    return isBN ? 'আজ' : 'Today';
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (formatDayKey(yesterday.toISOString()) === targetKey) {
    return isBN ? 'গতকাল' : 'Yesterday';
  }
  return d.toLocaleDateString(isBN ? 'bn-BD' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const AdminChatLogsPanel: React.FC<AdminChatLogsPanelProps> = ({ onCallCountChange, isBN = true }) => {
  const { subscribeChatMessages, subscribeChatPermission } = useRealtime();

  const [logs, setLogs] = useState<AdminChatLogItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list');
  const [search, setSearch] = useState('');
  const [threadSearch, setThreadSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'pending_calls' | 'all_messages'>('all');
  const [historyOrder, setHistoryOrder] = useState<'newest' | 'oldest'>('newest');
  const [togglingId, setTogglingId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [replyError, setReplyError] = useState('');

  const selectedIdRef = useRef<string>('');
  const transcriptBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const loadLogs = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch('/api/admin/chats', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        const normalized: AdminChatLogItem[] = data.data.map((item: AdminChatLogItem) => ({
          conversation: item.conversation,
          messages: sortMessagesAsc(item.messages || []),
        }));
        setLogs(normalized);

        const currentSelected = selectedIdRef.current;
        const stillExists = currentSelected && normalized.some((i) => i.conversation.id === currentSelected);
        if (!stillExists && normalized.length > 0) {
          const preferred =
            normalized.find((i) => i.conversation.callRequested && !i.conversation.callPermissionGranted) ||
            normalized.find((i) => i.messages.length > 0) ||
            normalized[0];
          setSelectedId(preferred.conversation.id);
        }
      }
    } catch {
      // ignore transient error
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  // Real-time WebSocket updates: preserve all previous messages and append/update live
  useEffect(() => {
    const unsubMsg = subscribeChatMessages((msg, updatedConv) => {
      setLogs((prev) => {
        const existingIdx = prev.findIndex((item) => item.conversation.id === msg.conversationId);
        if (existingIdx === -1) {
          if (updatedConv) {
            const newItem: AdminChatLogItem = {
              conversation: updatedConv,
              messages: [msg],
            };
            return [newItem, ...prev];
          }
          // Unknown conversation id: trigger background reload to retrieve full record
          loadLogs(true);
          return prev;
        }

        const next = [...prev];
        const target = next[existingIdx];
        const nextMsgs = target.messages.some((m) => m.id === msg.id)
          ? target.messages
          : sortMessagesAsc([...target.messages, msg]);
        const nextConv = updatedConv
          ? { ...target.conversation, ...updatedConv }
          : {
              ...target.conversation,
              lastMessage: msg.text,
              lastMessageAt: msg.createdAt,
              ...(msg.messageType === 'call_request'
                ? { callRequested: true, callRequestedAt: msg.createdAt, callRequestedBy: msg.senderId }
                : {}),
            };
        next[existingIdx] = { conversation: nextConv, messages: nextMsgs };
        return next.sort((a, b) => {
          const aTime = new Date(
            a.messages[a.messages.length - 1]?.createdAt || a.conversation.lastMessageAt || a.conversation.createdAt
          ).getTime();
          const bTime = new Date(
            b.messages[b.messages.length - 1]?.createdAt || b.conversation.lastMessageAt || b.conversation.createdAt
          ).getTime();
          return bTime - aTime;
        });
      });
    });

    const unsubPerm = subscribeChatPermission((updatedConv) => {
      if (!updatedConv) return;
      setLogs((prev) =>
        prev.map((item) =>
          item.conversation.id === updatedConv.id
            ? { ...item, conversation: { ...item.conversation, ...updatedConv } }
            : item
        )
      );
    });

    return () => {
      unsubMsg();
      unsubPerm();
    };
  }, [subscribeChatMessages, subscribeChatPermission, loadLogs]);

  const pendingCallCount = useMemo(
    () => logs.filter((item) => item.conversation.callRequested && !item.conversation.callPermissionGranted).length,
    [logs]
  );

  const totalMessageCount = useMemo(
    () => logs.reduce((acc, item) => acc + item.messages.length, 0),
    [logs]
  );

  useEffect(() => {
    onCallCountChange?.(pendingCallCount);
  }, [pendingCallCount, onCallCountChange]);

  const handleToggleCallPermission = async (convId: string, granted: boolean) => {
    setTogglingId(convId);
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(`/api/admin/chats/${encodeURIComponent(convId)}/call-permission`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ granted }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setLogs((prev) =>
          prev.map((item) =>
            item.conversation.id === convId
              ? { ...item, conversation: data.data }
              : item
          )
        );
      }
    } finally {
      setTogglingId('');
    }
  };

  const handleSendAdminReply = async (e: React.FormEvent, convId: string) => {
    e.preventDefault();
    const content = replyText.trim();
    if (!content || sendingReply) return;
    setSendingReply(true);
    setReplyError('');
    try {
      const res = await fetch(`/api/chats/${encodeURIComponent(convId)}/messages`, {
        method: 'POST',
        headers: getActorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ text: content, messageType: 'text' }),
      });
      const data = await res.json();
      if (!data.success) {
        setReplyError(data.message || (isBN ? 'মেসেজ পাঠানো যায়নি।' : 'Failed to send message.'));
        return;
      }
      if (data.data) {
        const sentMsg: ChatMessage = data.data;
        setLogs((prev) =>
          prev.map((item) => {
            if (item.conversation.id !== convId) return item;
            const nextMsgs = item.messages.some((m) => m.id === sentMsg.id)
              ? item.messages
              : sortMessagesAsc([...item.messages, sentMsg]);
            return {
              conversation: data.conversation || {
                ...item.conversation,
                lastMessage: sentMsg.text,
                lastMessageAt: sentMsg.createdAt,
              },
              messages: nextMsgs,
            };
          })
        );
      }
      setReplyText('');
    } catch {
      setReplyError(isBN ? 'নেটওয়ার্ক ত্রুটি, আবার চেষ্টা করুন।' : 'Network error.');
    } finally {
      setSendingReply(false);
    }
  };

  const filtered = useMemo(() => {
    return logs.filter((item) => {
      if (filterMode === 'pending_calls') {
        if (!item.conversation.callRequested || item.conversation.callPermissionGranted) {
          return false;
        }
      }
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const names = item.conversation.participants.map((p) => `${p.name} ${p.phone || ''} ${p.role}`).join(' ').toLowerCase();
      const msgText = item.messages.map((m) => `${m.senderName} ${m.text}`).join(' ').toLowerCase();
      return (
        names.includes(q) ||
        msgText.includes(q) ||
        item.conversation.id.toLowerCase().includes(q) ||
        (item.conversation.artisanName || '').toLowerCase().includes(q)
      );
    });
  }, [logs, filterMode, search]);

  const flatHistoryMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: Array<{ msg: ChatMessage; conversation: ChatConversation }> = [];
    logs.forEach((item) => {
      item.messages.forEach((msg) => {
        if (q) {
          const partNames = item.conversation.participants.map((p) => `${p.name} ${p.phone || ''}`).join(' ').toLowerCase();
          const match =
            msg.text.toLowerCase().includes(q) ||
            msg.senderName.toLowerCase().includes(q) ||
            partNames.includes(q) ||
            (item.conversation.artisanName || '').toLowerCase().includes(q);
          if (!match) return;
        }
        list.push({ msg, conversation: item.conversation });
      });
    });
    return list.sort((a, b) => {
      const diff = new Date(a.msg.createdAt).getTime() - new Date(b.msg.createdAt).getTime();
      return historyOrder === 'newest' ? -diff : diff;
    });
  }, [logs, search, historyOrder]);

  const active =
    filtered.find((i) => i.conversation.id === selectedId) ||
    (filterMode === 'all' || filterMode === 'pending_calls' ? filtered[0] : null) ||
    null;

  const displayedTranscriptMessages = useMemo(() => {
    if (!active) return [];
    const sorted = sortMessagesAsc(active.messages);
    if (!threadSearch.trim()) return sorted;
    const q = threadSearch.toLowerCase();
    return sorted.filter(
      (m) => m.text.toLowerCase().includes(q) || m.senderName.toLowerCase().includes(q)
    );
  }, [active, threadSearch]);

  const scrollTranscriptTo = (edge: 'top' | 'bottom') => {
    const el = transcriptBoxRef.current;
    if (!el) return;
    el.scrollTo({
      top: edge === 'top' ? 0 : el.scrollHeight,
      behavior: 'smooth',
    });
  };

  return (
    <div className="bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden animate-fade-in">
      <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white border-b border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-black text-white font-bangla flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-teal-400 shrink-0" />
            <span>
              {isBN
                ? `অ্যাডমিন চ্যাট অডিট ও কল অনুমতি নিয়ন্ত্রণ (${logs.length}টি চ্যাট · ${totalMessageCount}টি মেসেজ)`
                : `Admin Chat Audit & Call Permissions (${logs.length} chats · ${totalMessageCount} msgs)`}
            </span>
          </h3>
          <p className="text-xs text-slate-300 font-bangla mt-0.5">
            {isBN
              ? 'ইউজার ও কর্মীদের পূর্বের সকল মেসেজসহ পুরো চ্যাট হিস্ট্রি সর্বদা সংরক্ষিত থাকে এবং কল রিকোয়েস্টের নম্বর দেখার অনুমতি নিয়ন্ত্রণ করা যায়।'
              : 'All previous conversation messages are permanently preserved for audit alongside live call-permission controls.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap rounded-xl bg-slate-900/80 border border-slate-700/80 p-0.5 text-xs font-bold font-bangla">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors whitespace-nowrap ${
                filterMode === 'all'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {isBN ? `সব চ্যাট (${logs.length})` : `All Chats (${logs.length})`}
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('pending_calls')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                filterMode === 'pending_calls'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <span>{isBN ? 'কল পেন্ডিং' : 'Pending Calls'}</span>
              {pendingCallCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[10px] tabular-nums">
                  {pendingCallCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all_messages')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                filterMode === 'all_messages'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>{isBN ? `পূর্বের সকল মেসেজ (${totalMessageCount})` : `All Messages (${totalMessageCount})`}</span>
            </button>
          </div>

          <div className="relative flex-1 sm:flex-initial min-w-[190px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isBN ? 'নাম, নম্বর বা পূর্বের মেসেজ খুঁজুন...' : 'Search user, phone or message...'}
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-700 bg-slate-900/90 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-teal-500"
            />
          </div>

          <button
            type="button"
            onClick={() => loadLogs(false)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{isBN ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {filterMode === 'all_messages' ? (
        <div className="p-4 sm:p-5 bg-slate-50/60 dark:bg-slate-950/30 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200 font-bangla flex items-center gap-2">
              <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>
                {isBN
                  ? `সকল কথোপকথনের পূর্বের মেসেজ আর্কাইভ (${flatHistoryMessages.length}টি)`
                  : `Complete Message History Archive (${flatHistoryMessages.length})`}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bangla">
              <button
                type="button"
                onClick={() => setHistoryOrder('newest')}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                  historyOrder === 'newest'
                    ? 'bg-slate-900 dark:bg-teal-600 text-white'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {isBN ? 'সর্বশেষ আগে' : 'Newest First'}
              </button>
              <button
                type="button"
                onClick={() => setHistoryOrder('oldest')}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                  historyOrder === 'oldest'
                    ? 'bg-slate-900 dark:bg-teal-600 text-white'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {isBN ? 'প্রথম থেকে (পুরনো আগে)' : 'Oldest First'}
              </button>
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center">
              <Loader2 className="w-5 h-5 animate-spin mx-auto text-teal-600" />
            </div>
          ) : flatHistoryMessages.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400 font-bangla">
              {isBN ? 'কোনো পূর্বের মেসেজ পাওয়া যায়নি।' : 'No historical messages found.'}
            </div>
          ) : (
            <div className="max-h-[540px] overflow-y-auto space-y-2.5 pr-1">
              {flatHistoryMessages.map(({ msg, conversation }) => {
                const isPendingCall = Boolean(conversation.callRequested && !conversation.callPermissionGranted);
                return (
                  <div
                    key={msg.id}
                    className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="font-black text-teal-700 dark:text-teal-400 font-bangla">
                          {msg.senderName}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 uppercase text-[10px] font-mono">
                          {msg.senderRole}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-600 dark:text-slate-300 font-bangla font-semibold truncate">
                          {conversation.participants.map((p) => p.name).join(' ↔ ')}
                        </span>
                        {msg.messageType === 'call_request' && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold text-[10px]">
                            <PhoneCall className="w-2.5 h-2.5" /> {isBN ? 'কল রিকোয়েস্ট' : 'Call Request'}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-400 font-mono tabular-nums ml-auto">
                          {new Date(msg.createdAt).toLocaleString(isBN ? 'bn-BD' : 'en-US')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-800 dark:text-slate-200 font-bangla whitespace-pre-wrap leading-relaxed">
                        {msg.text}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isPendingCall && (
                        <button
                          type="button"
                          disabled={togglingId === conversation.id}
                          onClick={() => handleToggleCallPermission(conversation.id, true)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer font-bangla disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{isBN ? 'কল অনুমতি দিন' : 'Allow Call'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(conversation.id);
                          setFilterMode('all');
                          setMobileView('detail');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-teal-700 text-white text-[11px] font-bold cursor-pointer font-bangla whitespace-nowrap"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>{isBN ? 'পুরো চ্যাট খুলুন' : 'Open Thread'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[520px]">
          {/* Threads List */}
          <div
            className={`lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 max-h-[600px] overflow-y-auto ${
              mobileView === 'detail' ? 'hidden lg:block' : 'block'
            }`}
          >
            {loading ? (
              <div className="p-8 text-center">
                <Loader2 className="w-5 h-5 animate-spin mx-auto text-teal-600" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 font-bangla">
                {isBN ? 'কোনো চ্যাট লগ পাওয়া যায়নি।' : 'No chat logs found.'}
              </div>
            ) : (
              filtered.map((item) => {
                const conv = item.conversation;
                const isSelected = active?.conversation.id === conv.id;
                const isPendingCall = Boolean(conv.callRequested && !conv.callPermissionGranted);
                const latestMsg = item.messages[item.messages.length - 1];
                const lastTimestamp = latestMsg?.createdAt || conv.lastMessageAt || conv.createdAt;
                return (
                  <div
                    key={conv.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedId(conv.id);
                      setThreadSearch('');
                      setReplyError('');
                      setMobileView('detail');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(conv.id);
                        setThreadSearch('');
                        setReplyError('');
                        setMobileView('detail');
                      }
                    }}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-teal-50/90 dark:bg-teal-950/35 ring-1 ring-inset ring-teal-500/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-black text-slate-900 dark:text-white font-bangla flex items-center gap-1.5 truncate">
                        <Users className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        {conv.participants.map((p) => p.name).join(' ↔ ')}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 shrink-0 tabular-nums font-bangla">
                        {isBN ? `${item.messages.length} মেসেজ` : `${item.messages.length} msg`}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate font-bangla">
                      {latestMsg?.text || conv.lastMessage || (isBN ? 'কোনো মেসেজ নেই (শুরু মাত্র)' : 'No messages yet')}
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-1.5 text-[10px] text-slate-400 font-mono tabular-nums">
                      <span>{new Date(lastTimestamp).toLocaleString(isBN ? 'bn-BD' : 'en-US')}</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 mt-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {conv.participants.map((p) => (
                          <span
                            key={p.id}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono"
                          >
                            {p.role}{p.phone ? ` (${p.phone})` : ''}
                          </span>
                        ))}
                        {conv.callPermissionGranted ? (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold">
                            {isBN ? 'নম্বর অনুমোদিত' : 'Call Allowed'}
                          </span>
                        ) : isPendingCall ? (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold">
                            {isBN ? 'কল রিকোয়েস্ট পেন্ডিং' : 'Call Pending'}
                          </span>
                        ) : null}
                      </div>

                      {isPendingCall && (
                        <button
                          type="button"
                          disabled={togglingId === conv.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleCallPermission(conv.id, true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black cursor-pointer font-bangla shrink-0 disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{isBN ? 'অনুমতি দিন' : 'Allow Call'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Full Transcript Viewer */}
          <div
            className={`lg:col-span-7 flex flex-col bg-slate-50/50 dark:bg-slate-950/30 max-h-[600px] ${
              mobileView === 'list' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {active ? (
              <>
                {/* Sticky Transcript Header */}
                <div className="p-4 sm:px-5 bg-white/95 dark:bg-gray-850/95 border-b border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="space-y-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => setMobileView('list')}
                        className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-200/80 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold mb-1 cursor-pointer font-bangla"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>{isBN ? 'চ্যাট তালিকা' : 'All Threads'}</span>
                      </button>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white font-bangla">
                          {active.conversation.participants.map((p) => `${p.name} [${p.role}]`).join(' · ')}
                        </span>
                        {active.conversation.artisanSlug && (
                          <Link
                            to={`/workers/${active.conversation.artisanSlug}`}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-teal-400 hover:underline font-bangla"
                          >
                            <span>{active.conversation.artisanName || 'প্রোফাইল'}</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono">ID: {active.conversation.id}</span>
                        <span>·</span>
                        <span className="font-bangla font-bold text-teal-700 dark:text-teal-400">
                          {isBN
                            ? `মোট ${active.messages.length}টি পূর্বের মেসেজ (শুরু থেকে সংরক্ষিত)`
                            : `${active.messages.length} total messages preserved`}
                        </span>
                        {active.conversation.participants
                          .filter((p) => p.phone)
                          .map((p) => (
                            <a
                              key={p.id}
                              href={`tel:${p.phone}`}
                              className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-mono hover:underline"
                            >
                              <Phone className="w-2.5 h-2.5" />
                              {p.name.split(' ')[0]}: {p.phone}
                            </a>
                          ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {active.conversation.callPermissionGranted ? (
                        <button
                          type="button"
                          disabled={togglingId === active.conversation.id}
                          onClick={() => handleToggleCallPermission(active.conversation.id, false)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer font-bangla disabled:opacity-50 whitespace-nowrap"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>{isBN ? 'নম্বর অনুমতি বাতিল করুন' : 'Revoke Call'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={togglingId === active.conversation.id}
                          onClick={() => handleToggleCallPermission(active.conversation.id, true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer font-bangla disabled:opacity-50 whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isBN ? 'নম্বর দেখার অনুমতি দিন' : 'Allow Call'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {active.messages.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="relative flex-1 min-w-[160px]">
                        <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={threadSearch}
                          onChange={(e) => setThreadSearch(e.target.value)}
                          placeholder={isBN ? 'এই চ্যাটের পূর্বের মেসেজে খুঁজুন...' : 'Filter messages in this thread...'}
                          className="w-full pl-7 pr-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-500 font-bangla"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] font-bold font-bangla">
                        <button
                          type="button"
                          onClick={() => scrollTranscriptTo('top')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                          <span>{isBN ? 'প্রথম মেসেজ' : 'Oldest'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollTranscriptTo('bottom')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                          <span>{isBN ? 'সর্বশেষ' : 'Latest'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Scrollable Full Message History */}
                <div ref={transcriptBoxRef} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
                  {active.conversation.callRequested && !active.conversation.callPermissionGranted && (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 font-bangla flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        {isBN
                          ? 'এই কথোপকথনে কল নম্বর দেখার অনুরোধ এসেছে। অনুমোদন করলে অংশগ্রহণকারীরা সরাসরি ফোন নম্বর দেখতে পাবেন।'
                          : 'Call number permission requested. Approving unlocks direct calling for participants.'}
                      </span>
                    </div>
                  )}

                  {active.messages.length === 0 ? (
                    <p className="text-xs text-slate-400 py-10 text-center font-bangla">
                      {isBN ? 'এই চ্যাটে এখনো কোনো মেসেজ নেই।' : 'No messages in this thread.'}
                    </p>
                  ) : displayedTranscriptMessages.length === 0 ? (
                    <p className="text-xs text-slate-400 py-10 text-center font-bangla">
                      {isBN ? 'সার্চের সাথে মেলে এমন কোনো পূর্বের মেসেজ পাওয়া যায়নি।' : 'No messages match your search.'}
                    </p>
                  ) : (
                    displayedTranscriptMessages.map((m, idx) => {
                      const prevMsg = idx > 0 ? displayedTranscriptMessages[idx - 1] : null;
                      const showDateDivider =
                        !prevMsg || formatDayKey(prevMsg.createdAt) !== formatDayKey(m.createdAt);
                      const isAdminMsg = m.senderRole === 'admin' || m.senderId === 'usr_admin';
                      const isCallReq = m.messageType === 'call_request';
                      const isUnlockNotice = m.messageType === 'booking_notice';

                      return (
                        <React.Fragment key={m.id}>
                          {showDateDivider && (
                            <div className="flex items-center gap-2 py-1">
                              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 font-bangla">
                                <Calendar className="w-2.5 h-2.5" />
                                {formatDayLabel(m.createdAt, isBN)}
                              </span>
                              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                            </div>
                          )}
                          <div
                            className={`p-3.5 rounded-xl border space-y-1.5 ${
                              isCallReq
                                ? 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                                : isUnlockNotice
                                ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                                : isAdminMsg
                                ? 'bg-teal-50/80 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                                  #{idx + 1}
                                </span>
                                <span className="font-black text-teal-700 dark:text-teal-400">
                                  {m.senderName}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase font-mono">
                                  {m.senderRole}
                                </span>
                                {isCallReq && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold">
                                    <PhoneCall className="w-2.5 h-2.5" /> {isBN ? 'কল রিকোয়েস্ট' : 'Call Request'}
                                  </span>
                                )}
                                {isUnlockNotice && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold">
                                    <CheckCircle2 className="w-2.5 h-2.5" /> {isBN ? 'সিস্টেম নোটিশ' : 'System Notice'}
                                  </span>
                                )}
                              </div>
                              <span className="text-slate-400 font-mono tabular-nums">
                                {new Date(m.createdAt).toLocaleString(isBN ? 'bn-BD' : 'en-US')}
                              </span>
                            </div>
                            <p className="text-xs text-slate-800 dark:text-slate-200 font-bangla whitespace-pre-wrap leading-relaxed break-words">
                              {m.text}
                            </p>
                          </div>
                        </React.Fragment>
                      );
                    })
                  )}
                </div>

                {/* Admin Direct Reply / Intervention Composer */}
                <form
                  onSubmit={(e) => handleSendAdminReply(e, active.conversation.id)}
                  className="p-3 sm:px-4 bg-white dark:bg-gray-850 border-t border-slate-200 dark:border-slate-800 space-y-1.5 shrink-0"
                >
                  {replyError && (
                    <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 font-bangla">
                      {replyError}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => {
                        setReplyText(e.target.value);
                        if (replyError) setReplyError('');
                      }}
                      placeholder={
                        isBN
                          ? 'অ্যাডমিন হিসেবে এই চ্যাটে নির্দেশনা বা উত্তর লিখুন...'
                          : 'Write an admin reply or notice to this conversation...'
                      }
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
                    />
                    <button
                      type="submit"
                      disabled={sendingReply || !replyText.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer font-bangla disabled:opacity-50 whitespace-nowrap"
                    >
                      {sendingReply ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>{isBN ? 'পাঠান' : 'Send'}</span>
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 font-bangla py-16">
                {isBN ? 'বাম দিক থেকে একটি কথোপকথন নির্বাচন করুন' : 'Select a conversation to view transcript'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminChatLogsPanel;
