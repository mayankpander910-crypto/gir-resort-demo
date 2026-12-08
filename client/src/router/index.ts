import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: () => import('@/views/Home/HomeView.vue') },
  { path: '/about', name: 'about', component: () => import('@/views/About/AboutView.vue') },
  { path: '/rooms', name: 'rooms', component: () => import('@/views/Rooms/RoomsView.vue') },
  { path: '/rooms/:slug', name: 'room-details', component: () => import('@/views/RoomDetails/RoomDetailsView.vue'), props: true },
  { path: '/dining', name: 'dining', component: () => import('@/views/Dining/DiningView.vue') },
  { path: '/experiences', name: 'experiences', component: () => import('@/views/Experiences/ExperiencesView.vue') },
  { path: '/gallery', name: 'gallery', component: () => import('@/views/Gallery/GalleryView.vue') },
  { path: '/contact', name: 'contact', component: () => import('@/views/Contact/ContactView.vue') },
  { path: '/booking', name: 'booking', component: () => import('@/views/Booking/BookingView.vue') },
  { path: '/booking/confirmation/:reference', name: 'booking-confirmation', component: () => import('@/views/Booking/ConfirmationView.vue'), props: true },
  { path: '/booking/manage', name: 'booking-manage', component: () => import('@/views/Booking/ManageBookingView.vue') },
  { path: '/booking/history', name: 'booking-history', component: () => import('@/views/Booking/HistoryView.vue'), meta: { requiresAuth: true } },
  {
    path: '/admin/login', name: 'admin-login', component: () => import('@/views/Admin/LoginView.vue'),
  },
  {
    path: '/admin', component: () => import('@/views/Admin/AdminLayout.vue'), meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      { path: '', name: 'admin-dashboard', component: () => import('@/views/Admin/DashboardView.vue') },
      { path: 'rooms', name: 'admin-rooms', component: () => import('@/views/Admin/RoomsView.vue') },
      { path: 'bookings', name: 'admin-bookings', component: () => import('@/views/Admin/BookingsView.vue') },
      { path: 'payments', name: 'admin-payments', component: () => import('@/views/Admin/PaymentsView.vue') },
      { path: 'enquiries', name: 'admin-enquiries', component: () => import('@/views/Admin/EnquiriesView.vue') },
      { path: 'content', name: 'admin-content', component: () => import('@/views/Admin/ContentView.vue') },
    ],
  },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, _from, saved) {
    if (saved) return saved;
    if (to.hash) return { el: to.hash, behavior: 'smooth', top: 80 };
    return { top: 0 };
  },
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  if (!auth.initialized) await auth.fetchMe();
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'admin-login', query: { redirect: to.fullPath } };
  }
  if (to.meta.requiresAdmin && !auth.isAdmin) return { name: 'home' };
  return true;
});

export default router;
