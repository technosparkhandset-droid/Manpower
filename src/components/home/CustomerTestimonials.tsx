import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Star } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';

const CustomerTestimonials: React.FC = () => {
  const { isBN } = useLanguage();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();

  const testimonials = settings.testimonials || [];
  if (testimonials.length === 0) return null;

  return (
    <section
      className="py-12 sm:py-16 bg-slate-50 dark:bg-gray-950 border-b border-slate-200/80 dark:border-slate-800"
      id="customer-testimonials"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white font-bangla tracking-tight">
            {isBN ? 'গ্রাহকরা যা বলছেন' : 'What Customers Are Saying'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-bangla mt-1">
            {isBN
              ? 'কাজ করানো গ্রাহকদের বাস্তব অভিজ্ঞতা ও মতামত।'
              : 'Verified feedback from customers across Bangladesh.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {testimonials.map((t, idx) => (
            <div
              key={t.id || idx}
              className="p-5 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-0.5 text-amber-500" aria-label="5 stars">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-slate-800 dark:text-slate-200 font-bangla leading-relaxed">
                  {t.quote}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs font-bangla">
                <div className="text-slate-600 dark:text-slate-400">
                  — <span className="font-semibold text-slate-900 dark:text-white">{t.customer}</span> ·{' '}
                  {t.category}
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/workers?${t.query || ''}`)}
                  className="text-teal-700 dark:text-teal-400 font-semibold hover:underline cursor-pointer"
                >
                  {isBN ? 'কর্মী:' : 'Worker:'} {t.artisan} →
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CustomerTestimonials;
