import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  CalendarClock,
  Check,
  ClipboardList,
  Clock,
  Code2,
  Database,
  GitBranch,
  Globe,
  HelpCircle,
  Layers,
  LogIn,
  Menu,
  MessageSquare,
  PackageCheck,
  Palette,
  ShoppingCart,
  Ticket,
  Timer,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { BrandMark, CircularLogo } from '@/src/components/common/BrandMark';
import { useAuth } from '@/src/contexts/AuthContext';

const CAMPUS_HERO_SRC = '/assets/aistudio/campus_c387b172.jpg';

const NAV_LINKS = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'about', label: 'About', href: '#about' },
  { id: 'features', label: 'Features', href: '#features' },
  { id: 'contact', label: 'Contact', href: '#contact' },
] as const;

const PROBLEMS = [
  {
    icon: Clock,
    title: 'Long peak-hour queues',
    description:
      'Crowded counter lines during busy class breaks take up valuable time between lectures.',
  },
  {
    icon: HelpCircle,
    title: 'Food availability uncertainty',
    description:
      'Students often cannot tell which meals are still in stock before walking to the canteen.',
  },
  {
    icon: AlertTriangle,
    title: 'Delays at ordering and pickup',
    description:
      'Waiting manually to place an order and waiting again to collect food slows down campus dining.',
  },
] as const;

const SOLUTIONS = [
  {
    title: 'Digital ordering',
    description: 'Browse the live menu and place orders online instead of lining up at the counter.',
  },
  {
    title: 'Live availability',
    description: 'See updated prices, enabled items, and available stock before confirming an order.',
  },
  {
    title: 'Digital tokens',
    description: 'Every placed order generates an automatic token for clear identification at pickup.',
  },
  {
    title: 'Order tracking',
    description: 'Follow status changes from ordered to preparing, ready, and collected in real time.',
  },
  {
    title: 'Scheduled pickup',
    description: 'Choose immediate ordering or advance pre-ordering with convenient pickup slots.',
  },
] as const;

const STUDENT_FEATURES = [
  {
    icon: LogIn,
    title: 'Student Login',
    description: 'Dedicated student registration and verified sign-in linked to your campus ID.',
  },
  {
    icon: UtensilsCrossed,
    title: 'Food Ordering',
    description: 'Explore live items, search categories, and place immediate or advance orders.',
  },
  {
    icon: ShoppingCart,
    title: 'Cart Management',
    description: 'Add meals, adjust quantities, and review totals before confirming checkout.',
  },
  {
    icon: Bell,
    title: 'Notifications',
    description: 'Receive timely alerts whenever your order status moves forward at the counter.',
  },
  {
    icon: Timer,
    title: 'Order Tracking',
    description: 'Check your digital token and follow real-time preparation progress anytime.',
  },
  {
    icon: MessageSquare,
    title: 'Feedback',
    description: 'Share ratings and suggestions on food taste, hygiene, packaging, and service.',
  },
] as const;

const STAFF_FEATURES = [
  {
    icon: ClipboardList,
    title: 'Menu Management',
    description: 'Add, edit, enable, or hide dishes with dedicated per-item food images.',
  },
  {
    icon: PackageCheck,
    title: 'Stock Updates',
    description: 'Update item quantities and live availability quickly during peak hours.',
  },
  {
    icon: CalendarClock,
    title: 'Order Management',
    description: 'Process incoming orders, update status stages, and manage pickup slots cleanly.',
  },
  {
    icon: BarChart3,
    title: 'Analytics',
    description: 'Review order trends, popular items, collected counts, and uncollected orders.',
  },
] as const;

const WORKFLOW_STEPS = [
  { step: '01', label: 'Login' },
  { step: '02', label: 'Browse Food' },
  { step: '03', label: 'Place Order' },
  { step: '04', label: 'Get Token' },
  { step: '05', label: 'Track Order' },
  { step: '06', label: 'Collect Food' },
] as const;

const TECHNOLOGIES = [
  {
    icon: Layers,
    name: 'React',
    role: 'Component-based user interface',
  },
  {
    icon: Code2,
    name: 'TypeScript',
    role: 'Type-safe application logic',
  },
  {
    icon: Palette,
    name: 'Tailwind CSS',
    role: 'Responsive utility styling',
  },
  {
    icon: Database,
    name: 'Supabase',
    role: 'Auth, PostgreSQL, Storage & Realtime',
  },
  {
    icon: GitBranch,
    name: 'GitHub',
    role: 'Source control & collaboration',
  },
  {
    icon: Globe,
    name: 'Vercel',
    role: 'Fast web hosting & deployment',
  },
] as const;

