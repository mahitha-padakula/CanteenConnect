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
import { ORIGINAL_LOGO_SRC } from '@/src/components/common/BrandMark';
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
      ? 'bg-[#4C1D95]'
      : passwordStrength.score === 3
      ? 'bg-[#6D28D9]'
      : passwordStrength.score >= 1
      ? 'bg-[#DDAA38]'
      : 'bg-[#E8E1F2]';

  const strengthLabelColor =
    passwordStrength.score >= 4
      ? 'text-[#4C1D95]'
      : passwordStrength.score === 3
      ? 'text-[#6D28D9]'
      : passwordStrength.score >= 1
      ? 'text-[#1F1635]'
      : 'text-[#5B4E73]';

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#F3E8FF] via-[#FAF6FF] to-[#E9D5FF] px-4 py-8 sm:px-6 sm:py-12">
      {/* Subtle Top-Left Return Link */}
      <div className="mb-5 w-full max-w-[440px]">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4C1D95] transition-colors hover:text-[#6D28D9]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
      </div>

      {/* Centered White Login / Registration Card */}
      <div className="w-full max-w-[440px] rounded-3xl border border-[#E8E1F2] bg-white p-6 shadow-[0_24px_60px_-22px_rgba(76,29,149,0.28)] sm:p-8">
        {/* Original Unmodified Logo & Project Title */}
        <div className="flex flex-col items-center text-center">
          <div className="rounded-2xl bg-black p-0.5 shadow-[0_10px_24px_-10px_rgba(31,22,53,0.45)]">
            <img
              src={ORIGINAL_LOGO_SRC}
              alt="Smart Campus Canteen original logo"
              className="h-20 w-20 rounded-[14px] object-contain"
            />
          </div>
          <p className="mt-3 font-[var(--font-display)] text-lg font-extrabold leading-tight tracking-tight text-[#1F1635]">
            Smart Campus <span className="text-[#4C1D95]">Canteen</span>
          </p>
          <h1 className="mt-4 font-[var(--font-display)] text-2xl font-bold tracking-tight text-[#1F1635]">
            {mode === 'login' ? 'Login to Your Account' : 'Create Student Account'}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5B4E73]">
            {mode === 'login'
              ? 'Sign in to access live menus, advance pre-ordering, and real-time tokens.'
              : 'Register with your campus Student ID and college email address.'}
          </p>
        </div>

        {/* Segmented Student / Staff Selector */}
        <div className="mt-6 mb-5">
          <div
            className="grid grid-cols-2 gap-1 rounded-full bg-[#F3E8FF] p-1"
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
                  ? 'bg-[#6D28D9] text-white shadow-sm'
                  : 'text-[#4C1D95] hover:bg-white/60'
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
                  ? 'bg-[#6D28D9] text-white shadow-sm'
                  : 'text-[#4C1D95] hover:bg-white/60'
              }`}
            >
              Staff
            </button>
          </div>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-[#5B4E73]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" aria-hidden="true" />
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
              className="rounded-2xl border border-[#E8E1F2] bg-[#FAF8FD] p-5"
            >
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3E8FF] text-[#6D28D9]">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="text-base font-bold text-[#1F1635]">
                Administrator access required
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5B4E73]">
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
                className="flex flex-1 items-center justify-center rounded-xl bg-[#6D28D9] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#4C1D95]"
              >
                Go to Staff Sign In
              </button>
              <button
                type="button"
                onClick={() => handleRoleChange('student')}
                className="flex items-center justify-center rounded-xl border border-[#E8E1F2] bg-white px-4 py-3 text-sm font-semibold text-[#4C1D95] transition-colors hover:bg-[#F3E8FF]"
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
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#4C1D95]/30 bg-[#F3E8FF] p-3.5 text-sm text-[#2E1065]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#4C1D95]" aria-hidden="true" />
                <span>{displayError}</span>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#DDAA38]/55 bg-[#F6D77A]/25 p-3.5 text-sm text-[#1F1635]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4C1D95]" aria-hidden="true" />
                <span>{successMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label
                      htmlFor="full-name"
                      className="mb-1.5 block text-sm font-medium text-[#1F1635]"
                    >
                      Full Name <span className="text-[#6D28D9]">*</span>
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
                      className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-[#1F1635] placeholder:text-[#5B4E73]/60 transition-colors focus:outline-none focus:ring-2 ${
                        fieldErrors.fullName
                          ? 'border-[#4C1D95] focus:border-[#4C1D95] focus:ring-[#4C1D95]/15'
                          : 'border-[#E8E1F2] focus:border-[#6D28D9] focus:ring-[#6D28D9]/15'
                      }`}
                    />
                    {fieldErrors.fullName && (
                      <p className="mt-1 text-xs font-medium text-[#4C1D95]">
                        {fieldErrors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="student-id"
                      className="mb-1.5 block text-sm font-medium text-[#1F1635]"
                    >
                      Student ID <span className="text-[#6D28D9]">*</span>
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
                      className={`w-full rounded-xl border bg-white px-4 py-2.5 font-mono text-sm text-[#1F1635] placeholder:font-sans placeholder:text-[#5B4E73]/60 transition-colors focus:outline-none focus:ring-2 ${
                        fieldErrors.studentId
                          ? 'border-[#4C1D95] focus:border-[#4C1D95] focus:ring-[#4C1D95]/15'
                          : 'border-[#E8E1F2] focus:border-[#6D28D9] focus:ring-[#6D28D9]/15'
                      }`}
                    />
                    {fieldErrors.studentId && (
                      <p className="mt-1 text-xs font-medium text-[#4C1D95]">
                        {fieldErrors.studentId}
                      </p>
                    )}
                  </div>
                </>
              )}

              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-[#1F1635]">
                  {mode === 'register' ? 'College Email Address' : 'Email / RGUKT ID'}{' '}
                  {mode === 'register' && <span className="text-[#6D28D9]">*</span>}
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6D28D9]"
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
                    className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-4 text-sm text-[#1F1635] placeholder:text-[#5B4E73]/60 transition-colors focus:outline-none focus:ring-2 ${
                      fieldErrors.email
                        ? 'border-[#4C1D95] focus:border-[#4C1D95] focus:ring-[#4C1D95]/15'
                        : 'border-[#E8E1F2] focus:border-[#6D28D9] focus:ring-[#6D28D9]/15'
                    }`}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1 text-xs font-medium text-[#4C1D95]">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-medium text-[#1F1635]"
                >
                  Password {mode === 'register' && <span className="text-[#6D28D9]">*</span>}
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6D28D9]"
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
                    className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-11 text-sm text-[#1F1635] placeholder:text-[#5B4E73]/60 transition-colors focus:outline-none focus:ring-2 ${
                      fieldErrors.password
                        ? 'border-[#4C1D95] focus:border-[#4C1D95] focus:ring-[#4C1D95]/15'
                        : 'border-[#E8E1F2] focus:border-[#6D28D9] focus:ring-[#6D28D9]/15'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#5B4E73] transition-colors hover:bg-[#F3E8FF] hover:text-[#4C1D95]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {fieldErrors.password && (
                  <p className="mt-1 text-xs font-medium text-[#4C1D95]">{fieldErrors.password}</p>
                )}

                {/* Password strength meter & checklist on registration */}
                {mode === 'register' && password.length > 0 && (
                  <div className="mt-2.5 space-y-2 rounded-xl border border-[#E8E1F2] bg-[#FAF8FD] p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#5B4E73]">Password strength</span>
                      <span className={`font-semibold ${strengthLabelColor}`}>
                        {passwordStrength.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1" aria-hidden="true">
                      {[1, 2, 3, 4].map((segment) => (
                        <div
                          key={segment}
                          className={`h-1.5 rounded-full transition-colors ${
                            segment <= passwordStrength.score ? strengthBarColor : 'bg-[#E8E1F2]'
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
                            rule.ok ? 'font-semibold text-[#4C1D95]' : 'text-[#5B4E73]'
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
                    className="mb-1.5 block text-sm font-medium text-[#1F1635]"
                  >
                    Confirm Password <span className="text-[#6D28D9]">*</span>
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6D28D9]"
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
                      className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-11 text-sm text-[#1F1635] placeholder:text-[#5B4E73]/60 transition-colors focus:outline-none focus:ring-2 ${
                        fieldErrors.confirmPassword
                          ? 'border-[#4C1D95] focus:border-[#4C1D95] focus:ring-[#4C1D95]/15'
                          : 'border-[#E8E1F2] focus:border-[#6D28D9] focus:ring-[#6D28D9]/15'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#5B4E73] transition-colors hover:bg-[#F3E8FF] hover:text-[#4C1D95]"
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
                    <p className="mt-1 text-xs font-medium text-[#4C1D95]">
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#4C1D95] disabled:cursor-not-allowed disabled:opacity-65"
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

        <div className="mt-6 border-t border-[#E8E1F2] pt-5 text-center text-sm text-[#5B4E73]">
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
                className="font-semibold text-[#6D28D9] transition-colors hover:text-[#4C1D95] hover:underline"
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
                className="font-semibold text-[#6D28D9] transition-colors hover:text-[#4C1D95] hover:underline"
              >
                Login here
              </Link>
            </>
          )}
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-[#4C1D95]/75">
        Smart Campus Canteen &middot; RGUKT RK Valley
      </p>
    </div>
  );
}
