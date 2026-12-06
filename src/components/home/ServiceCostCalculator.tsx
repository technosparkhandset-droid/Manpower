import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calculator,
  Zap,
  Droplets,
  Snowflake,
  Paintbrush,
  HardHat,
  ArrowRight,
  Clock,
  ShieldCheck,
  Minus,
  Plus,
  Users,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getServiceEstimate } from '../../data/serviceEstimates';

interface ServiceCostCalculatorProps {
  onOpenPostJob: (opts?: { title?: string; category?: string; budget?: string; urgent?: boolean }) => void;
}

interface CalcTradeConfig {
  key: string;
  labelBN: string;
  labelEN: string;
  unitLabelBN: string;
  unitLabelEN: string;
  minUnits: number;
  maxUnits: number;
  baseMin: number;
  baseMax: number;
  perExtraMin: number;
  perExtraMax: number;
  durationHoursPerUnit: number;
  icon: React.ComponentType<{ className?: string }>;
}

const CALC_TRADES: CalcTradeConfig[] = [
  {
    key: 'ac_technician',
    labelBN: 'এসি সার্ভিসিং',
    labelEN: 'AC Servicing',
    unitLabelBN: 'কয়টি এসি ইউনিট?',
    unitLabelEN: 'How many AC units?',
    minUnits: 1,
    maxUnits: 8,
    baseMin: 500,
    baseMax: 1200,
    perExtraMin: 400,
    perExtraMax: 850,
    durationHoursPerUnit: 1.25,
    icon: Snowflake,
  },
  {
    key: 'electrician',
    labelBN: 'ইলেকট্রিক্যাল',
    labelEN: 'Electrical',
    unitLabelBN: 'কয়টি পয়েন্ট / ফ্যান / সুইচ?',
    unitLabelEN: 'Number of points / fixtures?',
    minUnits: 1,
    maxUnits: 10,
    baseMin: 400,
    baseMax: 900,
    perExtraMin: 180,
    perExtraMax: 350,
    durationHoursPerUnit: 0.75,
    icon: Zap,
  },
  {
    key: 'plumber',
    labelBN: 'প্লাম্বিং ও পাইপ',
    labelEN: 'Plumbing & Pipe',
    unitLabelBN: 'কয়টি কল / বেসিন / লাইন?',
    unitLabelEN: 'Number of taps / lines?',
    minUnits: 1,
    maxUnits: 8,
    baseMin: 400,
    baseMax: 850,
    perExtraMin: 220,
    perExtraMax: 450,
    durationHoursPerUnit: 0.85,
    icon: Droplets,
  },
  {
    key: 'painter',
    labelBN: 'রং ও পেইন্টিং',
    labelEN: 'House Painting',
    unitLabelBN: 'কয়টি রুম / বড় দেয়াল?',
    unitLabelEN: 'Number of rooms?',
    minUnits: 1,
    maxUnits: 8,
    baseMin: 1200,
    baseMax: 2200,
    perExtraMin: 950,
    perExtraMax: 1700,
    durationHoursPerUnit: 5,
    icon: Paintbrush,
  },
  {
    key: 'mason',
    labelBN: 'রাজমিস্ত্রি / নির্মাণ',
    labelEN: 'Masonry / Repair',
    unitLabelBN: 'কত দিনের কাজ (আনুমানিক)?',
    unitLabelEN: 'Estimated days needed?',
    minUnits: 1,
    maxUnits: 10,
    baseMin: 750,
    baseMax: 1200,
    perExtraMin: 700,
    perExtraMax: 1150,
    durationHoursPerUnit: 8,
    icon: HardHat,
  },
];

const toBengaliDigits = (val: string | number): string =>
  String(val).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);

const formatBdt = (n: number, isBN: boolean): string => {
  const str = Math.round(n).toLocaleString('en-IN');
  return isBN ? `৳${toBengaliDigits(str)}` : `৳${str}`;
};

