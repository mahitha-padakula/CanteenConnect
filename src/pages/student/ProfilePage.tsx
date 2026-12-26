import { useState, type FormEvent } from 'react';
import { User, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { updateProfileDetails } from '@/src/services/canteenService';
import { formatDate, getFriendlyErrorMessage } from '@/src/utils/format';

export function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [studentId, setStudentId] = useState(profile?.student_id ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!user?.id || saving) return;
    setError(null);
    setSaved(false);

    if (!fullName.trim()) {
      setError('Full name cannot be empty.');
      return;
    }

    setSaving(true);
    try {
      await updateProfileDetails(user.id, {
        full_name: fullName.trim(),
        student_id: studentId.trim(),
      });
      await refreshProfile();
      setSaved(true);
      showToast('Profile updated', 'Your details have been saved.', 'success');
    } catch (err) {
      const msg = getFriendlyErrorMessage(err, 'Unable to update your profile.');
      setError(msg);
      showToast('Update failed', msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#29183D] sm:text-3xl">Profile</h1>
        <p className="mt-1 text-sm text-[#4C3766]">
          Manage your student identity details stored in Smart Campus Canteen.
        </p>
      </div>

      <section className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-6">
        <div className="flex items-center gap-4 border-b border-[#F0EAF7] pb-5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#C9B7DD] text-[#6336A5]">
            <User className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-[#29183D]">
              {profile?.full_name || 'Student'}
            </h2>
            <p className="truncate text-sm text-[#4C3766]">
              {user?.email} &middot; Student &middot; Joined {formatDate(profile?.created_at)}
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
            <span>{error}</span>
          </div>
        )}

        {saved && (
          <div
            role="status"
            className="mt-5 flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 text-sm text-[#166534]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
            <span>Profile saved successfully.</span>
          </div>
        )}

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium text-[#29183D]">
              Full name
            </label>
            <input
              id="profile-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-4 py-2.5 text-sm text-[#29183D] focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
            />
          </div>

          <div>
            <label
              htmlFor="profile-student-id"
              className="mb-1.5 block text-sm font-medium text-[#29183D]"
            >
              Student ID
            </label>
            <input
              id="profile-student-id"
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="e.g., CS2024-042"
              className="w-full rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-4 py-2.5 font-mono text-sm text-[#29183D] placeholder:font-sans focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-sm font-medium text-[#29183D]">Email</span>
              <div className="rounded-xl border border-[#B7A0D1] bg-[#E0D5EB] px-4 py-2.5 text-sm text-[#4C3766]">
                {user?.email || '—'}
              </div>
            </div>
            <div>
              <span className="mb-1.5 block text-sm font-medium text-[#29183D]">Verified Role</span>
              <div className="rounded-xl border border-[#B7A0D1] bg-[#E0D5EB] px-4 py-2.5 text-sm font-semibold capitalize text-[#43206F]">
                {profile?.role || 'student'}
              </div>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#6336A5] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#43206F] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
