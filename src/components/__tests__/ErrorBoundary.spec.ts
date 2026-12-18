import { describe, it, expect, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mount } from '@vue/test-utils'
import ErrorBoundary from '../ErrorBoundary.vue'

describe('ErrorBoundary', () => {
  it('renders slot content normally when no error is thrown', () => {
    const wrapper = mount(ErrorBoundary, {
      slots: {
        default: '<p class="ok">All good</p>',
      },
    })

    expect(wrapper.find('.ok').text()).toBe('All good')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('catches descendant errors and renders default fallback UI', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const BrokenChild = defineComponent({
      setup() {
        throw new Error('Boom from child')
      },
      render() {
        return h('div')
      },
    })

    const wrapper = mount(ErrorBoundary, {
      props: { showDetails: true },
      slots: {
        default: () => h(BrokenChild),
      },
    })

    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Something went wrong')
    expect(wrapper.emitted('error')).toHaveLength(1)

    consoleSpy.mockRestore()
  })

  it('resets and recovers when Try Again is clicked', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const shouldThrow = ref(true)

    const FlakyChild = defineComponent({
      setup() {
        if (shouldThrow.value) {
          throw new Error('Temporary failure')
        }
        return () => h('p', { class: 'recovered' }, 'Back online')
      },
    })

    const wrapper = mount(ErrorBoundary, {
      slots: {
        default: () => h(FlakyChild),
      },
    })

    expect(wrapper.find('[role="alert"]').exists()).toBe(true)

    shouldThrow.value = false
    await wrapper.find('button').trigger('click')

    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.find('.recovered').text()).toBe('Back online')
    expect(wrapper.emitted('reset')).toHaveLength(1)

    consoleSpy.mockRestore()
  })

  it('supports a custom fallback slot', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const BrokenChild = defineComponent({
      setup() {
        throw new Error('Custom error message')
      },
      render() {
        return h('div')
      },
    })

    const wrapper = mount(ErrorBoundary, {
      slots: {
        default: () => h(BrokenChild),
        fallback: ({ error }: { error: Error }) =>
          h('div', { class: 'custom-fallback' }, `Caught: ${error.message}`),
      },
    })

    expect(wrapper.find('.custom-fallback').text()).toBe('Caught: Custom error message')

    consoleSpy.mockRestore()
  })
})
