import React, { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { ChatConversation, ChatMessage } from '../../types';

interface AdminChatLogItem {
  conversation: ChatConversation;
  messages: ChatMessage[];
}

interface AdminChatLogsPanelProps {
  onCallCountChange?: (pendingCount: number) => void;
  isBN?: boolean;
}

const AdminChatLogsPanel: React.FC<AdminChatLogsPanelProps> = ({ onCallCountChange, isBN = true }) => {
  const [logs, setLogs] = useState<AdminChatLogItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list');
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'pending_calls'>('all');
  const [togglingId, setTogglingId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch('/api/admin/chats', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setLogs(data.data);
        if (!selectedId && data.data.length > 0) {
          setSelectedId(data.data[0].conversation.id);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const pendingCallCount = logs.filter(
    (item) => item.conversation.callRequested && !item.conversation.callPermissionGranted
  ).length;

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

  const filtered = logs.filter((item) => {
    if (filterMode === 'pending_calls') {
      if (!item.conversation.callRequested || item.conversation.callPermissionGranted) {
        return false;
      }
    }
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const names = item.conversation.participants.map((p) => p.name.toLowerCase()).join(' ');
    const msgText = item.messages.map((m) => m.text.toLowerCase()).join(' ');
    return (
      names.includes(q) ||
      msgText.includes(q) ||
      (item.conversation.artisanName || '').toLowerCase().includes(q)
    );
  });

  const active = filtered.find((i) => i.conversation.id === selectedId) || filtered[0] || null;

  return (
    <div className="bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden animate-fade-in">
      <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-black text-white font-bangla flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-teal-400 shrink-0" />
            <span>
              {isBN
                ? `অ্যাডমিন চ্যাট অডিট ও কল অনুমতি নিয়ন্ত্রণ (${logs.length}টি)`
                : `Admin Chat Audit & Call Permissions (${logs.length})`}
            </span>
          </h3>
          <p className="text-xs text-slate-300 font-bangla mt-0.5">
            {isBN
              ? 'ইউজার ও কর্মীদের চ্যাট পর্যবেক্ষণ করুন এবং কল রিকোয়েস্টের নম্বর দেখার অনুমতি নিয়ন্ত্রণ করুন।'
              : 'Monitor two-way conversations and control phone number visibility permissions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-slate-900/80 border border-slate-700/80 p-0.5 text-xs font-bold font-bangla">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                filterMode === 'all'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {isBN ? `সব (${logs.length})` : `All (${logs.length})`}
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('pending_calls')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer flex items-center gap-1.5 transition-colors ${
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
          </div>

          <div className="relative flex-1 sm:flex-initial min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isBN ? 'ইউজার বা মেসেজ খুঁজুন...' : 'Search user or message...'}
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-700 bg-slate-900/90 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-teal-500"
            />
          </div>

          <button
            type="button"
            onClick={loadLogs}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{isBN ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[460px]">
        {/* Threads List */}
        <div
          className={`lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 max-h-[540px] overflow-y-auto ${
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
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(conv.id);
                    setMobileView('detail');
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
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 shrink-0 tabular-nums">
                      {item.messages.length} msg
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-bangla">
                    {conv.lastMessage || '—'}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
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
                    ) : conv.callRequested ? (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold">
                        {isBN ? 'কল রিকোয়েস্ট পেন্ডিং' : 'Call Pending'}
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Transcript Viewer */}
        <div
          className={`lg:col-span-7 p-4 sm:p-5 bg-slate-50/50 dark:bg-slate-950/30 max-h-[540px] overflow-y-auto space-y-3 ${
            mobileView === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          {active ? (
            <>
              <div className="pb-3 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setMobileView('list')}
                    className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-200/80 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold mb-1 cursor-pointer font-bangla"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{isBN ? 'চ্যাট তালিকা' : 'All Threads'}</span>
                  </button>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla">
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
                  <span className="text-[10px] font-mono text-slate-400 block">
                    ID: {active.conversation.id}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {active.conversation.callPermissionGranted ? (
                    <button
                      type="button"
                      disabled={togglingId === active.conversation.id}
                      onClick={() => handleToggleCallPermission(active.conversation.id, false)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer font-bangla disabled:opacity-50"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{isBN ? 'নম্বর অনুমতি বাতিল করুন' : 'Revoke Call'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={togglingId === active.conversation.id}
                      onClick={() => handleToggleCallPermission(active.conversation.id, true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer font-bangla disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isBN ? 'নম্বর দেখার অনুমতি দিন' : 'Allow Call'}</span>
                    </button>
                  )}
                </div>
              </div>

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
                <p className="text-xs text-slate-400 py-8 text-center font-bangla">
                  {isBN ? 'এই চ্যাটে কোনো মেসেজ নেই।' : 'No messages in this thread.'}
                </p>
              ) : (
                active.messages.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-teal-700 dark:text-teal-400">{m.senderName}</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 uppercase">
                          {m.senderRole}
                        </span>
                        {m.messageType === 'call_request' && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold">
                            <PhoneCall className="w-2.5 h-2.5" /> {isBN ? 'কল রিকোয়েস্ট' : 'Call Request'}
                          </span>
                        )}
                      </div>
                      <span className="text-slate-400 font-mono">
                        {new Date(m.createdAt).toLocaleString(isBN ? 'bn-BD' : 'en-US')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-800 dark:text-slate-200 font-bangla whitespace-pre-wrap leading-relaxed">
                      {m.text}
                    </p>
                  </div>
                ))
              )}
            </>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-400 font-bangla py-16">
              {isBN ? 'বাম দিক থেকে একটি কথোপকথন নির্বাচন করুন' : 'Select a conversation to view transcript'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminChatLogsPanel;
