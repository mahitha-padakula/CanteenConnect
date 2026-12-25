import { supabase } from '@/src/lib/supabase';
import type {
  AppNotification,
  Feedback,
  FeedbackCategory,
  MenuCategory,
  MenuItem,
  Order,
  OrderStatus,
  OrderType,
  PaymentMethod,
  PickupSlot,
  PlaceOrderItemPayload,
  PlaceOrderResult,
  Profile,
} from '@/src/types/database';

/* ---------------- PROFILES ---------------- */

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role, created_at, student_id')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data as Profile | null;
}

export async function updateStudentProfileId(userId: string, studentId: string): Promise<Profile> {
  const trimmed = studentId.trim();
  const { data, error } = await supabase
    .from('profiles')
    .update({ student_id: trimmed })
    .eq('id', userId)
    .select('id, full_name, role, created_at, student_id')
    .single();

  if (error) throw error;
  return data as Profile;
}

export async function updateProfileDetails(
  userId: string,
  updates: { full_name?: string; student_id?: string }
): Promise<Profile> {
  const payload: Record<string, string> = {};
  if (typeof updates.full_name === 'string') payload.full_name = updates.full_name.trim();
  if (typeof updates.student_id === 'string') payload.student_id = updates.student_id.trim();

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select('id, full_name, role, created_at, student_id')
    .single();

  if (error) throw error;
  return data as Profile;
}

/* ---------------- MENU ITEMS ---------------- */

export async function fetchMenuItems(): Promise<MenuItem[]> {
  const { data, error } = await supabase
    .from('menu_items')
    .select(
      'id, name, description, price, image_url, stock_quantity, is_available, created_at, category, is_enabled'
    )
    .order('category', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw error;
  return (data ?? []) as MenuItem[];
}

export interface MenuItemInput {
  name: string;
  description: string | null;
  price: number;
  category: MenuCategory;
  image_url: string | null;
  stock_quantity: number;
  is_enabled: boolean;
}

export async function createMenuItem(input: MenuItemInput): Promise<MenuItem> {
  const { data, error } = await supabase
    .from('menu_items')
    .insert({
      name: input.name.trim(),
      description: input.description?.trim() || null,
      price: input.price,
      category: input.category,
      image_url: input.image_url?.trim() || null,
      stock_quantity: input.stock_quantity,
      is_enabled: input.is_enabled,
      is_available: input.is_enabled && input.stock_quantity > 0,
    })
    .select(
      'id, name, description, price, image_url, stock_quantity, is_available, created_at, category, is_enabled'
    )
    .single();

  if (error) throw error;
  return data as MenuItem;
}

export async function updateMenuItem(id: number, input: Partial<MenuItemInput>): Promise<MenuItem> {
  const payload: Record<string, unknown> = {};
  if (input.name !== undefined) payload.name = input.name.trim();
  if (input.description !== undefined) payload.description = input.description?.trim() || null;
  if (input.price !== undefined) payload.price = input.price;
  if (input.category !== undefined) payload.category = input.category;
  if (input.image_url !== undefined) payload.image_url = input.image_url?.trim() || null;
  if (input.stock_quantity !== undefined) payload.stock_quantity = input.stock_quantity;
  if (input.is_enabled !== undefined) payload.is_enabled = input.is_enabled;
  if (input.is_enabled !== undefined && input.stock_quantity !== undefined) {
    payload.is_available = input.is_enabled && input.stock_quantity > 0;
  }

  const { data, error } = await supabase
    .from('menu_items')
    .update(payload)
    .eq('id', id)
    .select(
      'id, name, description, price, image_url, stock_quantity, is_available, created_at, category, is_enabled'
    )
    .single();

  if (error) throw error;
  return data as MenuItem;
}

export async function deleteMenuItem(id: number): Promise<void> {
  const { error } = await supabase.from('menu_items').delete().eq('id', id);
  if (error) throw error;
}

function generateUniqueId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Uploads a food image as a unique, item-scoped file to the Supabase Storage bucket `menu-images`.
 * Never overwrites another item's file and never fakes success if the bucket/policy is missing.
 */
export async function tryUploadMenuImage(file: File, itemId?: number | string): Promise<string> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Please choose a JPEG, PNG, WebP, or GIF image.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image size must be 5 MB or smaller.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeExt = /^[a-z0-9]+$/.test(ext) ? ext : 'jpg';
  const safeItemSegment =
    itemId !== undefined && itemId !== null && String(itemId).trim() !== ''
      ? `item-${String(itemId).replace(/[^a-zA-Z0-9_-]/g, '')}`
      : 'item-new';
  const fileName = `menu/${safeItemSegment}-${Date.now()}-${generateUniqueId()}.${safeExt}`;

  const { error: uploadError } = await supabase.storage
    .from('menu-images')
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) {
    throw new Error(
      `Storage upload failed (${uploadError.message}). Ensure the "menu-images" bucket exists in Supabase Storage with upload permissions for staff, or paste a direct image URL.`
    );
  }

  const { data } = supabase.storage.from('menu-images').getPublicUrl(fileName);
  if (!data?.publicUrl) {
    throw new Error('Could not resolve uploaded image URL. Paste a direct image URL instead.');
  }
  return data.publicUrl;
}

