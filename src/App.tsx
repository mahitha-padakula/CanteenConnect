import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { AuthProvider, useAuth } from '@/src/contexts/AuthContext';
import { CartProvider } from '@/src/contexts/CartContext';
import { ToastProvider } from '@/src/contexts/ToastContext';
import { ConfigNotice } from '@/src/components/common/ConfigNotice';
import { ProtectedRoute } from '@/src/components/common/ProtectedRoute';
import { PageLoader } from '@/src/components/common/LoadingState';
import { StudentLayout } from '@/src/layouts/StudentLayout';
import { StaffLayout } from '@/src/layouts/StaffLayout';
import { LoginPage } from '@/src/pages/LoginPage';
import { LandingPage } from '@/src/pages/LandingPage';

import { StudentDashboard } from '@/src/pages/student/StudentDashboard';
import { MenuPage } from '@/src/pages/student/MenuPage';
import { CheckoutPage } from '@/src/pages/student/CheckoutPage';
import { OrderConfirmationPage } from '@/src/pages/student/OrderConfirmationPage';
import { MyOrdersPage } from '@/src/pages/student/MyOrdersPage';
import { OrderTrackingPage } from '@/src/pages/student/OrderTrackingPage';
import { NotificationsPage } from '@/src/pages/student/NotificationsPage';
import { FeedbackPage } from '@/src/pages/student/FeedbackPage';
import { ProfilePage } from '@/src/pages/student/ProfilePage';

import { StaffDashboard } from '@/src/pages/staff/StaffDashboard';
import { StaffOrdersPage } from '@/src/pages/staff/StaffOrdersPage';
import { MenuManagementPage } from '@/src/pages/staff/MenuManagementPage';
import { PickupSlotsPage } from '@/src/pages/staff/PickupSlotsPage';
import { AnalyticsPage } from '@/src/pages/staff/AnalyticsPage';
import { StaffFeedbackPage } from '@/src/pages/staff/StaffFeedbackPage';

function RootRedirect() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8FD]">
        <PageLoader label="Starting Smart Campus Canteen..." />
      </div>
    );
  }

  if (!user || !profile) {
    return <Navigate to="/" replace />;
  }

  return <Navigate to={profile.role === 'staff' ? '/staff' : '/student'} replace />;
}

function StudentShell() {
  return (
    <ProtectedRoute allowedRole="student">
      <StudentLayout>
        <Outlet />
      </StudentLayout>
    </ProtectedRoute>
  );
}

function StaffShell() {
  return (
    <ProtectedRoute allowedRole="staff">
      <StaffLayout>
        <Outlet />
      </StaffLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  if (!isSupabaseConfigured) {
    return <ConfigNotice />;
  }

  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage initialMode="login" />} />
              <Route path="/register" element={<LoginPage initialMode="register" />} />

              {/* Student Portal */}
              <Route path="/student" element={<StudentShell />}>
                <Route index element={<StudentDashboard />} />
                <Route path="menu" element={<MenuPage />} />
                <Route path="checkout" element={<CheckoutPage />} />
                <Route path="order-confirmation" element={<OrderConfirmationPage />} />
                <Route path="orders" element={<MyOrdersPage />} />
                <Route path="orders/:orderId" element={<OrderTrackingPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="feedback" element={<FeedbackPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>

              {/* Staff Operations Console */}
              <Route path="/staff" element={<StaffShell />}>
                <Route index element={<StaffDashboard />} />
                <Route path="orders" element={<StaffOrdersPage />} />
                <Route path="menu" element={<MenuManagementPage />} />
                <Route path="slots" element={<PickupSlotsPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="feedback" element={<StaffFeedbackPage />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<RootRedirect />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
