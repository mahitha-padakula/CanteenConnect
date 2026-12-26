import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CalendarClock, Plus, Pencil, Loader2, X, AlertCircle } from 'lucide-react';
import {
  createPickupSlot,
  fetchPickupSlots,
  fetchSlotBookingCounts,
  updatePickupSlot,
} from '@/src/services/canteenService';
import { useToast } from '@/src/contexts/ToastContext';
import type { PickupSlot } from '@/src/types/database';
import { PageLoader } from '@/src/components/common/LoadingState';
import { EmptyState } from '@/src/components/common/EmptyState';
import {
  formatDate,
  formatTime,
  getFriendlyErrorMessage,
  getTodayLocalDateString,
  isSlotInPast,
} from '@/src/utils/format';

interface SlotFormState {
  slot_date: string;
  start_time: string;
  end_time: string;
  capacity: string;
  is_available: boolean;
}

function getDefaultForm(): SlotFormState {
  return {
    slot_date: getTodayLocalDateString(),
    start_time: '12:30',
    end_time: '13:00',
    capacity: '25',
    is_available: true,
  };
}

export function PickupSlotsPage() {
  const { showToast } = useToast();
  const [slots, setSlots] = useState<PickupSlot[]>([]);
  const [bookings, setBookings] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<PickupSlot | null>(null);
  const [form, setForm] = useState<SlotFormState>(getDefaultForm());
  const [formError, setFormError] = useState<string | null>(null);
  const [capacityWarning, setCapacityWarning] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadSlots = useCallback(async () => {
    try {
      setError(null);
      const [slotsData, countData] = await Promise.all([
        fetchPickupSlots(),
        fetchSlotBookingCounts(),
      ]);
      setSlots(slotsData);
      setBookings(countData);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load pickup slots.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  const openCreate = () => {
    setEditingSlot(null);
    setForm(getDefaultForm());
    setFormError(null);
    setCapacityWarning(null);
    setModalOpen(true);
  };

  const openEdit = (slot: PickupSlot) => {
    setEditingSlot(slot);
    setForm({
      slot_date: slot.slot_date,
      start_time: slot.start_time.slice(0, 5),
      end_time: slot.end_time.slice(0, 5),
      capacity: String(slot.capacity),
      is_available: slot.is_available,
    });
    setFormError(null);
    setCapacityWarning(null);
    setModalOpen(true);
  };

  const handleCapacityChange = (val: string) => {
    setForm((p) => ({ ...p, capacity: val }));
    if (editingSlot) {
      const booked = bookings[editingSlot.id] ?? 0;
      const num = Number(val);
      if (Number.isFinite(num) && num < booked) {
        setCapacityWarning(
          `Warning: ${booked} active order${booked === 1 ? ' is' : 's are'} already booked for this slot.`
        );
      } else {
        setCapacityWarning(null);
      }
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setFormError(null);

    const parsedCap = Number(form.capacity);
    if (!form.slot_date) {
      setFormError('Please select a date.');
      return;
    }
    if (!form.start_time || !form.end_time) {
      setFormError('Please select both start and end times.');
      return;
    }
    if (form.end_time <= form.start_time) {
      setFormError('End time must be later than start time.');
      return;
    }
    if (!editingSlot && isSlotInPast(form.slot_date, form.start_time)) {
      setFormError('New pickup slots cannot be scheduled in the past.');
      return;
    }
    if (!Number.isInteger(parsedCap) || parsedCap <= 0) {
      setFormError('Capacity must be a positive whole number.');
      return;
    }

    if (editingSlot) {
      const booked = bookings[editingSlot.id] ?? 0;
      if (parsedCap < booked) {
        setFormError(
          `Cannot reduce capacity below ${booked} existing active booking${booked === 1 ? '' : 's'}.`
        );
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        slot_date: form.slot_date,
        start_time: form.start_time.length === 5 ? `${form.start_time}:00` : form.start_time,
        end_time: form.end_time.length === 5 ? `${form.end_time}:00` : form.end_time,
        capacity: parsedCap,
        is_available: form.is_available,
      };
      if (editingSlot) {
        await updatePickupSlot(editingSlot.id, payload);
        showToast('Slot updated', 'Pickup slot settings saved.', 'success');
      } else {
        await createPickupSlot(payload);
        showToast('Slot created', 'Students can now pre-order for this window.', 'success');
      }
      setModalOpen(false);
      await loadSlots();
    } catch (err) {
      setFormError(getFriendlyErrorMessage(err, 'Unable to save pickup slot.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailable = async (slot: PickupSlot) => {
    try {
      await updatePickupSlot(slot.id, { is_available: !slot.is_available });
      showToast(
        !slot.is_available ? 'Slot enabled' : 'Slot disabled',
        `${formatDate(slot.slot_date)} ${formatTime(slot.start_time)} updated.`,
        'info'
      );
      await loadSlots();
    } catch (err) {
      showToast('Update failed', getFriendlyErrorMessage(err), 'error');
    }
  };

  if (loading) return <PageLoader label="Loading pickup slots..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#29183D] sm:text-3xl">
            Pickup Slots
          </h1>
          <p className="mt-1 text-sm text-[#4C3766]">
            Create and manage advance pre-order pickup windows and order capacities.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6336A5] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#43206F] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Create Slot</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
          <span>{error}</span>
        </div>
      )}

      {slots.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No pickup slots created"
          description="Publish pickup time windows so students can reserve advance pre-orders between lectures."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="rounded-xl bg-[#6336A5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#43206F]"
            >
              Create First Slot
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {slots.map((slot) => {
            const booked = bookings[slot.id] ?? 0;
            const past = isSlotInPast(slot.slot_date, slot.start_time);
            const pct = Math.min(100, Math.round((booked / Math.max(1, slot.capacity)) * 100));

            return (
              <article
                key={slot.id}
                className="flex flex-col rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-[#4C3766]">
                      {formatDate(slot.slot_date)}
                    </p>
                    <p className="mt-0.5 font-mono text-base font-bold text-[#29183D] tabular-nums">
                      {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      past
                        ? 'text-[#7B6E94]'
                        : slot.is_available
                        ? 'text-[#15803D]'
                        : 'text-[#DC2626]'
                    }`}
                  >
                    {past ? 'Past' : slot.is_available ? 'Open' : 'Disabled'}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5">
                  <div className="flex justify-between text-xs text-[#4C3766] tabular-nums">
                    <span>Booked orders</span>
                    <span className="font-mono font-bold text-[#29183D]">
                      {booked} / {slot.capacity}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#C9B7DD]">
                    <div
                      className={`h-full rounded-full transition-all ${
                        booked >= slot.capacity ? 'bg-[#DC2626]' : 'bg-[#6336A5]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#F0EAF7] pt-3.5">
                  <button
                    type="button"
                    onClick={() => handleToggleAvailable(slot)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      slot.is_available
                        ? 'bg-[#EDE9F5] text-[#4C3766] hover:bg-[#FEE2E2] hover:text-[#DC2626]'
                        : 'bg-[#DCFCE7] text-[#15803D] hover:bg-[#BBF7D0]'
                    }`}
                  >
                    {slot.is_available ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(slot)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#B7A0D1] bg-[#C9B7DD] px-3 py-1.5 text-xs font-semibold text-[#43206F] hover:bg-[#C9B7DD]"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Edit</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#29183D]/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#F0EAF7] pb-4">
              <h2 className="text-lg font-bold text-[#29183D]">
                {editingSlot ? 'Edit Pickup Slot' : 'Create Pickup Slot'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-[#4C3766] hover:bg-[#C9B7DD]"
                aria-label="Close slot modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                {formError}
              </div>
            )}

            {capacityWarning && !formError && (
              <div className="mt-4 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#92400E]">
                {capacityWarning}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="slot-date" className="mb-1 block text-sm font-medium text-[#29183D]">
                  Date
                </label>
                <input
                  id="slot-date"
                  type="date"
                  required
                  min={!editingSlot ? getTodayLocalDateString() : undefined}
                  value={form.slot_date}
                  onChange={(e) => setForm((p) => ({ ...p, slot_date: e.target.value }))}
                  className="w-full rounded-xl border border-[#B7A0D1] px-3.5 py-2.5 text-sm focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="slot-start" className="mb-1 block text-sm font-medium text-[#29183D]">
                    Start time
                  </label>
                  <input
                    id="slot-start"
                    type="time"
                    required
                    value={form.start_time}
                    onChange={(e) => setForm((p) => ({ ...p, start_time: e.target.value }))}
                    className="w-full rounded-xl border border-[#B7A0D1] px-3.5 py-2.5 font-mono text-sm focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
                  />
                </div>
                <div>
                  <label htmlFor="slot-end" className="mb-1 block text-sm font-medium text-[#29183D]">
                    End time
                  </label>
                  <input
                    id="slot-end"
                    type="time"
                    required
                    value={form.end_time}
                    onChange={(e) => setForm((p) => ({ ...p, end_time: e.target.value }))}
                    className="w-full rounded-xl border border-[#B7A0D1] px-3.5 py-2.5 font-mono text-sm focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="slot-cap" className="mb-1 block text-sm font-medium text-[#29183D]">
                  Capacity (max orders)
                </label>
                <input
                  id="slot-cap"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={form.capacity}
                  onChange={(e) => handleCapacityChange(e.target.value)}
                  className="w-full rounded-xl border border-[#B7A0D1] px-3.5 py-2.5 font-mono text-sm tabular-nums focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
                />
              </div>

              <label className="flex items-center gap-2.5 rounded-xl border border-[#B7A0D1] bg-[#E0D5EB] p-3 text-sm font-medium text-[#29183D]">
                <input
                  type="checkbox"
                  checked={form.is_available}
                  onChange={(e) => setForm((p) => ({ ...p, is_available: e.target.checked }))}
                  className="h-4 w-4 rounded accent-[#6336A5]"
                />
                <span>Available for student pre-orders</span>
              </label>

              <div className="flex flex-col-reverse gap-2.5 border-t border-[#F0EAF7] pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-4 py-2.5 text-sm font-semibold text-[#29183D] hover:bg-[#E0D5EB]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6336A5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#43206F] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{editingSlot ? 'Save Slot' : 'Create Slot'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
