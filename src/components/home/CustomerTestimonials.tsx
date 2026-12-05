import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { CmsTestimonial } from '../../types';

const CustomerTestimonials: React.FC = () => {
  const { isBN } = useLanguage();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();
  const [liveTestimonials, setLiveTestimonials] = useState<CmsTestimonial[] | null>(null);

  useEffect(() => {
    fetch('/api/public/testimonials')
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.data) && data.data.length > 0) {
          setLiveTestimonials(data.data);
        }
      })
      .catch(() => {});
  }, []);

  const testimonials =
    liveTestimonials && liveTestimonials.length > 0
      ? liveTestimonials
      : settings.testimonials || [];
  if (testimonials.length === 0) return null;

  return (
    <section
      className="py-12 sm:py-14 bg-slate-50 dark:bg-gray-950 border-b border-slate-200/80 dark:border-slate-800"
      id="customer-testimonials"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-7">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white font-bangla tracking-tight">
            {isBN ? 'গ্রাহকরা যা বলছেন' : 'What Customers Are Saying'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-bangla mt-1 font-medium">
            {isBN
              ? 'কাজ করানো গ্রাহকদের বাস্তব অভিজ্ঞতা — প্রতিটি রিভিউতে ক্লিক করে সরাসরি কর্মীর প্রোফাইল দেখুন।'
              : 'Verified feedback from customers — click any card to visit the worker’s live profile.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {testimonials.map((tItem, idx) => {
            const quoteText = isBN ? (tItem.quoteBN || tItem.quote) : (tItem.quoteEN || tItem.quote);
            const customerText = isBN ? tItem.customer : (tItem.customerEN || tItem.customer);
            const categoryText = isBN ? (tItem.categoryBN || tItem.category) : (tItem.categoryEN || tItem.category);
            const artisanText = isBN ? tItem.artisan : (tItem.artisanEN || tItem.artisan);
            const starCount = Math.min(5, Math.max(1, Math.round(tItem.rating || 5)));
            const targetUrl = tItem.slug
              ? `/workers/${encodeURIComponent(tItem.slug)}`
              : `/workers?${tItem.query || ''}`;

            return (
              <div
                key={tItem.id || idx}
                className="p-5 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-amber-500" aria-label={`${starCount} stars`}>
                      {[...Array(starCount)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    {tItem.verifiedHire && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-800 dark:text-teal-400 font-bangla">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>{isBN ? 'যাচাইকৃত কাজ' : 'Verified Job'}</span>
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-900 dark:text-slate-100 font-bangla leading-relaxed font-medium">
                    {quoteText}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-1 text-xs font-bangla">
                  <div className="text-slate-700 dark:text-slate-300 font-medium">
                    — <span className="font-bold text-slate-950 dark:text-white">{customerText}</span> ·{' '}
                    {categoryText}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(targetUrl)}
                    className="text-teal-800 dark:text-teal-400 font-bold hover:underline cursor-pointer text-left"
                  >
                    {isBN ? 'কর্মী:' : 'Worker:'} {artisanText} →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CustomerTestimonials;
