import { useEffect, useState, type FormEvent } from 'react';
import { Star, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { fetchStudentOrders, submitFeedback } from '@/src/services/canteenService';
import type { FeedbackCategory, Order } from '@/src/types/database';
import { FEEDBACK_CATEGORIES, formatDate, formatToken, getFriendlyErrorMessage } from '@/src/utils/format';

export function FeedbackPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [category, setCategory] = useState<FeedbackCategory>('taste');
  const [rating, setRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [message, setMessage] = useState('');
  const [orderId, setOrderId] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    fetchStudentOrders(user.id)
      .then((list) => setOrders(list))
      .catch(() => {
        // Optional order selector gracefully falls back to empty list
      });
  }, [user?.id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user?.id || submitting) return;
    setError(null);
    setSubmitted(false);

    if (rating < 1 || rating > 5) {
      setError('Please select a rating between 1 and 5 stars.');
      return;
    }

    setSubmitting(true);
    try {
      await submitFeedback({
        student_id: user.id,
        category,
        rating,
        message: message.trim() || null,
        order_id: orderId || null,
      });
      setSubmitted(true);
      setMessage('');
      setOrderId('');
      setRating(5);
      showToast('Thank you for your feedback', 'Your review has been shared with canteen staff.', 'success');
    } catch (err) {
      const msg = getFriendlyErrorMessage(err, 'Unable to submit feedback.');
      setError(msg);
      showToast('Submission failed', msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const activeRating = hoveredRating || rating;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#29183D] sm:text-3xl">
          Share Feedback
        </h1>
        <p className="mt-1 text-sm text-[#4C3766]">
          Help canteen staff improve food quality, hygiene, packaging, and pickup speed.
        </p>
      </div>

      {submitted && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm text-[#166534]"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
          <div>
            <p className="font-semibold">Feedback submitted</p>
            <p className="mt-0.5 text-xs">
              Thank you for helping improve Smart Campus Canteen. Staff can now review your input.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-6"
      >
        <div>
          <span className="mb-2.5 block text-sm font-semibold text-[#29183D]">Category</span>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {FEEDBACK_CATEGORIES.map((opt) => {
              const selected = category === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setCategory(opt.value)}
                  className={`rounded-xl border p-3.5 text-left transition-all ${
                    selected
                      ? 'border-[#6336A5] bg-[#C9B7DD]/60 ring-1 ring-[#6336A5]'
                      : 'border-[#B7A0D1] bg-[#C9B7DD] hover:border-[#6336A5]/40'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#29183D]">{opt.label}</p>
                  <p className="mt-0.5 text-xs text-[#4C3766]">{opt.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="mb-2 block text-sm font-semibold text-[#29183D]">Rating</span>
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Rating out of 5">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={rating === value}
                aria-label={`${value} star${value === 1 ? '' : 's'}`}
                onMouseEnter={() => setHoveredRating(value)}
                onMouseLeave={() => setHoveredRating(0)}
                onClick={() => setRating(value)}
                className="rounded-lg p-1.5 transition-transform hover:scale-110"
              >
                <Star
                  className={`h-7 w-7 ${
                    value <= activeRating
                      ? 'fill-[#D97706] text-[#D97706]'
                      : 'text-[#D8CEEB]'
                  }`}
                />
              </button>
            ))}
            <span className="ml-2 font-mono text-sm font-semibold text-[#4C3766] tabular-nums">
              {rating} / 5
            </span>
          </div>
        </div>

        <div>
          <label htmlFor="feedback-order" className="mb-1.5 block text-sm font-semibold text-[#29183D]">
            Related order <span className="font-normal text-[#7B6E94]">(optional)</span>
          </label>
          <select
            id="feedback-order"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            className="w-full rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-4 py-2.5 text-sm text-[#29183D] focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
          >
            <option value="">Not linked to a specific order</option>
            {orders.map((ord) => (
              <option key={ord.id} value={ord.id}>
                Token {formatToken(ord.token_number)} · {formatDate(ord.order_date)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="feedback-message" className="mb-1.5 block text-sm font-semibold text-[#29183D]">
            Message <span className="font-normal text-[#7B6E94]">(optional)</span>
          </label>
          <textarea
            id="feedback-message"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share details about what went well or what we can improve..."
            className="w-full rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] p-3.5 text-sm text-[#29183D] placeholder:text-[#9689AD] focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#6336A5] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#43206F] disabled:opacity-60 sm:w-auto"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Submitting...</span>
            </>
          ) : (
            <span>Submit Feedback</span>
          )}
        </button>
      </form>
    </div>
  );
}
