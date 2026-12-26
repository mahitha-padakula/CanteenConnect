import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  UtensilsCrossed,
  CalendarClock,
  BarChart3,
  MessageSquare,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { BrandMark } from '@/src/components/common/BrandMark';
import { useAuth } from '@/src/contexts/AuthContext';

const STAFF_NAV = [
  { to: '/staff', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/staff/orders', label: 'Orders', icon: ClipboardList },
  { to: '/staff/menu', label: 'Menu Management', icon: UtensilsCrossed },
  { to: '/staff/slots', label: 'Pickup Slots', icon: CalendarClock },
  { to: '/staff/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/staff/feedback', label: 'Feedback', icon: MessageSquare },
];

const STAFF_MOBILE_TABS = [
  { to: '/staff', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/staff/orders', label: 'Orders', icon: ClipboardList },
  { to: '/staff/menu', label: 'Menu', icon: UtensilsCrossed },
  { to: '/staff/analytics', label: 'Analytics', icon: BarChart3 },
];

export function StaffLayout({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Staff navigation">
          {STAFF_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#6336A5] text-white font-semibold shadow-sm'
                    : 'text-[#F3ECFA]/85 hover:bg-[#7548B8]/65 hover:text-white'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/15 p-4">
          <div className="mb-3 px-1">
            <p className="truncate text-sm font-semibold text-white">
              {profile?.full_name || 'Canteen Staff'}
            </p>
            <p className="truncate text-xs text-[#EBC76C] font-medium">Staff Operations</p>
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

      {/* Main Content */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-[#B7A0D1] bg-[#C9B7DD]/95 px-4 backdrop-blur sm:px-6 lg:h-16 lg:px-8">
          <div className="flex items-center gap-2.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-[#29183D] hover:bg-[#B7A0D1]/60"
              aria-label="Open staff menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BrandMark compact />
          </div>

          <div className="hidden lg:block text-sm text-[#4C3766]">
            Staff Operations Console
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-3.5 py-1.5 text-xs font-semibold text-[#43206F] transition-colors hover:bg-[#B7A0D1] lg:hidden"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Staff mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-4 border-t border-[#B7A0D1] bg-[#C9B7DD] lg:hidden"
      >
        {STAFF_MOBILE_TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#6336A5] font-semibold' : 'text-[#4C3766]'
              }`
            }
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Mobile Slide-Out Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-[#29183D]/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close staff menu"
          />
          <div className="relative flex h-full w-72 max-w-[82vw] flex-col bg-[#43206F] text-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-white/15 px-4">
              <BrandMark inverted stacked size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-[#F3ECFA] hover:bg-[#7548B8]/65"
                aria-label="Close staff navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {STAFF_NAV.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#6336A5] text-white font-semibold'
                        : 'text-[#F3ECFA]/85 hover:bg-[#7548B8]/65 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
            <div className="border-t border-white/15 p-4">
              <p className="truncate text-sm font-semibold text-white">
                {profile?.full_name || 'Canteen Staff'}
              </p>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-3 flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#F3ECFA]/90 hover:bg-[#7548B8]/65 hover:text-[#EBC76C]"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