const COMBO_PACKAGES = [
  {
    id: 'combo_ac_2',
    category: 'ac_technician',
    titleBN: '২টি এসি মাস্টার সার্ভিসিং + গ্যাস চেক',
    titleEN: '2-Unit AC Master Servicing + Gas Check',
    descBN: 'ইনডোর ও আউটডোর জেট ওয়াশ, লিক ও কুলিং টেস্ট',
    descEN: 'Indoor/outdoor jet wash, leak check & cooling test',
    priceBN: '৳১,৯৯৯',
    priceEN: '৳1,999',
    budgetBN: '১,৯৯৯ টাকা (নির্ধারিত কম্বো)',
    budgetEN: '1999 BDT (Fixed Combo)',
  },
  {
    id: 'combo_elec_home',
    category: 'electrician',
    titleBN: 'পুরো বাসার ইলেকট্রিক, সুইচবোর্ড ও আর্থিং চেক',
    titleEN: 'Full Home Electrical, Switchboard & Earthing Check',
    descBN: 'সকল সার্কিট ব্রেকার, সুইচ ও লোড-সেফটি পরীক্ষা',
    descEN: 'Main breaker, switchboards & earthing safety check',
    priceBN: '৳৯৯৯',
    priceEN: '৳999',
    budgetBN: '৯৯৯ টাকা (নির্ধারিত কম্বো)',
    budgetEN: '999 BDT (Fixed Combo)',
  },
  {
    id: 'combo_plumb_bath',
    category: 'plumber',
    titleBN: 'বাথরুম ও কিচেন কল-পাইপ ফুল সার্ভিস',
    titleEN: 'Bathroom & Kitchen Tap-Pipe Full Service',
    descBN: '২টি কল/মিক্সার লিক সারাই ও সিংক ড্রেন ক্লিনিং',
    descEN: '2 tap/mixer leak repairs & kitchen sink drain clear',
    priceBN: '৳১,১৯৯',
    priceEN: '৳1,199',
    budgetBN: '১,১৯৯ টাকা (নির্ধারিত কম্বো)',
    budgetEN: '1199 BDT (Fixed Combo)',
  },
];

