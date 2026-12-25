import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  Check,
  ChefHat,
  Clock,
  HelpCircle,
  LayoutDashboard,
  Menu,
  ShoppingCart,
  Ticket,
  Timer,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { BrandMark } from '@/src/components/common/BrandMark';
import { useAuth } from '@/src/contexts/AuthContext';
import heroImage from '@/src/assets/images/landing_canteen_hero_1798213807217.jpg';
import solutionImage from '@/src/assets/images/landing_pickup_solution_1798213808600.jpg';

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Benefits', href: '#benefits' },
] as const;

const PROBLEMS = [
  {
    icon: Clock,
    title: 'Long peak-hour queues',
    description:
      'Break times create crowded lines at the counter, leaving students with less time to eat between classes.',
  },
  {
    icon: AlertTriangle,
    title: 'Popular items running out',
    description:
      'High-demand meals sell out quickly, often after students have already waited in line to place an order.',
  },
  {
    icon: HelpCircle,
    title: 'Unclear food availability',
    description:
      'Without a digital menu, students cannot reliably tell which items are currently in stock before walking over.',
  },
  {
    icon: Users,
    title: 'Waiting twice at the counter',
    description:
      'Traditional ordering requires lining up once to place an order and waiting again to collect prepared food.',
  },
] as const;

const SOLUTIONS = [
  'View the available food menu',
  'Check food prices and availability',
  'Order food digitally',
  'Choose immediate or advance ordering',
  'Receive digital tokens',
  'Track order preparation and collection status',
] as const;

const FEATURES = [
  {
    number: '01',
    icon: UtensilsCrossed,
    title: 'Digital Food Menu',
    description: 'View food items, images, prices and availability before heading to the counter.',
    span: 'lg:col-span-7',
    featured: true,
  },
  {
    number: '02',
    icon: ShoppingCart,
    title: 'Smart Ordering',
    description: 'Add items to the cart, adjust quantities, and place orders online.',
    span: 'lg:col-span-5',
    featured: true,
  },
  {
    number: '03',
    icon: CalendarClock,
    title: 'Advance Pre-ordering',
    description: 'Plan food pickup ahead of time to fit around your class schedule.',
    span: 'lg:col-span-4',
    featured: false,
  },
  {
    number: '04',
    icon: Ticket,
    title: 'Digital Tokens',
    description: 'Receive a token for clear order identification at the pickup counter.',
    span: 'lg:col-span-4',
    featured: false,
  },
  {
    number: '05',
    icon: Timer,
    title: 'Live Order Tracking',
    description: 'Follow order progress from placement through preparation and readiness.',
    span: 'lg:col-span-4',
    featured: false,
  },
  {
    number: '06',
    icon: Clock,
    title: 'Pickup Management',
    description: 'Manage convenient pickup slots to keep counter collection organized.',
    span: 'lg:col-span-4',
    featured: false,
  },
  {
    number: '07',
    icon: LayoutDashboard,
    title: 'Staff Dashboard',
    description: 'Manage food items, stock availability, and incoming canteen orders in one place.',
    span: 'lg:col-span-4',
    featured: false,
  },
  {
    number: '08',
    icon: Bell,
    title: 'Notifications',
    description: 'Receive order updates so you know when your meal status changes.',
    span: 'lg:col-span-4',
    featured: false,
  },
] as const;

const STEPS = [
  {
    step: '01',
    title: 'Login',
    description: 'Access your student account.',
  },
  {
    step: '02',
    title: 'Browse',
    description: 'Explore the food menu and availability.',
  },
  {
    step: '03',
    title: 'Order',
    description: 'Add food to your cart and place your order.',
  },
  {
    step: '04',
    title: 'Collect',
    description: 'Track your token and collect your food when ready.',
  },
] as const;

const STUDENT_BENEFITS = [
  'Reduced time spent in physical ordering queues.',
  'Better visibility of food availability.',
  'Convenient digital ordering.',
  'Easier order tracking.',
] as const;

