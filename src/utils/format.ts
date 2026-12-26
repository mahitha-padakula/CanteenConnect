import type {
  FeedbackCategory,
  MenuCategory,
  MenuItem,
  OrderStatus,
  PaymentMethod,
} from '@/src/types/database';

export const MENU_CATEGORIES: { value: 'all' | MenuCategory; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'snacks', label: 'Snacks' },
  { value: 'beverages', label: 'Beverages' },
  { value: 'other', label: 'Other' },
];

export const CATEGORY_LABELS: Record<MenuCategory, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  snacks: 'Snacks',
  beverages: 'Beverages',
  other: 'Other',
};

export const FEEDBACK_CATEGORIES: { value: FeedbackCategory; label: string; description: string }[] = [
  { value: 'taste', label: 'Food Taste', description: 'Flavour, freshness, and portion satisfaction' },
  { value: 'cleanliness', label: 'Cleanliness and Hygiene', description: 'Counter hygiene, prep area, and utensils' },
  { value: 'packaging', label: 'Parcel / Packaging Quality', description: 'Takeaway containers, seals, and temperature' },
  { value: 'general', label: 'General Suggestions', description: 'Menu ideas, queue flow, or pickup timing' },
];

export const FEEDBACK_CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  taste: 'Food Taste',
  cleanliness: 'Cleanliness & Hygiene',
  packaging: 'Packaging Quality',
  general: 'General Suggestions',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  upi: 'UPI (Prototype Counter Flow)',
  cash: 'Cash at Collection',
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; shortLabel: string; colorClass: string; bgSoftClass: string }
> = {
  placed: {
    label: 'Placed',
    shortLabel: 'Placed',
    colorClass: 'text-[#B45309]',
    bgSoftClass: 'bg-[#FEF3C7]',
  },
  accepted: {
    label: 'Accepted',
    shortLabel: 'Accepted',
    colorClass: 'text-[#6D28D9]',
    bgSoftClass: 'bg-[#C9B7DD]',
  },
  preparing: {
    label: 'Preparing',
    shortLabel: 'Preparing',
    colorClass: 'text-[#B45309]',
    bgSoftClass: 'bg-[#FEF3C7]',
  },
  ready: {
    label: 'Ready for Collection',
    shortLabel: 'Ready',
    colorClass: 'text-[#15803D]',
    bgSoftClass: 'bg-[#DCFCE7]',
  },
  collected: {
    label: 'Collected',
    shortLabel: 'Collected',
    colorClass: 'text-[#15803D]',
    bgSoftClass: 'bg-[#DCFCE7]',
  },
  not_collected: {
    label: 'Not Collected',
    shortLabel: 'Not Collected',
    colorClass: 'text-[#DC2626]',
    bgSoftClass: 'bg-[#FEE2E2]',
  },
  cancelled: {
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    colorClass: 'text-[#DC2626]',
    bgSoftClass: 'bg-[#FEE2E2]',
  },
};

export const ALLOWED_STAFF_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  placed: ['accepted'],
  accepted: ['preparing'],
  preparing: ['ready'],
  ready: ['collected', 'not_collected'],
  collected: [],
  not_collected: [],
  cancelled: [],
};

export function isItemOrderable(item: Pick<MenuItem, 'is_enabled' | 'stock_quantity'>): boolean {
  return Boolean(item.is_enabled) && Number(item.stock_quantity) > 0;
}

export function getItemAvailability(item: Pick<MenuItem, 'is_enabled' | 'stock_quantity'>): {
  status: 'available' | 'sold_out' | 'unavailable';
  label: string;
  colorClass: string;
} {
  if (!item.is_enabled) {
    return {
      status: 'unavailable',
      label: 'Unavailable',
      colorClass: 'text-[#5B4E73]',
    };
  }
  if (Number(item.stock_quantity) <= 0) {
    return {
      status: 'sold_out',
      label: 'Sold Out',
      colorClass: 'text-[#DC2626]',
    };
  }
  return {
    status: 'available',
    label: 'Available',
    colorClass: 'text-[#15803D]',
  };
}