/* ---------------- PICKUP SLOTS ---------------- */

export async function fetchPickupSlots(): Promise<PickupSlot[]> {
  const { data, error } = await supabase
    .from('pickup_slots')
    .select('id, slot_date, start_time, end_time, capacity, is_available, created_at')
    .order('slot_date', { ascending: true })
    .order('start_time', { ascending: true });

  if (error) throw error;
  return (data ?? []) as PickupSlot[];
}

export async function fetchSlotBookingCounts(): Promise<Record<number, number>> {
  const { data, error } = await supabase
    .from('orders')
    .select('pickup_slot_id, status')
    .not('pickup_slot_id', 'is', null)
    .neq('status', 'cancelled');

  if (error) {
    // Do not break slot display for students if RLS restricts reading others' orders
    return {};
  }

  const counts: Record<number, number> = {};
  for (const row of data ?? []) {
    const slotId = Number(row.pickup_slot_id);
    if (Number.isFinite(slotId)) {
      counts[slotId] = (counts[slotId] ?? 0) + 1;
    }
  }
  return counts;
}

export interface PickupSlotInput {
  slot_date: string;
  start_time: string;
  end_time: string;
  capacity: number;
  is_available: boolean;
}

export async function createPickupSlot(input: PickupSlotInput): Promise<PickupSlot> {
  const { data, error } = await supabase
    .from('pickup_slots')
    .insert({
      slot_date: input.slot_date,
      start_time: input.start_time,
      end_time: input.end_time,
      capacity: input.capacity,
      is_available: input.is_available,
    })
    .select('id, slot_date, start_time, end_time, capacity, is_available, created_at')
    .single();

  if (error) throw error;
  return data as PickupSlot;
}

export async function updatePickupSlot(
  id: number,
  input: Partial<PickupSlotInput>
): Promise<PickupSlot> {
  const { data, error } = await supabase
    .from('pickup_slots')
    .update(input)
    .eq('id', id)
    .select('id, slot_date, start_time, end_time, capacity, is_available, created_at')
    .single();

  if (error) throw error;
  return data as PickupSlot;
}

/* ---------------- ORDERS & RPCs ---------------- */

const ORDER_SELECT = `
  id,
  student_id,
  token_number,
  order_date,
  total_amount,
  payment_method,
  payment_status,
  status,
  created_at,
  updated_at,
  pickup_time,
  cancellation_reason,
  pickup_slot_id,
  order_type,
  scheduled_pickup_at,
  order_items (
    id,
    order_id,
    food_item_id,
    item_name,
    unit_price,
    quantity,
    subtotal
  ),
  pickup_slots (
    id,
    slot_date,
    start_time,
    end_time
  )
`;

export async function fetchStudentOrders(studentId: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_SELECT)
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as unknown as Order[];
}

export async function fetchAllOrders(): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_SELECT)
    .order('created_at', { ascending: false });

  if (error) throw error;

  const orders = (data ?? []) as unknown as Order[];
  if (orders.length === 0) return [];

  // Fetch matching student profiles separately so foreign-key naming differences never break queries
  const uniqueIds = Array.from(new Set(orders.map((o) => o.student_id).filter(Boolean)));
  if (uniqueIds.length === 0) return orders;

  const { data: profilesData } = await supabase
    .from('profiles')
    .select('id, full_name, student_id')
    .in('id', uniqueIds);

  const profileMap = new Map<string, Pick<Profile, 'id' | 'full_name' | 'student_id'>>();
  for (const p of profilesData ?? []) {
    profileMap.set(p.id as string, p as Pick<Profile, 'id' | 'full_name' | 'student_id'>);
  }

  return orders.map((order) => ({
    ...order,
    profiles: profileMap.get(order.student_id) ?? null,
  }));
}

export async function fetchOrderById(orderId: string): Promise<Order | null> {
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_SELECT)
    .eq('id', orderId)
    .maybeSingle();

  if (error) throw error;
  return data as unknown as Order | null;
}