const ServiceCostCalculator: React.FC<ServiceCostCalculatorProps> = ({ onOpenPostJob }) => {
  const { isBN } = useLanguage();
  const [selectedKey, setSelectedKey] = useState<string>('ac_technician');
  const [units, setUnits] = useState<number>(1);
  const [isUrgent, setIsUrgent] = useState<boolean>(false);

  const trade = CALC_TRADES.find((t) => t.key === selectedKey) || CALC_TRADES[0];
  const clampedUnits = Math.max(trade.minUnits, Math.min(trade.maxUnits, units));
  const extraUnits = Math.max(0, clampedUnits - 1);

  const urgentMultiplier = isUrgent ? 1.15 : 1;
  const estMin = Math.round((trade.baseMin + extraUnits * trade.perExtraMin) * urgentMultiplier / 50) * 50;
  const estMax = Math.round((trade.baseMax + extraUnits * trade.perExtraMax) * urgentMultiplier / 50) * 50;

  const totalHours = clampedUnits * trade.durationHoursPerUnit;
  const durationText =
    totalHours >= 8
      ? isBN
        ? `প্রায় ${toBengaliDigits(Math.max(1, Math.round(totalHours / 8)))} দিন`
        : `~${Math.max(1, Math.round(totalHours / 8))} day(s)`
      : isBN
      ? `প্রায় ${toBengaliDigits(totalHours.toFixed(totalHours % 1 === 0 ? 0 : 1))} ঘণ্টা`
      : `~${totalHours.toFixed(totalHours % 1 === 0 ? 0 : 1)} hour(s)`;

  const metaEstimate = getServiceEstimate(trade.key);
  const formattedRange = `${formatBdt(estMin, isBN)} – ${formatBdt(estMax, isBN)}`;

  const handleOpenQuote = () => {
    const unitPart = isBN
      ? `${toBengaliDigits(clampedUnits)}টি ইউনিট`
      : `${clampedUnits} unit(s)`;
    const title = isBN
      ? `${trade.labelBN} (${unitPart})`
      : `${trade.labelEN} (${unitPart})`;
    const budget = isBN
      ? `${toBengaliDigits(estMin)} - ${toBengaliDigits(estMax)} টাকা`
      : `${estMin} - ${estMax} BDT`;

    onOpenPostJob({
      title,
      category: trade.key,
      budget,
      urgent: isUrgent,
    });
  };

  return (
    <section
      className="py-10 sm:py-12 bg-slate-50 dark:bg-gray-950 border-b border-slate-200/80 dark:border-slate-800"
      id="service-cost-calculator"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-gray-850 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 mb-6 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs font-extrabold text-teal-800 dark:text-teal-400 font-bangla inline-flex items-center gap-1.5 mb-1">
                <Calculator className="w-4 h-4 shrink-0" />
                <span>{isBN ? 'তাৎক্ষণিক বাজারদর ও সময় হিসাব' : 'Transparent Cost & Time Estimator'}</span>
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white font-bangla tracking-tight">
                {isBN ? 'কাজের আগেই আনুমানিক খরচ জেনে নিন' : 'Estimate Your Service Cost Before Booking'}
              </h2>
            </div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 font-bangla max-w-md">
              {isBN
                ? 'কাজের ধরন ও পরিমাণ নির্বাচন করুন — ০% গ্রাহক ফি, কাজ শেষে সরাসরি কর্মীকে পরিশোধ।'
                : 'Select service type & size — 0% customer fee, pay directly after completion.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Controls Column */}
            <div className="lg:col-span-7 space-y-5">
              {/* Trade Tabs */}
              <div>
                <span className="block text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla mb-2">
                  {isBN ? '১. কাজের বিভাগ বেছে নিন' : '1. Choose Service Trade'}
                </span>
                <div className="flex flex-wrap gap-2">
                  {CALC_TRADES.map((item) => {
                    const Icon = item.icon;
                    const active = item.key === trade.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setSelectedKey(item.key);
                          setUnits(item.minUnits);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap font-bangla ${
                          active
                            ? 'bg-teal-700 text-white border-teal-700 shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-600'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{isBN ? item.labelBN : item.labelEN}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity Stepper + Slider */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="cost-calc-range"
                    className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white font-bangla"
                  >
                    {isBN ? `২. ${trade.unitLabelBN}` : `2. ${trade.unitLabelEN}`}
                  </label>
                  <div className="inline-flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => setUnits((u) => Math.max(trade.minUnits, u - 1))}
                      disabled={clampedUnits <= trade.minUnits}
                      aria-label={isBN ? 'কমান' : 'Decrease'}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="min-w-[2.5rem] text-center text-sm font-black text-teal-800 dark:text-teal-300 tabular-nums font-bangla">
                      {isBN ? toBengaliDigits(clampedUnits) : clampedUnits}
                    </span>
                    <button
                      type="button"
                      onClick={() => setUnits((u) => Math.min(trade.maxUnits, u + 1))}
                      disabled={clampedUnits >= trade.maxUnits}
                      aria-label={isBN ? 'বাড়ান' : 'Increase'}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <input
                  id="cost-calc-range"
                  type="range"
                  min={trade.minUnits}
                  max={trade.maxUnits}
                  value={clampedUnits}
                  onChange={(e) => setUnits(Number(e.target.value))}
                  className="w-full accent-teal-700 cursor-pointer"
                />

                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-300 tabular-nums font-bangla">
                  <span>{isBN ? `${toBengaliDigits(trade.minUnits)}টি` : `${trade.minUnits}`}</span>
                  <span>{isBN ? `${toBengaliDigits(Math.ceil((trade.minUnits + trade.maxUnits) / 2))}টি` : `${Math.ceil((trade.minUnits + trade.maxUnits) / 2)}`}</span>
                  <span>{isBN ? `${toBengaliDigits(trade.maxUnits)}টি` : `${trade.maxUnits}`}</span>
                </div>
              </div>

              {/* 1-Tap Urgent Toggle */}
              <button
                type="button"
                onClick={() => setIsUrgent((prev) => !prev)}
                className={`w-full px-4 py-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  isUrgent
                    ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-500 text-amber-950 dark:text-amber-200'
                    : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-amber-400'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Zap className={`w-4 h-4 shrink-0 ${isUrgent ? 'text-amber-600 fill-current' : 'text-slate-600 dark:text-slate-300'}`} />
                  <div>
                    <div className="text-xs font-extrabold font-bangla">
                      {isBN ? 'আজই জরুরি সার্ভিস প্রয়োজন (+১৫% প্রায়োরিটি)' : 'Need Urgent Same-Day Service (+15% Priority)'}
                    </div>
                    <div className="text-[11px] text-slate-700 dark:text-slate-300 font-bangla">
                      {isBN ? 'সক্রিয় কর্মীদের কাছে অগ্রাধিকার ভিত্তিতে পাঠানো হবে' : 'Prioritized dispatch to workers available right now'}
                    </div>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 font-bangla ${isUrgent ? 'bg-amber-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'}`}>
                  {isUrgent ? (isBN ? 'চালু' : 'ON') : (isBN ? 'সাধারণ' : 'Standard')}
                </span>
              </button>
            </div>

            {/* Live Estimate Result Card */}
            <div className="lg:col-span-5 bg-slate-900 dark:bg-[#090d16] text-white rounded-2xl border border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-teal-300 font-bold font-bangla">
                  <span>{isBN ? 'আনুমানিক কাজের বাজেট' : 'Estimated Service Cost'}</span>
                  <span className="tabular-nums">
                    {isBN ? `ভিজিট: ${metaEstimate.visitFeeBN}` : `Visit: ${metaEstimate.visitFeeEN}`}
                  </span>
                </div>

                <div className="text-2xl sm:text-3xl font-black text-white font-mono tabular-nums tracking-tight">
                  {formattedRange}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 font-bangla tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                    <span>{isBN ? `সম্ভাব্য সময়: ${durationText}` : `Est. Time: ${durationText}`}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-300 font-bold">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>{isBN ? '০% গ্রাহক ফি' : '0% Customer Fee'}</span>
                  </span>
                </div>

                <p className="text-xs text-slate-300 font-bangla leading-relaxed pt-2 border-t border-white/10">
                  {isBN ? metaEstimate.noteBN : metaEstimate.noteEN}
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleOpenQuote}
                  className="w-full py-3.5 px-5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap font-bangla shadow-md"
                >
                  <span>{isBN ? 'এই বাজেটে দর জানুন →' : 'Get Quotes at This Budget →'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <Link
                  to={`/workers?category=${encodeURIComponent(trade.key)}`}
                  className="w-full py-2.5 px-4 rounded-xl border border-white/20 hover:border-teal-400 bg-white/5 hover:bg-white/10 text-teal-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap font-bangla"
                >
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span>{isBN ? 'এই কাজের সেরা কর্মীদের দেখুন →' : 'Browse Top Workers for This Trade →'}</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Fixed-Price Home Maintenance Combo Packages */}
          <div className="mt-8 pt-6 border-t border-slate-200/80 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <h3 className="text-sm sm:text-base font-extrabold text-slate-950 dark:text-white font-bangla">
                  {isBN
                    ? 'নির্ধারিত মূল্যের হোম কেয়ার কম্বো প্যাকেজ (দরদামের ঝামেলা ছাড়াই)'
                    : 'Fixed-Price Home Care Combo Packages (No Haggle)'}
                </h3>
              </div>
              <span className="text-xs font-semibold text-teal-800 dark:text-teal-400 font-bangla">
                {isBN ? '১ ক্লিকে বুক করুন' : 'Book in 1 Click'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {COMBO_PACKAGES.map((pkg) => (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() =>
                    onOpenPostJob({
                      title: isBN ? pkg.titleBN : pkg.titleEN,
                      category: pkg.category,
                      budget: isBN ? pkg.budgetBN : pkg.budgetEN,
                    })
                  }
                  className="text-left p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-teal-600 dark:hover:border-teal-500 transition-all flex flex-col justify-between gap-3 cursor-pointer group"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs sm:text-sm font-extrabold text-slate-950 dark:text-white font-bangla group-hover:text-teal-700 dark:group-hover:text-teal-400">
                        {isBN ? pkg.titleBN : pkg.titleEN}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-teal-700 text-white text-xs font-black tabular-nums shrink-0 font-bangla">
                        {isBN ? pkg.priceBN : pkg.priceEN}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300 font-bangla">
                      {isBN ? pkg.descBN : pkg.descEN}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-teal-800 dark:text-teal-400 font-bangla">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{isBN ? 'এই প্যাকেজে অর্ডার করুন →' : 'Book This Combo →'}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ServiceCostCalculator;
