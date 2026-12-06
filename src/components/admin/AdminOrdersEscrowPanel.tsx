import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PackageCheck, RefreshCw, Loader2, ShieldCheck, Save, ExternalLink } from 'lucide-react';
import { EscrowStatus, OrderStatus, ServiceOrder } from '../../types';

interface AdminOrdersEscrowPanelProps {
  isBN?: boolean;
}

const AdminOrdersEscrowPanel: React.FC<AdminOrdersEscrowPanelProps> = ({ isBN = true }) => {
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});

  const loadOrders = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch('/api/admin/orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setOrders(data.data);
        const initNotes: Record<string, string> = {};
        data.data.forEach((o: ServiceOrder) => {
          initNotes[o.id] = o.adminNotes || '';
        });
        setNotesMap(initNotes);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const updateOrder = async (
    id: string,
    updates: { status?: OrderStatus; escrowStatus?: EscrowStatus; adminNotes?: string }
  ) => {
    setSavingId(id);
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setOrders((prev) => prev.map((o) => (o.id === id ? data.data : o)));
      }
    } finally {
      setSavingId(null);
    }
  };

  const totalVolume = orders.reduce((s, o) => s + (o.amount || 0), 0);
  const escrowHeldTotal = orders
    .filter((o) => o.escrowStatus === 'escrow_held')
    .reduce((s, o) => s + (o.amount || 0), 0);
  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const ongoingCount = orders.filter((o) => o.status === 'ongoing').length;
  const completedCount = orders.filter((o) => o.status === 'completed').length;

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="space-y-4 animate-fade-in">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 text-white border border-slate-800">
          <span className="text-[10px] font-bold uppercase text-teal-300 block font-bangla">
            {isBN ? 'মোট অর্ডার ভলিউম' : 'Total Volume'}
          </span>
          <span className="text-lg sm:text-xl font-black tabular-nums mt-0.5 block">
            ৳{totalVolume.toLocaleString(isBN ? 'bn-BD' : 'en-US')}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950 text-white border border-slate-800">
          <span className="text-[10px] font-bold uppercase text-indigo-300 block font-bangla">
            {isBN ? 'নিরাপদ পেমেন্ট হোল্ড' : 'Protected Payment Held'}
          </span>
          <span className="text-lg sm:text-xl font-black tabular-nums mt-0.5 block">
            ৳{escrowHeldTotal.toLocaleString(isBN ? 'bn-BD' : 'en-US')}
          </span>
        </div>
        {[
          { label: isBN ? 'অপেক্ষমাণ (Pending)' : 'Pending', value: String(pendingCount), cls: 'text-amber-600 dark:text-amber-400' },
          { label: isBN ? 'চলমান (Ongoing)' : 'Ongoing', value: String(ongoingCount), cls: 'text-sky-600 dark:text-sky-400' },
          { label: isBN ? 'সম্পন্ন (Completed)' : 'Completed', value: String(completedCount), cls: 'text-emerald-600 dark:text-emerald-400' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-4 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800"
          >
            <span className="text-[10px] font-bold uppercase text-slate-400 block font-bangla">
              {kpi.label}
            </span>
            <span className={`text-lg sm:text-xl font-black tabular-nums mt-0.5 block ${kpi.cls}`}>
              {kpi.value}
            </span>
          </div>
        ))}
      </div>

      {/* Main Panel */}
      <div className="bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-black text-white font-bangla flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-teal-400 shrink-0" />
              <span>{isBN ? 'অর্ডার ট্র্যাকিং ও পেমেন্ট সুরক্ষা কন্ট্রোল' : 'Orders & Payment Control'}</span>
            </h3>
            <p className="text-xs text-slate-300 font-bangla mt-0.5">
              {isBN
                ? 'অর্ডার স্ট্যাটাস (Pending → Ongoing → Completed) এবং বিকাশ/নগদ পেমেন্ট হোল্ড রিলিজ নিয়ন্ত্রণ করুন।'
                : 'Manage order lifecycle and protected payment fund release.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as any)}
              className="px-3 py-2 rounded-xl border border-slate-700 bg-slate-900 text-white text-xs font-bold"
            >
              <option value="all">{isBN ? `সকল অর্ডার (${orders.length})` : `All Orders (${orders.length})`}</option>
              <option value="pending">Pending ({pendingCount})</option>
              <option value="ongoing">Ongoing ({ongoingCount})</option>
              <option value="completed">Completed ({completedCount})</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <button
              type="button"
              onClick={loadOrders}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{isBN ? 'রিফ্রেশ' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5">
          {loading ? (
            <div className="py-12 text-center">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-teal-600" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 font-bangla">
              {isBN ? 'কোনো অর্ডার পাওয়া যায়নি।' : 'No orders found.'}
            </div>
          ) : (
            filtered.map((ord) => (
              <div
                key={ord.id}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 space-y-3"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        #{ord.id.slice(-6)}
                      </span>
                      <span className="text-sm font-black text-slate-900 dark:text-white font-bangla">
                        {ord.serviceTitle}
                      </span>
                      {ord.category && (
                        <Link
                          to={`/workers?category=${encodeURIComponent(ord.category)}`}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800 font-bold hover:underline"
                        >
                          {ord.category}
                        </Link>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 font-bangla">
                      গ্রাহক: <strong>{ord.customerName}</strong> ({ord.customerPhone}) → কর্মী:{' '}
                      {ord.artisanSlug ? (
                        <Link
                          to={`/workers/${ord.artisanSlug}`}
                          className="font-black text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1"
                        >
                          <span>{ord.artisanName}</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      ) : (
                        <strong>{ord.artisanName}</strong>
                      )}
                    </p>
                    {ord.transactionId && (
                      <p className="text-[11px] font-mono text-teal-700 dark:text-teal-400">
                        {ord.paymentMethod.toUpperCase()} TxID: {ord.transactionId}{' '}
                        {ord.senderWalletNumber ? `(${ord.senderWalletNumber})` : ''}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-black tabular-nums text-slate-900 dark:text-white">
                      ৳{ord.amount}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800 text-xs font-bold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {ord.escrowStatus}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-800">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      {isBN ? 'অর্ডার স্ট্যাটাস' : 'Order Status'}
                    </label>
                    <select
                      value={ord.status}
                      disabled={savingId === ord.id}
                      onChange={(e) => updateOrder(ord.id, { status: e.target.value as OrderStatus })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
                    >
                      <option value="pending">Pending (অপেক্ষমাণ)</option>
                      <option value="ongoing">Ongoing (কাজ চলমান)</option>
                      <option value="completed">Completed (সম্পন্ন + অটো রিলিজ)</option>
                      <option value="cancelled">Cancelled (বাতিল)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      {isBN ? 'পেমেন্ট সুরক্ষা স্ট্যাটাস' : 'Payment Hold Status'}
                    </label>
                    <select
                      value={ord.escrowStatus}
                      disabled={savingId === ord.id}
                      onChange={(e) =>
                        updateOrder(ord.id, { escrowStatus: e.target.value as EscrowStatus })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
                    >
                      <option value="unpaid">Unpaid / Cash</option>
                      <option value="escrow_held">Payment Held (অ্যাডমিনের কাছে জমা)</option>
                      <option value="released">Released (কর্মীকে পরিশোধিত)</option>
                      <option value="refunded">Refunded (গ্রাহককে ফেরত)</option>
                    </select>
                  </div>

                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        {isBN ? 'অ্যাডমিন নোট' : 'Admin Note'}
                      </label>
                      <input
                        type="text"
                        value={notesMap[ord.id] ?? ''}
                        onChange={(e) => setNotesMap((p) => ({ ...p, [ord.id]: e.target.value }))}
                        placeholder={isBN ? 'ভেরিফিকেশন বা পেমেন্ট নোট...' : 'Verification or payment note...'}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={savingId === ord.id}
                      onClick={() => updateOrder(ord.id, { adminNotes: notesMap[ord.id] || '' })}
                      className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{isBN ? 'সেভ' : 'Save'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminOrdersEscrowPanel;
