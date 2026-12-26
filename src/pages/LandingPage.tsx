import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  CalendarClock,
  Check,
  Clock,
  HelpCircle,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  ShoppingCart,
  Smile,
  Ticket,
  Timer,
  User,
  Users,
  UtensilsCrossed,
  X,
  Zap,
} from 'lucide-react';
import { BrandMark, ORIGINAL_LOGO_SRC } from '@/src/components/common/BrandMark';
import { FoodImage } from '@/src/components/common/FoodImage';
import { useAuth } from '@/src/contexts/AuthContext';
import { fetchMenuItems } from '@/src/services/canteenService';
import type { MenuItem } from '@/src/types/database';
import { CATEGORY_LABELS, formatCurrency } from '@/src/utils/format';

const CAMPUS_HERO_SRC = '/assets/aistudio/campus_c387b172.jpg';

const NAV_LINKS = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'menu', label: 'Menu', href: '#menu' },
  { id: 'about', label: 'About', href: '#about' },
  { id: 'features', label: 'Features', href: '#features' },
  { id: 'contact', label: 'Contact', href: '#contact' },
] as const;

const HERO_HIGHLIGHTS = [
  { icon: Zap, label: 'Fast Ordering' },
  { icon: ShieldCheck, label: 'Secure & Reliable' },
  { icon: BarChart3, label: 'Live Updates' },
  { icon: Smile, label: 'A Better Campus Experience' },
] as const;

const PROBLEMS = [
  {
    icon: Clock,
    title: 'Long peak-hour queues',
    description:
      'Busy class breaks create crowded lines at the counter, leaving less time to enjoy meals.',
  },
  {
    icon: AlertTriangle,
    title: 'Popular items running out',
    description:
      'High-demand dishes can sell out quickly after students have already waited in line.',
  },
  {
    icon: HelpCircle,
    title: 'Uncertain availability',
    description:
      'Without a live digital menu, it is hard to know what is currently in stock before walking over.',
  },
  {
    icon: Users,
    title: 'Waiting twice at the counter',
    description:
      'Manual ordering requires waiting once to place an order and again to collect your food.',
  },
] as const;

const SOLUTIONS = [
  'View the available food menu and live prices',
  'Order food digitally from anywhere on campus',
  'Choose immediate ordering or advance pre-ordering',
  'Receive automatic digital tokens for each order',
  'Track preparation and pickup status in real time',
  'Collect prepared orders with organized pickup slots',
] as const;

const FEATURES = [
  {
    number: '01',
    icon: UtensilsCrossed,
    title: 'Digital Food Menu',
    description: 'Browse food items, real images, prices, and current availability.',
  },
  {
    number: '02',
    icon: ShoppingCart,
    title: 'Smart Ordering',
    description: 'Add meals to your cart, manage quantities, and place orders online.',
  },
  {
    number: '03',
    icon: CalendarClock,
    title: 'Advance Pre-ordering',
    description: 'Plan your food pickup ahead of time around classes and breaks.',
  },
  {
    number: '04',
    icon: Ticket,
    title: 'Digital Tokens',
    description: 'Receive a unique token for clear order identification at pickup.',
  },
  {
    number: '05',
    icon: Timer,
    title: 'Live Order Tracking',
    description: 'Follow your order from placement through preparation and readiness.',
  },
  {
    number: '06',
    icon: Clock,
    title: 'Pickup Management',
    description: 'Select organized pickup slots to reduce counter crowding.',
  },
  {
    number: '07',
    icon: LayoutDashboard,
    title: 'Staff Dashboard',
    description: 'Manage menu items, stock quantities, and incoming orders centrally.',
  },
  {
    number: '08',
    icon: Bell,
    title: 'Notifications',
    description: 'Get timely order updates whenever your meal status changes.',
  },
] as const;

const STEPS = [
  { step: '01', title: 'Login', description: 'Sign in with your student account.' },
  { step: '02', title: 'Browse', description: 'Explore the live menu and availability.' },
  { step: '03', title: 'Order', description: 'Add food to your cart and confirm.' },
  { step: '04', title: 'Collect', description: 'Track your token and pick up when ready.' },
] as const;

const STUDENT_BENEFITS = [
  'Reduced time spent in physical ordering queues.',
  'Better visibility of current food availability.',
  'Convenient digital ordering and pre-ordering.',
  'Easier token-based order tracking.',
] as const;

