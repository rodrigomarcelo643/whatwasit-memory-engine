<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { NavLinkItem } from '@/@types/ui'

export type { NavLinkItem }

defineProps<{
  links: NavLinkItem[]
  activeHref?: string
  orientation?: 'horizontal' | 'vertical'
}>()

const emit = defineEmits<{
  (e: 'navigate', href: string): void
}>()
</script>

<template>
  <nav
    aria-label="Primary navigation"
    :class="orientation === 'vertical' ? 'flex flex-col gap-1' : 'flex items-center gap-5 xl:gap-7'"
  >
    <template v-for="link in links" :key="link.href">
      <RouterLink
        v-if="link.href.startsWith('/')"
        :to="link.href"
        @click="emit('navigate', link.href)"
        :class="[
          'group relative inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold transition-colors duration-200',
          orientation === 'vertical'
            ? 'w-full rounded-xl px-3.5 py-2.5'
            : 'py-2',
          activeHref === link.href
            ? 'text-slate-950'
            : 'text-slate-500 hover:text-slate-900',
          orientation === 'vertical' && activeHref === link.href ? 'bg-indigo-50/70 text-brand-deep' : '',
          orientation === 'vertical' && activeHref !== link.href ? 'hover:bg-slate-100/80' : '',
        ]"
      >
        <component
          :is="link.icon"
          v-if="link.icon"
          class="h-4 w-4 shrink-0 transition-colors duration-200"
          :class="
            activeHref === link.href
              ? 'text-brand-indigo'
              : 'text-slate-400 group-hover:text-slate-600'
          "
        />
        <span>{{ link.label }}</span>

        <span
          v-if="orientation !== 'vertical'"
          aria-hidden="true"
          :class="[
            'pointer-events-none absolute right-0 -bottom-0.5 left-0 h-[2.5px] origin-center rounded-full bg-gradient-to-r from-brand-deep via-brand-azure to-brand-purple transition-all duration-300',
            activeHref === link.href
              ? 'scale-x-100 opacity-100'
              : 'scale-x-0 opacity-0 group-hover:scale-x-75 group-hover:opacity-45',
          ]"
        />
      </RouterLink>

      <a
        v-else
        :href="link.href"
        @click.prevent="emit('navigate', link.href)"
        :class="[
          'group relative inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold transition-colors duration-200',
          orientation === 'vertical'
            ? 'w-full rounded-xl px-3.5 py-2.5'
            : 'py-2',
          activeHref === link.href
            ? 'text-slate-950'
            : 'text-slate-500 hover:text-slate-900',
          orientation === 'vertical' && activeHref === link.href ? 'bg-indigo-50/70 text-brand-deep' : '',
          orientation === 'vertical' && activeHref !== link.href ? 'hover:bg-slate-100/80' : '',
        ]"
      >
        <component
          :is="link.icon"
          v-if="link.icon"
          class="h-4 w-4 shrink-0 transition-colors duration-200"
          :class="
            activeHref === link.href
              ? 'text-brand-indigo'
              : 'text-slate-400 group-hover:text-slate-600'
          "
        />
        <span>{{ link.label }}</span>

        <!-- Active / hover gradient underline (horizontal desktop nav) -->
        <span
          v-if="orientation !== 'vertical'"
          aria-hidden="true"
          :class="[
            'pointer-events-none absolute right-0 -bottom-0.5 left-0 h-[2.5px] origin-center rounded-full bg-gradient-to-r from-brand-deep via-brand-azure to-brand-purple transition-all duration-300',
            activeHref === link.href
              ? 'scale-x-100 opacity-100'
              : 'scale-x-0 opacity-0 group-hover:scale-x-75 group-hover:opacity-45',
          ]"
        />
      </a>
    </template>
  </nav>
</template>
