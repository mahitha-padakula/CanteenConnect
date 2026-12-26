import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { supabase } from '@/src/lib/supabase';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/src/services/canteenService';
import type { AppNotification } from '@/src/types/database';
import { PageLoader } from '@/src/components/common/LoadingState';
import { EmptyState } from '@/src/components/common/EmptyState';
import { formatDateTime, getFriendlyErrorMessage } from '@/src/utils/format';

export function NotificationsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | number | 'all' | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!user?.id) return;
    try {
      setError(null);
      const data = await fetchNotifications(user.id);
      setNotifications(data);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load notifications.'));
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadNotifications();
    if (!user?.id) return;

    const channel = supabase
      .channel(`student-notifications-page-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        () => {
          void loadNotifications();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user?.id, loadNotifications]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkRead = async (id: string | number) => {
    setUpdatingId(id);
    try {
      await markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch (err) {
      showToast(
        'Could not update notification',
        getFriendlyErrorMessage(
          err,
          'Updating notifications may not be enabled in your Supabase RLS policies.'
        ),
        'error'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (!user?.id || unreadCount === 0) return;
    setUpdatingId('all');
    try {
      await markAllNotificationsRead(user.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      showToast('All caught up', 'Notifications marked as read.', 'success');
    } catch (err) {
      showToast(
        'Permission required',
        getFriendlyErrorMessage(
          err,
          'Updating notifications may not be enabled in your Supabase RLS policies.'
        ),
        'error'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <PageLoader label="Loading notifications..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#29183D] sm:text-3xl">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-[#4C3766] tabular-nums">
            {unreadCount > 0
              ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'} from the canteen.`
              : 'Real-time updates generated when your order status changes.'}
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            disabled={updatingId === 'all'}
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-2 rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-4 py-2 text-xs font-semibold text-[#43206F] transition-colors hover:bg-[#C9B7DD] disabled:opacity-60 self-start"
          >
            <CheckCheck className="h-4 w-4" />
            <span>Mark all as read</span>
          </button>
        )}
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

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="You will automatically receive alerts here when staff accept, prepare, or mark your order ready for collection."
        />
      ) : (
        <div className="divide-y divide-[#F0EAF7] rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD]">
          {notifications.map((note) => (
            <article
              key={note.id}
              className={`flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between ${
                note.is_read ? 'bg-[#C9B7DD]' : 'bg-[#E0D5EB]'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-[#29183D]">{note.title}</h2>
                  {!note.is_read && (
                    <span className="text-[11px] font-semibold text-[#6336A5]">Unread</span>
                  )}
                </div>
                <p className="mt-1 text-sm leading-relaxed text-[#4C3766]">{note.message}</p>
                <p className="mt-1.5 text-xs text-[#7B6E94]">{formatDateTime(note.created_at)}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {note.order_id && (
                  <Link
                    to={`/student/orders/${note.order_id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#6336A5] hover:text-[#43206F] whitespace-nowrap"
                  >
                    <span>View Order</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                {!note.is_read && (
                  <button
                    type="button"
                    disabled={updatingId === note.id}
                    onClick={() => handleMarkRead(note.id)}
                    className="rounded-lg border border-[#B7A0D1] bg-[#C9B7DD] px-3 py-1.5 text-xs font-semibold text-[#4C3766] hover:bg-[#C9B7DD] hover:text-[#43206F] disabled:opacity-50 whitespace-nowrap"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