export function LandingPage() {
  const { user, profile, loading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<string>('home');

  const isSignedIn = !loading && Boolean(user && profile);
  const dashboardPath = profile?.role === 'staff' ? '/staff' : '/student';
  const authActionPath = isSignedIn ? dashboardPath : '/login';
  const authActionLabel = isSignedIn ? 'Dashboard' : 'Login';
  const orderTargetPath = isSignedIn
    ? profile?.role === 'staff'
      ? '/staff'
      : '/student/menu'
    : '/login';

  const scrollToSection = (id: string) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div id="home" className="min-h-screen bg-[#E0D5EB] text-[#29183D]">
      {/* Deep Purple Navigation Bar (No public Menu link) */}
      <header className="sticky top-0 z-40 border-b border-[#DDAA38]/30 bg-[#35204F]/98 shadow-[0_6px_24px_-12px_rgba(41,24,61,0.6)] backdrop-blur-sm">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          {/* Left: Original Circular Logo + Project Name */}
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

          {/* Center: Home, About, Features, Contact */}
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
                      ? 'bg-[#6336A5] text-[#F3ECFA] shadow-sm'
                      : 'text-[#F3ECFA]/90 hover:bg-[#43206F] hover:text-[#EBC76C]'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Right: Login button with subtle gold accent */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={authActionPath}
              className="hidden items-center justify-center gap-2 rounded-full border border-[#DDAA38]/80 bg-[#DDAA38] px-5 py-2 text-sm font-bold text-[#29183D] shadow-sm transition-colors duration-150 hover:bg-[#EBC76C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EBC76C] whitespace-nowrap shrink-0 md:inline-flex"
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
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DDAA38]/40 bg-[#43206F] text-[#F3ECFA] transition-colors hover:bg-[#6336A5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DDAA38] md:hidden"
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
            className="border-t border-[#DDAA38]/25 bg-[#35204F] px-4 pb-5 pt-3 md:hidden"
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
                        ? 'bg-[#6336A5] text-[#F3ECFA]'
                        : 'text-[#F3ECFA]/90 hover:bg-[#43206F] hover:text-[#EBC76C]'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
              <Link
                to={authActionPath}
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#DDAA38] px-5 py-2.5 text-sm font-bold text-[#29183D] transition-colors hover:bg-[#EBC76C]"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                <span>{authActionLabel}</span>
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-[#35204F]">
          <img
            src={CAMPUS_HERO_SRC}
            alt="RGUKT RK Valley campus building and grounds"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(100deg, rgba(53,32,79,0.92) 0%, rgba(67,32,111,0.78) 42%, rgba(67,32,111,0.44) 72%, rgba(53,32,79,0.58) 100%)',
            }}
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-20 lg:px-8 lg:pb-24 lg:pt-24">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7">
                <h1 className="font-[var(--font-display)] text-[clamp(2.5rem,5vw,4.25rem)] font-extrabold leading-[1.06] tracking-tight text-[#F3ECFA]">
                  Smart Campus
                  <span className="block text-[#DDAA38]">Canteen</span>
                </h1>

                <div className="mt-4 inline-block">
                  <p className="font-[var(--font-display)] text-lg font-bold italic tracking-tight text-[#F3ECFA] sm:text-2xl">
                    Smart Ordering. Better Campus Dining.
                  </p>
                  <div className="mt-2 h-1 w-full rounded-full bg-gradient-to-r from-[#DDAA38] via-[#EBC76C] to-[#DDAA38]/25" />
                </div>

                <p className="mt-6 max-w-xl text-base leading-relaxed text-[#E0D5EB] sm:text-lg">
                  A digital campus food ordering platform for RGUKT RK Valley that brings together
                  online ordering, live food availability, automatic tokens, real-time tracking, and
                  organized staff operations.
                </p>

                <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
                  <Link
                    to={orderTargetPath}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full bg-[#DDAA38] px-7 py-3 text-sm font-bold text-[#29183D] shadow-[0_10px_28px_-10px_rgba(221,170,56,0.75)] transition-colors duration-150 hover:bg-[#EBC76C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EBC76C] whitespace-nowrap shrink-0 sm:text-base"
                  >
                    <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                    <span>Order Now</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>

                  <a
                    href="#features"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection('features');
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-full border-2 border-[#E0D5EB]/85 bg-[#35204F]/45 px-7 py-3 text-sm font-semibold text-[#F3ECFA] backdrop-blur-[2px] transition-colors duration-150 hover:border-[#EBC76C] hover:bg-[#43206F]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3ECFA] whitespace-nowrap shrink-0 sm:text-base"
                  >
                    Explore Features
                  </a>
                </div>
              </div>

              <div className="flex justify-center lg:col-span-5 lg:justify-start">
                <CircularLogo
                  glow
                  alt="Smart Campus Canteen original circular gold and black logo"
                  className="h-56 w-56 sm:h-64 sm:w-64 lg:h-72 lg:w-72"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Problem We Solve (#about) */}
        <section
          id="about"
          className="scroll-mt-20 border-b border-[#B7A0D1] bg-[#E0D5EB] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#6336A5]">Why We Built This</p>
              <h2 className="mt-1.5 font-[var(--font-display)] text-3xl font-bold tracking-tight text-[#29183D] sm:text-4xl">
                Problem We Solve
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#4C3766]">
                Traditional campus canteen ordering creates everyday friction for students during
                short lecture breaks and lunch peaks.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
              {PROBLEMS.map((problem) => {
                const Icon = problem.icon;
                return (
                  <article
                    key={problem.title}
                    className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-6 shadow-sm transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#43206F] text-[#EBC76C]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 font-[var(--font-display)] text-lg font-bold text-[#29183D]">
                      {problem.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4C3766]">
                      {problem.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Our Solution */}
        <section className="border-b border-[#B7A0D1] bg-[#C9B7DD] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="flex items-center gap-3.5">
                  <CircularLogo className="h-14 w-14" />
                  <div>
                    <p className="text-xs font-semibold text-[#43206F]">Digital Dining Platform</p>
                    <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-tight text-[#29183D]">
                      Our Solution
                    </h2>
                  </div>
                </div>
                <p className="mt-4 text-base leading-relaxed text-[#29183D]/85">
                  Smart Campus Canteen connects students and canteen staff in one organized workflow
                  so meals can be ordered ahead, prepared on time, and collected without confusion.
                </p>
              </div>

              <div className="lg:col-span-7">
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {SOLUTIONS.map((item) => (
                    <li
                      key={item.title}
                      className="rounded-2xl border border-[#B7A0D1] bg-[#E0D5EB] p-5"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#6336A5] text-[#F3ECFA]"
                          aria-hidden="true"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                        </span>
                        <h3 className="font-[var(--font-display)] text-base font-bold text-[#29183D]">
                          {item.title}
                        </h3>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-[#4C3766]">
                        {item.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Student & Staff Features (#features) */}
        <section
          id="features"
          className="scroll-mt-20 border-b border-[#B7A0D1] bg-[#E0D5EB] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#6336A5]">Built for Every Role</p>
              <h2 className="mt-1.5 font-[var(--font-display)] text-3xl font-bold tracking-tight text-[#29183D] sm:text-4xl">
                Student &amp; Staff Features
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#4C3766]">
                Dedicated experiences tailored to how students order meals and how canteen staff
                manage daily kitchen operations.
              </p>
            </div>

            {/* Student Features */}
            <div className="mt-10">
              <h3 className="mb-4 font-[var(--font-display)] text-xl font-bold text-[#43206F]">
                Student Features
              </h3>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {STUDENT_FEATURES.map((feature) => {
                  const Icon = feature.icon;
                  return (
                    <article
                      key={feature.title}
                      className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-6 transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#6336A5]"
                    >
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6336A5] text-[#F3ECFA]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h4 className="mt-4 font-[var(--font-display)] text-lg font-bold text-[#29183D]">
                        {feature.title}
                      </h4>
                      <p className="mt-2 text-sm leading-relaxed text-[#4C3766]">
                        {feature.description}
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>

            {/* Staff Features */}
            <div className="mt-12">
              <h3 className="mb-4 font-[var(--font-display)] text-xl font-bold text-[#43206F]">
                Staff Features
              </h3>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {STAFF_FEATURES.map((feature) => {
                  const Icon = feature.icon;
                  return (
                    <article
                      key={feature.title}
                      className="rounded-2xl border border-[#B7A0D1] bg-[#B7A0D1]/70 p-6 transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#43206F]"
                    >
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#43206F] text-[#EBC76C]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h4 className="mt-4 font-[var(--font-display)] text-lg font-bold text-[#29183D]">
                        {feature.title}
                      </h4>
                      <p className="mt-2 text-sm leading-relaxed text-[#29183D]/85">
                        {feature.description}
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* How It Works — Balanced Deep Royal Purple Band */}
        <section className="border-b border-[#DDAA38]/30 bg-[#43206F] py-16 text-[#F3ECFA] sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#EBC76C]">Simple Ordering Journey</p>
              <h2 className="mt-1.5 font-[var(--font-display)] text-3xl font-bold tracking-tight text-[#F3ECFA] sm:text-4xl">
                How It Works
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
              {WORKFLOW_STEPS.map((item, idx) => (
                <div
                  key={item.step}
                  className="relative flex flex-col rounded-2xl border border-[#B7A0D1]/35 bg-[#35204F] p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-[var(--font-mono)] text-xs font-bold tabular-nums text-[#EBC76C]">
                      {item.step}
                    </span>
                    {idx < WORKFLOW_STEPS.length - 1 && (
                      <ArrowRight
                        className="hidden h-4 w-4 text-[#DDAA38]/75 lg:block"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="mt-3 font-[var(--font-display)] text-base font-bold text-[#F3ECFA]">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Technology Used */}
        <section className="border-b border-[#B7A0D1] bg-[#E0D5EB] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#6336A5]">Project Stack</p>
              <h2 className="mt-1.5 font-[var(--font-display)] text-3xl font-bold tracking-tight text-[#29183D] sm:text-4xl">
                Technology Used
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#4C3766]">
                Powered by modern web tools for responsive performance, secure authentication, and
                real-time database synchronization.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {TECHNOLOGIES.map((tech) => {
                const Icon = tech.icon;
                return (
                  <article
                    key={tech.name}
                    className="flex flex-col rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#43206F] text-[#EBC76C]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 font-[var(--font-display)] text-base font-bold text-[#29183D]">
                      {tech.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#4C3766]">{tech.role}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="bg-[#35204F] py-16 text-[#F3ECFA] sm:py-20">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-tight text-[#F3ECFA] sm:text-4xl">
              Ready for a Smarter <span className="text-[#DDAA38]">Canteen</span> Experience?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#C9B7DD]">
              Log in or create your student account to explore the live ordering portal, reserve
              pickup slots, and track your token in real time.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
              <Link
                to={authActionPath}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#DDAA38] px-8 py-3 text-sm font-bold text-[#29183D] shadow-md transition-colors hover:bg-[#EBC76C] whitespace-nowrap shrink-0"
              >
                <span>{isSignedIn ? 'Open Dashboard' : 'Get Started'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              {!isSignedIn && (
                <Link
                  to="/register"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-[#B7A0D1] px-7 py-3 text-sm font-semibold text-[#F3ECFA] transition-colors hover:bg-[#43206F] whitespace-nowrap shrink-0"
                >
                  Create Student Account
                </Link>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Footer (#contact) */}
      <footer
        id="contact"
        className="scroll-mt-20 border-t border-[#DDAA38]/30 bg-[#29183D] text-[#F3ECFA]"
      >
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
              <p className="mt-3 text-sm leading-relaxed text-[#C9B7DD]">
                Smart Campus Canteen streamlines campus food ordering, availability tracking,
                automatic tokens, and kitchen operations for RGUKT RK Valley.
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
                  className="text-sm font-medium text-[#E0D5EB] transition-colors hover:text-[#EBC76C] whitespace-nowrap shrink-0"
                >
                  {link.label}
                </a>
              ))}
              <Link
                to={authActionPath}
                className="text-sm font-bold text-[#DDAA38] transition-colors hover:text-[#EBC76C] whitespace-nowrap shrink-0"
              >
                {authActionLabel}
              </Link>
            </nav>
          </div>

          <div className="mt-10 border-t border-[#B7A0D1]/25 pt-6 text-sm text-[#B7A0D1]">
            <p>&copy; {new Date().getFullYear()} Smart Campus Canteen. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
