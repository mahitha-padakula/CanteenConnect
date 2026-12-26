import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquare, Star, AlertCircle } from 'lucide-react';
import { fetchAllFeedback } from '@/src/services/canteenService';
import type { Feedback, FeedbackCategory } from '@/src/types/database';
import { PageLoader } from '@/src/components/common/LoadingState';
import { EmptyState } from '@/src/components/common/EmptyState';
import {
  FEEDBACK_CATEGORY_LABELS,
  formatDateTime,
  formatToken,
  getFriendlyErrorMessage,
} from '@/src/utils/format';

type CatFilter = 'all' | FeedbackCategory;

const FILTER_TABS: { value: CatFilter; label: string }[] = [
  { value: 'all', label: 'All Feedback' },
  { value: 'taste', label: 'Food Taste' },
  { value: 'cleanliness', label: 'Cleanliness' },
  { value: 'packaging', label: 'Packaging' },
  { value: 'general', label: 'General' },
];

export function StaffFeedbackPage() {
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<CatFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFeedback = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchAllFeedback();
      setFeedback(data);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load student feedback.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeedback();
  }, [loadFeedback]);

  const filtered = useMemo(() => {
    if (categoryFilter === 'all') return feedback;
    return feedback.filter((entry) => entry.category === categoryFilter);
  }, [feedback, categoryFilter]);

  const avgRating = useMemo(() => {
    if (filtered.length === 0) return null;
    const sum = filtered.reduce((acc, item) => acc + Number(item.rating), 0);
    return (sum / filtered.length).toFixed(1);
  }, [filtered]);

  if (loading) return <PageLoader label="Loading student feedback..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#29183D] sm:text-3xl">
            Student Feedback
          </h1>
          <p className="mt-1 text-sm text-[#4C3766]">
            Review ratings and suggestions submitted across taste, hygiene, and packaging.
          </p>
        </div>

        {avgRating !== null && (
          <div className="flex items-center gap-2 rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-4 py-2 text-sm self-start">
            <Star className="h-4 w-4 fill-[#D97706] text-[#D97706]" />
            <span className="font-mono font-bold text-[#29183D] tabular-nums">{avgRating}</span>
            <span className="text-xs text-[#4C3766] tabular-nums">
              avg across {filtered.length} review{filtered.length === 1 ? '' : 's'}
            </span>
          </div>
        )}
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setCategoryFilter(tab.value)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              categoryFilter === tab.value
                ? 'bg-[#6336A5] text-white'
                : 'border border-[#B7A0D1] bg-[#C9B7DD] text-[#4C3766] hover:border-[#6336A5]/40'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
          <span>{error}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No feedback submissions yet"
          description="Student ratings and suggestions for this category will appear here once submitted."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((entry) => (
            <article
              key={entry.id}
              className="flex flex-col rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#6336A5]">
                    {FEEDBACK_CATEGORY_LABELS[entry.category] ?? entry.category}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#29183D]">
                    {entry.profiles?.full_name || 'Student'}
                    {entry.profiles?.student_id && (
                      <span className="ml-1.5 font-mono text-xs font-normal text-[#7B6E94]">
                        {entry.profiles.student_id}
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-0.5 shrink-0" aria-label={`${entry.rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-4 w-4 ${
                        star <= entry.rating ? 'fill-[#D97706] text-[#D97706]' : 'text-[#E8E1F2]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <p className="mt-3 flex-1 text-sm leading-relaxed text-[#4C3766]">
                {entry.message || 'No written comment provided.'}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EAF7] pt-3 text-xs text-[#7B6E94]">
                <span>{formatDateTime(entry.created_at)}</span>
                {entry.orders && (
                  <span className="font-mono font-medium text-[#43206F] tabular-nums">
                    Order Token {formatToken(entry.orders.token_number)}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
