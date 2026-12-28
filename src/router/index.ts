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
import AdminLoginPage from '@/pages/admin/AdminLoginPage.vue'
import AdminLayout from '@/pages/admin/AdminLayout.vue'
import AdminAnalyticsView from '@/pages/admin/AdminAnalyticsView.vue'
import AdminUsersView from '@/pages/admin/AdminUsersView.vue'
import AdminVaultsView from '@/pages/admin/AdminVaultsView.vue'
import AdminPricingView from '@/pages/admin/AdminPricingView.vue'
import AdminFeedSharingView from '@/pages/admin/AdminFeedSharingView.vue'
import AdminSecurityLogsView from '@/pages/admin/AdminSecurityLogsView.vue'
import AdminPoliciesView from '@/pages/admin/AdminPoliciesView.vue'
import AdminAdminsView from '@/pages/admin/AdminAdminsView.vue'
import { isGuestModeActive } from '@/composables/useVaultStore'
import { api, getAuthToken, setAuthToken, USE_BACKEND } from '@/services/api'
import { adminApi, getAdminToken, setAdminToken } from '@/services/adminApi'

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
      path: '/admin/v1/login',
      name: 'admin-login',
      component: AdminLoginPage,
    },
    {
      path: '/admin/v1',
      component: AdminLayout,
      children: [
        {
          path: '',
          name: 'admin-analytics',
          component: AdminAnalyticsView,
        },
        {
          path: 'analytics',
          redirect: '/admin/v1',
        },
        {
          path: 'docs',
          redirect: '/admin/v1',
        },
        {
          path: 'users',
          name: 'admin-users',
          component: AdminUsersView,
        },
        {
          path: 'vaults',
          name: 'admin-vaults',
          component: AdminVaultsView,
        },
        {
          path: 'feed-sharing',
          name: 'admin-feed-sharing',
          component: AdminFeedSharingView,
        },
        {
          path: 'security',
          name: 'admin-security',
          component: AdminSecurityLogsView,
        },
        {
          path: 'pricing',
          name: 'admin-pricing',
          component: AdminPricingView,
        },
        {
          path: 'policies',
          name: 'admin-policies',
          component: AdminPoliciesView,
        },
        {
          path: 'admins',
          name: 'admin-admins',
          component: AdminAdminsView,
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
let verifiedAdminToken: string | null = null

async function hasActiveAdminSession(): Promise<boolean> {
  const token = getAdminToken()
  if (!token) {
    verifiedAdminToken = null
    return false
  }
  if (verifiedAdminToken === token) {
    return true
  }
  try {
    await adminApi.me()
    verifiedAdminToken = token
    return true
  } catch {
    setAdminToken(null)
    verifiedAdminToken = null
    return false
  }
}

async function hasActiveVerifiedSession(): Promise<boolean> {
  if (isGuestModeActive()) {
    return true
  }

  const token = getAuthToken()
  if (!token) {
    verifiedSessionToken = null
    return false
  }

  if (!USE_BACKEND) {
    return true
  }

  if (verifiedSessionToken === token) {
    return true
  }

  try {
    const res = await api.me()
    if (!res.user?.emailVerified) {
      setAuthToken(null)
      verifiedSessionToken = null
      return false
    }
    verifiedSessionToken = token
    return true
  } catch {
    setAuthToken(null)
    verifiedSessionToken = null
    return false
  }
}

// Auto-redirect active sessions to /dashboard on reopen, and gate /dashboard & /admin/v1
router.beforeEach(async (to) => {
  if (to.path.startsWith('/admin/v1')) {
    if (to.path === '/admin/v1/login') {
      if (await hasActiveAdminSession()) {
        return { path: '/admin/v1' }
      }
      return true
    }

    if (!(await hasActiveAdminSession())) {
      return { path: '/admin/v1/login' }
    }
    return true
  }

  const isEntryPublicPage =
    (to.path === '/' && !to.query.home) ||
    to.path === '/forgot-password' ||
    (to.path === '/signup' && !to.query.plan && !to.query.redirect)

  if (isEntryPublicPage) {
    if (await hasActiveVerifiedSession()) {
      return { path: '/dashboard' }
    }
    return true
  }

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