const STAFF_BENEFITS = [
  'Centralized order management dashboard.',
  'Easier menu, image, and stock updates.',
  'Clearer visibility of incoming orders.',
  'More organized food collection at pickup.',
] as const;

export function LandingPage() {
  const { user, profile, loading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<string>('home');

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);

  const isSignedIn = !loading && Boolean(user && profile);
  const dashboardPath = profile?.role === 'staff' ? '/staff' : '/student';
  const authActionPath = isSignedIn ? dashboardPath : '/login';
  const authActionLabel = isSignedIn ? 'Dashboard' : 'Login';
  const orderTargetPath = isSignedIn
    ? profile?.role === 'staff'
      ? '/staff'
      : '/student/menu'
    : '/login';

  useEffect(() => {
    let active = true;

    const loadPreviewMenu = async () => {
      try {
        setMenuLoading(true);
        setMenuError(null);
        const items = await fetchMenuItems();
        if (active) {
          setMenuItems(items.filter((item) => item.is_enabled));
        }
      } catch {
        if (active) {
          setMenuError('Sign in to view the live canteen menu and current stock.');
        }
      } finally {
        if (active) setMenuLoading(false);
      }
    };

    void loadPreviewMenu();
    return () => {
      active = false;
    };
  }, []);

  const scrollToSection = (id: string) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div id="home" className="min-h-screen bg-[#FFFFFF] text-[#1F1635]">
      {/* Dark Royal Purple Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#DDAA38]/25 bg-[#2E1065]/98 shadow-[0_6px_24px_-12px_rgba(31,22,53,0.55)] backdrop-blur-sm">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          {/* Left: Original Logo + Project Name */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('home');
            }}
            aria-label="Smart Campus Canteen home"
            className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DDAA38]"
          >
            <BrandMark inverted stacked size="md" />
          </a>

          {/* Center: Navigation Links */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-2 md:flex lg:gap-4">
            {NAV_LINKS.map((link) => {
              const isActive = activeNav === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(link.id);
                  }}
                  className={`whitespace-nowrap shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DDAA38] ${
                    isActive
                      ? 'bg-[#6D28D9] text-white shadow-sm'
                      : 'text-white/90 hover:bg-[#4C1D95] hover:text-[#F6D77A]'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Right: Gold Login Button + Mobile Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={authActionPath}
              className="hidden items-center justify-center gap-2 rounded-full bg-[#DDAA38] px-5 py-2.5 text-sm font-bold text-[#1F1635] shadow-sm transition-colors duration-150 hover:bg-[#F6D77A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F6D77A] whitespace-nowrap shrink-0 md:inline-flex"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              <span>{authActionLabel}</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-landing-nav"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DDAA38]/40 bg-[#4C1D95]/60 text-white transition-colors hover:bg-[#6D28D9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DDAA38] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-landing-nav"
            aria-label="Mobile navigation"
            className="border-t border-[#DDAA38]/20 bg-[#2E1065] px-4 pb-5 pt-3 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const isActive = activeNav === link.id;
                return (
                  <a
                    key={link.id}
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection(link.id);
                    }}
                    className={`flex min-h-[44px] items-center rounded-xl px-4 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#6D28D9] text-white'
                        : 'text-white/90 hover:bg-[#4C1D95] hover:text-[#F6D77A]'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
              <Link
                to={authActionPath}
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#DDAA38] px-5 py-2.5 text-sm font-bold text-[#1F1635] transition-colors hover:bg-[#F6D77A]"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                <span>{authActionLabel}</span>
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* Hero Section with RGUKT RK Valley Campus Photograph & Original Emblem */}
        <section className="relative overflow-hidden bg-[#2E1065]">
          {/* Campus Photo Background */}
          <img
            src={CAMPUS_HERO_SRC}
            alt="RGUKT RK Valley campus building and greenery"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          {/* Directional Royal Purple Overlay so text is legible while campus remains visible */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(100deg, rgba(46,16,101,0.94) 0%, rgba(76,29,149,0.82) 38%, rgba(76,29,149,0.42) 68%, rgba(46,16,101,0.52) 100%)',
            }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#2E1065]/85 to-transparent"
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-14 sm:px-6 sm:pb-12 sm:pt-20 lg:px-8 lg:pb-14 lg:pt-24">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left Hero Copy */}
              <div className="lg:col-span-7">
                <h1 className="font-[var(--font-display)] text-[clamp(2.5rem,5.2vw,4.35rem)] font-extrabold leading-[1.06] tracking-tight text-white">
                  Smart Campus
                  <span className="block text-[#DDAA38]">Canteen</span>
                </h1>

                <div className="mt-4 inline-block">
                  <p className="font-[var(--font-display)] text-lg font-bold italic tracking-tight text-white sm:text-2xl">
                    Smart Ordering. Better Campus Dining.
                  </p>
                  <div className="mt-2 h-1 w-full rounded-full bg-gradient-to-r from-[#DDAA38] via-[#F6D77A] to-[#DDAA38]/20" />
                </div>

                <p className="mt-6 max-w-lg text-base leading-relaxed text-[#F3E8FF] sm:text-lg">
                  Order your favourite food, check live menu availability, and get real-time order
                  updates &mdash; all in one place!
                </p>

                <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
                  <Link
                    to={orderTargetPath}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full bg-[#DDAA38] px-7 py-3 text-sm font-bold text-[#1F1635] shadow-[0_10px_28px_-10px_rgba(221,170,56,0.75)] transition-colors duration-150 hover:bg-[#F6D77A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F6D77A] whitespace-nowrap shrink-0 sm:text-base"
                  >
                    <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                    <span>Order Now</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>

                  <a
                    href="#menu"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection('menu');
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-full border-2 border-white/80 bg-[#2E1065]/40 px-7 py-3 text-sm font-semibold text-white backdrop-blur-[2px] transition-colors duration-150 hover:border-[#F6D77A] hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0 sm:text-base"
                  >
                    Explore Menu
                  </a>
                </div>
              </div>

              {/* Right: Original Unmodified Smart Campus Canteen Emblem */}
              <div className="flex justify-center lg:col-span-5 lg:justify-start">
                <div className="rounded-[2.25rem] bg-black p-1 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.65),0_0_48px_-12px_rgba(221,170,56,0.45)]">
                  <img
                    src={ORIGINAL_LOGO_SRC}
                    alt="Smart Campus Canteen original gold and black logo"
                    className="h-52 w-52 rounded-[2rem] object-contain sm:h-64 sm:w-64 lg:h-72 lg:w-72"
                  />
                </div>
              </div>
            </div>

            {/* Benefits Strip (White rounded card bar matching reference) */}
            <div className="mt-12 rounded-2xl border border-[#E8E1F2] bg-white px-4 py-4 shadow-[0_18px_45px_-20px_rgba(31,22,53,0.4)] sm:px-6 lg:mt-16">
              <div className="grid grid-cols-1 divide-y divide-[#E8E1F2] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x lg:divide-[#E8E1F2]">
                {HERO_HIGHLIGHTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="flex items-center justify-center gap-3 px-4 py-3 text-center sm:justify-start lg:justify-center lg:py-2"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3E8FF] text-[#4C1D95]">
                        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>
                      <span className="font-[var(--font-display)] text-sm font-bold text-[#1F1635] sm:text-[15px]">
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Live Menu Preview Section */}
        <section
          id="menu"
          className="scroll-mt-20 border-b border-[#E8E1F2] bg-[#FAF8FD] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#6D28D9]">Today&rsquo;s Menu</p>
                <h2 className="mt-1 font-[var(--font-display)] text-3xl font-bold tracking-tight text-[#1F1635] sm:text-4xl">
                  Fresh from the Campus Kitchen
                </h2>
              </div>
              <Link
                to={orderTargetPath}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6D28D9] transition-colors hover:text-[#4C1D95] whitespace-nowrap shrink-0"
              >
                <span>{isSignedIn ? 'Open full menu' : 'Sign in to order'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {menuLoading ? (
              <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="h-72 animate-pulse rounded-2xl border border-[#E8E1F2] bg-white"
                  />
                ))}
              </div>
            ) : menuError ? (
              <div className="mt-8 rounded-2xl border border-[#E8E1F2] bg-white p-8 text-center">
                <p className="text-sm font-medium text-[#5B4E73]">{menuError}</p>
                <Link
                  to="/login"
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#6D28D9] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4C1D95]"
                >
                  <span>Login to View Menu</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : menuItems.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-[#E8E1F2] bg-white p-8 text-center">
                <p className="text-base font-semibold text-[#1F1635]">
                  Menu items will appear here as soon as canteen staff publishes them.
                </p>
                <p className="mt-1.5 text-sm text-[#5B4E73]">
                  Sign in with your student or staff account to check live updates.
                </p>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {menuItems.slice(0, 8).map((item) => {
                  const inStock = item.is_available && item.stock_quantity > 0;
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-[#E8E1F2] bg-white shadow-sm transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3E8FF]">
                        <FoodImage
                          key={`${item.id}-${item.image_url ?? 'placeholder'}`}
                          src={item.image_url}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-[var(--font-display)] text-base font-bold text-[#1F1635]">
                            {item.name}
                          </h3>
                          <span className="font-[var(--font-mono)] text-sm font-bold tabular-nums text-[#4C1D95] shrink-0">
                            {formatCurrency(item.price)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#5B4E73]">
                          {CATEGORY_LABELS[item.category]} &middot;{' '}
                          <span
                            className={
                              inStock
                                ? 'font-semibold text-[#6D28D9]'
                                : 'font-semibold text-[#4C1D95]/60'
                            }
                          >
                            {inStock ? 'Available' : 'Currently Unavailable'}
                          </span>
                        </p>
                        {item.description && (
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#5B4E73]">
                            {item.description}
                          </p>
                        )}
                        <div className="mt-auto pt-4">
                          <Link
                            to={orderTargetPath}
                            className={`inline-flex w-full items-center justify-center rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                              inStock
                                ? 'bg-[#6D28D9] text-white hover:bg-[#4C1D95]'
                                : 'bg-[#F3E8FF] text-[#4C1D95] hover:bg-[#E8E1F2]'
                            }`}
                          >
                            {inStock ? 'Order via Portal' : 'View Details'}
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* About Section (Problem + Solution) */}
        <section
          id="about"
          className="scroll-mt-20 border-b border-[#E8E1F2] bg-[#F3E8FF]/65 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-6">
                <p className="text-sm font-semibold text-[#6D28D9]">About the Platform</p>
                <h2 className="mt-2 font-[var(--font-display)] text-3xl font-bold tracking-tight text-[#1F1635] sm:text-4xl">
                  The Problem We Want to Solve
                </h2>
                <p className="mt-3 max-w-xl text-base leading-relaxed text-[#5B4E73]">
                  Everyday campus break times bring predictable bottlenecks that slow down both
                  students and canteen staff.
                </p>

                <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {PROBLEMS.map((problem) => {
                    const Icon = problem.icon;
                    return (
                      <article
                        key={problem.title}
                        className="rounded-2xl border border-[#E8E1F2] bg-white p-5"
                      >
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3E8FF] text-[#4C1D95]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <h3 className="mt-4 font-[var(--font-display)] text-base font-bold text-[#1F1635]">
                          {problem.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#5B4E73]">
                          {problem.description}
                        </p>
                      </article>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-3xl border border-[#E8E1F2] bg-white p-7 shadow-[0_14px_40px_-24px_rgba(76,29,149,0.25)] sm:p-9">
                  <div className="flex items-center gap-3">
                    <img
                      src={ORIGINAL_LOGO_SRC}
                      alt="Smart Campus Canteen logo"
                      className="h-12 w-12 rounded-xl bg-black object-contain shrink-0"
                    />
                    <div>
                      <p className="text-xs font-semibold text-[#6D28D9]">Our Solution</p>
                      <h3 className="font-[var(--font-display)] text-xl font-bold text-[#1F1635]">
                        Smart Campus Canteen
                      </h3>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#5B4E73] sm:text-base">
                    A single digital platform built for RGUKT RK Valley that connects students and
                    canteen staff for smoother ordering, preparation, and token-based pickup.
                  </p>
                  <ul className="mt-6 divide-y divide-[#E8E1F2] border-t border-[#E8E1F2]">
                    {SOLUTIONS.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-3 py-3 text-sm font-medium text-[#1F1635]"
                      >
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F3E8FF] text-[#6D28D9]"
                          aria-hidden="true"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section
          id="features"
          className="scroll-mt-20 border-b border-[#E8E1F2] bg-white py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#6D28D9]">Platform Capabilities</p>
              <h2 className="mt-2 font-[var(--font-display)] text-3xl font-bold tracking-tight text-[#1F1635] sm:text-4xl">
                Features That Make Canteen Ordering Easier
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.number}
                    className="flex flex-col rounded-2xl border border-[#E8E1F2] bg-[#FAF8FD] p-6 transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#DDAA38]"
                  >
                    <div className="flex items-start justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#4C1D95] text-[#F6D77A]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-[var(--font-mono)] text-xs font-semibold tabular-nums text-[#6D28D9]">
                        {feature.number}
                      </span>
                    </div>
                    <h3 className="mt-5 font-[var(--font-display)] text-lg font-bold text-[#1F1635]">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5B4E73]">
                      {feature.description}
                    </p>
                  </article>
                );
              })}
            </div>

            {/* 4-Step Flow */}
            <div className="mt-16 rounded-3xl border border-[#E8E1F2] bg-[#F3E8FF]/60 p-7 sm:p-10">
              <h3 className="font-[var(--font-display)] text-2xl font-bold text-[#1F1635]">
                How It Works
              </h3>
              <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
                {STEPS.map((item) => (
                  <div key={item.step} className="border-t-2 border-[#DDAA38] pt-4">
                    <span className="font-[var(--font-mono)] text-sm font-bold tabular-nums text-[#4C1D95]">
                      {item.step}
                    </span>
                    <h4 className="mt-2 font-[var(--font-display)] text-lg font-bold text-[#1F1635]">
                      {item.title}
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#5B4E73]">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Expected Benefits */}
            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
              <article className="rounded-2xl border border-[#E8E1F2] bg-white p-7">
                <h3 className="font-[var(--font-display)] text-xl font-bold text-[#1F1635]">
                  Expected Benefits for Students
                </h3>
                <ul className="mt-5 space-y-3">
                  {STUDENT_BENEFITS.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-3 text-sm text-[#1F1635]">
                      <span
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F3E8FF] text-[#6D28D9]"
                        aria-hidden="true"
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                      </span>
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="rounded-2xl border border-[#E8E1F2] bg-[#F3E8FF]/55 p-7">
                <h3 className="font-[var(--font-display)] text-xl font-bold text-[#1F1635]">
                  Expected Benefits for Canteen Staff
                </h3>
                <ul className="mt-5 space-y-3">
                  {STAFF_BENEFITS.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-3 text-sm text-[#1F1635]">
                      <span
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#4C1D95] text-[#F6D77A]"
                        aria-hidden="true"
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                      </span>
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="bg-gradient-to-r from-[#2E1065] via-[#4C1D95] to-[#2E1065] py-16 text-white sm:py-20">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready for a Smarter <span className="text-[#DDAA38]">Canteen</span> Experience?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#F3E8FF]">
              Experience a more convenient and organized way to order your campus food.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/login"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#DDAA38] px-8 py-3 text-sm font-bold text-[#1F1635] shadow-md transition-colors hover:bg-[#F6D77A] whitespace-nowrap shrink-0"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/register"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-white/70 px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                Create Student Account
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Deep Purple Contact & Footer */}
      <footer id="contact" className="scroll-mt-20 border-t border-[#DDAA38]/30 bg-[#2E1065] text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
            <div className="max-w-sm">
              <a
                href="#home"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('home');
                }}
                aria-label="Smart Campus Canteen home"
              >
                <BrandMark inverted size="md" />
              </a>
              <p className="mt-3 text-sm leading-relaxed text-[#F3E8FF]/85">
                RGUKT RK Valley&rsquo;s digital campus food ordering platform for live menus,
                pre-ordering, automatic tokens, and organized canteen operations.
              </p>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-7 gap-y-3">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(link.id);
                  }}
                  className="text-sm font-medium text-[#F3E8FF] transition-colors hover:text-[#F6D77A] whitespace-nowrap shrink-0"
                >
                  {link.label}
                </a>
              ))}
              <Link
                to={authActionPath}
                className="text-sm font-bold text-[#DDAA38] transition-colors hover:text-[#F6D77A] whitespace-nowrap shrink-0"
              >
                {authActionLabel}
              </Link>
            </nav>
          </div>

          <div className="mt-10 border-t border-white/15 pt-6 text-sm text-[#F3E8FF]/75">
            <p>&copy; {new Date().getFullYear()} Smart Campus Canteen. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
