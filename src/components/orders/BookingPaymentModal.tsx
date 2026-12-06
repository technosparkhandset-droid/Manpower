import React, { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  Lock,
  Copy,
  Check,
  Clock,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { getActorHeaders, setStoredGuestName } from '../../context/RealtimeContext';
import { PaymentMethod, Profile, ServiceOrder } from '../../types';

interface BookingPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: Profile;
  defaultServiceTitle?: string;
  defaultAmount?: number;
}

const BookingPaymentModal: React.FC<BookingPaymentModalProps> = ({
  isOpen,
  onClose,
  profile,
  defaultServiceTitle,
  defaultAmount,
}) => {
  const { isBN } = useLanguage();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();

  const [serviceTitle, setServiceTitle] = useState(
    defaultServiceTitle || profile.priceList?.[0]?.service || `${profile.fullName} সার্ভিস`
  );
  const [amount, setAmount] = useState<string>(
    String(defaultAmount || profile.priceList?.[0]?.priceFrom || profile.startingPrice || 500)
  );
  const [customerName, setCustomerName] = useState(
    () => localStorage.getItem('guestName') || ''
  );
  const [customerPhone, setCustomerPhone] = useState('');
  const [serviceArea, setServiceArea] = useState(profile.serviceArea || profile.district || '');
  const [notes, setNotes] = useState('');
  const [preferredSlot, setPreferredSlot] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [senderWalletNumber, setSenderWalletNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [copiedWallet, setCopiedWallet] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<ServiceOrder | null>(null);

  useEffect(() => {
    if (isOpen) {
      setServiceTitle(
        defaultServiceTitle || profile.priceList?.[0]?.service || `${profile.fullName} সার্ভিস`
      );
      setAmount(
        String(defaultAmount || profile.priceList?.[0]?.priceFrom || profile.startingPrice || 500)
      );
      setPreferredSlot('');
      setPaymentMethod('cash');
      setError('');
      setCreatedOrder(null);
      setTransactionId('');
      setCopiedWallet(false);
    }
  }, [isOpen, defaultServiceTitle, defaultAmount, profile]);

  const escrowWalletNumber = (() => {
    const raw = (settings.whatsappNumber || settings.contactPhone || '01717968098').replace(/\D/g, '');
    if (raw.startsWith('880') && raw.length >= 13) return raw.slice(2);
    return raw || '01717968098';
  })();

  if (!isOpen) return null;

  const isDigital = paymentMethod !== 'cash';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!serviceTitle.trim() || !customerName.trim() || !customerPhone.trim()) {
      setError(
        isBN
          ? 'কাজের শিরোনাম, আপনার নাম এবং মোবাইল নম্বর লিখুন।'
          : 'Please enter service title, your name, and phone number.'
      );
      return;
    }

    if ((Number(amount) || 0) <= 0) {
      setError(isBN ? 'সঠিক সার্ভিস মূল্য লিখুন।' : 'Please enter a valid amount.');
      return;
    }

    if (isDigital && !transactionId.trim()) {
      setError(
        isBN
          ? 'বিকাশ/নগদ/রকেট বা কার্ড পেমেন্টের ট্রানজেকশন আইডি (TxID) দিন অথবা ক্যাশ অন ডেলিভারি বেছে নিন।'
          : 'Please enter the digital payment Transaction ID (TxID) or select Cash on Completion.'
      );
      return;
    }

    if (!localStorage.getItem('authToken') && customerName.trim()) {
      setStoredGuestName(customerName.trim());
    }

    const combinedNotes = [
      preferredSlot ? (isBN ? `সময়: ${preferredSlot}` : `Time Slot: ${preferredSlot}`) : '',
      notes.trim(),
    ]
      .filter(Boolean)
      .join(' · ');

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: getActorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          artisanProfileId: profile.id,
          serviceTitle: serviceTitle.trim(),
          category: profile.primaryCategory || 'electrician',
          district: profile.district,
          serviceArea: serviceArea.trim(),
          notes: combinedNotes,
          amount: Number(amount),
          paymentMethod,
          transactionId: transactionId.trim(),
          senderWalletNumber: senderWalletNumber.trim(),
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Booking failed');
      if (data.guestId && !localStorage.getItem('authToken')) {
        localStorage.setItem('guestId', data.guestId);
      }
      setCreatedOrder(data.data);
    } catch (err: any) {
      setError(err.message || (isBN ? 'অর্ডার তৈরি ব্যর্থ হয়েছে।' : 'Failed to create booking.'));
    } finally {
      setSubmitting(false);
    }
  };

  const methods: { id: PaymentMethod; label: string; color: string }[] = [
    { id: 'cash', label: isBN ? 'ক্যাশ (কাজ শেষে)' : 'Cash (After Work)', color: 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' },
    { id: 'bkash', label: 'bKash', color: 'border-pink-500 bg-pink-50 text-pink-700 dark:bg-pink-950/30 dark:text-pink-300' },
    { id: 'nagad', label: 'Nagad', color: 'border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950/30 dark:text-orange-300' },
    { id: 'rocket', label: 'Rocket', color: 'border-purple-500 bg-purple-50 text-purple-700 dark:bg-purple-950/30 dark:text-purple-300' },
    { id: 'card', label: 'Card', color: 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white font-bangla flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-teal-600" />
              <span>{isBN ? `বুকিং ও পেমেন্ট — ${profile.fullName}` : `Book & Pay — ${profile.fullName}`}</span>
            </h2>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla font-medium">
              {isBN
                ? 'সুরক্ষিত পেমেন্ট ও বুকিং অর্ডার (Pending → Ongoing → Completed)'
                : 'Protected Booking Lifecycle (Pending → Ongoing → Completed)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-700 dark:text-slate-300 hover:text-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {createdOrder ? (
          <div className="p-6 space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-sm font-bangla">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{isBN ? 'বুকিং ও অর্ডার ট্র্যাকিং শুরু হয়েছে!' : 'Booking & Order Tracking Started!'}</span>
              </div>
              <p className="text-xs text-emerald-700 dark:text-emerald-300 font-bangla">
                {isBN
                  ? `অর্ডার আইডি: #${createdOrder.id.slice(-6)} · মূল্য: ৳${createdOrder.amount} · পেমেন্ট: ${createdOrder.escrowStatus}`
                  : `Order ID: #${createdOrder.id.slice(-6)} · Amount: ৳${createdOrder.amount} · Payment: ${createdOrder.escrowStatus}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {isBN ? 'বন্ধ করুন' : 'Close'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/profile?tab=orders');
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer font-bangla"
              >
                <span>{isBN ? 'আমার অর্ডার ট্র্যাক করুন' : 'Track My Order'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 flex items-start gap-2 text-xs text-red-700 dark:text-red-300 font-bangla">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                  {isBN ? 'সার্ভিস / কাজের নাম' : 'Service Title'} *
                </label>
                {profile.priceList && profile.priceList.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {profile.priceList.map((item, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setServiceTitle(item.service);
                          setAmount(String(item.priceFrom));
                        }}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer font-bangla"
                      >
                        {item.service} (৳{item.priceFrom})
                      </button>
                    ))}
                  </div>
                )}
                <input
                  type="text"
                  value={serviceTitle}
                  onChange={(e) => setServiceTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                  {isBN ? 'সার্ভিস ফি (৳)' : 'Amount (BDT)'} *
                </label>
                <input
                  type="number"
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                  {isBN ? 'এলাকা / ঠিকানা' : 'Service Area'}
                </label>
                <input
                  type="text"
                  value={serviceArea}
                  onChange={(e) => setServiceArea(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                  {isBN ? 'আপনার নাম' : 'Your Name'} *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={isBN ? 'গ্রাহকের নাম' : 'Customer Name'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                  {isBN ? 'মোবাইল নম্বর' : 'Mobile Number'} *
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 tabular-nums"
                />
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2 font-bangla">
                {isBN ? 'পেমেন্ট মাধ্যম নির্বাচন করুন' : 'Select Payment Method'}
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {methods.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`py-2 px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      paymentMethod === m.id
                        ? `${m.color} ring-2 ring-offset-1 ring-teal-500`
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {isDigital ? (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-white dark:bg-slate-800 border border-teal-200 dark:border-teal-800">
                  <div className="text-xs font-bangla">
                    <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {isBN ? 'নিরাপদ পেমেন্ট ওয়ালেট নম্বর (Send Money):' : 'Protected Booking Wallet Number (Send Money):'}
                    </span>
                    <span className="text-sm font-extrabold font-mono text-teal-800 dark:text-teal-300 tabular-nums">
                      {escrowWalletNumber}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(escrowWalletNumber).catch(() => {});
                      setCopiedWallet(true);
                      window.setTimeout(() => setCopiedWallet(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 text-xs font-bold cursor-pointer font-bangla"
                  >
                    {copiedWallet ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedWallet ? (isBN ? 'কপি হয়েছে' : 'Copied') : (isBN ? 'কপি' : 'Copy')}</span>
                  </button>
                </div>
                <div className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 font-bangla">
                  <Lock className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                  <span>
                    {isBN
                      ? `উপরের নম্বরে ৳${amount || 0} পাঠিয়ে ট্রানজেকশন আইডি (TxID) লিখুন। কাজ সম্পন্ন হওয়ার পর কর্মীকে টাকা ছাড় করা হবে।`
                      : `Send ৳${amount || 0} to the wallet number above and enter your Transaction ID below. Funds remain protected until completion.`}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={senderWalletNumber}
                    onChange={(e) => setSenderWalletNumber(e.target.value)}
                    placeholder={isBN ? 'প্রেরকের নম্বর (যেমন: 017...)' : 'Sender Wallet / Card Last 4'}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder={isBN ? 'ট্রানজেকশন আইডি (TxID) *' : 'Transaction ID (TxID) *'}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-900 dark:text-emerald-300 font-bangla">
                {isBN
                  ? 'কোনো অগ্রিম পেমেন্ট ছাড়াই বুকিং নিশ্চিত করুন — কাজ সন্তোষজনকভাবে শেষ হওয়ার পর সরাসরি কর্মীকে ক্যাশ পরিশোধ করবেন।'
                  : 'Confirm booking with zero upfront payment — pay directly in cash once the job is satisfactorily completed.'}
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 font-bangla">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <span>{isBN ? 'পছন্দের সময় বেছে নিন (১-ট্যাপ)' : 'Choose Preferred Time Slot (1-Tap)'}</span>
                </span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {[
                  { bn: 'সকাল ৯–১২', en: '9 AM – 12 PM' },
                  { bn: 'দুপুর ১২–৪', en: '12 PM – 4 PM' },
                  { bn: 'বিকাল ৪–৮', en: '4 PM – 8 PM' },
                  { bn: 'জরুরি — ২ ঘণ্টার মধ্যে', en: 'Urgent — Within 2h' },
                ].map((slot) => {
                  const val = isBN ? slot.bn : slot.en;
                  const active = preferredSlot === val;
                  return (
                    <button
                      key={slot.en}
                      type="button"
                      onClick={() => setPreferredSlot((prev) => (prev === val ? '' : val))}
                      className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer font-bangla text-center ${
                        active
                          ? 'bg-teal-700 text-white border-teal-700 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-teal-600'
                      }`}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={isBN ? 'বাড়ির নম্বর / অতিরিক্ত নোট (ঐচ্ছিক)...' : 'House details or extra notes (optional)...'}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white resize-none"
              />
            </div>

            <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/30 border border-teal-100 dark:border-teal-900/30 flex items-center gap-2 text-xs text-teal-800 dark:text-teal-300 font-bangla">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {isBN
                  ? 'পেমেন্ট সুরক্ষা গ্যারান্টি: কাজ সম্পন্ন হওয়া পর্যন্ত আপনার পেমেন্ট নিরাপদে সুরক্ষিত থাকবে।'
                  : 'Payment Protection Guarantee: Funds remain safeguarded until work completion.'}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer font-bangla"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {isBN
                  ? `বুকিং নিশ্চিত করুন (৳${amount || 0})`
                  : `Confirm Booking & Order (৳${amount || 0})`}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default BookingPaymentModal;