export async function placeOrderRpc(params: {
  items: PlaceOrderItemPayload[];
  paymentMethod: PaymentMethod;
  orderType: OrderType;
  pickupSlotId: number | null;
}): Promise<PlaceOrderResult> {
  const { data, error } = await supabase.rpc('place_order', {
    p_items: params.items,
    p_payment_method: params.paymentMethod,
    p_order_type: params.orderType,
    p_pickup_slot_id: params.orderType === 'preorder' ? params.pickupSlotId : null,
  });

  if (error) throw error;

  const row = Array.isArray(data) ? data[0] : data;

  if (!row || typeof row !== 'object') {
    if (typeof row === 'string' || typeof row === 'number') {
      const fetched = await fetchOrderById(String(row));
      if (fetched) {
        return {
          order_id: fetched.id,
          token_number: fetched.token_number,
          total_amount: Number(fetched.total_amount),
          order_type: fetched.order_type,
          payment_method: fetched.payment_method,
          status: fetched.status,
          scheduled_pickup_at: fetched.scheduled_pickup_at,
          pickup_slot_id: fetched.pickup_slot_id,
          pickup_time: fetched.pickup_time,
        };
      }
    }
    throw new Error('Order response from server was incomplete. Please check My Orders.');
  }

  const record = row as Record<string, unknown>;
  const orderId = String(record.order_id ?? record.id ?? '');

  if (
    orderId &&
    (record.token_number === undefined || record.total_amount === undefined)
  ) {
    const fetched = await fetchOrderById(orderId);
    if (fetched) {
      return {
        order_id: fetched.id,
        token_number: fetched.token_number,
        total_amount: Number(fetched.total_amount),
        order_type: fetched.order_type,
        payment_method: fetched.payment_method,
        status: fetched.status,
        scheduled_pickup_at: fetched.scheduled_pickup_at,
        pickup_slot_id: fetched.pickup_slot_id,
        pickup_time: fetched.pickup_time,
      };
    }
  }

  return {
    order_id: orderId,
    token_number: (record.token_number as number | string) ?? '',
    total_amount: Number(record.total_amount ?? 0),
    order_type: (record.order_type as OrderType) ?? params.orderType,
    payment_method: (record.payment_method as PaymentMethod) ?? params.paymentMethod,
    status: (record.status as OrderStatus) ?? 'placed',
    scheduled_pickup_at: (record.scheduled_pickup_at as string | null) ?? null,
    pickup_slot_id:
      record.pickup_slot_id !== undefined && record.pickup_slot_id !== null
        ? Number(record.pickup_slot_id)
        : params.pickupSlotId,
    pickup_time: (record.pickup_time as string | null) ?? null,
  };
}

export async function cancelOrderRpc(orderId: string, reason: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_order', {
    p_order_id: orderId,
    p_reason: reason.trim() || 'Cancelled by student',
  });

  if (error) throw error;
}

export async function updateOrderStatusRpc(
  orderId: string,
  newStatus: OrderStatus
): Promise<void> {
  const { error } = await supabase.rpc('update_order_status', {
    p_order_id: orderId,
    p_new_status: newStatus,
  });

  if (error) throw error;
}

/* ---------------- NOTIFICATIONS ---------------- */

export async function fetchNotifications(userId: string): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('id, user_id, order_id, title, message, is_read, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as AppNotification[];
}

export async function markNotificationRead(notificationId: string | number): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);

  if (error) throw error;
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) throw error;
}

/* ---------------- FEEDBACK ---------------- */

export async function submitFeedback(input: {
  student_id: string;
  category: FeedbackCategory;
  rating: number;
  message: string | null;
  order_id: string | null;
}): Promise<Feedback> {
  const { data, error } = await supabase
    .from('feedback')
    .insert({
      student_id: input.student_id,
      category: input.category,
      rating: input.rating,
      message: input.message?.trim() || null,
      order_id: input.order_id || null,
    })
    .select('id, student_id, category, rating, message, created_at, order_id')
    .single();

  if (error) throw error;
  return data as Feedback;
}

export async function fetchAllFeedback(): Promise<Feedback[]> {
  const { data, error } = await supabase
    .from('feedback')
    .select('id, student_id, category, rating, message, created_at, order_id')
    .order('created_at', { ascending: false });

  if (error) throw error;
  const rows = (data ?? []) as Feedback[];
  if (rows.length === 0) return [];

  const studentIds = Array.from(new Set(rows.map((r) => r.student_id).filter(Boolean)));
  const orderIds = Array.from(
    new Set(rows.map((r) => r.order_id).filter((id): id is string => Boolean(id)))
  );

  const [profilesRes, ordersRes] = await Promise.all([
    studentIds.length > 0
      ? supabase.from('profiles').select('id, full_name, student_id').in('id', studentIds)
      : Promise.resolve({ data: [] as unknown[] }),
    orderIds.length > 0
      ? supabase.from('orders').select('id, token_number, order_date').in('id', orderIds)
      : Promise.resolve({ data: [] as unknown[] }),
  ]);

  const profileMap = new Map<string, Pick<Profile, 'full_name' | 'student_id'>>();
  for (const p of (profilesRes.data ?? []) as Array<Record<string, unknown>>) {
    profileMap.set(String(p.id), {
      full_name: (p.full_name as string | null) ?? null,
      student_id: (p.student_id as string | null) ?? null,
    });
  }

  const orderMap = new Map<string, Pick<Order, 'id' | 'token_number' | 'order_date'>>();
  for (const o of (ordersRes.data ?? []) as Array<Record<string, unknown>>) {
    orderMap.set(String(o.id), {
      id: String(o.id),
      token_number: (o.token_number as number | string) ?? '',
      order_date: String(o.order_date ?? ''),
    });
  }

  return rows.map((row) => ({
    ...row,
    profiles: profileMap.get(row.student_id) ?? null,
    orders: row.order_id ? orderMap.get(row.order_id) ?? null : null,
  }));
}
