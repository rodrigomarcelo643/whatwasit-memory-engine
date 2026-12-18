import { createRouter, createWebHistory } from 'vue-router'
import LandingPage from '@/pages/LandingPage.vue'
import SignUpPage from '@/pages/SignUpPage.vue'
import ForgotPasswordPage from '@/pages/ForgotPasswordPage.vue'
import DashboardPage from '@/pages/DashboardPage.vue'
import LibraryView from '@/pages/dashboard/LibraryView.vue'
import VaultBoardView from '@/pages/dashboard/VaultBoardView.vue'
import RecallView from '@/pages/dashboard/RecallView.vue'
import CollectionsView from '@/pages/dashboard/CollectionsView.vue'
import ConnectionsView from '@/pages/dashboard/ConnectionsView.vue'
import ResurfacingView from '@/pages/dashboard/ResurfacingView.vue'
import SettingsView from '@/pages/dashboard/SettingsView.vue'
import VaultBookView from '@/pages/dashboard/VaultBookView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.VITE_BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: LandingPage,
    },
    {
      path: '/signup',
      name: 'signup',
      component: SignUpPage,
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: ForgotPasswordPage,
    },
    {
      path: '/dashboard',
      component: DashboardPage,
      children: [
        {
          path: '',
          name: 'dashboard-library',
          component: LibraryView,
        },
        {
          path: 'space/:space',
          name: 'dashboard-space',
          component: LibraryView,
        },
        {
          path: 'vault-board',
          name: 'dashboard-vault-board',
          component: VaultBoardView,
        },
        {
          path: 'recall',
          name: 'dashboard-recall',
          component: RecallView,
        },
        {
          path: 'collections',
          name: 'dashboard-collections',
          component: CollectionsView,
        },
        {
          path: 'connections',
          name: 'dashboard-connections',
          component: ConnectionsView,
        },
        {
          path: 'resurfacing',
          name: 'dashboard-resurfacing',
          component: ResurfacingView,
        },
        {
          path: 'settings',
          name: 'dashboard-settings',
          component: SettingsView,
        },
        {
          path: 'book',
          name: 'dashboard-book',
          component: VaultBookView,
        },
        {
          path: 'book/:space',
          name: 'dashboard-book-space',
          component: VaultBookView,
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth', top: 72 }
    }
    return { top: 0, behavior: 'smooth' }
  },
})

export default router
