import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ClipboardList,
  Bell,
  MessageSquare,
  User,
  LogOut,
  ShoppingBag,
  Menu,
  X,
} from 'lucide-react';
import { BrandMark } from '@/src/components/common/BrandMark';
import { CartDrawer } from '@/src/components/student/CartDrawer';
import { useAuth } from '@/src/contexts/AuthContext';
import { useCart } from '@/src/contexts/CartContext';
import { useToast } from '@/src/contexts/ToastContext';
import { supabase } from '@/src/lib/supabase';
import { fetchNotifications } from '@/src/services/canteenService';

const NAV_ITEMS = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/menu', label: 'Menu', icon: UtensilsCrossed },
  { to: '/student/orders', label: 'My Orders', icon: ClipboardList },
  { to: '/student/notifications', label: 'Notifications', icon: Bell },
  { to: '/student/feedback', label: 'Feedback', icon: MessageSquare },
  { to: '/student/profile', label: 'Profile', icon: User },
];

const MOBILE_TABS = [
  { to: '/student', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/student/menu', label: 'Menu', icon: UtensilsCrossed },
  { to: '/student/orders', label: 'Orders', icon: ClipboardList },
  { to: '/student/notifications', label: 'Alerts', icon: Bell },
];

export function StudentLayout({ children }: { children: ReactNode }) {
  const { user, profile, signOut } = useAuth();
  const { totalItems, openDrawer } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;

    const loadUnread = async () => {
      try {
        const list = await fetchNotifications(user.id);
        if (active) {
          setUnreadCount(list.filter((n) => !n.is_read).length);
        }
      } catch {
        // Silently skip badge update if notifications query fails; notifications page shows error explicitly
      }
    };

    void loadUnread();

    const channel = supabase
      .channel(`student-notifications-badge-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          void loadUnread();
          if (payload.eventType === 'INSERT') {
            const row = payload.new as { title?: string; message?: string };
            if (row?.title) {
              showToast(row.title, row.message, 'info');
            }
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [user?.id, showToast]);

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#E0D5EB] text-[#29183D] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:bg-[#43206F] lg:text-white">
        <div className="flex h-[72px] items-center border-b border-white/15 px-5">
          <BrandMark inverted stacked size="md" />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Student navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#6336A5] text-white font-semibold shadow-sm'
                    : 'text-[#F3ECFA]/85 hover:bg-[#7548B8]/65 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{label}</span>
              </span>
              {to === '/student/notifications' && unreadCount > 0 && (
                <span className="font-mono text-xs font-bold text-[#EBC76C] tabular-nums">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/15 p-4">
          <div className="mb-3 px-1">
            <p className="truncate text-sm font-semibold text-white">
              {profile?.full_name || 'Student'}
            </p>
            <p className="truncate text-xs text-[#F3ECFA]/75">
              {profile?.student_id ? `${profile.student_id} · Student` : 'Student'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#F3ECFA]/85 transition-colors hover:bg-[#7548B8]/65 hover:text-[#EBC76C]"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        {/* Top Bar (Compact on mobile to stay well within 15% sticky height cap) */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-[#B7A0D1] bg-[#C9B7DD]/95 px-4 backdrop-blur sm:px-6 lg:h-16 lg:px-8">
          <div className="flex items-center gap-2.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-[#29183D] hover:bg-[#B7A0D1]/60"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BrandMark compact />
          </div>

          <div className="hidden lg:block text-sm text-[#4C3766]">
            Student Portal
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={openDrawer}
              className="inline-flex items-center gap-2 rounded-xl bg-[#6336A5] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#7548B8]/65 whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Cart</span>
              {totalItems > 0 && (
                <span className="font-mono text-xs font-bold tabular-nums">({totalItems})</span>
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-4 border-t border-[#B7A0D1] bg-[#C9B7DD] lg:hidden"
      >
        {MOBILE_TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#6336A5] font-semibold' : 'text-[#4C3766]'
              }`
            }
          >
            <span className="relative">
              <Icon className="h-5 w-5" />
              {to === '/student/notifications' && unreadCount > 0 && (
                <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#6336A5] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </span>
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Mobile Slide-Out Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-[#29183D]/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          />
          <div className="relative flex h-full w-72 max-w-[82vw] flex-col bg-[#43206F] text-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-white/15 px-4">
              <BrandMark inverted stacked size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-[#F3ECFA] hover:bg-[#7548B8]/65"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#6336A5] text-white font-semibold'
                        : 'text-[#F3ECFA]/85 hover:bg-[#7548B8]/65 hover:text-white'
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4.5 w-4.5 shrink-0" />
                    <span>{label}</span>
                  </span>
                  {to === '/student/notifications' && unreadCount > 0 && (
                    <span className="font-mono text-xs font-bold text-[#EBC76C] tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
            <div className="border-t border-white/15 p-4">
              <p className="truncate text-sm font-semibold text-white">
                {profile?.full_name || 'Student'}
              </p>
              <p className="mb-3 truncate text-xs text-[#F3ECFA]/75">
                {profile?.student_id || 'Student Account'}
              </p>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#F3ECFA]/90 hover:bg-[#7548B8]/65 hover:text-[#EBC76C]"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <CartDrawer />
    </div>
  );
}
