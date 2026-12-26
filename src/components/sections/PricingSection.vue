<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import type { PricingPlan } from '@/@types/landing'
import { ArrowRight, Check, Cloud, HardDrive, Info, ShieldCheck, Zap } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useScrollReveal } from '@/composables/useScrollReveal'

const router = useRouter()

function goToPlanCheckout(planId: string) {
  router.push({
    path: '/checkout',
    query: { plan: planId, billing: billingCycle.value },
  })
}

const sectionRef = ref<HTMLElement | null>(null)
useScrollReveal(sectionRef, { staggerStep: 0.08 })

const billingCycle = ref<'monthly' | 'yearly'>('monthly')

const plans: PricingPlan[] = [
  {
    id: 'free',
    name: 'Free Vault',
    tagline: 'Unlimited offline captures, Local AI & starter cloud sync.',
    monthlyPrice: '₱0',
    yearlyPrice: '₱0',
    storageBadge: '250 MB Free Cloud Sync',
    ctaLabel: 'Start Free',
    features: [
      'Unlimited local storage + Offline Guest Mode',
      'Local-First AI Assistant with Ctrl+V screenshot logging',
      'Local Vault auto-organizer & My Computer explorer',
      '4-digit Vault MPIN Lock & Memory Book compiler',
      '250 MB free cloud backup across up to 2 devices',
    ],
  },
  {
    id: 'plus',
    name: 'Vault Plus',
    tagline: 'Unlock Cloud Smart AI + 5 GB sync across all devices.',
    monthlyPrice: '₱129',
    yearlyPrice: '₱107',
    yearlyNote: 'Billed ₱1,290/year (2 months free)',
    storageBadge: '5 GB Cloud + Smart AI',
    popular: true,
    ctaLabel: 'Upgrade to Plus',
    features: [
      'Cloud Smart AI Boost for deeper recall & summaries',
      '5 GB cloud backup (~5,000 captures)',
      'Unlimited synced devices (Desktop, Android, Web)',
      'Original-quality photo & document backups',
      'Instant cross-device vault restore & sync toggle',
    ],
  },
  {
    id: 'max',
    name: 'Vault Max',
    tagline: 'For heavy photo libraries, study archives & power users.',
    monthlyPrice: '₱299',
    yearlyPrice: '₱249',
    yearlyNote: 'Billed ₱2,990/year (2 months free)',
    storageBadge: '20 GB Cloud + Vision AI',
    ctaLabel: 'Go 20 GB Max',
    features: [
      'Cloud Smart AI + multimodal screenshot insights',
      '20 GB cloud backup (~20,000 captures)',
      'Unlimited synced devices & priority sync',
      '30-day version history & trash recovery',
      'Memory Book exports & shared collections',
    ],
  },
]
</script>