const STAFF_BENEFITS = [
  'Centralized order management.',
  'Easier menu and stock updates.',
  'Better visibility of incoming orders.',
  'Organized food collection.',
] as const;

function MediaFrame({
  src,
  alt,
  fallbackTitle,
  className = '',
}: {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-[#E8E1F2] bg-[#F3E8FF] ${className}`}
    >
      {failed ? (
        <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 p-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#6D28D9]">
            <ChefHat className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="font-[var(--font-display)] text-base font-semibold text-[#1F1635]">
            {fallbackTitle}
          </p>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}

export function LandingPage() {
  const { user, profile, loading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isSignedIn = !loading && Boolean(user && profile);
  const dashboardPath = profile?.role === 'staff' ? '/staff' : '/student';
  const authActionPath = isSignedIn ? dashboardPath : '/login';
  const authActionLabel = isSignedIn ? 'Dashboard' : 'Login';

  const scrollToSection = (href: string) => {
    setMobileMenuOpen(false);
    const id = href.replace('#', '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div id="home" className="min-h-screen bg-[#FFFFFF] text-[#1F1635]">
      {/* Sticky Header — strict 3-zone contract */}
      <header className="sticky top-0 z-40 border-b border-[#E8E1F2] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('#home');
            }}
            className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6D28D9]"
            aria-label="Smart Campus Canteen home"
          >
            <BrandMark />
          </a>

          {/* Zone 2: Primary navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 md:flex"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(link.href);
                }}
                className="whitespace-nowrap shrink-0 text-sm font-medium text-[#5B4E73] transition-colors duration-150 hover:text-[#6D28D9] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6D28D9]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Primary action + mobile trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={authActionPath}
              className="hidden items-center justify-center rounded-xl bg-[#6D28D9] px-5 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#4C1D95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] whitespace-nowrap shrink-0 md:inline-flex"
            >
              {authActionLabel}
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-landing-nav"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8E1F2] text-[#1F1635] transition-colors duration-150 hover:bg-[#F3E8FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-landing-nav"
            aria-label="Mobile navigation"
            className="border-t border-[#E8E1F2] bg-white px-4 pb-5 pt-3 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(link.href);
                  }}
                  className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[#1F1635] transition-colors duration-150 hover:bg-[#F3E8FF] hover:text-[#4C1D95]"
                >
                  {link.label}
                </a>
              ))}
              <Link
                to={authActionPath}
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#6D28D9] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#4C1D95]"
              >
                {authActionLabel}
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative bg-gradient-to-b from-[#FAF8FD] via-white to-white">
          <div className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-16 lg:px-8 lg:pb-28 lg:pt-20">
            <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="text-sm font-medium text-[#6D28D9]">
                  Campus Dining Platform
                </p>
                <h1 className="mt-4 font-[var(--font-display)] text-[clamp(2.2rem,4vw,3.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#1F1635]">
                  Smart Campus Canteen – Skip the Queue, Enjoy Your Food.
                </h1>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-[#5B4E73] sm:text-lg">
                  Make campus food ordering easier with digital menus, online pre-ordering,
                  real-time order updates and convenient pickup management.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link
                    to="/login"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#4C1D95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] whitespace-nowrap shrink-0"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>

                  <a
                    href="#features"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection('#features');
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E8E1F2] bg-white px-6 py-3 text-sm font-semibold text-[#4C1D95] transition-colors duration-150 hover:bg-[#F3E8FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] whitespace-nowrap shrink-0"
                  >
                    Explore Features
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <MediaFrame
                  src={heroImage}
                  alt="Bright modern university campus canteen counter with freshly prepared meals, dosa, grain bowls, sandwiches, and purple ceramic mugs"
                  fallbackTitle="Smart Campus Canteen"
                  className="aspect-[4/3] w-full shadow-[0_18px_48px_-24px_rgba(76,29,149,0.28)] lg:h-full"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Problem Section */}
        <section
          id="problem"
          className="scroll-mt-20 border-t border-[#E8E1F2] bg-[#FAF8FD] py-16 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#6D28D9]">Campus Challenge</p>
              <h2 className="mt-2 font-[var(--font-display)] text-3xl font-bold tracking-tight text-[#1F1635] sm:text-4xl">
                The Problem We Want to Solve
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#5B4E73]">
                Busy lunch breaks and manual counter queues make everyday canteen visits slower and
                less predictable for students.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {PROBLEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="flex flex-col rounded-2xl border border-[#E8E1F2] bg-white p-6 transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3E8FF] text-[#6D28D9]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 font-[var(--font-display)] text-lg font-semibold leading-snug text-[#1F1635]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#5B4E73]">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Solution Section */}
        <section
          id="solution"
          className="scroll-mt-20 border-t border-[#E8E1F2] bg-white py-16 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="order-2 lg:order-1 lg:col-span-6">
                <MediaFrame
                  src={solutionImage}
                  alt="Organized campus canteen pickup counter with takeaway meal bag, healthy bowl, tiffin plate, and smartphone"
                  fallbackTitle="Organized Canteen Pickup"
                  className="aspect-[4/3] w-full shadow-[0_18px_48px_-24px_rgba(76,29,149,0.22)] lg:h-full"
                />
              </div>

              <div className="order-1 flex flex-col justify-center lg:order-2 lg:col-span-6">
                <p className="text-sm font-medium text-[#6D28D9]">Digital Workflow</p>
                <h2 className="mt-2 font-[var(--font-display)] text-3xl font-bold tracking-tight text-[#1F1635] sm:text-4xl">
                  Our Solution
                </h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5B4E73]">
                  Smart Campus Canteen connects students and canteen staff through a single digital
                  platform built to make ordering, preparation, and collection easier to follow.
                </p>

                <ul className="mt-8 divide-y divide-[#E8E1F2] border-y border-[#E8E1F2]">
                  {SOLUTIONS.map((point) => (
                    <li
                      key={point}
                      className="flex items-center gap-3.5 py-3.5 text-sm font-medium text-[#1F1635] sm:text-[15px]"
                    >
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F3E8FF] text-[#6D28D9]"
                        aria-hidden="true"
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section
          id="features"
          className="scroll-mt-20 border-t border-[#E8E1F2] bg-[#FAF8FD] py-16 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <p className="text-sm font-medium text-[#6D28D9]">Platform Capabilities</p>
                <h2 className="mt-2 font-[var(--font-display)] text-3xl font-bold tracking-tight text-[#1F1635] sm:text-4xl">
                  Features That Make Canteen Ordering Easier
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[#5B4E73]">
                Every capability below is built directly into the Smart Campus Canteen student and
                staff workspace.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.number}
                    className={`flex h-full flex-col justify-between rounded-2xl border p-6 transition-transform duration-200 hover:-translate-y-0.5 sm:p-7 ${feature.span} ${
                      feature.featured
                        ? 'border-[#D8C7F6] bg-[#F3E8FF]/65'
                        : 'border-[#E8E1F2] bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                          feature.featured
                            ? 'bg-[#6D28D9] text-white'
                            : 'bg-[#F3E8FF] text-[#6D28D9]'
                        }`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-[var(--font-mono)] text-xs font-medium tabular-nums text-[#5B4E73]">
                        {feature.number}
                      </span>
                    </div>

                    <div className="mt-6">
                      <h3 className="font-[var(--font-display)] text-lg font-semibold text-[#1F1635] sm:text-xl">
                        {feature.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#5B4E73]">
                        {feature.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-t border-[#E8E1F2] bg-white py-16 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#6D28D9]">Four Simple Steps</p>
              <h2 className="mt-2 font-[var(--font-display)] text-3xl font-bold tracking-tight text-[#1F1635] sm:text-4xl">
                How It Works
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#5B4E73]">
                Move from browsing the live campus menu to collecting your meal with an organized
                order token.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((item) => (
                <div
                  key={item.step}
                  className="flex flex-col border-t-2 border-[#6D28D9] pt-6"
                >
                  <span className="font-[var(--font-mono)] text-sm font-semibold tabular-nums text-[#6D28D9]">
                    {item.step}
                  </span>
                  <h3 className="mt-3 font-[var(--font-display)] text-xl font-semibold text-[#1F1635]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5B4E73]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section
          id="benefits"
          className="scroll-mt-20 border-t border-[#E8E1F2] bg-[#FAF8FD] py-16 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#6D28D9]">Expected Value</p>
              <h2 className="mt-2 font-[var(--font-display)] text-3xl font-bold tracking-tight text-[#1F1635] sm:text-4xl">
                Expected Benefits for Students and Staff
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#5B4E73]">
                Smart Campus Canteen is designed to deliver practical, everyday improvements across
                the campus dining experience.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
              <article className="rounded-2xl border border-[#E8E1F2] bg-white p-7 sm:p-9">
                <h3 className="font-[var(--font-display)] text-2xl font-bold text-[#1F1635]">
                  For Students
                </h3>
                <p className="mt-2 text-sm text-[#5B4E73]">
                  Expected benefits when ordering meals online.
                </p>
                <ul className="mt-6 divide-y divide-[#E8E1F2] border-t border-[#E8E1F2]">
                  {STUDENT_BENEFITS.map((benefit) => (
                    <li
                      key={benefit}
                      className="flex items-start gap-3 py-4 text-sm leading-relaxed text-[#1F1635] sm:text-[15px]"
                    >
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

              <article className="rounded-2xl border border-[#D8C7F6] bg-[#F3E8FF]/65 p-7 sm:p-9">
                <h3 className="font-[var(--font-display)] text-2xl font-bold text-[#1F1635]">
                  For Canteen Staff
                </h3>
                <p className="mt-2 text-sm text-[#5B4E73]">
                  Expected benefits when coordinating daily operations.
                </p>
                <ul className="mt-6 divide-y divide-[#DECFF8] border-t border-[#DECFF8]">
                  {STAFF_BENEFITS.map((benefit) => (
                    <li
                      key={benefit}
                      className="flex items-start gap-3 py-4 text-sm leading-relaxed text-[#1F1635] sm:text-[15px]"
                    >
                      <span
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#6D28D9] text-white"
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

        {/* Final CTA Section */}
        <section className="bg-[#4C1D95] py-16 text-white sm:py-24">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready for a Smarter Canteen Experience?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#F3E8FF] sm:text-lg">
              Experience a more convenient and organized way to order your campus food.
            </p>
            <div className="mt-8">
              <Link
                to="/login"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-white px-7 py-3 text-sm font-semibold text-[#4C1D95] transition-colors duration-150 hover:bg-[#F3E8FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E8E1F2] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
            <div className="max-w-sm">
              <a
                href="#home"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('#home');
                }}
                aria-label="Smart Campus Canteen home"
              >
                <BrandMark />
              </a>
              <p className="mt-3 text-sm leading-relaxed text-[#5B4E73]">
                A digital campus food ordering platform helping students browse menus, pre-order
                meals, and track order tokens while helping staff organize canteen operations.
              </p>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-7 gap-y-3">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(link.href);
                  }}
                  className="text-sm font-medium text-[#5B4E73] transition-colors duration-150 hover:text-[#6D28D9] whitespace-nowrap shrink-0"
                >
                  {link.label}
                </a>
              ))}
              <Link
                to={authActionPath}
                className="text-sm font-medium text-[#6D28D9] transition-colors duration-150 hover:text-[#4C1D95] whitespace-nowrap shrink-0"
              >
                {authActionLabel}
              </Link>
            </nav>
          </div>

          <div className="mt-10 border-t border-[#E8E1F2] pt-6 text-sm text-[#5B4E73]">
            <p>&copy; {new Date().getFullYear()} Smart Campus Canteen. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
