import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  HelpCircle,
  Search,
  Sparkles,
  Square,
} from 'lucide-react';
import { learningApi } from '../../services/api';
import type { LearningCentreOverview } from '../../types/learning';
import { Card } from '../../components/common/Card';
import { AlertBanner } from '../../components/common/AlertBanner';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

const CATEGORIES = [
  { id: '', label: 'All Topics' },
  { id: 'trimester_guides', label: 'Trimester Guides' },
  { id: 'nutrition_myths', label: 'Nutrition Facts' },
  { id: 'labour_prep', label: 'Labour Prep' },
  { id: 'postpartum_care', label: 'Postpartum Care' },
];

export const LearningCentrePage: React.FC = () => {
  const [overview, setOverview] = useState<LearningCentreOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedArticleId, setExpandedArticleId] = useState<string | null>(null);
  const [checkedPrep, setCheckedPrep] = useState<Record<number, boolean>>({});

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const data = await learningApi.getOverview({
        category: category || undefined,
        q: searchQuery.trim() || undefined,
      });
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Learning Centre.');
    } finally {
      setLoading(false);
    }
  }, [category, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const togglePrepItem = (idx: number) => {
    setCheckedPrep((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  if (loading) {
    return <LoadingSpinner label="Opening Learning Centre..." />;
  }

  if (!overview) {
    return <AlertBanner type="error" message={error || 'Learning Centre unavailable.'} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-deep-sage">
          Learning Centre
        </h1>
        <p className="text-sm text-deep-sage/75 mt-1">
          Trusted pregnancy articles, FAQs, medical glossary, and labour &amp; postpartum preparation for Week {overview.current_week}.
        </p>
      </div>

      {error && <AlertBanner type="error" message={error} />}

      {/* Search & Category Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-deep-sage/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search articles, FAQs, or medical terms..."
            className="w-full rounded-xl border border-deep-sage/15 bg-white pl-10 pr-4 py-2 text-sm text-deep-sage focus:outline-none focus:ring-2 focus:ring-deep-sage/30"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                category === c.id
                  ? 'bg-deep-sage text-white'
                  : 'bg-white text-deep-sage/80 border border-deep-sage/15 hover:bg-soft-sage/50'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Articles & FAQs */}
        <div className="lg:col-span-8 space-y-6">
          <div className="space-y-4">
            <h2 className="font-serif text-xl font-semibold text-deep-sage flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-warm-rose" />
              <span>Educational Guides ({overview.articles.length})</span>
            </h2>

            {overview.articles.length === 0 ? (
              <Card>
                <p className="text-sm text-deep-sage/70">No matching articles found.</p>
              </Card>
            ) : (
              overview.articles.map((article) => {
                const isExpanded = expandedArticleId === article.id;
                return (
                  <Card key={article.id} className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-deep-sage/60">
                          {article.category.replace('_', ' ')} • {article.read_time}
                        </span>
                        <h3 className="font-serif text-lg font-semibold text-deep-sage">
                          {article.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedArticleId(isExpanded ? null : article.id)
                        }
                        className="rounded-xl bg-soft-sage/60 px-3 py-1.5 text-xs font-medium text-deep-sage hover:bg-soft-sage"
                      >
                        {isExpanded ? 'Show Less' : 'Read Guide'}
                      </button>
                    </div>

                    <p className="text-sm text-deep-sage/85">{article.summary}</p>

                    {isExpanded && (
                      <div className="space-y-3 pt-2 border-t border-deep-sage/10">
                        <p className="text-sm text-deep-sage/90 leading-relaxed">
                          {article.body}
                        </p>
                        <div className="rounded-xl bg-warm-cream/60 p-3.5 space-y-1.5">
                          <p className="text-xs font-semibold text-deep-sage flex items-center gap-1.5">
                            <Sparkles className="h-3.5 w-3.5" />
                            Key Takeaways
                          </p>
                          <ul className="list-disc list-inside space-y-1 text-xs text-deep-sage/85">
                            {article.key_takeaways.map((t, i) => (
                              <li key={i}>{t}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>

          {/* FAQs */}
          <Card>
            <h2 className="font-serif text-lg font-semibold text-deep-sage flex items-center gap-2 mb-4">
              <HelpCircle className="h-5 w-5 text-baby-blue" />
              <span>Frequently Asked Questions</span>
            </h2>
            <div className="space-y-3">
              {overview.faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-soft-sage/25 border border-deep-sage/10 p-3.5"
                >
                  <p className="text-sm font-semibold text-deep-sage">{faq.question}</p>
                  <p className="text-sm text-deep-sage/85 mt-1 leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right: Glossary & Prep Checklist */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="bg-warm-cream/45 border-warm-rose/30">
            <h2 className="font-serif text-lg font-semibold text-deep-sage mb-3">
              Labour &amp; Postpartum Prep
            </h2>
            <div className="space-y-2.5">
              {overview.prep_checklist.map((item, idx) => {
                const done = !!checkedPrep[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => togglePrepItem(idx)}
                    className="w-full text-left flex items-start gap-2.5 rounded-xl bg-white/90 border border-deep-sage/10 p-3 hover:bg-soft-sage/25 transition"
                  >
                    {done ? (
                      <CheckSquare className="h-4 w-4 text-deep-sage shrink-0 mt-0.5" />
                    ) : (
                      <Square className="h-4 w-4 text-deep-sage/45 shrink-0 mt-0.5" />
                    )}
                    <span
                      className={`text-xs leading-relaxed ${
                        done ? 'line-through text-deep-sage/50' : 'text-deep-sage/90'
                      }`}
                    >
                      {item}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card>
            <h2 className="font-serif text-lg font-semibold text-deep-sage mb-3">
              Medical Glossary
            </h2>
            <div className="space-y-3">
              {overview.glossary.map((item) => (
                <div key={item.term} className="border-b border-deep-sage/10 pb-2.5 last:border-0 last:pb-0">
                  <p className="text-sm font-semibold text-deep-sage">{item.term}</p>
                  <p className="text-xs text-deep-sage/80 mt-0.5 leading-relaxed">
                    {item.definition}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
