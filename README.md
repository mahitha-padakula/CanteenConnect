# Smart Campus Canteen

A responsive campus food ordering, advance pre-ordering, token tracking, and staff operations web application built with **React, TypeScript, Vite, Tailwind CSS, React Router, Recharts, and Supabase**.

## Existing Supabase Integration

This app connects directly to your existing Supabase project—it does **not** recreate, rename, delete, or alter any tables, policies, triggers, or RPC functions.

Tables used:
- `profiles` (`id`, `full_name`, `role`, `created_at`, `student_id`)
- `menu_items` (`id`, `name`, `description`, `price`, `image_url`, `stock_quantity`, `is_available`, `created_at`, `category`, `is_enabled`)
- `orders` (`id`, `student_id`, `token_number`, `order_date`, `total_amount`, `payment_method`, `payment_status`, `status`, `created_at`, `updated_at`, `pickup_time`, `cancellation_reason`, `pickup_slot_id`, `order_type`, `scheduled_pickup_at`)
- `order_items` (`id`, `order_id`, `food_item_id`, `item_name`, `unit_price`, `quantity`, `subtotal`)
- `pickup_slots` (`id`, `slot_date`, `start_time`, `end_time`, `capacity`, `is_available`, `created_at`)
- `notifications` (`id`, `user_id`, `order_id`, `title`, `message`, `is_read`, `created_at`)
- `feedback` (`id`, `student_id`, `category`, `rating`, `message`, `created_at`, `order_id`)

RPC functions called:
- `place_order(p_items, p_payment_method, p_order_type, p_pickup_slot_id)`
- `cancel_order(p_order_id, p_reason)`
- `update_order_status(p_order_id, p_new_status)`

## Environment Variables

Copy `.env.example` to `.env` and fill in your existing Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key
```

> **Security note:** Never place a Supabase `service_role` or secret key in `.env` or frontend code.

## Running Locally

```bash
npm install
npm run dev
```

Build and verify for production:

```bash
npm run lint
npm run build
```

## Deploying to GitHub & Vercel

1. Push this repository to GitHub (`.env` is gitignored so credentials are not committed).
2. Import the GitHub repository into [Vercel](https://vercel.com/new).
3. Framework Preset will be detected as **Vite** (`npm run build`, output `dist`).
4. Go to **Project Settings → Environment Variables** in Vercel and add:
   - `VITE_SUPABASE_URL` — your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` — your Supabase Publishable / Anon key
5. Click **Deploy** (or **Redeploy** if you added variables after the first import).

`vercel.json` is already included with SPA rewrite rules so refreshing nested routes like `/student/menu` or `/staff/orders` never returns a 404.
