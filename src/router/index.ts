import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import LandingPage from '@/pages/LandingPage.vue'
import SignUpPage from '@/pages/SignUpPage.vue'
import ForgotPasswordPage from '@/pages/ForgotPasswordPage.vue'
import CheckoutPage from '@/pages/CheckoutPage.vue'
import DownloadPage from '@/pages/DownloadPage.vue'
import DashboardPage from '@/pages/DashboardPage.vue'
import LibraryView from '@/pages/dashboard/LibraryView.vue'
import MemoryFeedView from '@/pages/dashboard/MemoryFeedView.vue'
import VaultBoardView from '@/pages/dashboard/VaultBoardView.vue'
import RecallView from '@/pages/dashboard/RecallView.vue'
import CollectionsView from '@/pages/dashboard/CollectionsView.vue'
import ConnectionsView from '@/pages/dashboard/ConnectionsView.vue'
import ResurfacingView from '@/pages/dashboard/ResurfacingView.vue'
import SettingsView from '@/pages/dashboard/SettingsView.vue'
import VaultBookView from '@/pages/dashboard/VaultBookView.vue'
import LocalFilesMonitorView from '@/pages/dashboard/LocalFilesMonitorView.vue'
import ComputerExplorerView from '@/pages/dashboard/ComputerExplorerView.vue'
import VaultAiView from '@/pages/dashboard/VaultAiView.vue'
import { isGuestModeActive } from '@/composables/useVaultStore'
import { api, getAuthToken, setAuthToken, USE_BACKEND } from '@/services/api'

const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:'

const router = createRouter({
  history: isFileProtocol
    ? createWebHashHistory()
    : createWebHistory(import.meta.env.VITE_BASE_URL),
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
      path: '/checkout',
      name: 'checkout',
      component: CheckoutPage,
    },
    {
      path: '/download',
      name: 'download',
      component: DownloadPage,
    },
    {
      path: '/dashboard',
      component: DashboardPage,
      children: [
        {
          path: '',
          name: 'dashboard-feed',
          component: MemoryFeedView,
        },
        {
          path: 'feed',
          redirect: '/dashboard',
        },
        {
          path: 'library',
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
          path: 'local-files',
          name: 'dashboard-local-files',
          component: LocalFilesMonitorView,
        },
        {
          path: 'my-computer',
          name: 'dashboard-my-computer',
          component: ComputerExplorerView,
        },
        {
          path: 'ai',
          name: 'dashboard-ai',
          component: VaultAiView,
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

let verifiedSessionToken: string | null = null

// Gate all /dashboard routes: allow verified signed-in accounts OR offline-first Guest Mode
router.beforeEach(async (to) => {
  if (to.path.startsWith('/dashboard') && USE_BACKEND) {
    if (isGuestModeActive()) {
      return true
    }

    const token = getAuthToken()
    if (!token) {
      verifiedSessionToken = null
      return { path: '/signup', query: { redirect: to.fullPath, reason: 'auth_required' } }
    }

    // Verify token authenticity against the Pure PHP backend once per session
    if (verifiedSessionToken !== token) {
      try {
        const res = await api.me()
        if (!res.user?.emailVerified) {
          setAuthToken(null)
          verifiedSessionToken = null
          return { path: '/signup', query: { redirect: to.fullPath, reason: 'verify_required' } }
        }
        verifiedSessionToken = token
      } catch {
        setAuthToken(null)
        verifiedSessionToken = null
        return { path: '/signup', query: { redirect: to.fullPath, reason: 'auth_required' } }
      }
    }
  }
  return true
})

export default router
