import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/src/lib/supabase';
import { fetchProfile, updateStudentProfileId } from '@/src/services/canteenService';
import type { Profile, UserRole } from '@/src/types/database';
import { getFriendlyErrorMessage } from '@/src/utils/format';

interface SignInParams {
  email: string;
  password: string;
  expectedRole: UserRole;
}

interface SignUpParams {
  fullName: string;
  studentId: string;
  email: string;
  password: string;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  refreshProfile: () => Promise<Profile | null>;
  signIn: (params: SignInParams) => Promise<{ role: UserRole }>;
  signUpStudent: (
    params: SignUpParams
  ) => Promise<{ requiresEmailConfirmation: boolean; profileWarning?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Prevents onAuthStateChange from flashing a dashboard before signIn finishes verifying DB role.
  const isVerifyingSignInRef = useRef(false);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const loadUserProfile = useCallback(async (userId: string): Promise<Profile | null> => {
    try {
      const data = await fetchProfile(userId);
      setProfile(data);
      return data;
    } catch (err) {
      setAuthError(getFriendlyErrorMessage(err, 'Unable to load your profile from Supabase.'));
      setProfile(null);
      return null;
    }
  }, []);

  const refreshProfile = useCallback(async (): Promise<Profile | null> => {
    if (!user?.id) return null;
    return loadUserProfile(user.id);
  }, [user?.id, loadUserProfile]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    const initSession = async () => {
      try {
        const {
          data: { session: initialSession },
          error,
        } = await supabase.auth.getSession();

        if (error) throw error;
        if (!isMounted) return;

        setSession(initialSession);
        setUser(initialSession?.user ?? null);

        if (initialSession?.user?.id) {
          await loadUserProfile(initialSession.user.id);
        } else {
          setProfile(null);
        }
      } catch (err) {
        if (!isMounted) return;
        setAuthError(getFriendlyErrorMessage(err, 'Unable to restore session.'));
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void initSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted || isVerifyingSignInRef.current) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (nextSession?.user?.id) {
        // Defer profile query slightly outside callback lock
        window.setTimeout(() => {
          if (isMounted && !isVerifyingSignInRef.current) {
            void loadUserProfile(nextSession.user.id);
          }
        }, 0);
      } else {
        setProfile(null);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserProfile]);

  const signIn = useCallback(
    async ({ email, password, expectedRole }: SignInParams): Promise<{ role: UserRole }> => {
      setAuthError(null);
      isVerifyingSignInRef.current = true;

      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          const friendly = getFriendlyErrorMessage(error);
          setAuthError(friendly);
          throw new Error(friendly);
        }

        if (!data.user) {
          const msg = 'Sign-in did not return a user account. Please try again.';
          setAuthError(msg);
          throw new Error(msg);
        }

        // CRITICAL SECURITY CHECK: always verify the role from the `profiles` table in Supabase,
        // never trusting the login page's UI role toggle.
        let dbProfile = await fetchProfile(data.user.id);

        if (!dbProfile) {
          await supabase.auth.signOut();
          setSession(null);
          setUser(null);
          setProfile(null);
          const msg =
            'Your account profile was not found in the database. Please contact the canteen administrator.';
          setAuthError(msg);
          throw new Error(msg);
        }

        const verifiedRole: UserRole = dbProfile.role === 'staff' ? 'staff' : 'student';

        if (expectedRole === 'staff' && verifiedRole !== 'staff') {
          await supabase.auth.signOut();
          setSession(null);
          setUser(null);
          setProfile(null);
          const msg =
            'Access denied: this account does not have staff permissions. Please select Student to sign in.';
          setAuthError(msg);
          throw new Error(msg);
        }

        if (expectedRole === 'student' && verifiedRole === 'staff') {
          await supabase.auth.signOut();
          setSession(null);
          setUser(null);
          setProfile(null);
          const msg =
            'This account is registered as canteen staff. Please select Staff to sign in.';
          setAuthError(msg);
          throw new Error(msg);
        }

        // If email confirmation delayed writing student_id and the existing handle_new_user()
        // trigger didn't copy student_id, persist it once now that the student session is active.
        const metaStudentId =
          typeof data.user.user_metadata?.student_id === 'string'
            ? data.user.user_metadata.student_id.trim()
            : '';

        if (verifiedRole === 'student' && !dbProfile.student_id && metaStudentId) {
          try {
            dbProfile = await updateStudentProfileId(data.user.id, metaStudentId);
          } catch {
            // Gracefully continue login even if RLS blocks client profile update
          }
        }

        setSession(data.session);
        setUser(data.user);
        setProfile(dbProfile);

        return { role: verifiedRole };
      } finally {
        isVerifyingSignInRef.current = false;
      }
    },
    []
  );

  const signUpStudent = useCallback(
    async ({
      fullName,
      studentId,
      email,
      password,
    }: SignUpParams): Promise<{ requiresEmailConfirmation: boolean; profileWarning?: string }> => {
      setAuthError(null);
      const trimmedName = fullName.trim();
      const trimmedStudentId = studentId.trim();

      isVerifyingSignInRef.current = true;
      try {
        // Note: Never pass any `role` field. The existing handle_new_user() trigger assigns 'student'.
        const { data, error } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/login`,
            data: {
              full_name: trimmedName,
              student_id: trimmedStudentId,
            },
          },
        });

        if (error) {
          console.error('Supabase signUp error:', {
            status: error.status,
            code: error.code,
            message: error.message,
          });
          const friendly = getFriendlyErrorMessage(error);
          setAuthError(friendly);
          throw new Error(friendly);
        }

        if (!data.user || !data.user.id) {
          const msg = 'Registration did not create a user account. Please try again.';
          setAuthError(msg);
          throw new Error(msg);
        }

        // Supabase returns an empty identities array instead of an error when an already-registered
        // email is submitted while email confirmation / enumeration protection is enabled.
        if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          const msg =
            'An account with this college email address already exists. Please sign in instead.';
          setAuthError(msg);
          throw new Error(msg);
        }

        if (!data.session) {
          return { requiresEmailConfirmation: true };
        }

        // Session is immediately active (email confirmation disabled in Supabase Auth):
        // Ensure profiles.student_id is populated without inserting duplicate profile rows.
        let profileWarning: string | undefined;
        try {
          await new Promise((resolve) => window.setTimeout(resolve, 450));
          const existingProfile = await fetchProfile(data.user.id);
          if (existingProfile && !existingProfile.student_id && trimmedStudentId) {
            const updatedProfile = await updateStudentProfileId(data.user.id, trimmedStudentId);
            setProfile(updatedProfile);
          } else {
            setProfile(existingProfile);
          }
        } catch (err) {
          const msg = getFriendlyErrorMessage(
            err,
            'Could not save Student ID right away. You can update it in your Profile page.'
          );
          if (msg.toLowerCase().includes('already registered')) {
            await supabase.auth.signOut();
            setSession(null);
            setUser(null);
            setProfile(null);
            throw new Error(msg);
          }
          profileWarning = msg;
          await loadUserProfile(data.user.id);
        }

        setSession(data.session);
        setUser(data.user);
        return { requiresEmailConfirmation: false, profileWarning };
      } finally {
        isVerifyingSignInRef.current = false;
      }
    },
    [loadUserProfile]
  );

  const signOut = useCallback(async () => {
    setAuthError(null);
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        authError,
        clearAuthError,
        refreshProfile,
        signIn,
        signUpStudent,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
