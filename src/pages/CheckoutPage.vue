<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Lock,
  Mail,
  ShieldCheck,
  UserRound,
} from 'lucide-vue-next'
import BrandLogo from '@/components/navbar/BrandLogo.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import SignInModal from '@/components/auth/SignInModal.vue'
import mainLogo from '@/assets/logo/main_logo.png'
import { useVaultStore, VAULT_PLANS } from '@/composables/useVaultStore'
import { useToast } from '@/composables/useToast'
import type { VaultPlanId } from '@/@types/vault'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const {
  isAuthenticated,
  isGuestMode,
  userName,
  userEmail,
  userAvatar,
  currentPlanId,
  upgradePlan,
  triggerVaultOpening,
} = useVaultStore()

function parsePlanQuery(raw: unknown): VaultPlanId {
  const val = typeof raw === 'string' ? raw.toLowerCase() : ''
  if (val === 'plus' || val === 'max' || val === 'free') return val
  return 'plus'
}

function parseBillingQuery(raw: unknown): 'monthly' | 'yearly' {
  return raw === 'yearly' ? 'yearly' : 'monthly'
}

const selectedPlanId = ref<VaultPlanId>(parsePlanQuery(route.query.plan))
const billingCycle = ref<'monthly' | 'yearly'>(parseBillingQuery(route.query.billing))
const paymentMethod = ref<'ewallet' | 'card' | 'paypal'>('ewallet')

// Account / Billing form fields
const billingEmail = ref(isAuthenticated.value && !isGuestMode.value ? userEmail.value : '')
const billingName = ref(isAuthenticated.value && !isGuestMode.value ? userName.value : '')
const cardNumber = ref('')
const cardExpiry = ref('')
const cardCvc = ref('')

const isSignInOpen = ref(false)
const isProcessing = ref(false)
const checkoutError = ref<string | null>(null)
const completedOrderId = ref<string | null>(null)

const isSignedInAccount = computed(() => isAuthenticated.value && !isGuestMode.value)
const activePlan = computed(() => VAULT_PLANS[selectedPlanId.value])
const isPaidPlan = computed(() => selectedPlanId.value !== 'free')

const planChoices: VaultPlanId[] = ['free', 'plus', 'max']

watch(
  () => [route.query.plan, route.query.billing],
  ([p, b]) => {
    if (p) selectedPlanId.value = parsePlanQuery(p)
    if (b) billingCycle.value = parseBillingQuery(b)
  },
)

watch(isSignedInAccount, (signedIn) => {
  if (signedIn) {
    billingEmail.value = userEmail.value
    billingName.value = userName.value
    checkoutError.value = null
  }
})

// Format card number with spaces (0000 0000 0000 0000)
watch(cardNumber, (val) => {
  const digits = val.replace(/\D/g, '').slice(0, 16)
  const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ')
  if (formatted !== val) cardNumber.value = formatted
})

watch(cardExpiry, (val) => {
  const digits = val.replace(/\D/g, '').slice(0, 4)
  const formatted = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
  if (formatted !== val) cardExpiry.value = formatted
})

watch(cardCvc, (val) => {
  const digits = val.replace(/\D/g, '').slice(0, 4)
  if (digits !== val) cardCvc.value = digits
})

const VAT_RATE = 0.12

