<script setup lang="ts">
import { useId } from 'vue'

withDefaults(
  defineProps<{
    mood?: 'idle' | 'happy' | 'thinking' | 'excited'
    cloudActive?: boolean
    size?: 'sm' | 'md' | 'lg'
  }>(),
  {
    mood: 'idle',
    cloudActive: false,
    size: 'md',
  },
)

const uid = useId()
const bodyGradId = `wwiNatBody-${uid}`
const sparkGradId = `wwiNatSpark-${uid}`
const tailGradId = `wwiNatTail-${uid}`
</script>

<template>
  <span
    class="wwi-pet relative inline-flex select-none items-center justify-center"
    :class="[
      size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-15 w-15' : 'h-12 w-12',
      mood === 'happy' ? 'wwi-pet-hop' : '',
      mood === 'thinking' ? 'wwi-pet-think' : '',
      mood === 'excited' ? 'wwi-pet-excited' : '',
      mood === 'idle' ? 'wwi-pet-float' : '',
    ]"
    aria-hidden="true"
  >
    <!-- Soft Ground Shadow for Floating Launcher -->
    <span
      v-if="size === 'lg'"
      class="pointer-events-none absolute -bottom-1 h-2 w-10 rounded-full bg-indigo-950/25 blur-[3px]"
    />

    <!-- Cloud Smart Halo when Plus/Max is Active -->
    <span
      v-if="cloudActive"
      class="pointer-events-none absolute -top-1.5 h-2.5 w-7 rounded-full border-2 border-amber-300/90 shadow-[0_0_10px_rgba(251,191,36,0.75)]"
    />

    <svg
      viewBox="0 0 84 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      class="h-full w-full drop-shadow-[0_6px_14px_rgba(12,18,88,0.32)]"
    >
      <defs>
        <!-- WhatWasIT? Logo Deep Navy -> Royal Blue -> Violet Gradient -->
        <linearGradient :id="bodyGradId" x1="16" y1="74" x2="68" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#0519B5" />
          <stop offset="38%" stop-color="#070B46" />
          <stop offset="76%" stop-color="#1E146B" />
          <stop offset="100%" stop-color="#6D28D9" />
        </linearGradient>
        <linearGradient :id="sparkGradId" x1="58" y1="10" x2="80" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#C084FC" />
          <stop offset="100%" stop-color="#818CF8" />
        </linearGradient>
        <linearGradient :id="tailGradId" x1="56" y1="62" x2="80" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#1E146B" />
          <stop offset="100%" stop-color="#7C3AED" />
        </linearGradient>
      </defs>

      <!-- Iconic 3 Violet Spark Rays from WhatWasIT? Logo -->
      <g class="wwi-pet-sparks">
        <line x1="60" y1="15" x2="63" y2="7" :stroke="`url(#${sparkGradId})`" stroke-width="3.2" stroke-linecap="round" />
        <line x1="67" y1="20" x2="74" y2="14" :stroke="`url(#${sparkGradId})`" stroke-width="3.2" stroke-linecap="round" />
        <line x1="70" y1="28" x2="78" y2="26" :stroke="`url(#${sparkGradId})`" stroke-width="3.2" stroke-linecap="round" />
      </g>

      <!-- Natural Curved Wagging Tail -->
      <path
        class="wwi-pet-tail"
        d="M57 60 C70 59, 77 49, 73 41 C71 37.5, 66.5 39, 66.5 43.5 C66.5 50, 61.5 54, 55 55.5 Z"
        :fill="`url(#${tailGradId})`"
      />

      <!-- Natural Perky Pet Ears -->
      <path d="M23 30 L18 12 C17.5 10, 20 9, 22 11 L34 21 Z" fill="#0B1158" />
      <path d="M24 27 L21 15 L31 22 Z" fill="#A855F7" opacity="0.88" />

      <path d="M57 30 L62 12 C62.5 10, 60 9, 58 11 L46 21 Z" fill="#4C1D95" />
      <path d="M56 27 L59 15 L49 22 Z" fill="#C084FC" opacity="0.88" />

      <!-- Natural Balanced Sitting Pet Silhouette -->
      <path
        d="M40 19
           C52.5 19, 61.5 26.5, 61 37.5
           C60.7 43.5, 58.2 47.5, 59.5 54
           C60.8 61.5, 56 70, 47 72.5
           C43 73.5, 37 73.5, 33 72.5
           C24 70, 19.2 61.5, 20.5 54
           C21.8 47.5, 19.3 43.5, 19 37.5
           C18.5 26.5, 27.5 19, 40 19 Z"
        :fill="`url(#${bodyGradId})`"
      />

      <!-- Subtle Violet Rim Highlight -->
      <path
        d="M40 20
           C51.8 20, 60.4 27.2, 60 37.5
           C59.7 43.2, 57.2 47.5, 58.5 54
           C59.7 60.8, 55.2 69, 46.6 71.4
           C42.8 72.4, 37.2 72.4, 33.4 71.4
           C24.8 69, 20.3 60.8, 21.5 54
           C22.8 47.5, 20.3 43.2, 20 37.5
           C19.6 27.2, 28.2 20, 40 20 Z"
        stroke="rgba(196, 181, 253, 0.26)"
        stroke-width="1.2"
        fill="none"
      />

      <!-- Rosy Cheeks -->
      <ellipse
        cx="26"
        cy="42"
        rx="3.6"
        ry="2"
        fill="#C084FC"
        :opacity="mood === 'happy' || mood === 'excited' ? '0.78' : '0.42'"
      />
      <ellipse
        cx="54"
        cy="42"
        rx="3.6"
        ry="2"
        fill="#C084FC"
        :opacity="mood === 'happy' || mood === 'excited' ? '0.78' : '0.42'"
      />

      <!-- Expressive White Glowing Pet Eyes -->
      <g v-if="mood === 'happy'" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" fill="none">
        <path d="M27 36 Q31.5 31 36 36" />
        <path d="M44 36 Q48.5 31 53 36" />
      </g>
      <g v-else class="wwi-pet-eyes">
        <circle cx="31.5" cy="35.5" :r="mood === 'excited' ? 4.4 : 3.9" fill="#FFFFFF" />
        <circle cx="48.5" cy="35.5" :r="mood === 'excited' ? 4.4 : 3.9" fill="#FFFFFF" />
        <circle cx="32.3" cy="35.5" r="1.8" fill="#0B1158" />
        <circle cx="49.3" cy="35.5" r="1.8" fill="#0B1158" />
        <circle cx="33.1" cy="34.4" r="0.85" fill="#FFFFFF" />
        <circle cx="50.1" cy="34.4" r="0.85" fill="#FFFFFF" />
      </g>

      <!-- Cute Pet Smile -->
      <path
        v-if="mood === 'thinking'"
        d="M37.5 43 Q40 41.8 42.5 43"
        stroke="#E0E7FF"
        stroke-width="2"
        stroke-linecap="round"
        fill="none"
      />
      <path
        v-else
        d="M36.2 42 Q38.1 44.8 40 42.3 Q41.9 44.8 43.8 42"
        stroke="#E0E7FF"
        stroke-width="2"
        stroke-linecap="round"
        fill="none"
      />

      <!-- Crisp WhatWasIT? White "W + Magnifier" Chest Emblem -->
      <g opacity="0.96">
        <path
          d="M27.5 54 L31.2 61 L35 54 L38.8 61 L42.5 54"
          stroke="#FFFFFF"
          stroke-width="2.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <circle cx="49.5" cy="57" r="3.8" stroke="#FFFFFF" stroke-width="2.6" />
        <line x1="52.3" y1="59.8" x2="54.8" y2="62.3" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" />
      </g>

      <!-- Cozy White Paws -->
      <ellipse cx="32" cy="72.5" rx="4.6" ry="2.7" fill="#FFFFFF" stroke="#818CF8" stroke-width="1" />
      <ellipse cx="48" cy="72.5" rx="4.6" ry="2.7" fill="#FFFFFF" stroke="#818CF8" stroke-width="1" />
    </svg>
  </span>