<template>
  <section
    id="pricing"
    ref="sectionRef"
    class="relative scroll-mt-24 overflow-hidden border-t border-slate-200/70 bg-white py-20 sm:py-26"
  >
    <!-- Soft Brand Glow -->
    <div
      data-parallax="slow"
      aria-hidden="true"
      class="pointer-events-none absolute top-10 left-1/2 -z-0 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-brand-blue/10 via-brand-indigo/10 to-brand-purple/12 blur-3xl"
    />

    <div class="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <!-- Centered Header + Monthly/Yearly Toggle -->
      <div data-reveal class="mx-auto max-w-2xl text-center">
        <p
          class="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-brand-indigo uppercase"
        >
          <Cloud class="h-3.5 w-3.5" />
          <span>Simple Cloud Storage Pricing</span>
        </p>
        <h2
          class="font-display mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl"
        >
          Free offline forever.
          <span class="brand-gradient-text">Expand cloud from ₱129/mo.</span>
        </h2>
        <p class="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          Your device storage is always free and unlimited. Only upgrade if your synced cloud backup
          exceeds the free 250 MB limit.
        </p>

        <!-- Billing Cycle Switch -->
        <div
          class="mt-6 inline-flex items-center rounded-2xl border border-slate-200/90 bg-slate-50 p-1"
        >
          <button
            type="button"
            class="cursor-pointer rounded-xl px-4 py-1.5 text-xs font-bold transition-all"
            :class="
              billingCycle === 'monthly'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            "
            @click="billingCycle = 'monthly'"
          >
            Monthly
          </button>
          <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold transition-all"
            :class="
              billingCycle === 'yearly'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            "
            @click="billingCycle = 'yearly'"
          >
            <span>Yearly</span>
            <span
              class="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700"
            >
              Save 17%
            </span>
          </button>
        </div>
      </div>

      <!-- 3 Pricing Cards -->
      <div class="mt-12 grid gap-6 lg:grid-cols-3">
        <article
          v-for="plan in plans"
          :key="plan.id"
          data-reveal
          class="relative flex flex-col rounded-3xl border p-6 transition-all duration-300 sm:p-7"
          :class="
            plan.popular
              ? 'border-brand-indigo/50 bg-gradient-to-b from-indigo-50/45 via-white to-white shadow-[0_24px_55px_-22px_rgba(79,70,229,0.28)] ring-2 ring-brand-indigo/15'
              : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 hover:shadow-md'
          "
        >
          <!-- Top Row: Plan Name + Popular Badge -->
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-display text-lg font-extrabold text-slate-950">{{ plan.name }}</h3>
            <span
              v-if="plan.popular"
              class="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-brand-deep to-brand-purple px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs"
            >
              <Zap class="h-3 w-3" />
              <span>Best Value</span>
            </span>
          </div>

          <p class="mt-1 text-xs text-slate-500">{{ plan.tagline }}</p>

          <!-- Price Display -->
          <div class="mt-5 flex items-baseline gap-1.5">
            <span class="font-display text-4xl font-extrabold tracking-tight text-slate-950">
              {{ billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice }}
            </span>
            <span class="text-xs font-semibold text-slate-400">/ month</span>
          </div>
          <p class="mt-1 min-h-[16px] text-[11px] font-semibold text-emerald-600">
            {{ billingCycle === 'yearly' && plan.yearlyNote ? plan.yearlyNote : '' }}
          </p>

          <!-- Storage Quota Pill -->
          <div
            class="mt-4 inline-flex w-fit items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold"
            :class="
              plan.popular ? 'bg-indigo-100/80 text-brand-deep' : 'bg-slate-100 text-slate-700'
            "
          >
            <HardDrive class="h-3.5 w-3.5 text-brand-indigo" />
            <span>{{ plan.storageBadge }}</span>
          </div>

          <!-- Feature List -->
          <ul class="mt-6 flex-1 space-y-2.5 border-t border-slate-100 pt-5">
            <li
              v-for="feat in plan.features"
              :key="feat"
              class="flex items-start gap-2.5 text-xs leading-relaxed text-slate-600"
            >
              <span
                class="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
                :class="
                  plan.popular ? 'bg-indigo-100 text-brand-deep' : 'bg-emerald-50 text-emerald-600'
                "
              >
                <Check class="h-2.5 w-2.5" />
              </span>
              <span>{{ feat }}</span>
            </li>
          </ul>

          <!-- CTA -->
          <div class="mt-7">
            <BaseButton
              :variant="plan.popular ? 'primary' : 'secondary'"
              size="md"
              full-width
              :sheen="Boolean(plan.popular)"
              @click="goToPlanCheckout(plan.id)"
            >
              <span class="relative">{{ plan.ctaLabel }}</span>
              <ArrowRight class="relative h-4 w-4" />
            </BaseButton>
          </div>
        </article>
      </div>

      <!-- Free Plan Cloud Sync Limit Transparency Card -->
      <div data-reveal class="mt-10 rounded-3xl border border-indigo-100 bg-slate-50/90 p-5 sm:p-6">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div class="flex items-start gap-3">
            <span
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100/80 text-brand-deep"
            >
              <Info class="h-4.5 w-4.5" />
            </span>
            <div>
              <h3 class="font-display text-sm font-extrabold text-slate-950 sm:text-base">
                How the Free Plan Cloud Sync Limit works
              </h3>
              <p class="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                Free accounts include
                <strong class="text-slate-900">250 MB of encrypted cloud sync</strong> (~250
                screenshots, receipts, or notes) across
                <strong class="text-slate-900">2 devices</strong>. If you ever exceed 250 MB, your
                existing cloud memories stay safe and you can
                <strong class="text-slate-900"
                  >keep saving unlimited memories locally offline</strong
                >
                — new cloud uploads simply pause until you free up space or add 5 GB for
                <strong class="text-brand-deep">₱129/month</strong>.
              </p>
            </div>
          </div>

          <span
            class="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700"
          >
            <ShieldCheck class="h-3.5 w-3.5" />
            <span>No data lock-in</span>
          </span>
        </div>
      </div>
    </div>
  </section>
</template>