function formatPeso(amount: number): string {
  return `₱${amount.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

const subtotalAmount = computed(() => {
  if (selectedPlanId.value === 'free') return 0
  if (selectedPlanId.value === 'plus') {
    return billingCycle.value === 'yearly' ? 1290 : 129
  }
  return billingCycle.value === 'yearly' ? 2990 : 299
})

const vatAmount = computed(() => Math.round(subtotalAmount.value * VAT_RATE * 100) / 100)
const totalAmount = computed(() => Math.round((subtotalAmount.value + vatAmount.value) * 100) / 100)

const subtotalLabel = computed(() => formatPeso(subtotalAmount.value))
const vatLabel = computed(() => formatPeso(vatAmount.value))
const amountDueLabel = computed(() => formatPeso(totalAmount.value))

const yearlySavingsLabel = computed(() => {
  if (billingCycle.value !== 'yearly' || !isPaidPlan.value) return null
  return selectedPlanId.value === 'plus' ? '₱258 saved (2 months free)' : '₱598 saved (2 months free)'
})

function selectPlan(id: VaultPlanId) {
  selectedPlanId.value = id
  checkoutError.value = null
  router.replace({ query: { ...route.query, plan: id, billing: billingCycle.value } })
}

function setBillingCycle(cycle: 'monthly' | 'yearly') {
  billingCycle.value = cycle
  router.replace({ query: { ...route.query, plan: selectedPlanId.value, billing: cycle } })
}

function goBack() {
  if (route.query.source === 'signup') {
    router.replace('/dashboard')
    return
  }
  if (isAuthenticated.value) {
    router.push('/dashboard/settings?tab=billing')
  } else {
    router.push('/#pricing')
  }
}

function goCreateAccountWithPlan() {
  router.push({
    path: '/signup',
    query: { plan: selectedPlanId.value, billing: billingCycle.value, redirect: `/checkout?plan=${selectedPlanId.value}&billing=${billingCycle.value}` },
  })
}

async function handleCompleteCheckout() {
  checkoutError.value = null

  // Web-standard: require a connected account so subscription is tied to a real user
  if (!isSignedInAccount.value) {
    checkoutError.value =
      'Sign in or create your WhatWasIT? account above so we can link this subscription directly to your Vault.'
    return
  }

  // Validate card fields only when Credit / Debit Card is selected
  if (isPaidPlan.value && paymentMethod.value === 'card') {
    if (cardNumber.value.replace(/\D/g, '').length < 13) {
      checkoutError.value = 'Enter a valid card number.'
      return
    }
    if (!/^\d{2}\/\d{2}$/.test(cardExpiry.value)) {
      checkoutError.value = 'Enter card expiry in MM/YY format.'
      return
    }
    if (cardCvc.value.length < 3) {
      checkoutError.value = 'Enter a valid 3 or 4 digit CVC.'
      return
    }
  }

  isProcessing.value = true
  try {
    await new Promise((r) => setTimeout(r, 650))
    upgradePlan(selectedPlanId.value)
    completedOrderId.value = `WWI-${Date.now().toString().slice(-6)}`
    toast.success(`${activePlan.value.name} is now active on your account!`, 'Subscription Updated')
    // Automatically redirect to /dashboard cleanly without ever going back to /signup
    setTimeout(() => {
      if (completedOrderId.value) {
        openVaultAfterCheckout()
      }
    }, 1800)
  } finally {
    isProcessing.value = false
  }
}

function openVaultAfterCheckout() {
  completedOrderId.value = null
  triggerVaultOpening(`Welcome to ${activePlan.value.name}, ${userName.value}`)
  router.replace('/dashboard')
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900">
    <!-- Top Checkout Header with Brand Logo -->
    <header class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
        <div class="flex shrink-0 items-center justify-start">
          <BaseButton variant="ghost" size="sm" class="shrink-0 whitespace-nowrap !px-2 sm:!px-3" @click="goBack">
            <ArrowLeft class="h-4 w-4" />
            <span class="hidden sm:inline">Back</span>
          </BaseButton>
        </div>

        <div class="flex min-w-0 items-center justify-center">
          <div class="origin-center scale-90 sm:scale-100">
            <BrandLogo href="/" :show-tagline="false" />
          </div>
        </div>

        <div class="flex shrink-0 items-center justify-end gap-2">
          <div
            v-if="isSignedInAccount"
            class="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-2 py-1 text-xs font-semibold text-emerald-800 sm:gap-2 sm:px-2.5"
          >
            <img
              v-if="userAvatar"
              :src="userAvatar"
              :alt="userName"
              referrerpolicy="no-referrer"
              class="h-5 w-5 shrink-0 rounded-full object-cover"
            />
            <span class="max-w-[78px] truncate sm:max-w-[120px]">{{ userName }}</span>
          </div>
          <BaseButton v-else variant="secondary" size="sm" class="shrink-0 whitespace-nowrap" @click="isSignInOpen = true">
            <UserRound class="h-3.5 w-3.5 shrink-0 text-brand-indigo" />
            <span>Sign In</span>
          </BaseButton>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <!-- ==================== COMPLETED RECEIPT STATE ==================== -->
      <section
        v-if="completedOrderId"
        class="mx-auto max-w-xl rounded-3xl border border-emerald-200/90 bg-white p-8 text-center shadow-[0_24px_60px_-20px_rgba(15,23,42,0.2)]"
      >
        <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
          <CheckCircle2 class="h-7 w-7" />
        </div>
        <h1 class="font-display mt-4 text-2xl font-extrabold text-slate-950">
          {{ activePlan.name }} Activated!
        </h1>
        <p class="mt-1.5 text-sm text-slate-500">
          Linked to <strong class="text-slate-800">{{ userEmail }}</strong> · Receipt
          <span class="font-mono font-bold text-brand-deep">{{ completedOrderId }}</span>
        </p>

        <div class="mt-6 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-left text-xs">
          <div class="flex items-center justify-between py-1">
            <span class="text-slate-500">Plan</span>
            <span class="font-bold text-slate-900">{{ activePlan.name }} ({{ billingCycle }})</span>
          </div>
          <div class="flex items-center justify-between py-1">
            <span class="text-slate-500">Cloud Storage</span>
            <span class="font-bold text-slate-900">{{ activePlan.quotaLabel }}</span>
          </div>
          <div class="flex items-center justify-between py-1">
            <span class="text-slate-500">Subtotal</span>
            <span class="font-semibold text-slate-800">{{ subtotalLabel }}</span>
          </div>
          <div class="flex items-center justify-between py-1">
            <span class="text-slate-500">VAT (12%)</span>
            <span class="font-semibold text-slate-800">{{ vatLabel }}</span>
          </div>
          <div class="flex items-center justify-between border-t border-slate-200/80 pt-2 mt-1">
            <span class="font-bold text-slate-700">Total Paid</span>
            <span class="font-display text-base font-extrabold text-brand-deep">{{ amountDueLabel }}</span>
          </div>
        </div>

        <div class="mt-6 flex flex-wrap justify-center gap-3">
          <BaseButton variant="primary" size="lg" @click="openVaultAfterCheckout">
            <span>Open My Vault</span>
            <ArrowRight class="h-4 w-4" />
          </BaseButton>
        </div>
      </section>

      <!-- ==================== TWO-COLUMN SUBSCRIPTION CHECKOUT ==================== -->
      <div v-else class="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_400px]">
        <!-- LEFT: Account Connection + Plan Switcher + Payment Details -->
        <div class="space-y-6">
          <div>
            <p class="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-brand-indigo uppercase">
              <Lock class="h-3.5 w-3.5" />
              <span>Secure Subscription Checkout</span>
            </p>
            <h1 class="font-display mt-1.5 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Complete your {{ activePlan.name }} setup
            </h1>
          </div>

          <!-- Inline Error Alert -->
          <div
            v-if="checkoutError"
            role="alert"
            class="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"
          >
            {{ checkoutError }}
          </div>

          <!-- Step 1: Connect Your Account (Web-standard public checkout account binding) -->
          <section class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
            <div class="flex items-center justify-between gap-2">
              <h2 class="font-display text-sm font-extrabold text-slate-950">
                1. Account Connection
              </h2>
              <span
                class="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                :class="
                  isSignedInAccount
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                "
              >
                {{ isSignedInAccount ? 'Connected' : 'Sign In Required' }}
              </span>
            </div>

            <!-- Already Signed In -->
            <div
              v-if="isSignedInAccount"
              class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/45 p-4"
            >
              <div class="flex items-center gap-3">
                <span
                  class="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-deep to-brand-purple font-display text-sm font-extrabold text-white"
                >
                  <img
                    v-if="userAvatar"
                    :src="userAvatar"
                    :alt="userName"
                    referrerpolicy="no-referrer"
                    class="h-full w-full object-cover"
                  />
                  <span v-else>{{ userName.charAt(0).toUpperCase() }}</span>
                </span>
                <div>
                  <p class="text-sm font-bold text-slate-950">{{ userName }}</p>
                  <p class="text-xs text-slate-500">{{ userEmail }}</p>
                </div>
              </div>

              <span class="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                <CheckCircle2 class="h-4 w-4" />
                <span>Ready to upgrade</span>
              </span>
            </div>

            <!-- Not Signed In (or Guest) -->
            <div v-else class="mt-4 space-y-4">
              <p class="text-xs leading-relaxed text-slate-500">
                Connect your WhatWasIT? account so your {{ activePlan.name }} storage and Cloud Smart AI sync immediately across your devices.
              </p>

              <div class="flex flex-wrap gap-2.5">
                <BaseButton variant="primary" size="md" @click="isSignInOpen = true">
                  <UserRound class="h-4 w-4" />
                  <span>Sign In to Existing Account</span>
                </BaseButton>
                <BaseButton variant="secondary" size="md" @click="goCreateAccountWithPlan">
                  <Mail class="h-4 w-4 text-slate-500" />
                  <span>Create New Account</span>
                </BaseButton>
              </div>
            </div>
          </section>

          <!-- Step 2: Confirm Plan & Billing Cycle -->
          <section class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <h2 class="font-display text-sm font-extrabold text-slate-950">
                2. Selected Plan &amp; Billing
              </h2>

              <!-- Monthly / Yearly Switch -->
              <div class="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  class="cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition-all"
                  :class="billingCycle === 'monthly' ? 'bg-white text-slate-950 shadow-2xs' : 'text-slate-500'"
                  @click="setBillingCycle('monthly')"
                >
                  Monthly
                </button>
                <button
                  type="button"
                  class="cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition-all"
                  :class="billingCycle === 'yearly' ? 'bg-white text-slate-950 shadow-2xs' : 'text-slate-500'"
                  @click="setBillingCycle('yearly')"
                >
                  Yearly (-17%)
                </button>
              </div>
            </div>

            <!-- Standard Radio Plan Selection -->
            <div class="mt-4 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Select plan">
              <button
                v-for="pid in planChoices"
                :key="pid"
                type="button"
                role="radio"
                :aria-checked="selectedPlanId === pid"
                class="flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition-colors"
                :class="
                  selectedPlanId === pid
                    ? 'border-brand-indigo bg-indigo-50/35 ring-1 ring-brand-indigo'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                "
                @click="selectPlan(pid)"
              >
                <div class="flex w-full items-center justify-between gap-2">
                  <span
                    class="flex h-4 w-4 items-center justify-center rounded-full border"
                    :class="
                      selectedPlanId === pid
                        ? 'border-brand-indigo bg-brand-indigo'
                        : 'border-slate-300 bg-white'
                    "
                  >
                    <span v-if="selectedPlanId === pid" class="h-1.5 w-1.5 rounded-full bg-white" />
                  </span>

                  <span
                    v-if="currentPlanId === pid && isSignedInAccount"
                    class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                  >
                    Current
                  </span>
                </div>

                <p class="mt-3 text-sm font-bold text-slate-950">{{ VAULT_PLANS[pid].name }}</p>
                <p class="mt-0.5 font-display text-lg font-extrabold text-slate-900">
                  {{ billingCycle === 'yearly' ? VAULT_PLANS[pid].yearlyPrice : VAULT_PLANS[pid].monthlyPrice }}
                  <span class="text-[11px] font-medium text-slate-400">/mo</span>
                </p>
                <p class="mt-1 text-[11px] font-medium text-slate-500">
                  {{ VAULT_PLANS[pid].quotaLabel }} Cloud Sync
                </p>
              </button>
            </div>
          </section>

          <!-- Step 3: Standard Radio Payment Method (No Custom Icons) -->
          <section
            v-if="isPaidPlan"
            class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6"
          >
            <h2 class="font-display text-sm font-extrabold text-slate-950">
              3. Payment Method
            </h2>

            <div class="mt-4 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200" role="radiogroup" aria-label="Payment method">
              <!-- Option 1: GCash / Maya -->
              <div :class="paymentMethod === 'ewallet' ? 'bg-slate-50/70' : 'bg-white'">
                <button
                  type="button"
                  role="radio"
                  :aria-checked="paymentMethod === 'ewallet'"
                  class="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left"
                  @click="paymentMethod = 'ewallet'"
                >
                  <div class="flex items-center gap-3">
                    <span
                      class="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                      :class="
                        paymentMethod === 'ewallet'
                          ? 'border-brand-indigo bg-brand-indigo'
                          : 'border-slate-300 bg-white'
                      "
                    >
                      <span v-if="paymentMethod === 'ewallet'" class="h-1.5 w-1.5 rounded-full bg-white" />
                    </span>
                    <div>
                      <p class="text-xs font-bold text-slate-900">GCash / Maya</p>
                      <p class="text-[11px] text-slate-500">Philippine e-wallet</p>
                    </div>
                  </div>
                  <span class="text-[11px] font-semibold text-slate-400">E-Wallet</span>
                </button>

                <div v-if="paymentMethod === 'ewallet'" class="border-t border-slate-200/70 px-4 py-3 text-xs text-slate-600">
                  You will be redirected to the GCash / Maya app to authorize your payment securely.
                </div>
              </div>

              <!-- Option 2: Credit or Debit Card -->
              <div :class="paymentMethod === 'card' ? 'bg-slate-50/70' : 'bg-white'">
                <button
                  type="button"
                  role="radio"
                  :aria-checked="paymentMethod === 'card'"
                  class="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left"
                  @click="paymentMethod = 'card'"
                >
                  <div class="flex items-center gap-3">
                    <span
                      class="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                      :class="
                        paymentMethod === 'card'
                          ? 'border-brand-indigo bg-brand-indigo'
                          : 'border-slate-300 bg-white'
                      "
                    >
                      <span v-if="paymentMethod === 'card'" class="h-1.5 w-1.5 rounded-full bg-white" />
                    </span>
                    <div>
                      <p class="text-xs font-bold text-slate-900">Credit or Debit Card</p>
                      <p class="text-[11px] text-slate-500">Visa, Mastercard, JCB</p>
                    </div>
                  </div>
                  <span class="text-[11px] font-semibold text-slate-400">Card</span>
                </button>

                <div v-if="paymentMethod === 'card'" class="space-y-3 border-t border-slate-200/70 px-4 pt-3 pb-4">
                  <BaseInput
                    id="checkout-card-number"
                    v-model="cardNumber"
                    label="Card Number"
                    type="text"
                    inputmode="numeric"
                  />
                  <div class="grid grid-cols-2 gap-3">
                    <BaseInput
                      id="checkout-card-expiry"
                      v-model="cardExpiry"
                      label="Expiry (MM/YY)"
                      type="text"
                      inputmode="numeric"
                    />
                    <BaseInput
                      id="checkout-card-cvc"
                      v-model="cardCvc"
                      label="CVC"
                      type="password"
                      inputmode="numeric"
                      :maxlength="4"
                    />
                  </div>
                </div>
              </div>

              <!-- Option 3: PayPal -->
              <div :class="paymentMethod === 'paypal' ? 'bg-slate-50/70' : 'bg-white'">
                <button
                  type="button"
                  role="radio"
                  :aria-checked="paymentMethod === 'paypal'"
                  class="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left"
                  @click="paymentMethod = 'paypal'"
                >
                  <div class="flex items-center gap-3">
                    <span
                      class="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                      :class="
                        paymentMethod === 'paypal'
                          ? 'border-brand-indigo bg-brand-indigo'
                          : 'border-slate-300 bg-white'
                      "
                    >
                      <span v-if="paymentMethod === 'paypal'" class="h-1.5 w-1.5 rounded-full bg-white" />
                    </span>
                    <div>
                      <p class="text-xs font-bold text-slate-900">PayPal</p>
                      <p class="text-[11px] text-slate-500">Pay with your PayPal account</p>
                    </div>
                  </div>
                  <span class="text-[11px] font-semibold text-slate-400">PayPal</span>
                </button>

                <div v-if="paymentMethod === 'paypal'" class="border-t border-slate-200/70 px-4 py-3 text-xs text-slate-600">
                  You will be redirected to PayPal to authorize your subscription after clicking Subscribe.
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- RIGHT: Sticky Order Summary Card with WhatWasIT? Logo -->
        <aside class="lg:sticky lg:top-24">
          <div class="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.22)]">
            <!-- Product & Logo Header -->
            <div class="flex items-center gap-3 border-b border-slate-100 pb-4">
              <img
                :src="mainLogo"
                alt="WhatWasIT? logo"
                class="h-11 w-11 rounded-2xl object-contain shadow-xs"
              />
              <div>
                <p class="font-display text-base font-extrabold text-slate-950">
                  {{ activePlan.name }}
                </p>
                <p class="text-xs font-semibold text-brand-indigo">
                  {{ activePlan.quotaLabel }} Cloud · {{ activePlan.deviceLimitLabel }}
                </p>
              </div>
            </div>

            <!-- Included Features -->
            <div class="mt-4">
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                What's Included
              </p>
              <ul class="mt-2.5 space-y-2">
                <li
                  v-for="feat in activePlan.features"
                  :key="feat"
                  class="flex items-start gap-2 text-xs text-slate-600"
                >
                  <Check class="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>{{ feat }}</span>
                </li>
              </ul>
            </div>

            <!-- Totals -->
            <div class="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs">
              <div class="flex items-center justify-between text-slate-500">
                <span>Billing cycle</span>
                <span class="font-semibold capitalize text-slate-800">{{ billingCycle }}</span>
              </div>
              <div class="flex items-center justify-between text-slate-500">
                <span>Subtotal</span>
                <span class="font-semibold text-slate-800">{{ subtotalLabel }}</span>
              </div>
              <div v-if="yearlySavingsLabel" class="flex items-center justify-between text-emerald-600">
                <span>Yearly discount</span>
                <span class="font-bold">{{ yearlySavingsLabel }}</span>
              </div>
              <div class="flex items-center justify-between text-slate-500">
                <span>VAT (12%)</span>
                <span class="font-semibold text-slate-800">{{ vatLabel }}</span>
              </div>
              <div class="flex items-baseline justify-between border-t border-slate-100 pt-3">
                <span class="text-sm font-bold text-slate-900">Total due today</span>
                <span class="font-display text-2xl font-extrabold text-slate-950">
                  {{ amountDueLabel }}
                </span>
              </div>
            </div>

            <!-- Primary Checkout CTA -->
            <div class="mt-5">
              <BaseButton
                variant="primary"
                size="lg"
                full-width
                :loading="isProcessing"
                @click="handleCompleteCheckout"
              >
                <span>
                  {{
                    isProcessing
                      ? paymentMethod === 'ewallet' && isPaidPlan
                        ? 'Redirecting to GCash / Maya...'
                        : paymentMethod === 'paypal' && isPaidPlan
                          ? 'Redirecting to PayPal...'
                          : 'Activating Plan...'
                      : !isPaidPlan
                        ? 'Activate Free Vault'
                        : paymentMethod === 'ewallet'
                          ? `Continue to GCash / Maya · ${amountDueLabel}`
                          : paymentMethod === 'paypal'
                            ? `Continue to PayPal · ${amountDueLabel}`
                            : `Pay ${amountDueLabel} & Subscribe`
                  }}
                </span>
                <ArrowRight v-if="!isProcessing" class="h-4 w-4" />
              </BaseButton>
            </div>

            <p class="mt-3.5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-400">
              <ShieldCheck class="h-3.5 w-3.5 text-emerald-500" />
              <span>SSL encrypted · Cancel anytime · Local storage stays free</span>
            </p>
          </div>
        </aside>
      </div>
    </main>

    <!-- In-Place Sign In Modal (stays on /checkout after signing in!) -->
    <SignInModal
      :open="isSignInOpen"
      @close="isSignInOpen = false"
      @signed-in="isSignInOpen = false"
      @switch-to-signup="goCreateAccountWithPlan"
    />
  </div>
</template>
