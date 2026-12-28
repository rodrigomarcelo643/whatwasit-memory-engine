<script setup lang="ts">
import { inject, onMounted, ref, watch, type Ref } from 'vue'
import type { AdminPricingPlan } from '@/@types/admin'
import { AlertCircle, CheckCircle2, Save, Tags } from 'lucide-vue-next'
import AdminShimmerSkeleton from '@/components/admin/AdminShimmerSkeleton.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { adminApi, AdminApiError } from '@/services/adminApi'

const refreshKey = inject<Ref<number>>('adminRefreshKey', ref(0))

const loading = ref(true)
const error = ref<string | null>(null)
const statusMessage = ref<string | null>(null)
const plans = ref<AdminPricingPlan[]>([])
const savingPlanId = ref<string | null>(null)

async function loadPricing() {
  loading.value = true
  error.value = null
  try {
    const res = await adminApi.getPricing()
    plans.value = res.plans
  } catch (err) {
    error.value = err instanceof AdminApiError ? err.message : 'Failed to load pricing plans.'
  } finally {
    loading.value = false
  }
}

onMounted(loadPricing)
watch(refreshKey, loadPricing)

async function savePlan(plan: AdminPricingPlan) {
  savingPlanId.value = plan.planId
  error.value = null
  statusMessage.value = null
  try {
    await adminApi.updatePricing(plan.planId, {
      name: plan.name.trim(),
      tagline: plan.tagline.trim(),
      monthlyPricePhp: Number(plan.monthlyPricePhp) || 0,
      yearlyPricePhp: Number(plan.yearlyPricePhp) || 0,
      quotaMb: Math.max(0, Number(plan.quotaMb) || 0),
      deviceLimitLabel: plan.deviceLimitLabel.trim(),
    })
    statusMessage.value = `Saved ${plan.name} pricing and quota settings.`
  } catch (err) {
    error.value = err instanceof AdminApiError ? err.message : 'Could not save plan settings.'
  } finally {
    savingPlanId.value = null
  }
}
</script>

<template>
  <div class="space-y-6">
    <div
      v-if="statusMessage"
      class="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700"
    >
      <CheckCircle2 class="h-4 w-4 shrink-0" />
      <span>{{ statusMessage }}</span>
    </div>

    <div
      v-if="error"
      class="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"
    >
      <AlertCircle class="h-4 w-4 shrink-0" />
      <span>{{ error }}</span>
    </div>

    <AdminShimmerSkeleton v-if="loading" variant="pricing" />

    <template v-else>
      <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div class="flex items-center gap-2">
          <Tags class="h-4.5 w-4.5 text-brand-indigo" />
          <h2 class="font-display text-sm font-bold text-slate-900">
            Subscription Tiers &amp; Cloud Quotas
          </h2>
        </div>
        <p class="mt-1 text-xs text-slate-500">
          Adjust monthly/yearly PHP pricing, cloud storage quotas (MB), and device limits for Free,
          Vault Plus, and Vault Max.
        </p>
      </div>

      <div class="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <form
          v-for="plan in plans"
          :key="plan.planId"
          class="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
          @submit.prevent="savePlan(plan)"
        >
          <div class="space-y-4">
            <div class="flex items-center justify-between">
              <span
                class="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase"
                :class="{
                  'bg-slate-100 text-slate-700': plan.planId === 'free',
                  'bg-indigo-50 text-brand-deep': plan.planId === 'plus',
                  'bg-violet-50 text-violet-700': plan.planId === 'max',
                }"
              >
                {{ plan.planId }}
              </span>
              <span
                v-if="plan.isPopular"
                class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700"
              >
                Popular Tier
              </span>
            </div>

            <div>
              <label class="block text-[11px] font-bold text-slate-500 uppercase">Plan Name</label>
              <input
                v-model="plan.name"
                type="text"
                required
                class="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-slate-500 uppercase">Tagline</label>
              <input
                v-model="plan.tagline"
                type="text"
                class="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 focus:border-brand-indigo focus:bg-white focus:outline-none"
              />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-500 uppercase">
                  Monthly (₱)
                </label>
                <input
                  v-model.number="plan.monthlyPricePhp"
                  type="number"
                  min="0"
                  step="1"
                  class="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-[11px] font-bold text-slate-500 uppercase">
                  Yearly (₱)
                </label>
                <input
                  v-model.number="plan.yearlyPricePhp"
                  type="number"
                  min="0"
                  step="1"
                  class="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-500 uppercase">
                  Cloud Quota (MB)
                </label>
                <input
                  v-model.number="plan.quotaMb"
                  type="number"
                  min="0"
                  step="10"
                  class="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-[11px] font-bold text-slate-500 uppercase">
                  Device Limit
                </label>
                <input
                  v-model="plan.deviceLimitLabel"
                  type="text"
                  class="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div class="mt-5 border-t border-slate-100 pt-4">
            <BaseButton
              type="submit"
              variant="primary"
              size="md"
              full-width
              :disabled="savingPlanId === plan.planId"
            >
              <Save class="h-3.5 w-3.5" />
              <span>{{ savingPlanId === plan.planId ? 'Saving...' : 'Save Changes' }}</span>
            </BaseButton>
          </div>
        </form>
      </div>
    </template>
  </div>
</template>
