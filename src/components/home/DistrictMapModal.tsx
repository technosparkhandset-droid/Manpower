import React, { useState } from 'react';
import { X, MapPin, Search, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { BANGLADESH_LOCATIONS, DIVISIONS_LIST } from '../../data/bangladeshData';

interface DistrictMapModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const KUSHTIA_UPAZILAS = [
  { bn: 'কুষ্টিয়া সদর', en: 'Kushtia Sadar', q: 'district=Kushtia&search=কুষ্টিয়া' },
  { bn: 'ভেড়ামারা', en: 'Bheramara', q: 'district=Kushtia&search=ভেড়ামারা' },
  { bn: 'কুমারখালী', en: 'Kumarkhali', q: 'district=Kushtia&search=কুমারখালী' },
  { bn: 'খোকসা', en: 'Khoksa', q: 'district=Kushtia&search=খোকসা' },
  { bn: 'মিরপুর', en: 'Mirpur', q: 'district=Kushtia&search=মিরপুর' },
  { bn: 'দৌলতপুর', en: 'Daulatpur', q: 'district=Kushtia&search=দৌলতপুর' },
];

const DistrictMapModal: React.FC<DistrictMapModalProps> = ({ isOpen, onClose }) => {
  const { isBN } = useLanguage();
  const navigate = useNavigate();
  const [selectedDiv, setSelectedDiv] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  const divisionsToShow = DIVISIONS_LIST.filter(
    (d) => selectedDiv === 'all' || d.key === selectedDiv
  );

  const handleSelectDistrict = (districtEn: string) => {
    onClose();
    navigate(`/workers?district=${encodeURIComponent(districtEn)}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="district-map-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[85vh] flex flex-col bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <h2
              id="district-map-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-white font-bangla"
            >
              {isBN
                ? 'কুষ্টিয়া ও ৬৪ জেলার কর্মী কভারেজ মানচিত্র'
                : 'Kushtia & 64-District Worker Coverage Explorer'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-bangla">
              {isBN
                ? 'কুষ্টিয়ার উপজেলা কিংবা বাংলাদেশের যেকোনো জেলা নির্বাচন করে যাচাইকৃত কর্মীদের দেখুন'
                : 'Select Kushtia upazilas or any district across 8 divisions to view verified workers'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={isBN ? 'বন্ধ করুন' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800 space-y-3 shrink-0 bg-slate-50/70 dark:bg-slate-900/40">
          {/* Kushtia Flagship Focus Box */}
          <div className="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-800/50 space-y-2">
            <span className="text-[11px] font-black text-teal-800 dark:text-teal-300 font-bangla block">
              {isBN ? 'বিশেষ ফোকাস: কুষ্টিয়া জেলার সব উপজেলা' : 'Featured Focus: Kushtia District Upazilas'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {KUSHTIA_UPAZILAS.map((u) => (
                <button
                  key={u.en}
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(`/workers?${u.q}`);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-gray-850 border border-teal-200 dark:border-teal-800 text-xs font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-700 hover:text-white transition-colors cursor-pointer font-bangla"
                >
                  {isBN ? u.bn : u.en}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isBN ? 'জেলার নাম লিখুন (যেমন: কুষ্টিয়া, ঢাকা, রংপুর)...' : 'Search district name...'
              }
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDiv('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla ${
                selectedDiv === 'all'
                  ? 'bg-teal-700 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-teal-500'
              }`}
            >
              {isBN ? 'সকল বিভাগ (৮)' : 'All Divisions (8)'}
            </button>
            {DIVISIONS_LIST.map((div) => (
              <button
                key={div.key}
                type="button"
                onClick={() => setSelectedDiv(div.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla ${
                  selectedDiv === div.key
                    ? 'bg-teal-700 text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-teal-500'
                }`}
              >
                {isBN ? div.bn : div.en}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {divisionsToShow.map((div) => {
            const divObj = BANGLADESH_LOCATIONS[div.key];
            if (!divObj) return null;
            const filteredDistricts = divObj.districts.filter((d) => {
              if (!searchQuery.trim()) return true;
              const q = searchQuery.toLowerCase();
              return d.bn.toLowerCase().includes(q) || d.en.toLowerCase().includes(q);
            });
            if (filteredDistricts.length === 0) return null;

            return (
              <div key={div.key} className="space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white font-bangla">
                    {isBN ? `${div.bn} বিভাগ` : `${div.en} Division`}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {filteredDistricts.length} {isBN ? 'টি জেলা' : 'districts'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {filteredDistricts.map((dist) => (
                    <button
                      key={dist.en}
                      type="button"
                      onClick={() => handleSelectDistrict(dist.en)}
                      className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900/50 hover:border-teal-600 hover:bg-teal-50/50 dark:hover:bg-teal-950/30 text-left transition-colors group cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 font-bangla truncate">
                        <MapPin className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                        <span className="truncate">{isBN ? dist.bn : dist.en}</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-600 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default DistrictMapModal;
