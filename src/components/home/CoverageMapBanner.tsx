import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight, TrendingUp } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';

interface CoverageMapBannerProps {
  onOpenMap: () => void;
}

const CoverageMapBanner: React.FC<CoverageMapBannerProps> = ({ onOpenMap }) => {
  const { isBN } = useLanguage();
  const { settings, categoryCounts } = useSiteSettings();

  const popularAreas = (settings.popularAreas || [])
    .filter((a) => a.featured !== false)
    .slice(0, 8);

  // Compute top high-demand worker categories sorted by live profile/demand counts
  const highDemandCategories = (settings.dynamicCategories || [])
    .map((cat) => ({
      ...cat,
      count: typeof categoryCounts[cat.key] === 'number' ? categoryCounts[cat.key] : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return (
    <section
      className="py-10 bg-white dark:bg-gray-905 border-b border-slate-200/80 dark:border-slate-800"
      id="coverage-map-banner"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-6 sm:p-8 rounded-2xl bg-slate-900 dark:bg-gray-850 text-white border border-slate-800 space-y-5">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-teal-600/20 border border-teal-500/30 text-teal-400 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg sm:text-2xl font-bold font-bangla tracking-tight">
                  {isBN
                    ? 'কুষ্টিয়া জেলাসহ বাংলাদেশের ৬৪টি জেলায় আমাদের দক্ষ কর্মী ও ঠিকাদারি টিম সক্রিয়।'
                    : 'Verified workers & contracting teams active across Kushtia and all 64 districts of Bangladesh.'}
                </h2>
                <p className="text-xs text-slate-300 font-bangla mt-1">
                  {isBN
                    ? 'জনপ্রিয় এলাকাসমূহ ও সর্বাধিক চাহিদাসম্পন্ন কর্মী ক্যাটাগরি নিচে নির্বাচন করুন:'
                    : 'Select a popular service area or high-demand worker trade below:'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenMap}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla"
            >
              <span>{isBN ? 'মানচিত্রে ৬৪ জেলা দেখুন' : 'Explore 64 Districts'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Popular Areas + High Demand Categories */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-800">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-teal-300 font-bangla">
                <MapPin className="w-3.5 h-3.5" />
                {isBN ? 'জনপ্রিয় এলাকাসমূহ (সরাসরি খুঁজুন)' : 'Popular Service Areas'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {popularAreas.map((area) => {
                  const q = area.query || area.thana || area.district || area.nameEN;
                  return (
                    <Link
                      key={area.id || area.nameEN}
                      to={`/workers?search=${encodeURIComponent(q)}`}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-teal-700 border border-slate-700 text-[11px] font-semibold text-slate-200 transition-colors font-bangla"
                    >
                      {isBN ? area.nameBN : area.nameEN}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300 font-bangla">
                <TrendingUp className="w-3.5 h-3.5" />
                {isBN ? 'যে ক্যাটাগরিতে কর্মী চাহিদা বেশি' : 'Most In-Demand Worker Categories'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {highDemandCategories.map((cat) => (
                  <Link
                    key={cat.key}
                    to={`/workers?category=${encodeURIComponent(cat.key)}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-[11px] font-semibold text-amber-200 transition-colors font-bangla"
                  >
                    <span>{isBN ? cat.labelBN : cat.labelEN}</span>
                    {cat.count > 0 && (
                      <span className="text-[10px] font-bold text-amber-300 tabular-nums">
                        ({isBN ? cat.count.toLocaleString('bn-BD') : cat.count})
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CoverageMapBanner;
