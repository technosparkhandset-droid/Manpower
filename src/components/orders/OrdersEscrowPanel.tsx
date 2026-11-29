import React, { useEffect, useState } from 'react';
import {
  PackageCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  RefreshCw,
  ShieldCheck,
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
        return isBN ? 'এসক্রোতে সুরক্ষিত (Escrow Held)' : 'Escrow Held';
      case 'released':
        return isBN ? 'পেমেন্ট ছাড়কৃত (Released)' : 'Released';
      case 'refunded':
        return isBN ? 'রিফান্ডকৃত (Refunded)' : 'Refunded';
      default:
        return isBN ? 'ক্যাশ / পেন্ডিং পেমেন্ট' : 'Cash / Unpaid';
    }
  };

  return (
    <div className="bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white font-bangla flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-teal-600" />
            <span>{isBN ? 'আমার বুকিং, পেমেন্ট ও অর্ডার ট্র্যাকিং' : 'Bookings & Escrow Tracking'}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-bangla">
            {isBN
              ? 'প্রতিটি কাজের অবস্থা (Pending → Ongoing → Completed) এবং অ্যাডমিন এসক্রো সুরক্ষা দেখুন।'
              : 'Track your service lifecycle (Pending → Ongoing → Completed) and escrow protection.'}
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
    </div>
  );
};

export default OrdersEscrowPanel;
