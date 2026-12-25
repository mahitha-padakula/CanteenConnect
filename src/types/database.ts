export type UserRole = 'student' | 'staff';

export type MenuCategory = 'breakfast' | 'lunch' | 'snacks' | 'beverages' | 'other';

export type PaymentMethod = 'upi' | 'cash';

export type PaymentStatus = 'pending' | 'paid';

export type OrderType = 'immediate' | 'preorder';

export type OrderStatus =
  | 'placed'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'collected'
  | 'not_collected'
  | 'cancelled';

export type FeedbackCategory = 'taste' | 'cleanliness' | 'packaging' | 'general';

export interface Profile {
  id: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
  student_id: string | null;
}

export interface MenuItem {
  id: number;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  stock_quantity: number;
  is_available: boolean;
  created_at: string;
  category: MenuCategory;
  is_enabled: boolean;
}

export interface OrderItem {
  id: number;
  order_id: string;
  food_item_id: number;
  item_name: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
}

export interface PickupSlot {
  id: number;
  slot_date: string;
  start_time: string;
  end_time: string;
  capacity: number;
  is_available: boolean;
  created_at: string;
}

export interface Order {
  id: string;
  student_id: string;
  token_number: number | string;
  order_date: string;
  total_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
  pickup_time: string | null;
  cancellation_reason: string | null;
  pickup_slot_id: number | null;
  order_type: OrderType;
  scheduled_pickup_at: string | null;
  order_items?: OrderItem[];
  profiles?: Pick<Profile, 'id' | 'full_name' | 'student_id'> | null;
  pickup_slots?: Pick<PickupSlot, 'id' | 'slot_date' | 'start_time' | 'end_time'> | null;
}

export interface Feedback {
  id: string | number;
  student_id: string;
  category: FeedbackCategory;
  rating: number;
  message: string | null;
  created_at: string;
  order_id: string | null;
  profiles?: Pick<Profile, 'full_name' | 'student_id'> | null;
  orders?: Pick<Order, 'id' | 'token_number' | 'order_date'> | null;
}

export interface AppNotification {
  id: string | number;
  user_id: string;
  order_id: string | null;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface DailyTokenCounter {
  token_date: string;
  last_token: number;
}

export interface PlaceOrderItemPayload {
  food_item_id: number;
  quantity: number;
}

export interface PlaceOrderResult {
  order_id: string;
  token_number: number | string;
  total_amount: number;
  order_type: OrderType;
  payment_method: PaymentMethod;
  status: OrderStatus;
  scheduled_pickup_at: string | null;
  pickup_slot_id: number | null;
  pickup_time: string | null;
}

export interface CartItem {
  item: MenuItem;
  quantity: number;
}
