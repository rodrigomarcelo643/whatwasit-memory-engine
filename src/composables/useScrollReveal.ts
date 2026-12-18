import { nextTick, onBeforeUnmount, onMounted, type Ref } from 'vue'
import { animate, scroll } from 'framer-motion/dom'

interface ScrollRevealOptions {
  y?: number
  duration?: number
  staggerStep?: number
  threshold?: number
}

const PARALLAX_RANGES: Record<string, [number, number]> = {
  slow: [24, -24],
  medium: [42, -42],
  fast: [64, -64],
  reverse: [-32, 32],
  'reverse-slow': [-20, 20],
}

/**
 * Scroll-observer fade & slide animations (`[data-reveal]`, `[data-reveal-left]`,
 * `[data-reveal-right]`, `[data-reveal-scale]`) + scroll-linked parallax
 * (`[data-parallax]`) powered by Framer Motion (`framer-motion/dom`).
 */
export function useScrollReveal(
  containerRef: Ref<HTMLElement | null>,
  options: ScrollRevealOptions = {},
) {
  const { y = 28, duration = 0.68, staggerStep = 0.08, threshold = 0.08 } = options

  let observer: IntersectionObserver | null = null
  const cleanups: Array<() => void> = []
  const runningAnimations: Array<{ stop?: () => void }> = []

  onMounted(async () => {
    await nextTick()
    const container = containerRef.value
    if (!container) return

    // 1. Scroll-triggered card fade & slide reveals via IntersectionObserver + Framer Motion
    const revealEls = Array.from(
      container.querySelectorAll<HTMLElement>(
        '[data-reveal], [data-reveal-left], [data-reveal-right], [data-reveal-scale]',
      ),
    )

    revealEls.forEach((el) => {
      el.style.opacity = '0'
      el.style.willChange = 'opacity, transform'
    })

    if (revealEls.length > 0 && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          let batchOrder = 0
          for (const entry of entries) {
            if (!entry.isIntersecting) continue
            const el = entry.target as HTMLElement
            observer?.unobserve(el)

            const delay = Math.min(batchOrder * staggerStep, 0.42)
            batchOrder += 1

            let keyframes: Record<string, number[]> = { opacity: [0, 1], y: [y, 0] }
            if (el.hasAttribute('data-reveal-left')) {
              keyframes = { opacity: [0, 1], x: [-28, 0] }
            } else if (el.hasAttribute('data-reveal-right')) {
              keyframes = { opacity: [0, 1], x: [28, 0] }
            } else if (el.hasAttribute('data-reveal-scale')) {
              keyframes = { opacity: [0, 1], scale: [0.95, 1], y: [20, 0] }
            }

            const anim = animate(el, keyframes, {
              duration,
              delay,
              ease: [0.22, 1, 0.36, 1],
            })
            anim.finished?.then(() => {
              el.style.willChange = 'auto'
            })
            runningAnimations.push(anim)
          }
        },
        { threshold, rootMargin: '0px 0px -6% 0px' },
      )

      for (const el of revealEls) {
        observer.observe(el)
      }
    } else {
      revealEls.forEach((el) => {
        el.style.opacity = '1'
      })
    }

    // 2. Scroll-linked parallax layers (kept on wrapper/glow nodes separate from card reveals)
    const parallaxEls = container.querySelectorAll<HTMLElement>('[data-parallax]')
    parallaxEls.forEach((el) => {
      const mode = el.dataset.parallax || 'slow'
      const [fromY, toY] = PARALLAX_RANGES[mode] ?? PARALLAX_RANGES.slow!

      try {
        const stopScroll = scroll(
          animate(el, { y: [fromY, toY] }, { ease: 'linear' }),
          {
            target: container,
            offset: ['start end', 'end start'],
          },
        )
        if (typeof stopScroll === 'function') {
          cleanups.push(stopScroll)
        }
      } catch {
        // Safely ignore if ScrollTimeline is unavailable
      }
    })
  })

  onBeforeUnmount(() => {
    observer?.disconnect()
    for (const stop of cleanups) {
      stop()
    }
    for (const anim of runningAnimations) {
      anim.stop?.()
    }
    cleanups.length = 0
    runningAnimations.length = 0
  })
}
