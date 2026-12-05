import React, { useState } from 'react';
import { MoveHorizontal, Sparkles } from 'lucide-react';

export interface BeforeAfterItem {
  id?: string;
  titleBN?: string;
  titleEN?: string;
  beforeImage: string;
  afterImage: string;
}

interface BeforeAfterSliderProps {
  samples: BeforeAfterItem[];
  isBN?: boolean;
}

const FALLBACK_BEFORE = '/src/assets/images/electrical_work_1795734827248.jpg';
const FALLBACK_AFTER = '/src/assets/images/ac_repair_work_1795734826167.jpg';

const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({ samples, isBN = true }) => {
  const validSamples = (samples || []).filter((s) => s.beforeImage && s.afterImage);
  const [activeIndex, setActiveIndex] = useState(0);
  const [sliderPos, setSliderPos] = useState(52);
  const [beforeError, setBeforeError] = useState(false);
  const [afterError, setAfterError] = useState(false);

  if (validSamples.length === 0) return null;

  const current = validSamples[Math.min(activeIndex, validSamples.length - 1)];
  const beforeSrc = beforeError ? FALLBACK_BEFORE : current.beforeImage;
  const afterSrc = afterError ? FALLBACK_AFTER : current.afterImage;

  const selectSample = (idx: number) => {
    setActiveIndex(idx);
    setBeforeError(false);
    setAfterError(false);
    setSliderPos(52);
  };

  return (
    <div className="mt-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-950 dark:text-white flex items-center gap-1.5 font-bangla">
            <Sparkles className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>
              {isBN
                ? 'কাজের আগে ও পরের পার্থক্য (টেনে তুলনা করুন)'
                : 'Before & After Comparison (Drag Slider)'}
            </span>
          </h4>
          {(current.titleBN || current.titleEN) && (
            <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla mt-0.5">
              {isBN ? current.titleBN || current.titleEN : current.titleEN || current.titleBN}
            </p>
          )}
        </div>

        {validSamples.length > 1 && (
          <div className="flex items-center gap-1.5">
            {validSamples.map((s, idx) => (
              <button
                key={s.id || idx}
                type="button"
                onClick={() => selectSample(idx)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer font-bangla ${
                  idx === activeIndex
                    ? 'bg-teal-700 text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-teal-600'
                }`}
              >
                {isBN ? `নমুনা ${idx + 1}` : `Sample ${idx + 1}`}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="relative w-full aspect-16/10 max-h-80 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-200 dark:bg-slate-800 select-none">
        {/* After Image (Full Background) */}
        <img
          src={afterSrc}
          alt={isBN ? 'কাজের পরের অবস্থা' : 'After work completed'}
          onError={() => setAfterError(true)}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />

        {/* Before Image (Clipped to sliderPos %) */}
        <img
          src={beforeSrc}
          alt={isBN ? 'কাজের আগের অবস্থা' : 'Before work started'}
          onError={() => setBeforeError(true)}
          referrerPolicy="no-referrer"
          style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />

        {/* Corner Labels */}
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/80 text-white text-[11px] font-bold font-bangla pointer-events-none">
          {isBN ? 'কাজের আগে' : 'Before'}
        </span>
        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-teal-700/90 text-white text-[11px] font-bold font-bangla pointer-events-none">
          {isBN ? 'কাজের পরে' : 'After'}
        </span>

        {/* Divider Line & Handle */}
        <div
          style={{ left: `${sliderPos}%` }}
          className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.65)] pointer-events-none"
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white text-teal-800 shadow-lg border-2 border-teal-700 flex items-center justify-center">
            <MoveHorizontal className="w-4 h-4" />
          </div>
        </div>

        {/* Accessible Range Input covering the frame for mouse + touch drag */}
        <input
          type="range"
          min={5}
          max={95}
          value={sliderPos}
          onChange={(e) => setSliderPos(Number(e.target.value))}
          aria-label={isBN ? 'কাজের আগে ও পরের ছবি তুলনা স্লাইডার' : 'Before and after image comparison slider'}
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-10"
        />
      </div>

      <p className="text-[11px] text-slate-700 dark:text-slate-300 font-bangla">
        {isBN
          ? 'স্লাইডারটি ডানে-বামে টেনে কর্মীর কাজের মান ও সমাপ্তির পার্থক্য দেখুন।'
          : 'Drag the handle left or right to compare work quality before and after completion.'}
      </p>
    </div>
  );
};

export default BeforeAfterSlider;