</template>

<style scoped>
@keyframes petFloat {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}

@keyframes petHop {
  0% {
    transform: translateY(0) scale(1, 1);
  }
  25% {
    transform: translateY(2px) scale(1.07, 0.93);
  }
  55% {
    transform: translateY(-10px) scale(0.95, 1.06);
  }
  80% {
    transform: translateY(0) scale(1.03, 0.97);
  }
  100% {
    transform: translateY(0) scale(1, 1);
  }
}

@keyframes petThink {
  0%,
  100% {
    transform: rotate(-5deg) translateY(0);
  }
  50% {
    transform: rotate(5deg) translateY(-3px);
  }
}

@keyframes petExcited {
  0%,
  100% {
    transform: scale(1) rotate(0deg);
  }
  25% {
    transform: scale(1.08) rotate(-6deg);
  }
  75% {
    transform: scale(1.08) rotate(6deg);
  }
}

@keyframes petBlink {
  0%,
  92%,
  100% {
    transform: scaleY(1);
  }
  96% {
    transform: scaleY(0.12);
  }
}

@keyframes petTailWag {
  0%,
  100% {
    transform: rotate(0deg);
  }
  50% {
    transform: rotate(13deg);
  }
}

@keyframes sparkPulse {
  0%,
  100% {
    opacity: 0.78;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.08);
  }
}

.wwi-pet-float {
  animation: petFloat 2.8s ease-in-out infinite;
}

.wwi-pet-hop {
  animation: petHop 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}

.wwi-pet-think {
  animation: petThink 1s ease-in-out infinite;
}

.wwi-pet-excited {
  animation: petExcited 0.6s ease-in-out infinite;
}

.wwi-pet-eyes {
  transform-origin: 40px 35.5px;
  animation: petBlink 4.2s ease-in-out infinite;
}

.wwi-pet-tail {
  transform-origin: 57px 58px;
  animation: petTailWag 1.8s ease-in-out infinite;
}

.wwi-pet-sparks {
  transform-origin: 64px 19px;
  animation: sparkPulse 2.2s ease-in-out infinite;
}

.wwi-pet:hover .wwi-pet-tail {
  animation-duration: 0.45s;
}
</style>
