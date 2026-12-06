import React, { useEffect, useState } from 'react';
import {
  PackageCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  RefreshCw,
  ShieldCheck,
  FileText,
  Printer,
  Download,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getActorHeaders, useRealtime } from '../../context/RealtimeContext';
import { ServiceOrder } from '../../types';

const OrdersEscrowPanel: React.FC = () => {
  const { isBN } = useLanguage();
  const { subscribeOrderUpdates } = useRealtime();

  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [actorId, setActorId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [slipOrder, setSlipOrder] = useState<ServiceOrder | null>(null);
  const isLoggedIn = Boolean(localStorage.getItem('authToken'));

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/orders/my', { headers: getActorHeaders() });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setOrders(data.data);
        setActorId(data.actorId || '');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    return subscribeOrderUpdates((updated: ServiceOrder) => {
      setOrders((prev) => {
        const idx = prev.findIndex((o) => o.id === updated.id);
        if (idx === -1) return prev;
        const copy = [...prev];
        copy[idx] = updated;
        return copy;
      });
    });
  }, [subscribeOrderUpdates]);

  const handleStatusChange = async (orderId: string, status: 'ongoing' | 'completed' | 'cancelled') => {
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        headers: getActorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? data.data : o)));
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const stepIndex = (s: ServiceOrder['status']) => {
    if (s === 'pending') return 0;
    if (s === 'ongoing') return 1;
    if (s === 'completed') return 2;
    return -1;
  };

  const escrowLabel = (e: ServiceOrder['escrowStatus']) => {
    switch (e) {
      case 'escrow_held':
        return isBN ? 'নিরাপদ পেমেন্ট হোল্ড (সুরক্ষিত)' : 'Payment Held (Protected)';
      case 'released':
        return isBN ? 'কাজ শেষে পরিশোধিত' : 'Released';
      case 'refunded':
        return isBN ? 'ফেরত দেওয়া হয়েছে' : 'Refunded';
      default:
        return isBN ? 'ক্যাশ / কাজ শেষে পেমেন্ট' : 'Cash / Pay After Work';
    }
  };

  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const handleDownloadSlip = (ord: ServiceOrder) => {
    const completedDate = new Date(ord.updatedAt || ord.createdAt).toLocaleDateString(
      isBN ? 'bn-BD' : 'en-US'
    );
    const html = `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8" />
<title>Manpower Hub Service Slip #${escapeHtml(ord.id.slice(-6))}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; padding: 32px; color: #0f172a; background: #f8fafc; }
  .card { max-width: 620px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 16px; padding: 28px; }
  .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f766e; padding-bottom: 14px; margin-bottom: 18px; }
  .brand { font-size: 20px; font-weight: 800; color: #0f766e; }
  .meta { font-size: 13px; color: #475569; }
  .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px dashed #e2e8f0; font-size: 14px; }
  .warranty { margin-top: 18px; padding: 14px; background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 10px; font-size: 13px; color: #115e59; }
</style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div>
        <div class="brand">ম্যানপাওয়ার হাব — ডিজিটাল সার্ভিস ও ওয়ারেন্টি স্লিপ</div>
        <div class="meta">অর্ডার আইডি: #${escapeHtml(ord.id.slice(-6))} · তারিখ: ${escapeHtml(completedDate)}</div>
      </div>
    </div>
    <div class="row"><span>সার্ভিস / কাজের নাম</span><strong>${escapeHtml(ord.serviceTitle)}</strong></div>
    <div class="row"><span>কর্মীর নাম</span><strong>${escapeHtml(ord.artisanName)}</strong></div>
    <div class="row"><span>গ্রাহকের নাম</span><strong>${escapeHtml(ord.customerName)} (${escapeHtml(ord.customerPhone)})</strong></div>
    <div class="row"><span>পেমেন্ট মাধ্যম</span><strong>${escapeHtml(ord.paymentMethod.toUpperCase())}</strong></div>
    <div class="row"><span>পরিশোধিত মূল্য</span><strong>৳${ord.amount}</strong></div>
    <div class="warranty">
      <strong>৭–৩০ দিনের সার্ভিস ওয়ারেন্টি গ্যারান্টি:</strong> কাজ সম্পন্ন হওয়ার পর কোনো কারিগরি সমস্যা দেখা দিলে এই রিসিপ্ট ও অর্ডার আইডি (#${escapeHtml(ord.id.slice(-6))}) উল্লেখ করে ম্যানপাওয়ার হাব সাপোর্টে যোগাযোগ করুন।
    </div>
  </div>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `manpower-hub-slip-${ord.id.slice(-6)}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white font-bangla flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-teal-600" />
            <span>{isBN ? 'আমার বুকিং, পেমেন্ট ও অর্ডার ট্র্যাকিং' : 'Bookings & Payment Tracking'}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-bangla">
            {isBN
              ? 'প্রতিটি কাজের অবস্থা (Pending → Ongoing → Completed) এবং পেমেন্ট সুরক্ষা দেখুন।'
              : 'Track your service lifecycle (Pending → Ongoing → Completed) and payment protection.'}
          </p>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{isBN ? 'রিফ্রেশ' : 'Refresh'}</span>
        </button>
      </div>

      <div className="p-5 space-y-4">
        {loading ? (
          <div className="py-12 text-center">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-teal-600" />
          </div>
        ) : orders.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400 font-bangla">
            {isBN
              ? 'এখনো কোনো বুকিং অর্ডার নেই। কর্মী প্রোফাইল থেকে "বুক ও পেমেন্ট করুন" ব্যবহার করুন।'
              : 'No orders found yet. Book an artisan directly from their profile.'}
          </div>
        ) : (
          orders.map((ord) => {
            const cur = stepIndex(ord.status);
            const isArtisan = ord.artisanUserId === actorId;
            return (
              <div
                key={ord.id}
                className="p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-400">
                        #{ord.id.slice(-6)}
                      </span>
                      <h3 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white font-bangla">
                        {ord.serviceTitle}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-bangla mt-0.5">
                      {isBN ? 'কর্মী:' : 'Worker:'}{' '}
                      <strong className="text-slate-800 dark:text-slate-200">{ord.artisanName}</strong> ·{' '}
                      {isBN ? 'গ্রাহক:' : 'Customer:'} {ord.customerName} ({ord.customerPhone})
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                      ৳{ord.amount} ({ord.paymentMethod.toUpperCase()})
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[11px] font-semibold font-bangla">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {escrowLabel(ord.escrowStatus)}
                    </span>
                  </div>
                </div>

                {/* 3-Step Lifecycle Stepper */}
                {ord.status === 'cancelled' ? (
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600">
                    <XCircle className="w-4 h-4" />
                    <span>{isBN ? 'অর্ডার বাতিল করা হয়েছে' : 'Order Cancelled'}</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: 'pending', bn: 'অপেক্ষমাণ (Pending)', en: 'Pending' },
                      { key: 'ongoing', bn: 'কাজ চলমান (Ongoing)', en: 'Ongoing' },
                      { key: 'completed', bn: 'সম্পন্ন (Completed)', en: 'Completed' },
                    ].map((st, idx) => {
                      const active = cur >= idx;
                      return (
                        <div
                          key={st.key}
                          className={`p-2 rounded-xl border text-center text-[11px] font-bold font-bangla ${
                            active
                              ? 'bg-teal-700 text-white border-teal-700'
                              : 'bg-white dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-center gap-1">
                            {active ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                            <span>{isBN ? st.bn : st.en}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {ord.transactionId && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    TxID: {ord.transactionId} {ord.senderWalletNumber ? `· From: ${ord.senderWalletNumber}` : ''}
                  </p>
                )}

                {ord.adminNotes && (
                  <p className="text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/30 p-2.5 rounded-lg font-bangla">
                    {isBN ? 'অ্যাডমিন নোট:' : 'Admin Note:'} {ord.adminNotes}
                  </p>
                )}

                {ord.status === 'completed' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 font-bangla">
                      {isBN ? '৭–৩০ দিনের সার্ভিস ওয়ারেন্টি সক্রিয়' : '7–30 Day Service Warranty Active'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSlipOrder(ord)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer font-bangla shadow-xs"
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span>{isBN ? 'ডিজিটাল রিসিপ্ট ও ওয়ারেন্টি স্লিপ' : 'Digital Receipt & Warranty Slip'}</span>
                    </button>
                  </div>
                )}

                {/* Action buttons for logged in users */}
                {isLoggedIn && ord.status !== 'completed' && ord.status !== 'cancelled' && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                    {isArtisan && ord.status === 'pending' && (
                      <button
                        type="button"
                        disabled={updatingId === ord.id}
                        onClick={() => handleStatusChange(ord.id, 'ongoing')}
                        className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer font-bangla"
                      >
                        {isBN ? 'কাজ শুরু করুন (Ongoing)' : 'Start Job (Ongoing)'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={updatingId === ord.id}
                      onClick={() => handleStatusChange(ord.id, 'completed')}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer font-bangla"
                    >
                      {isBN ? 'কাজ সম্পন্ন নিশ্চিত করুন' : 'Mark Completed'}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Digital Service & Warranty Slip Modal */}
      {slipOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden my-auto">
            <div className="px-6 py-4 bg-teal-700 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold font-bangla">
                  {isBN ? 'ডিজিটাল সার্ভিস ও ওয়ারেন্টি স্লিপ' : 'Digital Service & Warranty Slip'}
                </h3>
                <p className="text-xs text-teal-100 font-mono">
                  #{slipOrder.id.slice(-6)} · {new Date(slipOrder.updatedAt || slipOrder.createdAt).toLocaleDateString(isBN ? 'bn-BD' : 'en-US')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSlipOrder(null)}
                className="p-1.5 rounded-lg hover:bg-teal-600 cursor-pointer"
                aria-label={isBN ? 'বন্ধ করুন' : 'Close'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-3 text-xs sm:text-sm font-bangla">
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-400">{isBN ? 'সার্ভিস' : 'Service'}</span>
                <span className="font-bold text-slate-950 dark:text-white text-right">{slipOrder.serviceTitle}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-400">{isBN ? 'কর্মী' : 'Worker'}</span>
                <span className="font-bold text-slate-950 dark:text-white">{slipOrder.artisanName}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-400">{isBN ? 'গ্রাহক' : 'Customer'}</span>
                <span className="font-bold text-slate-950 dark:text-white">
                  {slipOrder.customerName} ({slipOrder.customerPhone})
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-400">{isBN ? 'পেমেন্ট' : 'Payment'}</span>
                <span className="font-bold text-slate-950 dark:text-white tabular-nums">
                  ৳{slipOrder.amount} ({slipOrder.paymentMethod.toUpperCase()})
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/35 border border-teal-200 dark:border-teal-800 text-xs text-teal-900 dark:text-teal-200 leading-relaxed">
                <strong className="block mb-0.5">
                  {isBN ? '৭–৩০ দিনের সার্ভিস গ্যারান্টি:' : '7–30 Day Service Warranty:'}
                </strong>
                {isBN
                  ? 'কাজ সম্পন্ন হওয়ার পর কোনো সমস্যা হলে এই ডিজিটাল স্লিপ ও অর্ডার নম্বর উল্লেখ করে ম্যানপাওয়ার হাব সাপোর্টে যোগাযোগ করুন।'
                  : 'If any issue recurs after completion, contact Manpower Hub support referencing this digital slip and Order ID.'}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isBN ? 'প্রিন্ট / PDF সেভ' : 'Print / Save PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSlip(slipOrder)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isBN ? 'স্লিপ ডাউনলোড (.html)' : 'Download Slip'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrdersEscrowPanel;