export function formatCurrency(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return '—';
  // Handle pure YYYY-MM-DD safely without timezone shift
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    const [y, m, d] = dateString.split('-').map(Number);
    const localDate = new Date(y, m - 1, d);
    return localDate.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateString: string | null | undefined): string {
  if (!dateString) return '—';
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatTime(timeString: string | null | undefined): string {
  if (!timeString) return '—';
  const match = timeString.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return timeString;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const dt = new Date();
  dt.setHours(hour, minute, 0, 0);
  return dt.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatToken(token: number | string | null | undefined): string {
  if (token === null || token === undefined || token === '') return '—';
  const str = String(token);
  return str.startsWith('#') ? str : `#${str}`;
}

export function isSafeUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getTodayLocalDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isSlotInPast(slotDate: string, startTime: string): boolean {
  if (!slotDate || !startTime) return true;
  const [y, m, d] = slotDate.split('-').map(Number);
  const [hh, mm] = startTime.split(':').map(Number);
  if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return true;
  const slotStart = new Date(y, m - 1, d, hh, mm, 0, 0);
  return slotStart.getTime() <= Date.now();
}

export function isSlotWindowPast(slotDate: string, endTime: string): boolean {
  if (!slotDate || !endTime) return true;
  const [y, m, d] = slotDate.split('-').map(Number);
  const [hh, mm] = endTime.split(':').map(Number);
  if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return true;
  const slotEnd = new Date(y, m - 1, d, hh, mm, 0, 0);
  return slotEnd.getTime() <= Date.now();
}

export interface PasswordStrengthResult {
  score: number; // 0 to 4
  label: 'Too weak' | 'Weak' | 'Fair' | 'Strong';
  isValid: boolean;
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
  };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };

  const requiredPassed =
    checks.minLength && checks.hasUpper && checks.hasLower && checks.hasNumber;

  let score = 0;
  if (checks.minLength) score += 1;
  if (checks.hasUpper && checks.hasLower) score += 1;
  if (checks.hasNumber) score += 1;
  if (checks.hasSymbol) score += 1;

  const label: PasswordStrengthResult['label'] =
    score >= 4 ? 'Strong' : score === 3 ? 'Fair' : score >= 1 ? 'Weak' : 'Too weak';

  return {
    score,
    label,
    isValid: requiredPassed,
    checks,
  };
}

export function getFriendlyErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!err) return fallback;
  const raw =
    typeof err === 'string'
      ? err
      : typeof err === 'object' && err !== null && 'message' in err
      ? String((err as { message: unknown }).message)
      : fallback;

  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';

  const lower = raw.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please verify your details and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your college email address using the verification link sent to your inbox before signing in.';
  }
  if (
    lower.includes('user already registered') ||
    lower.includes('already been registered') ||
    lower.includes('email address is already')
  ) {
    return 'An account with this college email address already exists. Please sign in instead.';
  }
  if (code === 'weak_password' || lower.includes('password should be')) {
    return 'Your password is too weak. Use at least 8 characters with uppercase, lowercase letters, and a number.';
  }
  if (
    code === 'over_email_send_rate_limit' ||
    lower.includes('email rate limit exceeded')
  ) {
    return 'Supabase blocked signup because the built-in confirmation email limit was reached (429: email rate limit exceeded). Wait for the hourly limit to reset, configure custom SMTP in Supabase, or disable "Confirm email" under Authentication → Providers → Email for prototype testing.';
  }
  if (
    code === 'over_request_rate_limit' ||
    lower.includes('rate limit') ||
    lower.includes('too many requests')
  ) {
    return 'Too many authentication requests in a short time. Please wait and try again.';
  }
  if (code === 'signup_disabled' || lower.includes('signups not allowed')) {
    return 'New student registrations are currently disabled in Supabase Authentication settings.';
  }
  if (lower.includes('invalid email') || lower.includes('unable to validate email')) {
    return 'Please enter a valid college email address.';
  }
  if (code === '23505' || lower.includes('duplicate key') || lower.includes('student_id')) {
    if (lower.includes('student_id')) {
      return 'That Student ID is already registered to another account. Please check your ID.';
    }
    return 'This record already exists. Please check for duplicate entries.';
  }
  if (code === '42501' || lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'Your account does not have database permission for this action. Please review the existing Supabase RLS policy for this table.';
  }
  if (lower.includes('insufficient stock') || lower.includes('out of stock')) {
    return raw;
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('network request failed')) {
    return 'Unable to reach Supabase right now. Check your internet connection and Supabase URL configuration.';
  }
  if (lower.includes('jwt expired') || lower.includes('refresh_token')) {
    return 'Your session has expired. Please sign in again.';
  }
  if (lower.includes('pickup slot') && (lower.includes('full') || lower.includes('capacity'))) {
    return raw;
  }
  return raw || fallback;
}
