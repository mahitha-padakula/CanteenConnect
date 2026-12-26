import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  User,
} from 'lucide-react';
import { CircularLogo } from '@/src/components/common/BrandMark';
import { useAuth } from '@/src/contexts/AuthContext';
import type { UserRole } from '@/src/types/database';
import {
  evaluatePasswordStrength,
  getFriendlyErrorMessage,
  isValidEmail,
} from '@/src/utils/format';

type AuthMode = 'login' | 'register';

const STAFF_REGISTRATION_BLOCK_MESSAGE =
  'Staff accounts can only be created by the application administrator. Please contact the canteen administrator for access.';

interface LoginPageProps {
  initialMode?: AuthMode;
}

interface FieldErrors {
  fullName?: string;
  studentId?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export function LoginPage({ initialMode = 'login' }: LoginPageProps) {
  const { user, profile, loading, signIn, signUpStudent, authError, clearAuthError } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const errorAlertRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setFormError(null);
    setFieldErrors({});
    clearAuthError();
  }, [initialMode, clearAuthError]);

  const activeError = formError || authError;

  useEffect(() => {
    if (activeError && errorAlertRef.current) {
      errorAlertRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeError]);

  const passwordStrength = useMemo(() => evaluatePasswordStrength(password), [password]);

  if (!loading && user && profile) {
    return <Navigate to={profile.role === 'staff' ? '/staff' : '/student'} replace />;
  }

  const switchMode = (nextMode: AuthMode, keepSuccess = false) => {
    setMode(nextMode);
    setFormError(null);
    setFieldErrors({});
    if (!keepSuccess) setSuccessMessage(null);
    clearAuthError();
    navigate(nextMode === 'register' ? '/register' : '/login', { replace: true });
  };

  const clearFieldError = (field: keyof FieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleRoleChange = (role: UserRole) => {
    setSelectedRole(role);
    setFormError(null);
    setFieldErrors({});
    setSuccessMessage(null);
    clearAuthError();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setSuccessMessage(null);
    clearAuthError();

    // Strict client-side guard: never allow public staff registration under any circumstance.
    if (mode === 'register' && selectedRole === 'staff') {
      setFormError(STAFF_REGISTRATION_BLOCK_MESSAGE);
      return;
    }

    const nextFieldErrors: FieldErrors = {};
    const trimmedEmail = email.trim();

    if (mode === 'login') {
      if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
        nextFieldErrors.email = 'Please enter a valid email address.';
      }
      if (!password) {
        nextFieldErrors.password = 'Please enter your password.';
      }

      if (Object.keys(nextFieldErrors).length > 0) {
        setFieldErrors(nextFieldErrors);
        setFormError('Please fix the highlighted fields to sign in.');
        return;
      }

      setSubmitting(true);
      try {
        const result = await signIn({
          email: trimmedEmail,
          password,
          expectedRole: selectedRole,
        });
        navigate(result.role === 'staff' ? '/staff' : '/student', { replace: true });
      } catch (err) {
        setFormError(getFriendlyErrorMessage(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Student Create Account validation
    const trimmedName = fullName.trim();
    const trimmedStudentId = studentId.trim();

    if (!trimmedName) {
      nextFieldErrors.fullName = 'Full name is required.';
    } else if (trimmedName.length < 2) {
      nextFieldErrors.fullName = 'Full name must be at least 2 characters.';
    }

    if (!trimmedStudentId) {
      nextFieldErrors.studentId = 'Student ID is required.';
    } else if (trimmedStudentId.length < 2) {
      nextFieldErrors.studentId = 'Please enter a valid campus Student ID.';
    }

    if (!trimmedEmail) {
      nextFieldErrors.email = 'College email address is required.';
    } else if (!isValidEmail(trimmedEmail)) {
      nextFieldErrors.email = 'Please enter a valid college email address.';
    }

    if (!password) {
      nextFieldErrors.password = 'Password is required.';
    } else if (!passwordStrength.isValid) {
      nextFieldErrors.password =
        'Password must be at least 8 characters with uppercase, lowercase letters, and a number.';
    }

    if (!confirmPassword) {
      nextFieldErrors.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      nextFieldErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setFormError('Please review and fix the highlighted fields before creating your account.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUpStudent({
        fullName: trimmedName,
        studentId: trimmedStudentId,
        email: trimmedEmail,
        password,
      });

      if (result.requiresEmailConfirmation) {
        setSuccessMessage(
          `Registration successful! We sent a verification link to ${trimmedEmail}. Please confirm your college email address, then sign in below as a Student.`
        );
        setPassword('');
        setConfirmPassword('');
        setFullName('');
        setStudentId('');
        setSelectedRole('student');
        switchMode('login', true);
      } else {
        if (result.profileWarning) {
          setSuccessMessage(`Account created successfully. Note: ${result.profileWarning}`);
        }
        navigate('/student', { replace: true });
      }
    } catch (err) {
      setFormError(getFriendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const isStaffRegistrationBlocked = mode === 'register' && selectedRole === 'staff';
  const displayError = formError || authError;

  const strengthBarColor =
    passwordStrength.score >= 4
      ? 'bg-[#DDAA38]'
      : passwordStrength.score === 3
      ? 'bg-[#EBC76C]'
      : passwordStrength.score >= 1
      ? 'bg-[#B7A0D1]'
      : 'bg-[#35204F]';

  const strengthLabelColor =
    passwordStrength.score >= 4
      ? 'text-[#DDAA38]'
      : passwordStrength.score === 3
      ? 'text-[#EBC76C]'
      : passwordStrength.score >= 1
      ? 'text-[#E0D5EB]'
      : 'text-[#C9B7DD]';

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#B7A0D1] via-[#C9B7DD] to-[#B7A0D1] px-4 py-8 sm:px-6 sm:py-12">
      {/* Subtle Top-Left Return Link */}
      <div className="mb-5 w-full max-w-[440px]">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#29183D] transition-colors hover:text-[#43206F]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
      </div>

      {/* Deeper Royal Purple Login / Registration Card */}
      <div className="w-full max-w-[440px] rounded-3xl border border-[#DDAA38]/35 bg-[#43206F] p-6 text-[#F3ECFA] shadow-[0_26px_64px_-18px_rgba(41,24,61,0.55)] sm:p-8">
        {/* Original Unmodified Circular Logo & Project Title */}
        <div className="flex flex-col items-center text-center">
          <CircularLogo
            glow
            className="h-24 w-24"
            alt="Smart Campus Canteen original circular logo"
          />
          <p className="mt-3.5 font-[var(--font-display)] text-lg font-extrabold leading-tight tracking-tight text-[#F3ECFA]">
            Smart Campus <span className="text-[#DDAA38]">Canteen</span>
          </p>
          <h1 className="mt-3 font-[var(--font-display)] text-2xl font-bold tracking-tight text-[#F3ECFA]">
            {mode === 'login' ? 'Login to Your Account' : 'Create Student Account'}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#C9B7DD]">
            {mode === 'login'
              ? 'Sign in to access live menus, advance pre-ordering, and real-time tokens.'
              : 'Register with your campus Student ID and college email address.'}
          </p>
        </div>

        {/* Segmented Student / Staff Selector */}
        <div className="mt-6 mb-5">
          <div
            className="grid grid-cols-2 gap-1 rounded-full bg-[#35204F] p-1"
            role="tablist"
            aria-label={mode === 'login' ? 'Sign-in role' : 'Account type'}
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedRole === 'student'}
              onClick={() => handleRoleChange('student')}
              className={`rounded-full px-4 py-2.5 text-sm font-semibold transition-all whitespace-nowrap ${
                selectedRole === 'student'
                  ? 'bg-[#6336A5] text-[#F3ECFA] shadow-sm'
                  : 'text-[#C9B7DD] hover:text-[#F3ECFA]'
              }`}
            >
              Student
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedRole === 'staff'}
              onClick={() => handleRoleChange('staff')}
              className={`rounded-full px-4 py-2.5 text-sm font-semibold transition-all whitespace-nowrap ${
                selectedRole === 'staff'
                  ? 'bg-[#6336A5] text-[#F3ECFA] shadow-sm'
                  : 'text-[#C9B7DD] hover:text-[#F3ECFA]'
              }`}
            >
              Staff
            </button>
          </div>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-[#C9B7DD]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#DDAA38]" aria-hidden="true" />
            <span>
              {mode === 'login'
                ? 'Verified against your profile role after sign-in.'
                : 'Public sign-ups always receive the student role.'}
            </span>
          </p>
        </div>

        {/* Blocked Public Staff Registration Notice */}
        {isStaffRegistrationBlocked ? (
          <div className="space-y-4">
            <div
              role="alert"
              className="rounded-2xl border border-[#DDAA38]/35 bg-[#35204F] p-5"
            >
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#6336A5] text-[#EBC76C]">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="text-base font-bold text-[#F3ECFA]">
                Administrator access required
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#C9B7DD]">
                {STAFF_REGISTRATION_BLOCK_MESSAGE}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  setSelectedRole('staff');
                  switchMode('login');
                }}
                className="flex flex-1 items-center justify-center rounded-xl bg-[#DDAA38] px-5 py-3 text-sm font-bold text-[#29183D] transition-colors hover:bg-[#EBC76C]"
              >
                Go to Staff Sign In
              </button>
              <button
                type="button"
                onClick={() => handleRoleChange('student')}
                className="flex items-center justify-center rounded-xl border border-[#B7A0D1]/50 bg-[#35204F] px-4 py-3 text-sm font-semibold text-[#F3ECFA] transition-colors hover:bg-[#6336A5]"
              >
                Register as Student
              </button>
            </div>
          </div>
        ) : (
          <>
            {displayError && (
              <div
                ref={errorAlertRef}
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#EBC76C]/50 bg-[#35204F] p-3.5 text-sm text-[#F3ECFA]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EBC76C]" aria-hidden="true" />
                <span>{displayError}</span>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#DDAA38]/60 bg-[#35204F] p-3.5 text-sm text-[#F3ECFA]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#DDAA38]" aria-hidden="true" />
                <span>{successMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label
                      htmlFor="full-name"
                      className="mb-1.5 block text-sm font-medium text-[#F3ECFA]"
                    >
                      Full Name <span className="text-[#DDAA38]">*</span>
                    </label>
                    <input
                      id="full-name"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        clearFieldError('fullName');
                      }}
                      placeholder="Ananya Sharma"
                      required
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      className={`w-full rounded-xl border bg-[#E0D5EB] px-4 py-2.5 text-sm text-[#29183D] placeholder:text-[#56406E] transition-colors focus:outline-none focus:ring-2 ${
                        fieldErrors.fullName
                          ? 'border-[#DDAA38] focus:border-[#DDAA38] focus:ring-[#DDAA38]/30'
                          : 'border-[#B7A0D1] focus:border-[#DDAA38] focus:ring-[#DDAA38]/25'
                      }`}
                    />
                    {fieldErrors.fullName && (
                      <p className="mt-1 text-xs font-medium text-[#EBC76C]">
                        {fieldErrors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="student-id"
                      className="mb-1.5 block text-sm font-medium text-[#F3ECFA]"
                    >
                      Student ID <span className="text-[#DDAA38]">*</span>
                    </label>
                    <input
                      id="student-id"
                      type="text"
                      value={studentId}
                      onChange={(e) => {
                        setStudentId(e.target.value);
                        clearFieldError('studentId');
                      }}
                      placeholder="R210001"
                      required
                      aria-invalid={Boolean(fieldErrors.studentId)}
                      className={`w-full rounded-xl border bg-[#E0D5EB] px-4 py-2.5 font-mono text-sm text-[#29183D] placeholder:font-sans placeholder:text-[#56406E] transition-colors focus:outline-none focus:ring-2 ${
                        fieldErrors.studentId
                          ? 'border-[#DDAA38] focus:border-[#DDAA38] focus:ring-[#DDAA38]/30'
                          : 'border-[#B7A0D1] focus:border-[#DDAA38] focus:ring-[#DDAA38]/25'
                      }`}
                    />
                    {fieldErrors.studentId && (
                      <p className="mt-1 text-xs font-medium text-[#EBC76C]">
                        {fieldErrors.studentId}
                      </p>
                    )}
                  </div>
                </>
              )}

              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-[#F3ECFA]">
                  {mode === 'register' ? 'College Email Address' : 'Email / RGUKT ID'}{' '}
                  {mode === 'register' && <span className="text-[#DDAA38]">*</span>}
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#43206F]"
                    aria-hidden="true"
                  />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError('email');
                    }}
                    placeholder={
                      selectedRole === 'staff' ? 'staff@rguktrkv.ac.in' : 'you@rguktrkv.ac.in'
                    }
                    required
                    aria-invalid={Boolean(fieldErrors.email)}
                    className={`w-full rounded-xl border bg-[#E0D5EB] py-2.5 pl-10 pr-4 text-sm text-[#29183D] placeholder:text-[#56406E] transition-colors focus:outline-none focus:ring-2 ${
                      fieldErrors.email
                        ? 'border-[#DDAA38] focus:border-[#DDAA38] focus:ring-[#DDAA38]/30'
                        : 'border-[#B7A0D1] focus:border-[#DDAA38] focus:ring-[#DDAA38]/25'
                    }`}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1 text-xs font-medium text-[#EBC76C]">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-medium text-[#F3ECFA]"
                >
                  Password {mode === 'register' && <span className="text-[#DDAA38]">*</span>}
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#43206F]"
                    aria-hidden="true"
                  />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError('password');
                    }}
                    placeholder={
                      mode === 'login'
                        ? 'Enter your password'
                        : 'Min 8 chars, upper, lower & number'
                    }
                    required
                    aria-invalid={Boolean(fieldErrors.password)}
                    className={`w-full rounded-xl border bg-[#E0D5EB] py-2.5 pl-10 pr-11 text-sm text-[#29183D] placeholder:text-[#56406E] transition-colors focus:outline-none focus:ring-2 ${
                      fieldErrors.password
                        ? 'border-[#DDAA38] focus:border-[#DDAA38] focus:ring-[#DDAA38]/30'
                        : 'border-[#B7A0D1] focus:border-[#DDAA38] focus:ring-[#DDAA38]/25'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#43206F] transition-colors hover:bg-[#C9B7DD]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {fieldErrors.password && (
                  <p className="mt-1 text-xs font-medium text-[#EBC76C]">{fieldErrors.password}</p>
                )}

                {/* Password strength meter & checklist on registration */}
                {mode === 'register' && password.length > 0 && (
                  <div className="mt-2.5 space-y-2 rounded-xl border border-[#B7A0D1]/35 bg-[#35204F] p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#C9B7DD]">Password strength</span>
                      <span className={`font-semibold ${strengthLabelColor}`}>
                        {passwordStrength.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1" aria-hidden="true">
                      {[1, 2, 3, 4].map((segment) => (
                        <div
                          key={segment}
                          className={`h-1.5 rounded-full transition-colors ${
                            segment <= passwordStrength.score ? strengthBarColor : 'bg-[#43206F]'
                          }`}
                        />
                      ))}
                    </div>
                    <ul className="grid grid-cols-2 gap-x-3 gap-y-1 pt-0.5 text-[11px]">
                      {[
                        { ok: passwordStrength.checks.minLength, label: '8+ characters' },
                        { ok: passwordStrength.checks.hasUpper, label: 'Uppercase letter' },
                        { ok: passwordStrength.checks.hasLower, label: 'Lowercase letter' },
                        { ok: passwordStrength.checks.hasNumber, label: 'At least 1 number' },
                      ].map((rule) => (
                        <li
                          key={rule.label}
                          className={`flex items-center gap-1 ${
                            rule.ok ? 'font-semibold text-[#EBC76C]' : 'text-[#C9B7DD]'
                          }`}
                        >
                          <Check
                            className={`h-3 w-3 shrink-0 ${rule.ok ? 'opacity-100' : 'opacity-30'}`}
                          />
                          <span>{rule.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="confirm-password"
                    className="mb-1.5 block text-sm font-medium text-[#F3ECFA]"
                  >
                    Confirm Password <span className="text-[#DDAA38]">*</span>
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#43206F]"
                      aria-hidden="true"
                    />
                    <input
                      id="confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        clearFieldError('confirmPassword');
                      }}
                      placeholder="Re-enter your password"
                      required
                      aria-invalid={Boolean(fieldErrors.confirmPassword)}
                      className={`w-full rounded-xl border bg-[#E0D5EB] py-2.5 pl-10 pr-11 text-sm text-[#29183D] placeholder:text-[#56406E] transition-colors focus:outline-none focus:ring-2 ${
                        fieldErrors.confirmPassword
                          ? 'border-[#DDAA38] focus:border-[#DDAA38] focus:ring-[#DDAA38]/30'
                          : 'border-[#B7A0D1] focus:border-[#DDAA38] focus:ring-[#DDAA38]/25'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#43206F] transition-colors hover:bg-[#C9B7DD]"
                      aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {fieldErrors.confirmPassword && (
                    <p className="mt-1 text-xs font-medium text-[#EBC76C]">
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#DDAA38] px-5 py-3 text-sm font-bold text-[#29183D] shadow-sm transition-colors hover:bg-[#EBC76C] disabled:cursor-not-allowed disabled:opacity-65"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>
                      {mode === 'login' ? 'Signing in...' : 'Creating student account...'}
                    </span>
                  </>
                ) : mode === 'login' ? (
                  'Login'
                ) : (
                  'Create Student Account'
                )}
              </button>
            </form>
          </>
        )}

        <div className="mt-6 border-t border-[#B7A0D1]/30 pt-5 text-center text-sm text-[#C9B7DD]">
          {mode === 'login' ? (
            <>
              New user?{' '}
              <Link
                to="/register"
                onClick={(e) => {
                  e.preventDefault();
                  setSelectedRole('student');
                  switchMode('register');
                }}
                className="font-semibold text-[#DDAA38] transition-colors hover:text-[#EBC76C] hover:underline"
              >
                Register here
              </Link>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <Link
                to="/login"
                onClick={(e) => {
                  e.preventDefault();
                  switchMode('login');
                }}
                className="font-semibold text-[#DDAA38] transition-colors hover:text-[#EBC76C] hover:underline"
              >
                Login here
              </Link>
            </>
          )}
        </div>
      </div>

      <p className="mt-6 text-center text-xs font-medium text-[#29183D]/80">
        Smart Campus Canteen &middot; RGUKT RK Valley
      </p>
    </div>
  );
}
